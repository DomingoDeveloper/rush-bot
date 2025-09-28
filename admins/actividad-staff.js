const { EmbedBuilder } = require('discord.js');
const { getConnection } = require('../utils/db');
const moment = require('moment-timezone');

const ADMIN_CHANNEL_ID = '1387499254834008105';
const ZONA_HORARIA = 'America/Caracas';
const estadoStaff = new Map();

async function verificarActividadStaff(client) {
    try {
        const connection = await getConnection();
        const [usuarios] = await connection.query(
            'SELECT Username, Online, Admin FROM usuarios WHERE Admin > 0'
        );

        for (const user of usuarios) {
            const clave = user.Username;
            const online = user.Online === 1;
            const nombre = clave.replace('_', ' ');

            if (online && !estadoStaff.has(clave)) {
                const ingreso = moment().tz(ZONA_HORARIA);
                estadoStaff.set(clave, ingreso);

                const embed = new EmbedBuilder()
                    .setColor(0x00CC66)
                    .setAuthor({
                        name: '🔔 STAFF CONECTADO',
                        iconURL: client.user.displayAvatarURL()
                    })
                    .addFields(
                        { name: '👤 Nombre', value: `\`${nombre}\``, inline: true },
                        { name: '🕓 Hora de ingreso', value: `\`${ingreso.format('HH:mm:ss')}\``, inline: true }
                    )
                    .setFooter({
                        text: `Conectado a las ${ingreso.format('HH:mm:ss')}`,
                        iconURL: client.user.displayAvatarURL()
                    })
                    .setTimestamp();

                const canal = await client.channels.fetch(ADMIN_CHANNEL_ID);
                if (canal?.isTextBased()) canal.send({ embeds: [embed] });

            } else if (!online && estadoStaff.has(clave)) {
                const salida = moment().tz(ZONA_HORARIA);
                const ingreso = estadoStaff.get(clave);
                const duracion = moment.duration(salida.diff(ingreso));
                const segundos = Math.floor(duracion.asSeconds());
                estadoStaff.delete(clave);

                await connection.query(
                    'UPDATE usuarios SET HorasStaff = HorasStaff + ? WHERE Username = ?',
                    [segundos, clave]
                );

                const horas = String(Math.floor(duracion.asHours())).padStart(2, '0');
                const minutos = String(duracion.minutes()).padStart(2, '0');
                const segundosFmt = String(duracion.seconds()).padStart(2, '0');

                const embed = new EmbedBuilder()
                    .setColor(0xFF0000)
                    .setAuthor({
                        name: '📤 STAFF DESCONECTADO',
                        iconURL: client.user.displayAvatarURL()
                    })
                    .addFields(
                        { name: '👤 Nombre', value: `\`${nombre}\``, inline: true },
                        { name: '🕓 Hora de salida', value: `\`${salida.format('HH:mm:ss')}\``, inline: true },
                        { name: '⏱️ Tiempo conectado', value: `\`${horas}:${minutos}:${segundosFmt}\``, inline: true }
                    )
                    .setFooter({
                        text: `Desconectado a las ${salida.format('HH:mm:ss')}`,
                        iconURL: client.user.displayAvatarURL()
                    })
                    .setTimestamp();

                const canal = await client.channels.fetch(ADMIN_CHANNEL_ID);
                if (canal?.isTextBased()) canal.send({ embeds: [embed] });
            }
        }
    } catch (error) {
        console.error('Error al verificar actividad del staff:', error.message);
    }
}

module.exports = { verificarActividadStaff };
