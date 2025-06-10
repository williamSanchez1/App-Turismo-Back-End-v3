const pool = require('../../config/db').pool;

class Reporte {
    // Promedio de calificaciones por lugar turístico
    static async obtenerPromedioCalificaciones() {
      const query = `
        SELECT 
          l.lutuid,
          l.lututitulo,
          COALESCE(AVG(c.caliPuntaje), 0) AS promedio_calificaciones,
          COUNT(c.calid) AS total_calificaciones
        FROM LugarTuristico l
        LEFT JOIN Calificacion c ON l.lutuid = c.lutuid AND c.cali_estado = TRUE
        WHERE l.lutu_estado = TRUE
        GROUP BY l.lutuid, l.lututitulo
        ORDER BY promedio_calificaciones DESC;
      `;
      const result = await pool.query(query);
      return result.rows;
    }
  
    // Lugares turísticos más populares (por visitas)
    static async obtenerLugaresPopularesPorVisitas() {
      const query = `
        SELECT 
          lutuid,
          lututitulo,
          visitas
        FROM LugarTuristico
        WHERE lutu_estado = TRUE
        ORDER BY visitas DESC
        LIMIT 10; -- Mostrar los 10 más populares
      `;
      const result = await pool.query(query);
      return result.rows;
    }
  
    // Lugares turísticos más populares (por comentarios)
    static async obtenerLugaresPopularesPorComentarios() {
      const query = `
        SELECT 
          l.lutuid,
          l.lututitulo,
          COUNT(c.caliId) AS total_comentarios
        FROM LugarTuristico l
        LEFT JOIN Calificacion c ON l.lutuid = c.lutuid AND c.cali_estado = TRUE
        WHERE l.lutu_estado = TRUE
        GROUP BY l.lutuid, l.lututitulo
        ORDER BY total_comentarios DESC
        LIMIT 10; -- Mostrar los 10 más populares
      `;
      const result = await pool.query(query);
      return result.rows;
    }
  
    // Reporte de calificaciones filtradas por rango de fechas
    static async obtenerCalificacionesPorFechas(fechaInicio, fechaFin) {
      const query = `
        SELECT 
          c.caliId,
          c.userId,
          c.lutuid,
          l.lututitulo,
          c.caliPuntaje,
          c.caliComentario,
          c.califecha
        FROM Calificacion c
        INNER JOIN LugarTuristico l ON c.lutuid = l.lutuid
        WHERE c.califecha BETWEEN $1 AND $2 AND c.cali_estado = TRUE
        ORDER BY c.califecha DESC;
      `;
      const result = await pool.query(query, [fechaInicio, fechaFin]);
      return result.rows;
    }
  }
  
  module.exports = Reporte;