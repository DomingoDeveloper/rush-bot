const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setuptickets')
        .setDescription('Crea el sistema de ticket'),

    async execute(interaction) {
        const ownerId = '795127511204888596';
        if (interaction.user.id !== ownerId) {
            return await interaction.reply({
                content: 'Solo el propietario puede ejecutar este comando.',
                ephemeral: true
            });
        }

        const channelName = '🎫・tickets';
        let targetChannel = interaction.guild.channels.cache.find(c => c.name === channelName);

        if (!targetChannel) {
            targetChannel = await interaction.guild.channels.create({
                name: channelName,
                type: ChannelType.GuildText,
                parent: '1374443124486574192',
                topic: 'Abre un ticket para recibir atención personalizada.',
                reason: 'Canal para crear tickets de soporte'
            });
        }

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('Contáctate con nosotros')
            .setDescription('Selecciona una opción según el motivo de tu solicitud:\n\n'
                + '👤 **Soporte general**\n'
                + '🛠️ **Reportar error/bug**\n'
                + '📜 **Consulta**\n'
                + '💼 **Administración**\n\n'
                + 'Una vez creado, tu ticket será privado y atendido por el equipo de soporte.')
            .setFooter({ text: 'RushZone Roleplay - 2025', iconURL: interaction.client.user.displayAvatarURL() });

        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('ticket_general').setLabel('👤 Soporte').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId('ticket_bug').setLabel('🛠️ Error/Bug').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('ticket_legal').setLabel('📜 Consulta').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId('ticket_admin').setLabel('💼 Administración').setStyle(ButtonStyle.Danger)
        );

        await targetChannel.send({ embeds: [embed], components: [buttons] });
        await interaction.reply({ content: 'Sistema de ticket activado correctamente.', ephemeral: true });
    }
};
