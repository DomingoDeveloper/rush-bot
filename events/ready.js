require('dotenv').config();

module.exports = {
    name: "ready",
    once: true,
    execute(client) {
        const GUILD_ID = process.env.GUILD_ID;
        
        console.log(`Bot conectado como ${client.user.tag}`);

        const { iniciarTemporizador } = require('../utils/roles');
        const { verificarActividadStaff } = require('../admins/actividad-staff');
        const { verificarActividadSAPD } = require('../sapd/actividad-sapd');

        iniciarTemporizador(client, GUILD_ID);
        setInterval(() => verificarActividadStaff(client), 3000);
        setInterval(() => verificarActividadSAPD(client), 3000);
    }
}