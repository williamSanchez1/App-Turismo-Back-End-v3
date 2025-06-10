require('dotenv').config();
const { Pool } = require("pg");


const pool = new Pool({
  host: "localhost",
  user: "postgres",
  password: "postgresTurismo", // Forzar a cadena de texto
  database: "DBTurismo",
  port: 5432,
  ssl: false,
});
const JWT_SECRET = "tu_secreto_jwt";

// Exporta tanto pool como JWT_SECRET
module.exports = { pool, JWT_SECRET };