const { createWhirlpool } = require('hash-wasm');

/**
 * Genera un hash Whirlpool usando la biblioteca hash-wasm.
 * @param {string} input - Cadena de texto que se desea hashear.
 * @returns {Promise<string>} - Hash Whirlpool en formato hexadecimal.
 */
async function generateWhirlpoolHash(input) {
    const whirlpool = await createWhirlpool();
    const hash = whirlpool.init().update(input).digest('hex');
    return hash;
}

/**
 * Verifica si una contraseña coincide con su hash almacenado.
 * @param {string} password - Contraseña ingresada por el usuario.
 * @param {string} hash - Hash almacenado en la base de datos para comparación.
 * @returns {Promise<boolean>} - Devuelve true si la contraseña coincide con el hash, de lo contrario false.
 */
async function verifyPassword(password, hash) {
    const whirlpoolHash = await generateWhirlpoolHash(password);
    return whirlpoolHash.toLowerCase() === hash.toLowerCase();
}

module.exports = {
    generateWhirlpoolHash,
    verifyPassword
};
