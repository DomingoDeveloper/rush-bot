const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ip')
        .setDescription('Obten la ip del servidor.'),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('RushZone Roleplay - IP del Servidor')
            .setDescription('**IP:** `sv.rushzonerp.com:7777` \n\n' +
                '**IP2:** `23.161.168.61:7777`')
            .setFooter({ text: 'Agreganos a favoritos', iconURL: interaction.client.user.displayAvatarURL() });

        await interaction.reply({ embeds: [embed]});
    }
};
