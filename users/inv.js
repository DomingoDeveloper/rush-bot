const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getConnection } = require('../utils/db');

const ROL_USER = '1374174470113333269';
const EPHEMERAL_FLAG = 1 << 6;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('inv')
        .setDescription('Consulta tu inventario personal'),

    async execute(interaction) {
        const member = interaction.member;
        const guild = interaction.guild;

        if (!member.roles.cache.has(ROL_USER)) {
            return await interaction.reply({
                content: '❌ Este comando solo está disponible para cuentas verificadas.',
                flags: EPHEMERAL_FLAG
            });
        }

        try {
            const connection = await getConnection();
            const userNick = member.nickname?.replace(' ', '_');

            const [usuarios] = await connection.query(
                'SELECT Username, Moneda, Creditos, Totems, Money FROM usuarios WHERE Username = ?',
                [userNick]
            );

            if (usuarios.length === 0) {
                return await interaction.reply({
                    content: '⚠️ No encontré tu cuenta en el sistema.',
                    flags: EPHEMERAL_FLAG
                });
            }

            const user = usuarios[0];
            const usernameLimpio = user.Username.replace('_', ' ');
            const coins = parseInt(user.Creditos) || 0; 
            const rz = parseInt(user.Moneda) || 0;     
            const totems = parseInt(user.Totems) || 0;
            const dinero = parseInt(user.Money) || 0;
            const dineroFormato = `$${dinero.toLocaleString('es-VE')}`;

            const embed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setAuthor({
                    name: `🎒 Inventario de ${usernameLimpio}`,
                    iconURL: guild.iconURL({ dynamic: true }) || null
                })
                .addFields(
                    { name: '🪙 Coins', value: `\`${coins}\``, inline: true },
                    { name: '💎 RZ', value: `\`${rz}\``, inline: true },
                    { name: '🧿 Totems', value: `\`${totems}\``, inline: true },
                    { name: '💵 Dinero', value: `\`${dineroFormato}\``, inline: true }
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
            console.error('Error al consultar inventario:', error.message);
            await interaction.reply({
                content: '🚨 No pude obtener tu inventario.',
                flags: EPHEMERAL_FLAG
            });
        }
    }
};
