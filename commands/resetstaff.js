const { SlashCommandBuilder } = require('discord.js');
const { getConnection } = require('../utils/db');

const STAFF_ROLE_ID = '1374569338027245699';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('resetstaff')
        .setDescription('Reinicia las horas acumuladas por el staff'),

    async execute(interaction) {
        try {
            if (!interaction.member.roles.cache.has(STAFF_ROLE_ID)) {
                return await interaction.reply({
                    content: 'No tienes permiso para usar este comando.',
                    flags: 1 << 6
                });
            }

            await interaction.deferReply({ flags: 1 << 6 });

            const connection = await getConnection();
            await connection.query('UPDATE usuarios SET HorasStaff = 0');

            await interaction.editReply('Todas las horas acumuladas por el staff han sido reiniciadas.');
        } catch (error) {
            console.error('Error en /resetstaff:', error.message);
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({
                    content: 'Ocurrió un error al ejecutar el comando.',
                    flags: 1 << 6
                });
            } else {
                await interaction.followUp({
                    content: 'No se pudo completar el reinicio.',
                    flags: 1 << 6
                });
            }
        }
    }
};
