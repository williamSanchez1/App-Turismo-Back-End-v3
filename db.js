require('dotenv').config();
const { Pool } = require("pg");


const pool = new Pool({
  host: "localhost",
  user: "postgres",
  password: "turismo123", // Forzar a cadena de texto
  database: "BDTurismo",
  port: 5433,
  ssl: false,
});
const JWT_SECRET = "tu_secreto_jwt";

// Exporta tanto pool como JWT_SECRET
module.exports = { pool, JWT_SECRET };