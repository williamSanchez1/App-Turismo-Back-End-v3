const pool = require('../../config/db').pool;
class CalificacionADMIN {

static async asignarCalificacion (lutuid, calificacion, adminId) {
  const query = `
    INSERT INTO calificacion_admin (lutuid, ca_calificacion, ca_asignada_por)
    VALUES ($1, $2, $3)
    ON CONFLICT (lutuid) 
    DO UPDATE SET 
      ca_calificacion = EXCLUDED.ca_calificacion,
      ca_asignada_por = EXCLUDED.ca_asignada_por,
      ca_fecha_asignacion = CURRENT_TIMESTAMP
    RETURNING *;
  `;
  const result = await pool.query(query, [lutuid, calificacion, adminId]);
  return result.rows[0];
}
static async obtenerCalificacionPorLugar (lutuid)  {
  const query = `
    SELECT ca_calificacion, ca_fecha_asignacion
    FROM calificacion_admin
    WHERE lutuid = $1;
   `;
  const result = await pool.query(query, [lutuid]);
  return result.rows[0] || null;
}
static async eliminarCalificacion(lutuid, adminId) {
  // Opción 1: Eliminar el registro completamente
  const query = `
    DELETE FROM calificacion_admin 
    WHERE lutuid = $1 
    RETURNING *;
  `;
  const result = await pool.query(query, [lutuid]);

  // Si necesitas auditar quién la eliminó, podrías hacer un UPDATE a NULL en vez de DELETE,
  // pero dado que no se usa más, DELETE es más limpio.

  return result.rows[0] || null;
}
}


module.exports = CalificacionADMIN;

