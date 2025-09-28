const { EmbedBuilder } = require('discord.js');
const { getConnection } = require('../utils/db');
const moment = require('moment-timezone');

const SAPD_CHANNEL = '1387609597677801482';
const ZONA_HORARIA = 'America/Caracas';
const estadoPolicia = new Map();

async function verificarActividadSAPD(client) {
    try {
        const connection = await getConnection();
        const [usuarios] = await connection.query(
            "SELECT Username, Online, Faccion FROM usuarios WHERE Faccion = '1'"
        );        

        for (const user of usuarios) {
            const clave = user.Username;
            const online = user.Online === 1;
            const nombre = clave.replace('_', ' ');

            if (online && !estadoPolicia.has(clave)) {
                const ingreso = moment().tz(ZONA_HORARIA);
                estadoPolicia.set(clave, ingreso);

                const embed = new EmbedBuilder()
                    .setColor(0x3498db)
                    .setAuthor({
                        name: '🚔 POLICÍA CONECTADO',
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

                const canal = await client.channels.fetch(SAPD_CHANNEL);
                if (canal?.isTextBased()) canal.send({ embeds: [embed] });

            } else if (!online && estadoPolicia.has(clave)) {
                const salida = moment().tz(ZONA_HORARIA);
                const ingreso = estadoPolicia.get(clave);
                const duracion = moment.duration(salida.diff(ingreso));
                const segundos = Math.floor(duracion.asSeconds());
                estadoPolicia.delete(clave);

                await connection.query(
                    'UPDATE usuarios SET HorasSAPD = HorasSAPD + ? WHERE Username = ?',
                    [segundos, clave]
                );

                const horas = String(Math.floor(duracion.asHours())).padStart(2, '0');
                const minutos = String(duracion.minutes()).padStart(2, '0');
                const segundosFmt = String(duracion.seconds()).padStart(2, '0');

                const embed = new EmbedBuilder()
                    .setColor(0xe74c3c)
                    .setAuthor({
                        name: '📤 POLICÍA DESCONECTADO',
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

                const canal = await client.channels.fetch(SAPD_CHANNEL);
                if (canal?.isTextBased()) canal.send({ embeds: [embed] });
            }
        }
    } catch (error) {
        console.error('Error al verificar actividad de policía:', error.message);
    }
}

module.exports = { verificarActividadSAPD };
