const dotenv = require('dotenv');
dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
};

const ROLES = {
    faccion_1: '1374574408403779664',
    rango_8: '1374573741803311125',
    vip_3: '1374574745315446856',

    admin_default: '1413316875818893333',
    admin_1: '1374572002160939139',
    admin_2: '1374571796640170015',
    admin_3: '1374571654419841134',
    admin_4: '1393242533471060148',
    admin_5: '1374571307424813056',
    admin_6: '1374570710042935416',
    admin_7: '1374570268147585155',
    admin_8: '1374174590947033258',

    encargado_staff: '1374569338027245699',
    maper: '1374578123621797928',
    puede_ban: '1374805150916415598',
    puede_metas: '1374574961552789596'
};

module.exports = {
    dbConfig,
    ROLES
};
