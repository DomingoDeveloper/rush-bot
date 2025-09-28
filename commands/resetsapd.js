const { SlashCommandBuilder } = require('discord.js');
const { getConnection } = require('../utils/db');

const SAPD_ROLE_ID = '1374574209770061925';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('resetsapd')
        .setDescription('Reinicia las horas acumuladas a los miembros de SAPD'),

    async execute(interaction) {
        try {
            if (!interaction.member.roles.cache.has(SAPD_ROLE_ID)) {
                return await interaction.reply({
                    content: 'No tienes permiso para usar este comando.',
                    flags: 1 << 6
                });
            }

            await interaction.deferReply({ flags: 1 << 6 });

            const connection = await getConnection();
            await connection.query(
                "UPDATE usuarios SET HorasSAPD = 0 WHERE Faccion = '1'"
            );

            await interaction.editReply('Las horas acumuladas por los miembros de SAPD han sido reiniciadas correctamente.');
        } catch (error) {
            console.error('Error en /resetsapd:', error);
            const msg = `Ocurrió un error al ejecutar el comando: ${error.message}`;
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: msg, flags: 1 << 6 });
            } else {
                await interaction.followUp({ content: msg, flags: 1 << 6 });
            }
        }
    }
};
