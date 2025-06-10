const express = require('express');
const router = express.Router();

const { verifyToken, isAdmin} = require('../../middleware/auth');

const rolController = require('../../controllers/Rol/rolController');

// Obtener todos los roles
router.get('/roles', verifyToken, isAdmin, rolController.getRoles);

// Actualizar rol de un usuario
router.put('/usuarios/:userid/rol', verifyToken, isAdmin,rolController.updateUsuarioRol);

module.exports = router;