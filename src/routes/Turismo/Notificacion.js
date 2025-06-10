const express = require('express');
const router = express.Router();
const NotificacionController = require('../../controllers/Notificacion/notificacionController');
const { verifyToken, isAdmin, isClient } = require('../../middleware/auth');



// Crear una nueva notificación
router.post('/notificaciones',verifyToken, isAdmin, NotificacionController.crearNotificacion);
router.post('/notificar-a-todos', verifyToken, isAdmin, NotificacionController.notificarATodos);

// Obtener notificaciones de un usuario
router.get('/notificaciones/:userid',verifyToken, isClient, NotificacionController.obtenerNotificacionesPorUsuario);

// Marcar una notificación como leída
router.put('/notificaciones/:menid/leida', verifyToken, isClient, NotificacionController.marcarComoLeida);
router.delete('/notificaciones/:menid', verifyToken, isClient, NotificacionController.eliminarNotificacion);

module.exports = router;