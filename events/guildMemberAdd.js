const { EmbedBuilder, Colors } = require("discord.js");
require("dotenv").config();

module.exports = {
  name: "guildMemberAdd",
  execute(member) {
    const background =
      "https://cdn.discordapp.com/banners/1374161391128150047/2cf9eda045820cddf511de7df2e91824.png?size=2048";

    const avatar = member.user.displayAvatarURL({
      extension: "png",      // v14: 'extension' (antes 'format')
      forceStatic: true,     // v14: 'forceStatic' (antes 'dynamic': false)
      size: 256
    });

    const params = new URLSearchParams({
      background,                                 // URL completa sin tocar
      text1: member.user.username,                // se codifica automáticamente
      text2: `Bienvenido a ${member.guild.name}`, // idem
      text3: "¡Pásalo bien!",
      avatar                                      // URL del avatar, codificada
    });

    const imageUrl = `https://api.popcat.xyz/welcomecard?${params.toString()}`;

    const embed = new EmbedBuilder()
      .setColor(Colors.Red)
      .setTitle(`Bienvenid@ ${member.user.tag} a RUSHZONE RP`)
      .setDescription(
        `Esperamos tenerte mucho tiempo junto a nosotros, recuerda visitar nuestra [Web](https://rushzonerp.com)\n\n` +
        `**Recuerda verificarte** en <#${process.env.VERIFICATION_CHANNEL}>\n` +
        `Agreganos a favoritos en SA-MP: **sv.rushzonerp.com:7777**`
      )
      .setTimestamp()
      .setImage(imageUrl);

    const channel = member.guild.channels.cache.get(process.env.WELCOME_CHANNEL);
    if (channel) channel.send({ content: `<@${member.id}>`, embeds: [embed] });
  }
};
