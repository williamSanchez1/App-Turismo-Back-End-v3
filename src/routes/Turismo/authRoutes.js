const express = require('express');
const router = express.Router();

const authController = require('../../controllers/Autenticacion/AuthController');
const { getProfile, updateProfile ,getProfileAdmin,updateProfileAdmin} = require('../../controllers/Autenticacion/perfilController');

const { verifyToken,isClient,isAdmin} = require('../../middleware/auth');

router.post('/register', authController.register);
router.post('/login', authController.loginvCliente);
router.post('/login2', authController.loginAdministrador);
// Ruta: POST /forgot-password
router.post('/forgot-password', authController.forgotPassword);
router.post('/usuario/password', verifyToken,isClient, authController.actualizarPassword);
router.post('/cerrar-sesion', verifyToken, authController.cerrarSesion);
// Ruta: POST /reset-password
router.post('/reset-password', authController.resetPassword);
// Ruta: GET /verify-token
router.get('/verify-token', authController.verifyToken);
// Ruta para obtener el perfil del usuario
router.get('/usuarioData', verifyToken,isClient, getProfile);
router.get('/usuarioDataAdmin', verifyToken,isAdmin, getProfileAdmin);

// Ruta para actualizar el perfil del usuario
router.put('/usuarioData', verifyToken,isClient, updateProfile);
router.put('/usuarioDataAdmin', verifyToken,isAdmin, updateProfileAdmin);



// Eliminar lógicamente
router.delete('/usuario/eliminar-logico', verifyToken,isClient, authController.eliminarUsuarioLogico);
router.delete('/usuario/eliminar-fisico/:userid', verifyToken,isAdmin,authController.eliminarUsuarioFisico);






router.get('/users', verifyToken,isAdmin, authController.getUsers); // Requiere token
router.put('/users/:userid', verifyToken, authController.updateUser); // Requiere token
router.post('/recover-password', authController.recoverPassword);
router.post('/recover-password/request', authController.requestPasswordRecovery); // Solicitar recuperación
router.get('/recover-password/validate', authController.validateRecoveryToken); // Validar token
module.exports = router;