const express = require('express');
const router = express.Router();
const LugarTuristicoController = require('../../controllers/LugarTuristico/lugarturisticoController');
const { verifyToken, isAdmin, isClient } = require('../../middleware/auth');
// Obtener todos los lugares turísticos
router.get('/lugarT', LugarTuristicoController.obtenerLugaresTuristicos);
router.get('/lugares-turisticos', LugarTuristicoController.getAll);
router.get('/lugares-turisticos/:lutuid', LugarTuristicoController.getById); // Opcional, para detalles
//filtros:
router.get('/lugarT/buscar', LugarTuristicoController.buscarPorNombre);
router.get('/lugarT/filtrar-por-categorias', LugarTuristicoController.filtrarPorCategorias);

//
router.get('/lugares/:userid', verifyToken,isClient, LugarTuristicoController.obtenerLugaresPorUsuario);
router.put('/lugares/:lutuid', verifyToken,isClient, LugarTuristicoController.editarLugarTuristico);
router.delete('/lugares/:lutuid', verifyToken, isClient,LugarTuristicoController.eliminarLugarTuristico);









// Incrementar visitas
router.post('/lugares/:lutuid/visitas', LugarTuristicoController.incrementarVisitas);

// Obtener detalles de un lugar turístico
router.get('/lugares/:lutuid', LugarTuristicoController.obtenerLugarTuristicoPortID);


module.exports = router;