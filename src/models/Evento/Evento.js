const pool = require('../../config/db').pool;

class EventoModel {
  // Crear un nuevo evento
  static async crearEvento({ lutuid, eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin, userId }) {
    const query = `
      INSERT INTO Eventos (lutuid, eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin, userid, eve_estado)
      VALUES ($1, $2, $3, $4, $5, $6, 'activo')
      RETURNING *;
    `;
    try {
      const result = await pool.query(query, [lutuid, eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin, userId]);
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
      ORDER BY eve_fechaInicio ASC;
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
        AND eve_estado = 'activo'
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
  static async editarEvento(eve_id, { eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin }) {
    const query = `
      UPDATE Eventos
      SET eve_nombre = $1, eve_descripcion = $2, eve_fechaInicio = $3, eve_fechaFin = $4
      WHERE eve_id = $5 AND eve_estado = 'activo'
      RETURNING *;
    `;
    try {
      const result = await pool.query(query, [eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin, eve_id]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error al editar el evento: ${error.message}`);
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