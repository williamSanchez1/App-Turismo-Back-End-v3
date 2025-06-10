const express = require('express');
const router = express.Router();
const solicitudController = require('../../controllers/SolicitudRegistro/solicitudregistroController');
const { verifyToken, isAdmin, isClient } = require('../../middleware/auth');



//router.post('/solicitudes', verifyToken, isClient, solicitudController.createSolicitud);
router.post('/solicitudes', verifyToken, isClient, solicitudController.createSolicitud2);

router.get('/solicitudes/pendientes', verifyToken, isAdmin, solicitudController.getPendingSolicitudes);
router.put('/solicitudes/review', verifyToken, isAdmin, solicitudController.reviewSolicitudv2);

module.exports = router;
