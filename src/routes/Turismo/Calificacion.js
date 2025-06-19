const express = require('express');
const router = express.Router();
const CalificacionController = require('../../controllers/Calificacion/calificacionController');
const { verifyToken, isAdmin, isClient } = require('../../middleware/auth');

// Endpoint para obtener una calificación por ID
// Listar calificaciones pendientes (solo admin)

router.get('/calificaciones/pendientes', verifyToken, isAdmin, CalificacionController.listarCalificacionesPendientes);
router.get('/mis-calificaciones', verifyToken, isClient, CalificacionController.verCalificaciones);

router.get('/calificaciones/:calid', CalificacionController.getCalificacionById);
router.get('/calificaciones/lugar/:lutuid', CalificacionController.listarCalificacionesPorLugar);
// Crear una nueva calificación
router.post('/calificaciones', verifyToken,isClient,CalificacionController.createCalificacion);





// Editar calificación
router.put('/calificaciones/:calid', verifyToken, isClient, CalificacionController.editarCalificacion);
// Solo accesible por admins

router.put('/calificaciones/:calid/revisar', verifyToken, isAdmin, CalificacionController.revisarCalificacion);
router.delete('/calificaciones/:calid', verifyToken, isClient, CalificacionController.eliminarCalificacion);

// Listar calificaciones de un lugar turístico
module.exports = router;