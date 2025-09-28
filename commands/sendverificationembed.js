const {
    SlashCommandBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder
} = require('discord.js');

const ROL_ADM = '1374174950499549374';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('sendverificationembed')
        .setDescription('Verificar cuenta de usuario'),

    async execute(interaction) {
        const member = interaction.guild.members.cache.get(interaction.user.id);
        if (!member.roles.cache.has(ROL_ADM)) {
            await interaction.reply({
                content: 'No tienes permisos para usar este comando.',
                ephemeral: true
            });
            return;
        }

        const embed = new EmbedBuilder()
            .setColor('#ff0000')
            .setTitle('🌟 Verificación de Cuenta 🌟')
            .setDescription(
                '¡Bienvenido a nuestro servidor! Para acceder a todas las funciones, verifica tu cuenta haciendo clic en el botón de abajo.\n\n' +
                '**¿Por qué verificar tu cuenta?**\n' +
                '- Acceso a canales exclusivos.\n' +
                '- Participación en eventos.\n' +
                '- Seguridad adicional para nuestra comunidad.\n\n' +
                'Si tienes algún problema, contacta a un administrador.'
            )
            .setThumbnail(interaction.guild.iconURL())
            .setFooter({
                text: 'Gracias por unirte a nuestra comunidad',
                iconURL: interaction.user.displayAvatarURL()
            })
            .setTimestamp();

        const button = new ButtonBuilder()
            .setCustomId('verificar_button')
            .setLabel('🔗 Vincular Cuenta')
            .setStyle(ButtonStyle.Primary);
        

        const actionRow = new ActionRowBuilder().addComponents(button);

        await interaction.reply({
            embeds: [embed],
            components: [actionRow]
        });
    }
};
