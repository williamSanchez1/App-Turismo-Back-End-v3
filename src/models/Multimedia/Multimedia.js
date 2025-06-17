const pool = require('../../config/db').pool;

class Multimedia {
  // Obtener todas las multimedia de un lugar turístico
  static async obtenerMultimediaPorLugar(lutuid, tipo = null) {
    try {
      let query = `
        SELECT * FROM Multimedia
        WHERE lutuid = $1 AND mul_estado = true 
      `;
      const queryParams = [lutuid];

      if (tipo) {
        query += ` AND mul_tipo = $2`;
        queryParams.push(tipo);
      }

      const result = await pool.query(query, queryParams);
      return result.rows;
    } catch (error) {
      throw new Error(`Error al obtener multimedia: ${error.message}`);
    }
  }

  // Crear nueva multimedia
  static async create(data) {
    const query = `
      INSERT INTO Multimedia 
        (lutuid, mul_tipo, mul_url, mul_estado, estado_revision, mul_razon_rechazo)
      VALUES 
        ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;
    const values = [
      data.lutuid,
      data.mul_tipo,
      data.mul_url,
      data.mul_estado ?? false,
      data.estado_revision ?? 'pendiente',
      data.mul_razon_rechazo ?? null
    ];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Actualizar estado por admin
  static async updateEstado(mul_id, estado_revision, motivoRechazo ) {
    const query = `
      UPDATE Multimedia
      SET 
        estado_revision = $1,
        mul_estado = $2,
        mul_razon_rechazo = $3
      WHERE mul_id = $4
      RETURNING *;
    `;
    const values = [
      estado_revision,
      estado_revision === 'aceptado',
      motivoRechazo,
      mul_id
    ];

    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error al actualizar estado de multimedia: ${error.message}`);
    }
  }
   static async updateEstadoRechazado(mul_id, estado_revision, motivoRechazo ) {
    const query = `
      UPDATE Multimedia
      SET 
        estado_revision = $1,
        mul_estado = $2,
        mul_razon_rechazo = $3
      WHERE mul_id = $4
      RETURNING *;
    `;
    const values = [
      estado_revision,
      estado_revision === 'rechazado',
      motivoRechazo,
      mul_id
    ];

    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error al actualizar estado de multimedia: ${error.message}`);
    }
  }
  // Oztener todas las multimedias pendientes + nombre del lugar
  static async getPendientes() {
    const query = `
      SELECT 
        m.*,
        lt.lututitulo AS lugar_nombre
      FROM Multimedia m
      JOIN LugarTuristico lt ON m.lutuid = lt.lutuid
      WHERE m.estado_revision = $1
      ORDER BY m.fecha_creacion DESC; -- Ordena por fecha de creación, de más reciente a más antiguo
    `;
    const result = await pool.query(query, ['pendiente']);
    return result.rows;
  }

  // Agregar multimedia a un lugar turístico
  static async agregarMultimedia(multimediaData) {
    const { lutuid, multimediaList } = multimediaData;

    const query = `
      INSERT INTO Multimedia (lutuid, mul_tipo, mul_url, mul_estado)
      VALUES ($1, $2, $3, true)
      RETURNING *
    `;

    try {
      const results = [];
      for (const media of multimediaList) {
        const result = await pool.query(query, [
          lutuid,
          media.mul_tipo,
          media.mul_url,
        ]);
        results.push(result.rows[0]);
      }
      return results;
    } catch (error) {
      throw new Error(`Error al agregar multimedia: ${error.message}`);
    }
  }

  // Editar una multimedia específica
  static async editarMultimedia(mul_id, multimediaData) {
    const { mul_tipo, mul_url } = multimediaData;

    const query = `
      UPDATE Multimedia
      SET
        mul_tipo = $1,
        mul_url = $2
      WHERE mul_id = $3
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [mul_tipo, mul_url, mul_id]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error al editar multimedia: ${error.message}`);
    }
  }

  // Eliminar una multimedia (desactivar)
  static async eliminarMultimedia(mul_id) {
    const query = `
      UPDATE Multimedia
      SET mul_estado = false
      WHERE mul_id = $1
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [mul_id]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error al eliminar multimedia: ${error.message}`);
    }
  }

  // Buscar por lutuid
  static async findByLutuid(lutuid) {
    const query = `SELECT * FROM Multimedia WHERE lutuid = $1 AND mul_estado = true;`;
    const result = await pool.query(query, [lutuid]);
    return result.rows;
  }
}

module.exports = Multimedia;