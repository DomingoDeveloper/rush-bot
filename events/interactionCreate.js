const fs = require('fs');
const path = require('path');

const STAFF_ROLE_ID = process.env.STAFF_ROLE_ID;

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // Procesa solo los tipos que interesan
    if (
      !interaction.isChatInputCommand() &&
      !interaction.isButton() &&
      !interaction.isModalSubmit()
    ) {
      return;
    }

    try {
      // ────────────────────────────────
      // Slash commands
      // ────────────────────────────────
      if (interaction.isChatInputCommand()) {
        const { commandName } = interaction;
        let commandPath = null;

        const commandFolders = [
          'commands',
          'api',
          'users',
          'admins',
          'sapd',
          'tools',
          'tools/ticket-system',
        ];

        for (const folder of commandFolders) {
          const fullPath = path.join(__dirname, '..', folder, `${commandName}.js`);
          if (fs.existsSync(fullPath)) {
            commandPath = fullPath;
            break;
          }
        }

        if (!commandPath) {
          return interaction.reply({
            content: 'Comando no encontrado.',
            flags: 1 << 6, // 👈 equivale a ephemeral: true
          });
        }

        const command = require(commandPath);
        if (typeof command?.execute === 'function') {
          await command.execute(interaction, client);
        } else {
          await interaction.reply({
            content: 'Comando mal configurado.',
            flags: 1 << 6,
          });
        }

      // ────────────────────────────────
      // Botones
      // ────────────────────────────────
      } else if (interaction.isButton()) {
        const ticketManager = require('../tools/ticket-system/manager');

        switch (interaction.customId) {
          case 'ticket_general':
            await ticketManager.createTicket(interaction, 'Soporte');
            break;
          case 'ticket_bug':
            await ticketManager.createTicket(interaction, 'Error/Bug');
            break;
          case 'ticket_legal':
            await ticketManager.createTicket(interaction, 'Consulta');
            break;
          case 'ticket_admin':
            await ticketManager.createTicket(interaction, 'Administración');
            break;
          case 'close_ticket':
            await ticketManager.closeTicket(interaction);
            break;
          case 'delete_ticket':
            if (!STAFF_ROLE_ID || !interaction.member.roles.cache.has(STAFF_ROLE_ID)) {
              return interaction.reply({
                content: 'Solo el equipo de soporte puede eliminar tickets.',
                flags: 1 << 6,
              });
            }
            await ticketManager.deleteTicket(interaction);
            break;
          case 'transcribe_ticket':
            await ticketManager.transcribeTicket(interaction);
            break;
          case 'verificar_button': {
            const buttonHandler = require('../utils/verificar');
            if (typeof buttonHandler.execute === 'function') {
              await buttonHandler.execute(interaction, client);
            } else {
              await interaction.reply({
                content: 'Handler de verificación inválido.',
                flags: 1 << 6,
              });
            }
            break;
          }
          default:
            await interaction.reply({
              content: 'Acción no reconocida.',
              flags: 1 << 6,
            });
        }

      // ────────────────────────────────
      // Modales
      // ────────────────────────────────
      } else if (interaction.isModalSubmit()) {
        const modalHandler = require('../utils/verificar');
        if (typeof modalHandler.handleModalSubmit === 'function') {
          await modalHandler.handleModalSubmit(interaction, client);
        } else {
          await interaction.reply({
            content: 'Handler de modal inválido.',
            flags: 1 << 6,
          });
        }
      }
    } catch (err) {
      console.error(`Error en interacción ${interaction.commandName || interaction.customId}:`, err);
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({
          content: 'Hubo un error al procesar la acción.',
          flags: 1 << 6,
        });
      } else {
        await interaction.reply({
          content: 'Ocurrió un error inesperado.',
          flags: 1 << 6,
        });
      }
    }
  },
};
