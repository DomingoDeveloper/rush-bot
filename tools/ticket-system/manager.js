const {
    ChannelType,
    PermissionFlagsBits,
    ButtonBuilder,
    ButtonStyle,
    ActionRowBuilder,
    AttachmentBuilder,
    EmbedBuilder
} = require('discord.js');
const fs = require('fs');
const path = require('path');

const staffRoleId = '1374570710042935416';
const categoryId = '1374443124486574192';
const transcriptChannelId = '1393399916910477322';

function sanitizeName(name) {
    return name.toLowerCase().replace(/[^a-z0-9\-]/gi, '').substring(0, 90);
}

async function createTicket(interaction, motivo) {
    const user = interaction.user;
    const guild = interaction.guild;
    const usernameSanitized = sanitizeName(user.username);

    const existingTicket = guild.channels.cache.find(channel =>
        channel.type === ChannelType.GuildText &&
        channel.name.startsWith(`ticket-${usernameSanitized}`) &&
        channel.parentId === categoryId &&
        channel.permissionsFor(user)?.has(PermissionFlagsBits.ViewChannel)
    );

    if (existingTicket) {
        return await interaction.reply({
            content: `Ya tienes un ticket abierto: ${existingTicket}. Cierra ese antes de abrir otro.`,
            flags: 1 << 6
        });
    }

    const channel = await guild.channels.create({
        name: `ticket-${usernameSanitized}`,
        type: ChannelType.GuildText,
        parent: categoryId,
        permissionOverwrites: [
            {
                id: guild.roles.everyone.id,
                deny: [PermissionFlagsBits.ViewChannel]
            },
            {
                id: user.id,
                allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.ReadMessageHistory,
                    PermissionFlagsBits.EmbedLinks,
                    PermissionFlagsBits.AttachFiles
                ]
            },
            {
                id: staffRoleId,
                allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.ReadMessageHistory,
                    PermissionFlagsBits.EmbedLinks,
                    PermissionFlagsBits.AttachFiles
                ]
            }
        ]
    });

    const actionRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('close_ticket')
            .setLabel('❌ Cerrar Ticket')
            .setStyle(ButtonStyle.Danger)
    );

    const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('Ticket creado correctamente')
        .setDescription(`Hola <@${user.id}>, abriste un ticket con el motivo: **${motivo}**.\n\n<@&${staffRoleId}> le atenderá pronto.`)
        .setFooter({ text: 'RushZone Roleplay - Soporte', iconURL: interaction.client.user.displayAvatarURL() });

    await channel.send({ embeds: [embed], components: [actionRow] });

    const pingMessage = await channel.send({ content: `<@&${staffRoleId}> les solicitan.` });
    setTimeout(() => pingMessage.delete().catch(() => {}), 5000);

    await interaction.reply({
        content: `Ticket creado: ${channel}`,
        flags: 1 << 6
    });
}

async function closeTicket(interaction) {
    const channel = interaction.channel;

    await channel.setName('ticket-cerrado');

    const userPermission = channel.permissionOverwrites.cache.find(p =>
        p.type === 1 &&
        p.id !== staffRoleId &&
        channel.members.has(p.id)
    );

    if (userPermission) {
        await channel.permissionOverwrites.edit(userPermission.id, {
            ViewChannel: false,
            SendMessages: false,
            ReadMessageHistory: false
        });
    }

    const staffButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
        .setCustomId('delete_ticket')
        .setLabel('🗑️ Eliminar')
        .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
        .setCustomId('transcribe_ticket')
        .setLabel('📄 Transcribir')
        .setStyle(ButtonStyle.Secondary)
    );

    const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('Ticket cerrado')
        .setDescription(`Ticket cerrado por <@${interaction.user.id}>.\n\n Antes de eliminar este ticket, asegúrate de que no haya información importante que necesites conservar.\n\nDe ser así, utiliza el botón de transcripción para guardar el contenido del ticket.`)
        .setFooter({ text: 'RushZone Roleplay - Soporte', iconURL: interaction.client.user.displayAvatarURL() });

    await channel.send({ embeds: [embed], components: staffButtons ? [staffButtons] : [] });
}

async function deleteTicket(interaction) {
    const channel = interaction.channel;

    if (!interaction.member.roles.cache.has(staffRoleId)) {
        return await interaction.reply({
            content: 'Solo el equipo de soporte puede eliminar tickets.',
            flags: 1 << 6
        });
    }

    if (!channel.permissionsFor(interaction.client.user).has(PermissionFlagsBits.ManageChannels)) {
        return await interaction.reply({
            content: 'No tengo permisos para eliminar este canal.',
            flags: 1 << 6
        });
    }

    await interaction.reply({ content: 'El ticket se eliminará en 5 segundos...' });
    setTimeout(async () => {
        await channel.delete('Ticket eliminado por botón');
    }, 5000);
}

async function transcribeTicket(interaction) {
    const channel = interaction.channel;

    if (!interaction.member.roles.cache.has(staffRoleId)) {
        return await interaction.reply({
            content: 'Solo el equipo de soporte puede transcribir tickets.',
            flags: 1 << 6
        });
    }

    const messages = await channel.messages.fetch({ limit: 100 });
    const sorted = Array.from(messages.values()).sort((a, b) => a.createdTimestamp - b.createdTimestamp);

    const transcript = sorted.map(msg => {
        const member = channel.guild.members.cache.get(msg.author.id);
        const nickname = member?.nickname || msg.author.username;
        const contentSafe = msg.content
            .replace(/\r?\n|\r/g, ' ')
            .replace(/[\u200B-\u200D\uFEFF]/g, '');

        return `[${new Date(msg.createdTimestamp).toLocaleString()}] ${nickname} (${msg.author.tag}): ${contentSafe}`;
    }).join('\n');

    const fileName = `transcript-${channel.name}.txt`;
    const filePath = path.join(__dirname, fileName);

    fs.writeFileSync(filePath, transcript, { encoding: 'utf8' });

    const transcriptChannel = interaction.guild.channels.cache.get(transcriptChannelId);
    if (transcriptChannel?.type === ChannelType.GuildText) {
        await transcriptChannel.send({
            files: [new AttachmentBuilder(filePath)]
        });
    }

    fs.unlinkSync(filePath);

    await interaction.reply({
        content: 'Transcripción realizada y enviada.',
        flags: 1 << 6
    });
}

module.exports = {
    createTicket,
    closeTicket,
    deleteTicket,
    transcribeTicket
};
