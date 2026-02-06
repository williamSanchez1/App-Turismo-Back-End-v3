const pool = require('../../config/db').pool;
class EnlaceLugar {
  // Crear un nuevo enlace
  static async create({ lutuid, enlace_url, enlace_tipo }) {
    const query = `
      INSERT INTO enlace_lugar (lutuid, enlace_url, enlace_tipo)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;
    const result = await pool.query(query, [lutuid, enlace_url, enlace_tipo]);
    return result.rows[0];
  }

  // Obtener enlaces activos de un lugar (público)
  static async findByLugarId(lutuid) {
    const query = `
      SELECT enlace_id, enlace_url, enlace_tipo, enlace_estado, fecha_creacion
      FROM enlace_lugar
      WHERE lutuid = $1 AND enlace_estado = true
      ORDER BY fecha_creacion DESC;
    `;
    const result = await pool.query(query, [lutuid]);
    return result.rows;
  }

  // Obtener enlaces (incluyendo inactivos) para el dueño o admin
  static async findAllByLugarId(lutuid) {
    const query = `
      SELECT enlace_id, lutuid, enlace_url, enlace_tipo, enlace_estado, fecha_creacion
      FROM enlace_lugar
      WHERE lutuid = $1
      ORDER BY fecha_creacion DESC;
    `;
    const result = await pool.query(query, [lutuid]);
    return result.rows;
  }

  // Actualizar enlace (solo dueño)
  static async update(enlace_id, { enlace_url, enlace_tipo, enlace_estado }) {
    const fields = [];
    const values = [];
    let index = 1;

    if (enlace_url !== undefined) {
      fields.push(`enlace_url = $${index++}`);
      values.push(enlace_url);
    }
    if (enlace_tipo !== undefined) {
      fields.push(`enlace_tipo = $${index++}`);
      values.push(enlace_tipo);
    }
    if (enlace_estado !== undefined) {
      fields.push(`enlace_estado = $${index++}`);
      values.push(enlace_estado);
    }

    if (fields.length === 0) return null;

    values.push(enlace_id);
    const query = `
      UPDATE enlace_lugar
      SET ${fields.join(', ')}, fecha_creacion = CURRENT_TIMESTAMP
      WHERE enlace_id = $${index}
      RETURNING *;
    `;
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Eliminar lógico (desactivar) o físico (opcional)
  static async delete(enlace_id) {
    const query = `
      DELETE FROM enlace_lugar
      WHERE enlace_id = $1
      RETURNING enlace_id;
    `;
    const result = await pool.query(query, [enlace_id]);
    return result.rows[0];
  }

  // Verificar que el usuario sea dueño del lugar
  static async isOwnerOfLugar(lutuid, userid) {
    const query = `
      SELECT 1
      FROM lugarturistico
      WHERE lutuid = $1 AND userid = $2;
    `;
    const result = await pool.query(query, [lutuid, userid]);
    return result.rows.length > 0;
  }
}

module.exports = EnlaceLugar;