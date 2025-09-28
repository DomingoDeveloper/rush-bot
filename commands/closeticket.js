const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { closeTicket } = require("../tools/ticket-system/manager");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('closeticket')
        .setDescription('Utiliza este comando para cerrar el ticket actual.'),

    async execute(interaction) {
        try {
            closeTicket(interaction);
        } catch (error) {
            console.error('Error en /closeticket:', error);
            const msg = `Fallo interno: ${error.message}`;
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: msg, flags: 1 << 6 });
            } else {
                await interaction.followUp({ content: msg, flags: 1 << 6 });
            }
        }
    }
};
