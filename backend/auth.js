const jwt = require('jsonwebtoken');
const db = require('./database');

const JWT_SECRET = 'tu_clave_secreta_jwt'; // En producción, usa variable de entorno

// Middleware para verificar el token JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token de acceso requerido' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido' });
    }
    req.user = user;
    next();
  });
};

// Función para generar token
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email }, 
    JWT_SECRET, 
    { expiresIn: '24h' }
  );
};

module.exports = { authenticateToken, generateToken };