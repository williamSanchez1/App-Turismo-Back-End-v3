const express = require('express');
const router = express.Router();
const GeolocalizacionController = require('../../controllers/Geolocalizacion/geolocalizacionController');

// Obtener todas las geolocalizaciones
router.get('/geo', GeolocalizacionController.obtenerGeolocalizaciones);

// Obtener una geolocalización por ID
router.get('/geo/:geoid', GeolocalizacionController.buscarPorId);

// Crear una nueva geolocalización
router.post('/geo', GeolocalizacionController.crearGeolocalizacion);

// Actualizar una geolocalización por ID
router.put('/geo/:geoid', GeolocalizacionController.actualizarGeolocalizacion);

// Eliminar una geolocalización lógicamente por ID
router.delete('/geodelete/:geoid', GeolocalizacionController.eliminarGeolocalizacionLogica);

module.exports = router;