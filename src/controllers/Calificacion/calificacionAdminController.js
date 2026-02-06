const CalificacionModel = require("../../models/Calificacion/Calificacion");
const LugarTuristicoModel = require('../../models/LugarTuristico/LugarTuristico'); // Asegúrate de tener este modelo
const NotificacionModel = require('../../models/Notificacion/Notificacion');

const CalificacionADMINModel=require("../../models/Calificacion/CalificacionADMIN");
const asignarCalificacion = async (req, res) => {
  const { lutuid } = req.params;
  const { calificacion } = req.body;
  const adminId = req.user.userid; // asumiendo que el token ya inyecta req.user

  if (calificacion < 1 || calificacion > 5) {
    return res.status(400).json({ error: 'Calificación debe estar entre 1 y 5.' });
  }

  try {
    const resultado = await CalificacionADMINModel.asignarCalificacion(lutuid, calificacion, adminId);
    return res.status(200).json(resultado);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Error al asignar calificación.' });
  }
};

const obtenerCalificacion = async (req, res) => {
  const { lutuid } = req.params;
  try {
    const calif = await CalificacionADMINModel.obtenerCalificacionPorLugar(lutuid);
    if (!calif) {
      return res.status(404).json({ mensaje: 'No hay calificación administrativa para este lugar.' });
    }
    return res.status(200).json(calif);
  } catch (error) {
    return res.status(500).json({ error: 'Error al obtener calificación.' });
  }
}
  const eliminarCalificacion = async (req, res) => {
  const { lutuid } = req.params;
  const adminId = req.user.userid;

  try {
    const resultado = await CalificacionADMINModel.eliminarCalificacion(lutuid, adminId);
    
    if (resultado === null) {
      return res.status(404).json({ error: 'No existe una calificación administrativa para este lugar.' });
    }

    return res.status(200).json({ message: 'Calificación eliminada exitosamente.' });
  } catch (error) {
    console.error('Error al eliminar calificación:', error);
    return res.status(500).json({ error: 'Error al eliminar la calificación.' });
  }
}


module.exports = { asignarCalificacion, obtenerCalificacion,eliminarCalificacion };