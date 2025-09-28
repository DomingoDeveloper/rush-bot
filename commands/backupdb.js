const { SlashCommandBuilder, AttachmentBuilder, Colors, EmbedBuilder } = require('discord.js');
const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

module.exports = {
  data: new SlashCommandBuilder()
    .setName('backupdb')
    .setDescription('Genera un backup SQL remoto y te lo envía por DM'),

  async execute(interaction) {
    if (!interaction.member.roles.cache.has("1374174590947033258")) {
      return interaction.reply({
        content: '❌ No tienes permiso para usar este comando.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    const fecha = new Date().toISOString().split('T')[0];
    const remoteFile = `/root/home/backup_${fecha}.sql`;
    const localFile = path.join(process.cwd(), `backup_${fecha}.sql`);

    const dbUser = process.env.DB_USER;
    const dbPass = process.env.DB_PASSWORD;
    const dbName = process.env.DB_NAME;

    function Embed(title, description, color = Colors.Red) {
      return new EmbedBuilder().setColor(color).setTitle(title).setDescription(description);
    }

    const ssh = new Client();

    ssh.on('ready', () => {
      interaction.editReply({ embeds: [Embed('Conectado al SSH', '🛠 Generando backup...')] });

      const dumpCmd = `mysqldump -u${dbUser} -p${dbPass} ${dbName} --result-file=${remoteFile}`;
      ssh.exec(dumpCmd, (err, stream) => {
        if (err) {
          interaction.followUp({ embeds: [Embed('Error mysqldump', '❌ No se pudo ejecutar el comando.')] });
          ssh.end();
          return;
        }

        stream.on('close', (code) => {
          if (code !== 0) {
            interaction.followUp({ embeds: [Embed('Error mysqldump', `❌ Falló con código ${code}.`)] });
            ssh.end();
            return;
          }

          interaction.followUp({ embeds: [Embed('Backup generado', '📥 Descargando archivo...')] });

          ssh.sftp((err, sftp) => {
            if (err) {
              interaction.followUp({ embeds: [Embed('Error SFTP', '❌ No se pudo iniciar la sesión SFTP.')] });
              ssh.end();
              return;
            }

            const writeStream = fs.createWriteStream(localFile);
            const readStream = sftp.createReadStream(remoteFile);

            readStream.on('error', async (err) => {
              console.error('Read error:', err);
              await interaction.followUp({ embeds: [Embed('Error al leer', '❌ No se pudo leer el archivo remoto.')] });
              ssh.end();
            });

            writeStream.on('close', async () => {
              const stats = fs.statSync(localFile);
              if (stats.size === 0) {
                await interaction.followUp({ embeds: [Embed('Archivo vacío', '⚠️ El backup descargado está vacío.')] });
              } else {
                await interaction.followUp({
                  embeds: [Embed('Backup listo', `✅ Backup generado el ${fecha}`, Colors.Green)],
                  files: [new AttachmentBuilder(localFile)]
                });
              }

              // borrar remoto
              sftp.unlink(remoteFile, () => {});
              ssh.end();

              // borrar local después de enviar
              setTimeout(() => {
                if (fs.existsSync(localFile)) fs.unlinkSync(localFile);
              }, 15000);
            });

            readStream.pipe(writeStream);
          });
        });

        stream.stderr.on('data', (data) => {
          console.error('stderr:', data.toString());
        });
      });
    });

    ssh.on('error', (err) => {
      console.error('❌ Error SSH:', err);
      interaction.editReply({ embeds: [Embed('Error SSH', '❌ No se pudo establecer la conexión SSH.')] });
    });

    ssh.connect({
      host: process.env.SSH_HOST,
      port: process.env.SSH_PORT,
      username: process.env.SSH_USER,
      password: process.env.SSH_PASSWORD
    });
  }
};
