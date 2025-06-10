const RolModel = require('../../models/Rol/Rol'); // Asegúrate de tener este modelo

// Obtener todos los roles
const getRoles = async (req, res) => {
  try {
    const roles = await RolModel.obtenerRoles();
    res.status(200).json(roles);
  } catch (error) {
    console.error('Error al obtener roles:', error);
    res.status(500).json({ message: 'Error al obtener roles' });
  }
};

// Actualizar el rol de un usuario
const updateUsuarioRol = async (req, res) => {
  const { userid } = req.params;
  const { rolid } = req.body;

  if (!rolid || isNaN(parseInt(rolid))) {
    return res.status(400).json({ message: 'Debe proporcionar un rol válido.' });
  }

  try {
    const usuarioActualizado = await RolModel.actualizarRol(userid, rolid);
    if (!usuarioActualizado) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    res.status(200).json({
      message: 'Rol actualizado correctamente',
      usuario: usuarioActualizado
    });
  } catch (error) {
    console.error('Error al actualizar rol:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
};

module.exports = {
  getRoles,
  updateUsuarioRol
};