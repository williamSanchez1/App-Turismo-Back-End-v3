const pool = require('../../config/db').pool;

const Rol = {
  findById: async (rolId) => {
    const query = `SELECT * FROM Rol WHERE rolId = $1 AND rolEstado = true;`;
    const result = await pool.query(query, [rolId]);
    return result.rows[0];
  },
  obtenerRoles :async () => {
    const query = 'SELECT * FROM Rol;';
    const result = await pool.query(query);
    return result.rows;
  },
  actualizarRol: async (userid, rolid) => {
    const query = 'UPDATE Usuario SET rolid = $1 WHERE userid = $2 RETURNING *;';
    const values = [rolid, userid];
    const result = await pool.query(query, values);
    return result.rows[0]; // Devuelve el usuario actualizado
  }

};



module.exports = Rol;