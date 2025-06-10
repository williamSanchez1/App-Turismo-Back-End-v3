const express = require('express');
const router = express.Router();

const eventoController = require('../../controllers/Evento/eventoController');

const { verifyToken ,isAdmin, isClient} = require('../../middleware/auth');

// Crear un nuevo eventos
router.post('/eventos', verifyToken,isClient, eventoController.crearEvento);

// Obtener eventos de un lugar turístico
router.get('/evento/propietario',verifyToken, isClient, eventoController.obtenerEventosPorPropietario);
router.get('/evento/general', eventoController.obtenerTodosLosEventos);




// Editar un evento
router.put('/eventos/:eve_id', verifyToken, isClient,eventoController.editarEvento);

// Eliminar un evento
router.delete('/eventos/:eve_id', verifyToken, isClient,eventoController.eliminarEvento);

module.exports = router;