const express = require('express');
const router = express.Router();
const { verifyToken, isAdmin} = require('../../middleware/auth');

const reporteController = require('../../controllers/Reporte/ReporteController');



// Obtener promedio de calificaciones por lugar turístico
// Obtener lugares turísticos más populares (por visitas)
// Obtener lugares turísticos más populares (por comentarios)
// Obtener calificaciones filtradas por rango de fechas




router.get('/reportes/promedio-calificaciones', verifyToken, isAdmin, reporteController.obtenerPromedioCalificaciones);

router.get('/reportes/populares/visitas', verifyToken, isAdmin, reporteController.obtenerLugaresPopularesPorVisitas);

router.get('/reportes/populares/comentarios', verifyToken, isAdmin, reporteController.obtenerLugaresPopularesPorComentarios);

router.get('/reportes/calificaciones-por-fechas', verifyToken, isAdmin, reporteController.obtenerCalificacionesPorFechas);


module.exports = router;
