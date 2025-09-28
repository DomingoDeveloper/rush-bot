const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getConnection } = require('../utils/db');

const SAPD_ROLE_ID = '1374574209770061925';
const MAX_DESCRIPTION_LENGTH = 4096;
const MAX_EMBEDS_PER_REPLY = 10;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('actividadsapd')
        .setDescription('Muestra las horas acumuladas de la SAPD'),

    async execute(interaction) {
        try {
            if (!interaction.member.roles.cache.has(SAPD_ROLE_ID)) {
                return await interaction.reply({
                    content: 'No tienes permiso para usar este comando.',
                    flags: 1 << 6
                });
            }

            await interaction.deferReply();

            const connection = await getConnection();
            const [usuarios] = await connection.query(
                "SELECT Username, HorasSAPD FROM usuarios WHERE Faccion = '1'"
            );

            if (!usuarios || usuarios.length === 0) {
                return await interaction.editReply('No hay registros de actividad para SAPD.');
            }

            const lines = usuarios.map(user => {
                const nombre = user.Username.replace('_', ' ');
                const segundos = typeof user.HorasSAPD === 'number' && !isNaN(user.HorasSAPD)
                    ? Math.max(0, Math.floor(user.HorasSAPD))
                    : 0;

                const horas = String(Math.floor(segundos / 3600)).padStart(2, '0');
                const minutos = String(Math.floor((segundos % 3600) / 60)).padStart(2, '0');
                const segundosFmt = String(segundos % 60).padStart(2, '0');

                return `${nombre} = ${horas}:${minutos}:${segundosFmt}`;
            });

            const bloquesTexto = [];
            let actual = '';

            for (const linea of lines) {
                if ((actual + linea + '\n').length > MAX_DESCRIPTION_LENGTH) {
                    bloquesTexto.push(actual.trim());
                    actual = '';
                }
                actual += linea + '\n';
            }
            if (actual) bloquesTexto.push(actual.trim());

            const embeds = bloquesTexto.map((contenido, idx) => {
                return new EmbedBuilder()
                    .setColor(0x3498db)
                    .setTitle('📊 TIEMPO ACUMULADO SAPD:')
                    .setDescription(contenido)
                    .setTimestamp()
                    .setFooter({ text: 'RushZone Roleplay - Actividad SAPD', iconURL: interaction.client.user.displayAvatarURL() });
            });

            const primeros = embeds.slice(0, MAX_EMBEDS_PER_REPLY);
            await interaction.editReply({ embeds: primeros });

            for (let i = MAX_EMBEDS_PER_REPLY; i < embeds.length; i += MAX_EMBEDS_PER_REPLY) {
                const lote = embeds.slice(i, i + MAX_EMBEDS_PER_REPLY);
                await interaction.followUp({ embeds: lote, flags: 1 << 6 });
            }

        } catch (error) {
            console.error('Error en /actividadsapd:', error);
            const msg = `Fallo interno: ${error.message}`;
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: msg, flags: 1 << 6 });
            } else {
                await interaction.followUp({ content: msg, flags: 1 << 6 });
            }
        }
    }
};
