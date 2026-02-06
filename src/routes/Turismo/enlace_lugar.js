// src/routes/enlaceLugarRoutes.js
const express = require('express');
const router = express.Router();
const { verifyToken ,isAdmin, isClient} = require('../../middleware/auth');
const controller = require('../../controllers/Enlace_lugar/Enlace_lugarController');


// Público: ver enlaces activos
router.get('/lugarenlace/:lutuid', controller.getEnlacesByLugar);

// Protegidas: solo dueños autenticados
router.post('/enlaces', verifyToken, isClient, controller.createEnlace);
router.put('/enlaces/:enlace_id', verifyToken, isClient, controller.updateEnlace);
router.delete('/enlaces/:enlace_id', verifyToken, isClient, controller.deleteEnlace);

module.exports = router;