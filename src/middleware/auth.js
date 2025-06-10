const jwt = require('jsonwebtoken');
const { pool,JWT_SECRET } = require('../config/db'); // Importa JWT_SECRET
require('dotenv').config();

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Extrae el token del encabezado

  if (!token) {
    return res.status(401).json({ message: 'Acceso denegado. Token no proporcionado.' });
  }

  try {
    // Verificar el token JWT usando el JWT_SECRET
    const decoded = jwt.verify(token, JWT_SECRET);

    // Verificar que el token coincida con el almacenado en la base de datos
    const result = await pool.query('SELECT * FROM Usuario WHERE userid = $1 AND token = $2', [
      decoded.userid,
      token,
    ]);

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Token inválido o sesión cerrada.' });
    }

    req.user = result.rows[0]; // Adjunta los datos del usuario a la solicitud
    next();
  } catch (error) {
    console.error('Error al verificar token:', error);
    res.status(403).json({ message: 'Token inválido o expirado.' });
  }
};






const verifyRecoveryToken = (req, res, next) => {
  const token = req.headers['authorization'] || req.query.token; // Puede venir en headers o query
  if (!token) return res.status(403).json({ message: 'Token de recuperación requerido' });

  const tokenValue = token.split(' ')[1] || token; // Extraer solo el token (sin "Bearer" si viene en headers)

  jwt.verify(tokenValue, JWT_SECRET, { ignoreExpiration: false }, (err, decoded) => {
    if (err) return res.status(401).json({ message: 'Token de recuperación inválido o expirado' });
    req.user = decoded; // Guarda userId en req.user
    next();
  });

};
const isAdmin = (req, res, next) => {
  if (req.user.rolid !== 2) { // Asume que 2 representa "Administrador"
    return res.status(403).json({ message: 'Acceso denegado: Solo administradores' });
  }
  next();
};

const isClient = (req, res, next) => {
  if (req.user.rolid !== 1) { // Asume que 1 representa "Cliente"
    return res.status(403).json({ message: 'Acceso denegado: Solo clientes' });
  }
  next();
};



module.exports = { verifyToken, verifyRecoveryToken ,isAdmin, isClient}; // Exporta ambos