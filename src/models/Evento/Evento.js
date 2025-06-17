const pool = require('../../config/db').pool;

class EventoModel {
  // Crear un nuevo evento
  static async SolicitarcrearEvento({ lutuid, eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin,eve_hora_inicio,eve_hora_fin, userId }) {
    const query = `
      INSERT INTO Eventos (
        lutuid, 
        eve_nombre, 
        eve_descripcion, 
        eve_fechaInicio, 
        eve_fechaFin, 
        eve_hora_inicio,
        eve_hora_fin,
        userid, 
        eve_estado
      ) VALUES ($1, $2, $3, $4, $5, $6,$7,$8, 'pendiente') RETURNING *;
    `;
    try {
      const result = await pool.query(query, [lutuid, eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin,eve_hora_inicio,eve_hora_fin, userId]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error al crear el evento: ${error.message}`);
    }
  }

  // Obtener todos los eventos de un lugar turístico
  static async obtenerEventosPorPropietario(userid) {
    const query = `
      SELECT 
        Eventos.*, 
        lt.lututitulo 
      FROM 
        Eventos 
      INNER JOIN 
        LugarTuristico lt
      ON 
        Eventos.lutuid = lt.lutuid 
      WHERE 
        lt.userid = $1
      ORDER BY eve_fechaInicio ASC;
    `;
    try {
      const result = await pool.query(query, [userid]);
      return result.rows;
    } catch (error) {
      throw new Error(`Error al obtener eventos del propietario: ${error.message}`);
    }
  }
  static async obtenerTodosLosEventos() {
    const query = `
      SELECT 
        Eventos.*, 
        lt.lututitulo 
      FROM 
        Eventos 
      INNER JOIN 
        LugarTuristico lt
      ON 
        Eventos.lutuid = lt.lutuid
        WHERE eve_estado IN ('activo','cancelado','finalizado')
      ORDER BY eve_fechaInicio DESC;
    `;
    try {
      const result = await pool.query(query);
      return result.rows;
    } catch (error) {
      throw new Error(`Error al obtener todos los eventos: ${error.message}`);
    }
  }
  static async obtenerTodosLosEventosPendientes() {
    const query = `
      SELECT 
        Eventos.*, 
        lt.lututitulo 
      FROM 
        Eventos 
      INNER JOIN 
        LugarTuristico lt
      ON 
        Eventos.lutuid = lt.lutuid
        WHERE eve_estado IN ('pendiente')
      ORDER BY eve_fechaInicio DESC;
    `;
    try {
      const result = await pool.query(query);
      return result.rows;
    } catch (error) {
      throw new Error(`Error al obtener todos los eventos: ${error.message}`);
    }
  }


  // Verificar superposición de fechas
  static async verificarSuperposicionFechas(lutuid, eve_fechaInicio, eve_fechaFin) {
    const query = `
      SELECT * FROM Eventos
      WHERE lutuid = $1
       AND eve_estado IN ('activo', 'pendiente')
        AND (
          (eve_fechaInicio <= $2 AND eve_fechaFin >= $2) OR
          (eve_fechaInicio <= $3 AND eve_fechaFin >= $3) OR
          (eve_fechaInicio >= $2 AND eve_fechaFin <= $3)
        );
    `;
    try {
      const result = await pool.query(query, [lutuid, eve_fechaInicio, eve_fechaFin]);
      return result.rows.length > 0;
    } catch (error) {
      throw new Error(`Error al verificar superposición de fechas: ${error.message}`);
    }
  }

  // Editar un evento existente
static async editarEvento(eve_id, {
  eve_nombre,
  eve_descripcion,
  eve_fechaInicio,
  eve_fechaFin,
  eve_hora_inicio,
  eve_hora_fin,
  lutuid // ✅ Recibimos el lugar turístico
}) {
  const query = `
    UPDATE Eventos
    SET
      eve_nombre = $1,
      eve_descripcion = $2,
      eve_fechaInicio = $3,
      eve_fechaFin = $4,
      eve_hora_inicio = $5,
      eve_hora_fin = $6,
      lutuid = $7,
      eve_estado = 'pendiente'
    WHERE eve_id = $8
    RETURNING *;
  `;

  try {
    const result = await pool.query(query, [
      eve_nombre,
      eve_descripcion,
      eve_fechaInicio,
      eve_fechaFin,
      eve_hora_inicio,
      eve_hora_fin,
      lutuid,
      eve_id
    ]);

    if (result.rows.length === 0) {
      throw new Error('No se pudo actualizar el evento.');
    }

    return result.rows[0];
  } catch (error) {
    throw new Error(`Error al editar evento: ${error.message}`);
  }
}
  static async aprobarEvento(eve_id) {
    const query = `
      UPDATE Eventos SET eve_estado = 'activo' WHERE eve_id = $1 RETURNING *;
    `;
    try {
      const result = await pool.query(query, [eve_id]);
      return result;
    } catch (error) {
      throw new Error(`Error al aprobar evento: ${error.message}`);
    }
  }
  static async rechazarEvento(eve_id, motivo) {
    const query = `
      UPDATE Eventos 
      SET eve_estado = 'rechazado' 
      WHERE eve_id = $1 
      RETURNING *;
    `;
    try {
      const result = await pool.query(query, [eve_id]);
      return result;
    } catch (error) {
      throw new Error(`Error al rechazar evento: ${error.message}`);
    }
  }
  
  // Eliminar un evento (lógico)
  static async eliminarEvento(eve_id) {
    const query = `
      UPDATE Eventos
      SET eve_estado = 'inactivo'
      WHERE eve_id = $1
      RETURNING *;
    `;
    try {
      const result = await pool.query(query, [eve_id]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error al eliminar el evento: ${error.message}`);
    }
  }
}

module.exports = EventoModel;