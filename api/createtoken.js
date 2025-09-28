const { SlashCommandBuilder } = require('discord.js');
const { getConnection } = require('../utils/db_dos');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('createtoken')
        .setDescription('Crea un nuevo token de acceso')
        .addStringOption(option =>
            option.setName('dueno')
                .setDescription('Dueño para el que se crea el token')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('token')
                .setDescription('Token a crear')
                .setRequired(true)
        )
        .addNumberOption(option =>
            option.setName('limite_diario')
                .setDescription('Límite diario del token')
                .setRequired(true)
        )
        .addNumberOption(option =>
            option.setName('dias_validez')
                .setDescription('Cantidad de días antes de vencer el token')
                .setRequired(true)
        ),

    async execute(interaction) {

        if(interaction.user.id !== "795127511204888596"){
            interaction.reply({
                content: '❌ No tienes permiso para usar este comando.',
                flags: 1 << 6
            });
            return;
        }

        const dueno = interaction.options.getString('dueno');
        const token = interaction.options.getString('token');
        const limite = interaction.options.getNumber('limite_diario');
        const diasValidez = interaction.options.getNumber('dias_validez');

        const connection = await getConnection();

        try {
            const hoy = new Date();
            const vencimiento = new Date();
            vencimiento.setDate(hoy.getDate() + diasValidez);

            const [result] = await connection.query(
                `INSERT INTO mp3app_api 
                 (token, dueno, limite_diario, usos_hoy, ultimo_uso, fecha_creacion, fecha_vencimiento) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    token,
                    dueno,
                    limite,
                    0, // usos_hoy inicial
                    hoy, // ultimo_uso (primer registro)
                    hoy, // fecha_creacion
                    vencimiento // fecha_vencimiento
                ]
            );

            const insertedId = result.insertId;

            await interaction.reply({
                content: `✅ Token creado correctamente.\n\n
                          🆔 ID: **${insertedId}**\n
                          👤 Dueño: **${dueno}**\n
                          🔑 Token: \`${token}\`\n
                          📊 Límite diario: **${limite}**\n
                          📅 Expira el: **${vencimiento.toLocaleString()}**`,
                flags: 1 << 6
            });
        } catch (error) {
            console.error('Error al crear token:', error);
            await interaction.reply({
                content: '❌ Error al crear token.',
                ephemeral: true
            });
        } finally {
            connection.release();
        }
    }
};
