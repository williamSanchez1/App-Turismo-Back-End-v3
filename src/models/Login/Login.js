// Modelo: Usuario
const { JWT_SECRET ,pool} = require('../../config/db'); // 
const LoginModel = {
  // Invalidar el token del usuario




  cerrarSesion: async (userid) => {
    try {
      // Eliminar el token del usuario
      const result = await pool.query(
        'UPDATE Usuario SET token = NULL WHERE userid = $1 RETURNING *',
        [userid]
      );

      if (result.rows.length === 0) {
        throw new Error('Usuario no encontrado');
      }

      return { message: 'Sesión cerrada correctamente', usuario: result.rows[0] };
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      throw error;
    }
  },









};

module.exports = LoginModel;