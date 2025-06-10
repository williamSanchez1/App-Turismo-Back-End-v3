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

  procesarAccionMultimedia: async (req, res) => {
    const { mul_id, accion } = req.params;
    const razon = req.query.razon || null;
  
    const estado_revision = accion === 'aprobar' ? 'aceptado' : 'rechazado';
  
    try {
      const multimedia = await MultimediaModel.updateEstado(mul_id, estado_revision, razon);
  
      const lugarTuristico = await LugarTuristicoModel.findById(multimedia.lutuid);
      const userid = lugarTuristico.userid;
  
      let mensajeNotificacion = '';
  
      if (accion === 'aprobar') {
        const fechaSolicitud = new Date(multimedia.fecha_creacion).toLocaleDateString('es-ES');
        mensajeNotificacion = `Tu solicitud de registro de la multimedia de tipo ${multimedia.mul_tipo} solicitada el día ${fechaSolicitud} para 
                              ${lugarTuristico.lututitulo} fue aceptada.`;
      } else {
        mensajeNotificacion = `Tu solicitud de registro de la multimedia de tipo ${multimedia.mul_tipo} ha sido rechazada, para ${lugarTuristico.lututitulo}. Motivo: ${razon}.
         Para mas información comunicate al :veronica.cerpa@cotacachi.gob.ec 
        `;
      }
  
      // Enviar notificación
      await NotificacionModel.crearNotificacion(userid, mensajeNotificacion);
  
      return res.json({
        message: `Multimedia ${accion} exitosamente`,
        data: multimedia
      });
    } catch (error) {
      console.error('Error al procesar acción:', error.message);
      return res.status(500).json({ error: 'Error al procesar acción' });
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