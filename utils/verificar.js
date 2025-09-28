const {
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder,
    EmbedBuilder
} = require('discord.js');
const { getConnection } = require('./db');
const { verifyPassword } = require('./hash');

const ROL_USER = '1374174470113333269';
const OWNER_ID = '979486398988034152';
const EPHEMERAL_FLAG = 1 << 6;

module.exports = {
    name: 'verificar',
    description: 'Verifica tu cuenta en el sistema.',

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('verificar_modal')
            .setTitle('Verificación de Cuenta');

        const nombreApellidoInput = new TextInputBuilder()
            .setCustomId('nombre_apellido')
            .setLabel('Nombre y Apellido')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Ejemplo: Ethan_Smith')
            .setRequired(true);

        const passwordInput = new TextInputBuilder()
            .setCustomId('password')
            .setLabel('Contraseña')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Ingresa tu contraseña')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(nombreApellidoInput),
            new ActionRowBuilder().addComponents(passwordInput)
        );

        await interaction.showModal(modal);
    },

    async handleModalSubmit(interaction) {
        if (interaction.customId !== 'verificar_modal') return;

        await interaction.deferReply({ flags: EPHEMERAL_FLAG });

        if (interaction.user.id === OWNER_ID) {
            await interaction.editReply({
                content: 'El propietario del servidor no necesita verificación.'
            });
            return;
        }

        const nombreApellidoRaw = interaction.fields.getTextInputValue('nombre_apellido');
        const password = interaction.fields.getTextInputValue('password');
        const nombreApellido = nombreApellidoRaw.trim();

        try {
            const connection = await getConnection();

            const [results] = await connection.query(
                'SELECT * FROM usuarios WHERE Username = ?',
                [nombreApellido]
            );

            if (results.length === 0) {
                await interaction.editReply({
                    content: 'La cuenta no existe.'
                });
                return;
            }

            const userData = results[0];
            const passwordMatch = await verifyPassword(password, userData.Password);

            if (!passwordMatch) {
                await interaction.editReply({
                    content: 'La contraseña es incorrecta.'
                });
                return;
            }

            const guild = interaction.guild;
            const nicknameDeseado = nombreApellido.replace('_', ' ');
            const nicknameOcupado = guild.members.cache.find(
                (m) => m.nickname && m.nickname.toLowerCase() === nicknameDeseado.toLowerCase()
            );

            if (nicknameOcupado) {
                await interaction.editReply({
                    content: 'Este nombre ya está siendo usado por otro usuario.'
                });
                return;
            }

            const member = guild.members.cache.get(interaction.user.id);
            await member.setNickname(nicknameDeseado);
            await member.roles.add(ROL_USER);

            const successEmbed = new EmbedBuilder()
                .setColor(0xff0000)
                .setTitle('Verificación exitosa')
                .setDescription(`Has sido verificado como **${nicknameDeseado}**`)
                .setTimestamp();

            await interaction.editReply({
                embeds: [successEmbed]
            });
        } catch (error) {
            console.error('Error en el proceso de verificación:', error.message);
            await interaction.editReply({
                content: 'Ocurrió un error interno al verificar tu cuenta.'
            });
        }
    }
};
