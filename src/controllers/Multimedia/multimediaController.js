const MultimediaModel = require('../../models/Multimedia/Multimedia');
const LugarTuristicoModel = require('../../models/LugarTuristico/LugarTuristico');
const NotificacionModel = require('../../models/Notificacion/Notificacion');

async function notificarCambioEstado(mul_id, userid, estado_revision, razon = '') {
  console.log('Notificando usuario:', userid);
  console.log('Acción:', estado_revision);
  console.log('Razón:', razon || 'N/A');
}

const MultimediaController = {
  obtenerMultimediaPorLugar: async (req, res) => {
    const { lutuid } = req.params;
    const { tipo } = req.query;

    try {
      const multimedia = await MultimediaModel.obtenerMultimediaPorLugar(lutuid, tipo);
      return res.status(200).json(multimedia);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  },

  getMultimediaPendientes: async (req, res) => {
    try {
      const multimedias = await MultimediaModel.getPendientes();
      return res.json(multimedias);
    } catch (error) {
      console.error('Error al obtener multimedia pendiente:', error.message);
      return res.status(500).json({ error: 'Error al obtener multimedia pendiente' });
    }
  },


aprobarMultimedia:async (req, res) => {
  const { mul_id } = req.params;
  try {
    // Aprobamos la multimedia
    const multimedia = await MultimediaModel.updateEstado(mul_id, 'aceptado');

    // Obtener lugar turístico y usuario
    const lugarTuristico = await LugarTuristicoModel.findById(multimedia.lutuid);
    const userid = lugarTuristico.userid;

    // Preparar mensaje
    const fechaSolicitud = new Date(multimedia.fecha_creacion).toLocaleDateString('es-ES');
    const mensajeNotificacion = `Tu solicitud de registro de la multimedia de tipo ${multimedia.mul_tipo} solicitada el día ${fechaSolicitud} para "${lugarTuristico.lututitulo}" fue aceptada.`;

    // Enviar notificación
    await NotificacionModel.crearNotificacion(userid, mensajeNotificacion);

    return res.json({
      message: 'Multimedia aprobada exitosamente',
      data: multimedia
    });
  } catch (error) {
    console.error('Error al aprobar multimedia:', error.message);
    return res.status(500).json({ error: error.message });
  }
},
rechazarMultimedia: async (req, res) => {

  const { mul_id } = req.params;
  const { motivoRechazo } = req.body;
  

  try {
    // Actualizar estado de la multimedia
    const multimedia = await MultimediaModel.updateEstadoRechazado(mul_id, 'rechazado', motivoRechazo);

    // Obtener lugar turístico y usuario
    const lugarTuristico = await LugarTuristicoModel.findById(multimedia.lutuid);
    const userid = lugarTuristico.userid;

    // Mensaje de notificación
    const mensaje = `Tu solicitud de registro de la multimedia de tipo "${multimedia.mul_tipo}" ha sido rechazada para "${lugarTuristico.lututitulo}". Motivo: ${motivoRechazo}. Para mas información comunicate al :veronica.cerpa@cotacachi.gob.ec `;

    // Enviar notificación
    await NotificacionModel.crearNotificacion(userid, mensaje);

    return res.json({
      message: 'Multimedia rechazada correctamente.',
      data: multimedia
    });

  } catch (error) {
    console.error('Error al rechazar multimedia:', error.message);
    return res.status(500).json({ error: error.message });
  }
},
  agregarMultimedia: async (req, res) => {
    const { lutuid } = req.params;
    const { multimediaList } = req.body;
    try {
      const nuevaMultimedia = await MultimediaModel.agregarMultimedia({
        lutuid,
        multimediaList,
      });
      return res.status(201).json(nuevaMultimedia);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  },

  editarMultimedia: async (req, res) => {
    const { mul_id } = req.params;
    const multimediaData = req.body;
    try {
      const multimediaEditada = await MultimediaModel.editarMultimedia(mul_id, multimediaData);
      return res.status(200).json(multimediaEditada);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  },

  eliminarMultimedia: async (req, res) => {
    const { mul_id } = req.params;
    try {
      const multimediaEliminada = await MultimediaModel.eliminarMultimedia(mul_id);
      return res.status(200).json(multimediaEliminada);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  },
};

module.exports = MultimediaController;