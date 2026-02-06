const CalificacionModel = require("../../models/Calificacion/Calificacion");
const LugarTuristicoModel = require('../../models/LugarTuristico/LugarTuristico'); // Asegúrate de tener este modelo
const NotificacionModel = require('../../models/Notificacion/Notificacion');


const { traducirTexto } = require('../../utils/translator');

const CalificacionController = {
  listarCalificacionesPendientes: async (req, res) => {
  try {
    const calificaciones = await CalificacionModel.ReseniasPendientes();

    if (!calificaciones || calificaciones.length === 0) {
      return res.json([]); // devuelve array vacío directamente
    }

    // Formatear fechas si es necesario
    const calificacionesFormateadas = calificaciones.map(calif => ({
      ...calif,
      caliFecha: calif.caliFecha ? new Date(calif.caliFecha).toISOString().split('T')[0] : null
    }));

    res.json(calificacionesFormateadas); // devuelve solo el array
  } catch (error) {
    console.error('Error al listar calificaciones pendientes:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
},
verCalificaciones: async (req, res) => {
  try {
    const userId = req.user.userid; // obtenido desde verifyToken
    const lugaresConCalificaciones = await CalificacionModel.getCalificacionesAgrupadasPorLugar(userId);

    res.json({
      success: true,
      data: lugaresConCalificaciones
    });
  } catch (error) {
    console.error('Error al obtener calificaciones:', error);
    res.status(500).json({
      success: false,
      message: 'Hubo un problema al cargar las calificaciones.'
    });
  }
},

// Crear calificación
createCalificacionv2: async (req, res) => {
  try {
    const { lutuid, caliPuntaje, caliComentario } = req.body;
    const userid = req.user.userid; // Obtenido del token

    // Validar datos obligatorios
    if (!lutuid || !caliPuntaje) {
      return res.status(400).json({ message: 'Faltan datos obligatorios (lutuid, caliPuntaje)' });
    }

    // Verificar si el usuario ya calificó este lugar turístico
    const calificacionExistente = await CalificacionModel.findCalificacionByUserAndLugar(userid, lutuid);
    if (calificacionExistente) {
      return res.status(400).json({ message: 'Ya has calificado este lugar turístico' });
    }

    // Crear la calificación
    const nuevaCalificacion = await CalificacionModel.create({
      userid: userid,
      lutuid: lutuid,
      caliPuntaje: caliPuntaje,
      caliComentario: caliComentario || null,
      cali_estado: true,
    
    });

    // Verificar que caliFecha exista en la respuesta
    const caliFecha = nuevaCalificacion.caliFecha ? new Date(nuevaCalificacion.caliFecha).toISOString() : null;

    res.status(201).json({
      message: 'Calificación creada con éxito',
      calificacion: {
        ...nuevaCalificacion
      }
    });
  } catch (error) {
    console.error('Error al crear calificación:', error);
    res.status(500).json({ message: 'Error al crear calificación', error: error.message });
  }
},
createCalificacion: async (req, res) => {
  try {
    const { lutuid, calipuntaje, calicomentario } = req.body;
    const userid = req.user.userid;

    if (!lutuid || !calipuntaje) {
      return res.status(400).json({ message: 'Faltan datos obligatorios (lutuid, caliPuntaje)' });
    }

    const calificacionExistente = await CalificacionModel.findCalificacionByUserAndLugar(userid, lutuid);
    if (calificacionExistente) {
      return res.status(400).json({ message: 'Ya has calificado este lugar turístico' });
    }

    const nuevaCalificacion = await CalificacionModel.create({
      userid,
      lutuid,
      calipuntaje,
      calicomentario
    });

    res.status(201).json({
      message: 'Calificación creada y pendiente de revisión',
      calificacion: nuevaCalificacion
    });
  } catch (error) {
    console.error('Error al crear calificación:', error);
    res.status(500).json({ message: 'Error al crear calificación', error: error.message });
  }
},
revisarCalificacion: async (req, res) => {
  try {
    const { calid } = req.params;
    const { decision, razonRechazo } = req.body;
    const adminId = req.user.userid;

    if (!['aceptar', 'rechazar'].includes(decision)) {
      return res.status(400).json({ message: 'Decisión inválida' });
    }

    const calificacion = await CalificacionModel.findByIdCalificacion(calid);

    console.log('Buscando calificación con ID:', calid);
    console.log('Resultado de findById:', calificacion);

    if (!calificacion) {
      return res.status(404).json({ message: 'Calificación no encontrada' });
    }

    const userid = calificacion.userid;

    let estadoRevision = '';
    let mensajeNotificacion = '';
    let cali_estado = false;

    if (decision === 'aceptar') {
      estadoRevision = 'aceptado';
      mensajeNotificacion = 'Tu reseña ha sido aceptada.';
      cali_estado = true;
    } else {
      estadoRevision = 'rechazado';
      mensajeNotificacion = `Tu reseña al "${calificacion.lugar}" ha sido rechazada por: "${razonRechazo}". Para más información comunícate al: veronica.cerpa@cotacachi.gob.ec`;
    }

    await CalificacionModel.updateRevision(calid, estadoRevision, cali_estado, mensajeNotificacion);

    await NotificacionModel.createv3({
      userid,
      men_mensaje: mensajeNotificacion,
      menEstado: false
    });

    res.json({ message: `Calificación ${estadoRevision} exitosamente` });
  } catch (error) {
    console.error('Error al revisar calificación:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
},
  editarCalificacion: async (req, res) => {
  try {
    const { calid } = req.params;
    const { calipuntaje, calicomentario } = req.body;
    const userid = req.user.userid;

    const calificacionActualizada = await CalificacionModel.update(calid, userid, calipuntaje, calicomentario);

    if (!calificacionActualizada) {
      return res.status(404).json({ message: 'Calificación no encontrada o no autorizada' });
    }

    // 👇 Importante: Volver a estado "pendiente" al editar

    res.status(200).json({
      message: 'Calificación actualizada exitosamente. Pendiente de revisión.',
      calificacion: calificacionActualizada
    });

  } catch (error) {
    console.error('Error al editar calificación:', error.message);
    res.status(500).json({ message: 'Error al editar la calificación' });
  }
},


  eliminarCalificacion : async (req, res) => {
    try {
      const { calid } = req.params;
      const userid = req.user.userid;
  
      // Eliminar lógicamente la calificación
      const calificacionEliminada = await CalificacionModel.deleteLogical(calid, userid);
      if (!calificacionEliminada) {
        return res.status(404).json({ message: 'Calificación no encontrada o no autorizada' });
      }
  
      res.status(200).json({
        message: 'Calificación eliminada exitosamente',
        calificacion: calificacionEliminada
      });
    } catch (error) {
      console.error('Error al eliminar calificación:', error);
      res.status(500).json({ message: 'Error al eliminar calificación', error: error.message });
    }
  },
// Listar todas las calificaciones activas de un lugar turístico
listarCalificacionesPorLugar: async (req, res) => {
  try {
    const { lutuid } = req.params;
    const { lang = 'es' } = req.query;

    if (!lutuid) {
      return res.status(400).json({
        message: 'El ID del lugar turístico es requerido'
      });
    }

    const calificaciones = await CalificacionModel.findAllByLugar(lutuid);

    if (!calificaciones || calificaciones.length === 0) {
      return res.status(200).json({
        message: 'No hay calificaciones disponibles para este lugar turístico',
        calificaciones: []
      });
    }

    // 🌍 TRADUCIR COMENTARIOS
    const calificacionesTraducidas = await Promise.all(
      calificaciones.map(async (cali) => ({
        ...cali,
        calicomentario:
          lang === 'es'
            ? cali.calicomentario
            : await traducirTexto(cali.calicomentario, lang)
      }))
    );

    return res.status(200).json({
      message: 'Calificaciones obtenidas exitosamente',
      calificaciones: calificacionesTraducidas
    });

  } catch (error) {
    console.error('Error al listar calificaciones:', error);
    res.status(500).json({
      message: 'Error al obtener las calificaciones',
      error: error.message
    });
  }
},getCalificacionById :async (req, res) => {
  try {
    const { calid } = req.params; // Obtiene el ID de los parámetros de la URL
    const calificacion = await CalificacionModel.findByIdCalificacion(calid);

    if (!calificacion) {
      return res.status(404).json({ message: 'Calificación no encontrada' });
    }

    return res.status(200).json(calificacion); // Devuelve la calificación encontrada
  } catch (error) {
    console.error('Error al obtener la calificación:', error);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
}
}



module.exports = CalificacionController;

