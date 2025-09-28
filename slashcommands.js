const fs = require('fs');
const { REST, Routes } = require("discord.js")
require("dotenv").config();

const commandFolders = ['commands', 'api', 'users', 'admins', 'sapd', 'tools', 'tools/ticket-system'];
const commands = [];

for (const folder of commandFolders) {
    const commandFiles = fs.readdirSync(`./${folder}`).filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        const command = require(`./${folder}/${file}`);
        if (command.data) {
            const dataArray = Array.isArray(command.data) ? command.data : [command.data];
            for (const cmd of dataArray) {
                commands.push(cmd.toJSON());
            }
        }
    }
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('Registrando comandos slash...');
        await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands });
        console.log('Comandos registrados correctamente.');
    } catch (error) {
        console.error('Error al registrar comandos:', error);
    }
})();