const NotificacionModel = require("../../models/Notificacion/Notificacion");

const { traducirTexto } = require('../../utils/translator');

const NotificacionController = {
    // Crear una nueva notificación
    crearNotificacion:async (req, res)=> {
      const { userId, mensaje } = req.body;
      if (!userId || !mensaje) {
        return res.status(400).json({ error: 'Faltan campos obligatorios' });
      }
  
      try {
        const nuevaNotificacion = await NotificacionModel.crearNotificacion(userId, mensaje);
        res.status(201).json(nuevaNotificacion);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    },
    notificarATodos: async (req, res) => {
      const { mensaje } = req.body;
    
      if (!mensaje) {
        return res.status(400).json({ error: 'El mensaje es obligatorio' });
      }
    
      try {
        // Llamar al modelo para notificar a todos los usuarios
        await NotificacionModel.notificarATodos(mensaje);
        res.status(200).json({ message: 'Notificación enviada a todos los usuarios' });
      } catch (error) {
        res.status(500).json({ error: `Error al enviar notificaciones: ${error.message}` });
      }
    },
    // Obtener notificaciones de un usuario
    obtenerNotificacionesPorUsuario: async (req, res) => {
  const { userid } = req.params;
  const lang = req.query.lang || 'es';

  try {
    const notificaciones = await NotificacionModel.obtenerNotificacionesPorUsuario(userid);

    const notificacionesTraducidas = await Promise.all(
      notificaciones.map(async (noti) => ({
        ...noti,
        men_mensaje:
          lang === 'es'
            ? noti.men_mensaje
            : await traducirTexto(noti.men_mensaje, lang),
      }))
    );

    res.status(200).json(notificacionesTraducidas);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
},
  
    // Marcar una notificación como leída
    marcarComoLeida:async (req, res) =>{
      const { menid } = req.params;
  
      try {
        const notificacion = await NotificacionModel.marcarComoLeida(menid);
        res.status(200).json(notificacion);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    },
    // Eliminar una notificación
    eliminarNotificacion: async (req, res) => {
      const { menid } = req.params;

      try {
        const result = await NotificacionModel.eliminarNotificacion(menid);
        res.status(200).json(result);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    }
  }
module.exports = NotificacionController;