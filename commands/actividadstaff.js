const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getConnection } = require('../utils/db');

const STAFF_ROLE_ID = '1374569338027245699';
const MAX_DESCRIPTION_LENGTH = 4096;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('actividadstaff')
        .setDescription('Muestra las horas acumuladas por el staff'),

    async execute(interaction) {
        try {
            if (!interaction.member.roles.cache.has(STAFF_ROLE_ID)) {
                return await interaction.reply({
                    content: 'No tienes permiso para usar este comando.',
                    flags: 1 << 6
                });
            }

            await interaction.deferReply();

            const connection = await getConnection();
            const [usuarios] = await connection.query('SELECT Username, HorasStaff FROM usuarios WHERE Admin BETWEEN 1 AND 7 ORDER BY HorasStaff DESC');

            if (!usuarios || usuarios.length === 0) {
                return await interaction.editReply('No hay registros de actividad del staff.');
            }

            let contenido = '';
            for (const user of usuarios) {
                const nombre = user.Username.replace('_', ' ');
                const segundos = typeof user.HorasStaff === 'number' && !isNaN(user.HorasStaff)
                    ? Math.max(0, Math.floor(user.HorasStaff))
                    : 0;

                const horas = String(Math.floor(segundos / 3600)).padStart(2, '0');
                const minutos = String(Math.floor((segundos % 3600) / 60)).padStart(2, '0');
                const segundosFmt = String(segundos % 60).padStart(2, '0');

                const linea = `${nombre} = ${horas}:${minutos}:${segundosFmt}\n`;
                if ((contenido + linea).length > MAX_DESCRIPTION_LENGTH) break;
                contenido += linea;
            }

            const embed = new EmbedBuilder()
                .setColor(0x00ccff)
                .setTitle('📊 TIEMPO ACUMULADO STAFF:')
                .setDescription(contenido.trim())
                .setTimestamp()
                .setFooter({
                    text: 'RushZone Roleplay - Actividad STAFF',
                    iconURL: interaction.client.user.displayAvatarURL()
                });

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('Error en /actividadstaff:', error);
            const msg = `Fallo interno: ${error.message}`;
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: msg, flags: 1 << 6 });
            } else {
                await interaction.followUp({ content: msg, flags: 1 << 6 });
            }
        }
    }
};
