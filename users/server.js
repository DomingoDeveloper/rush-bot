const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');
const { getConnection } = require('../utils/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('server')
        .setDescription('Verifica el estado del servidor.'),

    async execute(interaction) {
        let usuariosCount = 0;
        const connection = await getConnection();
        const [usuarios] = await connection.query('SELECT * FROM usuarios WHERE Online = 1');

        for (const usuario of usuarios) {
            if (usuario.Online === 1) {
                usuariosCount = usuariosCount + 1;
            }
        }

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('RushZone Roleplay - Estado del Servidor')
            .setDescription('Usuarios conectados: ' + usuariosCount + "/150")
            .setFooter({ text: 'Agreganos a favoritos: sv.rushzonerp.com:7777', iconURL: interaction.client.user.displayAvatarURL() });

        await interaction.reply({ embeds: [embed]});
    }
};
