const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getConnection } = require('../utils/db');

const ROL_USER = '1374174470113333269';
const EPHEMERAL_FLAG = 1 << 6;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('cuenta')
        .setDescription('Muestra estadísticas de tu cuenta verificada.'),

    async execute(interaction) {
        const member = interaction.member;
        const guild = interaction.guild;

        if (!member.roles.cache.has(ROL_USER)) {
            return await interaction.reply({
                content: 'Este comando solo está disponible para cuentas verificadas.',
                flags: EPHEMERAL_FLAG
            });
        }

        try {
            const connection = await getConnection();
            const userNick = member.nickname?.replace(' ', '_');

            const [usuarios] = await connection.query(
                'SELECT Username, Nivel, Experiencia, Faccion FROM usuarios WHERE Username = ?',
                [userNick]
            );

            if (usuarios.length === 0) {
                return await interaction.reply({
                    content: 'No encontré tu cuenta en el sistema.',
                    flags: EPHEMERAL_FLAG
                });
            }

            const user = usuarios[0];
            const usernameLimpio = user.Username.replace('_', ' ');
            const nivel = parseInt(user.Nivel) || 1;
            const experiencia = parseInt(user.Experiencia) || 0;

            const datosNivel = {
                1:  { exp: 1, precio: 1500 },
                2:  { exp: 2, precio: 3240 },
                3:  { exp: 8, precio: 7600 },
                4:  { exp: 12, precio: 16430 },
                5:  { exp: 32, precio: 34320 },
                6:  { exp: 64, precio: 67940 },
                7:  { exp: 120, precio: 131560 },
                8:  { exp: 240, precio: 250950 },
                9:  { exp: 560, precio: 468460 },
                10: { exp: 1200, precio: 867220 },
                11: { exp: 1975, precio: 1588320 },
                12: { exp: 3356, precio: 2885660 },
                13: { exp: 5675, precio: 5201100 },
                14: { exp: 8976, precio: 9342150 },
                15: { exp: 9999, precio: 16675680 },
                default: { exp: 100000, precio: 200000000 }
            };

            const nivelData = datosNivel[nivel] || datosNivel.default;
            const reputacion = `${experiencia}/${nivelData.exp}`;
            const porcentaje = Math.min(100, Math.round((experiencia / nivelData.exp) * 100));
            const barra = '▰'.repeat(Math.floor(porcentaje / 10)) + '▱'.repeat(10 - Math.floor(porcentaje / 10));
            const precioFormato = `$${nivelData.precio.toLocaleString('es-VE')}`;

            let faccionNombre = 'Sin afiliación';
            if (user.Faccion && user.Faccion !== '0') {
                const [facciones] = await connection.query(
                    'SELECT Nombre FROM facciones WHERE id = ?',
                    [user.Faccion]
                );
                if (facciones.length > 0) {
                    faccionNombre = facciones[0].Nombre;
                }
            }

            const embed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setAuthor({
                    name: `Estadísticas de ${usernameLimpio}`,
                    iconURL: guild.iconURL({ dynamic: true }) || undefined
                })
                .setDescription(
                    `✨ **Reputación:** \`${reputacion}\` \`${porcentaje}%\`\n` +
                    `${barra}`
                )
                .addFields(
                    { name: '📈 Nivel actual', value: `\`${nivel}\``, inline: true },
                    { name: '💰 Costo del siguiente nivel', value: `\`${precioFormato}\``, inline: true },
                    { name: '🏷️ Facción', value: `\`${faccionNombre}\``, inline: true }
                )
                .setFooter({
                    text: `Solicitado por ${interaction.user.username}`,
                    iconURL: interaction.user.displayAvatarURL()
                })
                .setTimestamp();

            await interaction.reply({
                embeds: [embed],
                flags: EPHEMERAL_FLAG
            });

        } catch (error) {
            console.error('Error al mostrar estadísticas:', error.message);
            await interaction.reply({
                content: 'Ocurrió un error al recuperar tus datos.',
                flags: EPHEMERAL_FLAG
            });
        }
    }
};
