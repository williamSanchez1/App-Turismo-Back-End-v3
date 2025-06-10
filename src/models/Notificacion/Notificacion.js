const pool = require('../../config/db').pool;

const Notificacion = {

  create: async (userId, mensaje) => {
    const query = `
      INSERT INTO Notificacion (userId, men_mensaje, fecha_envio, menEstado)
      VALUES ($1, $2, CURRENT_DATE, true) RETURNING *;
    `;
    const values = [userId, mensaje];
    const result = await pool.query(query, values);
    return result.rows[0];
  },
  // Crear notificación
createv3:async (data)=> {
  const query = `
    INSERT INTO Notificacion (userid, men_mensaje, fecha_envio, menEstado)
    VALUES ($1, $2, CURRENT_DATE, FALSE)
    RETURNING *;
  `;
  const values = [data.userid, data.men_mensaje];
  const result = await pool.query(query, values);
  return result.rows[0];
},
  
crearNotificacion:async (userId, mensaje)=> {
  const query = `
    INSERT INTO notificacion (userid, men_mensaje, fecha_envio, menestado)
    VALUES ($1, $2, NOW(), FALSE)
    RETURNING *;
  `;
  const values = [userId, mensaje]; // menEstado inicialmente es false
  try {
    const result = await pool.query(query, values);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error al crear la notificación: ${error.message}`);
  }
},
notificarATodos: async (mensaje) => {
  const query = `
    INSERT INTO notificacion (userid, men_mensaje, fecha_envio, menestado)
    SELECT userid, $1, NOW(), FALSE
    FROM usuario;
  `;
  try {
    await pool.query(query, [mensaje]);
  } catch (error) {
    throw new Error(`Error al notificar a todos los usuarios: ${error.message}`);
  }
},

createv5: async (userid, mensaje) => {
  const query = `
    INSERT INTO Notificacion (userid, men_mensaje, fecha_envio, menEstado)
    VALUES ($1, $2, NOW(), false)
    RETURNING *;
  `;
  const values = [userid, mensaje];
  const result = await pool.query(query, values);
  return result.rows[0];
},





obtenerNotificacionesPorUsuario:async (userid)=> {
  const query = `
    SELECT menid, men_mensaje, fecha_envio, menestado
FROM notificacion
WHERE userid = $1
    ORDER BY fecha_envio DESC;
  `;
  try {
    const result = await pool.query(query, [userid]);
    return result.rows;
  } catch (error) {
    throw new Error(`Error al obtener notificaciones: ${error.message}`);
  }
},
// Marcar una notificación como leída
marcarComoLeida: async (menid) => {
  const query = `
    UPDATE notificacion
    SET menestado = true
    WHERE menid = $1
  `;
  try {
    await pool.query(query, [menid]);
    return { success: true, message: 'Notificación marcada como leída.' };
  } catch (error) {
    throw new Error(`Error al marcar notificación como leída: ${error.message}`);
  }
},
// Eliminar una notificación
eliminarNotificacion: async (menid) => {
  const query = `
    DELETE FROM notificacion
    WHERE menid = $1
  `;
  try {
    await pool.query(query, [menid]);
    return { success: true, message: 'Notificación eliminada correctamente.' };
  } catch (error) {
    throw new Error(`Error al eliminar notificación: ${error.message}`);
  }
}











};



module.exports = Notificacion;