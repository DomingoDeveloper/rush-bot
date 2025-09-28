const { getConnection } = require('./db');
const { ROLES } = require('./config');

async function ejecutarSincronizacion(client, guildId) {
  console.log('Iniciando actualización de roles...');
  const inicio = Date.now();

  try {
    const connection = await getConnection();
    const [users] = await connection.execute(
      'SELECT ID, Username, Faccion, Rango, VIP, Admin, EncargadoStaff, PuedeBan, PuedeMetas, Maper, Baneado FROM usuarios'
    );

    const guild = client.guilds.cache.get(guildId);
    if (!guild) {
      console.error('No se pudo encontrar el servidor.');
      return;
    }

    await guild.members.fetch();
    const rolesAsignables = new Set(Object.values(ROLES));
    const rolUsuario = ROLES.usuario;

    for (const user of users) {
      // helper local para pushear al UPDATE solo si cambia
      const updatesSQL = [];
      const pushIfChange = (campo, valorDeseado) => {
        const actual = String(user[campo] ?? '0');
        const deseado = String(valorDeseado);
        if (actual !== deseado) updatesSQL.push(`${campo} = ${deseado}`);
      };

      try {
        const nickname = user.Username.replace('_', ' ');
        const member = guild.members.cache.find(m => m.nickname === nickname);
        if (!member) continue;

        const rolesActuales = member.roles.cache;

        const adminLevel = parseInt(user.Admin || '0', 10);
        const faccion = String(user.Faccion || '0');
        const rango = String(user.Rango || '0');
        const vip = String(user.VIP || '0');

        // Si está baneado, remover roles asignables excepto usuario y resetear campos SOLO si hace falta
        if (String(user.Baneado) === '1') {
          for (const rol of rolesActuales.values()) {
            if (rol.id !== rolUsuario && rolesAsignables.has(rol.id) && guild.roles.cache.has(rol.id)) {
              await member.roles.remove(rol.id).catch(err =>
                console.error(`No se pudo remover rol ${rol.id} de ${user.Username}:`, err)
              );
            }
          }

          const camposReset = ['Faccion', 'Rango', 'VIP', 'Admin', 'EncargadoStaff', 'PuedeBan', 'PuedeMetas', 'Maper'];
          for (const campo of camposReset) pushIfChange(campo, 0);

          if (updatesSQL.length > 0) {
            await connection.execute(`UPDATE usuarios SET ${updatesSQL.join(', ')} WHERE ID = ?`, [user.ID]);
            console.log(`Usuario ${user.Username} baneado. Roles eliminados y campos reseteados: ${updatesSQL.join(', ')}`);
          } else {
            console.log(`Usuario ${user.Username} baneado. Sin cambios en DB necesarios.`);
          }
          continue;
        }

        // Manejo de facción y rango (solo roles)
        if (faccion === '1') {
          if (!rolesActuales.has(ROLES.faccion_1)) await member.roles.add(ROLES.faccion_1);
          if (rango === '8' && !rolesActuales.has(ROLES.rango_8)) {
            await member.roles.add(ROLES.rango_8);
          } else if (rango !== '8' && rolesActuales.has(ROLES.rango_8)) {
            await member.roles.remove(ROLES.rango_8);
          }
        } else {
          if (rolesActuales.has(ROLES.faccion_1)) await member.roles.remove(ROLES.faccion_1);
          if (rolesActuales.has(ROLES.rango_8)) await member.roles.remove(ROLES.rango_8);
        }

        // VIP (solo roles)
        if (vip === '3' && !rolesActuales.has(ROLES.vip_3)) {
          await member.roles.add(ROLES.vip_3);
        } else if (vip !== '3' && rolesActuales.has(ROLES.vip_3)) {
          await member.roles.remove(ROLES.vip_3);
        }

        // Encargado Staff (sincroniza rol y campo EncargadoStaff)
        const esEncargado = adminLevel === 7 || adminLevel === 8;
        const tieneEncargado = rolesActuales.has(ROLES.encargado_staff);
        if (esEncargado && !tieneEncargado) {
          await member.roles.add(ROLES.encargado_staff);
          pushIfChange('EncargadoStaff', 1);
        } else if (!esEncargado && tieneEncargado) {
          await member.roles.remove(ROLES.encargado_staff);
          pushIfChange('EncargadoStaff', 0);
        } else {
          // si el rol está en el estado correcto, igual reflejamos el valor esperado en DB solo si difiere
          pushIfChange('EncargadoStaff', esEncargado ? 1 : 0);
        }

        // Permisos solo para adminLevel >= 3 (sincroniza roles y campos PuedeBan/PuedeMetas/Maper)
        const permisos = [
          { campo: 'PuedeBan', rol: ROLES.puede_ban },
          { campo: 'PuedeMetas', rol: ROLES.puede_metas },
          { campo: 'Maper', rol: ROLES.maper }
        ];

        if (adminLevel >= 3) {
          for (const { campo, rol } of permisos) {
            const tienePermisoDB = String(user[campo] || '0') === '1';
            const tieneRol = rolesActuales.has(rol);

            if (tienePermisoDB && !tieneRol) {
              await member.roles.add(rol);
            } else if (!tienePermisoDB && tieneRol) {
              await member.roles.remove(rol);
            }

            // reflejar DB solo si difiere de lo que debe ser (ya es la verdad desde la propia DB)
            pushIfChange(campo, tienePermisoDB ? 1 : 0);
          }
        } else {
          // Para adminLevel < 3, remover todos los permisos si los tiene y poner 0 solo si cambia
          for (const { campo, rol } of permisos) {
            if (rolesActuales.has(rol)) await member.roles.remove(rol);
            pushIfChange(campo, 0);
          }
        }

        // Roles admin 1-8 (menos 6) — solo roles
        for (let i = 1; i <= 8; i++) {
          if (i === 6) continue;
          const rolAdmin = ROLES[`admin_${i}`];
          if (!rolAdmin) continue;

          const tieneRol = rolesActuales.has(rolAdmin);
          const debeTener = i === adminLevel;

          if (debeTener && !tieneRol) {
            await member.roles.add(rolAdmin);
          } else if (!debeTener && tieneRol) {
            await member.roles.remove(rolAdmin);
          }
        }

        // Rol por defecto para cualquier admin >= 1
        if (adminLevel >= 1) {
          if (!rolesActuales.has(ROLES.admin_default)) {
            await member.roles.add(ROLES.admin_default);
          }
        } else {
          if (rolesActuales.has(ROLES.admin_default)) {
            await member.roles.remove(ROLES.admin_default);
          }
        }

        // Rol admin_6 especial para niveles 6,7,8 — solo rol
        if ([6, 7, 8].includes(adminLevel) && !rolesActuales.has(ROLES.admin_6)) {
          await member.roles.add(ROLES.admin_6);
        } else if (!([6, 7, 8].includes(adminLevel)) && rolesActuales.has(ROLES.admin_6)) {
          await member.roles.remove(ROLES.admin_6);
        }

        // Ejecutar actualización en base de datos solo si hay cambios reales
        if (updatesSQL.length > 0) {
          await connection.execute(`UPDATE usuarios SET ${updatesSQL.join(', ')} WHERE ID = ?`, [user.ID]);
          console.log(`Campos actualizados para ${user.Username}: ${updatesSQL.join(', ')}`);
        }

      } catch (err) {
        console.error(`Error procesando a ${user.Username}:`, err);
      }
    }

    console.log(`Sincronización completa en ${((Date.now() - inicio) / 1000).toFixed(2)} segundos.`);
  } catch (error) {
    console.error('Error global en la sincronización:', error);
  }
}

function iniciarTemporizador(client, guildId) {
  // 💡 Mantengo tu intervalo exacto
  setInterval(() => ejecutarSincronizacion(client, guildId), 25000);
}

module.exports = { iniciarTemporizador };
