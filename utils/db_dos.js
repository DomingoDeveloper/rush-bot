const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST_2,
    user: process.env.DB_USER_2,
    password: process.env.DB_PASSWORD_2,
    database: process.env.DB_NAME_2,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

async function getConnection() {
    return pool;
}

module.exports = { getConnection, dbConfig };