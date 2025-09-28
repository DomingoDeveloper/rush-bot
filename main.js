require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path')

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

const TOKEN = process.env.DISCORD_TOKEN;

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


client.events = new Collection();

// Cargar eventos
const eventsPath = path.join(__dirname, "events");
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith(".js"));

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file);
  const event = require(filePath);

  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
}

require('./slashcommands');

client.login(TOKEN).catch((err) => {
    console.error('Error al iniciar sesión en Discord:', err.message);
    process.exit(1);
});