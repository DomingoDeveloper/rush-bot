const { SlashCommandBuilder, EmbedBuilder, Colors } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('sendmessageverificated')
        .setDescription('Utiliza este comando para enviar un mensaje a los miembros verificados.')
        .addStringOption(option =>
            option.setName('titulo')
                .setDescription('El titulo que deseas enviar a los miembros verificados.')
        )
        .addStringOption(option =>
            option.setName('mensaje')
                .setDescription('El mensaje que deseas enviar a los miembros verificados.')
        ),

    async execute(interaction) {
        try {
            let titulo = interaction.options.getString('titulo');
            let mensaje = interaction.options.getString('mensaje');

            if(!interaction.member.roles.cache.has('1400960275078975568')){
                return interaction.reply({ content: 'No tienes permisos para usar este comando.', flags: 1 << 6 });
            }

            if(!titulo){
                titulo = 'ANUNCIO DE RUSHZONE ROLEPLAY';
            }

            if(!mensaje){
                mensaje = '¡Hola! Este es un mensaje importante para todos los miembros verificados. Por favor, revisa los anuncios y mantente al tanto de las novedades en nuestro servidor. ¡Gracias por ser parte de nuestra comunidad!';
            }

            // Filtrar miembros con el rol de verificado (ID: 1374174470113333269)
            const miembros = interaction.guild.members.cache.filter(member => member.roles.cache.has('1374174470113333269') && !member.user.bot);
        
            const embed = new EmbedBuilder()
                .setColor(Colors.Red)
                .setTitle(`${titulo}`)
                .setDescription(`${mensaje}`)
                .setFooter({ text: 'Gracias por su atención.', iconURL: interaction.client.user.displayAvatarURL() })
                .setTimestamp();
                
            await Promise.all(miembros.map(member => member.send({ embeds: [embed] }).then(() => {
                interaction.channel.send(`Mensaje enviado a ${member.user.tag}`).then((msg) => {
                    setTimeout(() => {
                        msg.delete();
                    }, 10000);
                })
            }).catch(error => {
                interaction.channel.send(`No se pudo enviar el Mensaje a ${member.user.tag}`).then((msg) => {
                    setTimeout(() => {
                        msg.delete();
                    }, 10000);
                })
            })
        ));
            await interaction.editReply({ content: 'Mensaje enviado a todos los miembros verificados.', flags: 1 << 6 });

        } catch (error) {
            console.error('Error en /sendmessageverificated:', error);
            const msg = `Fallo interno: ${error.message}`;
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: msg, flags: 1 << 6 });
            } else {
                await interaction.followUp({ content: msg, flags: 1 << 6 });
            }
        }
    }
};
