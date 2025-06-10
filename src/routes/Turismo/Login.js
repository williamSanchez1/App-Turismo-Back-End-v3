const express = require("express");
const router = express.Router();

const fun = require("../../controllers/Autenticacion/AuthController");
const UsuarioController = require("../../controllers/Login/loginController");
const PersonaController = require("../../controllers/Persona/personaController");


//router.post("/login", fun.login);


// Ruta para manejar los usuarios
router.get('/usuario',UsuarioController.obtenerUsuarios);
router.get('/userbyid/:userid',UsuarioController.buscarPorId);

router.post('/usuario',UsuarioController.crearUsuario);
router.put('/usuario/:userid',UsuarioController.actualizarUsuario);
router.delete('/eliminaruser/:userid',UsuarioController.eliminarCuenta);

//router.get('/usuarios', UsuarioController.getAllUsuarios);
//ruter.post('/persona', UsuarioController.registrarPersona);
//router.put('/persona/:percedula', UsuarioController.actualizarPersona);
//router.delete('/persona/:percedula', UsuarioController.eliminarLogicoPersona);

// Ruta para manejar LugarTuristico
// Ruta para manejar Categoria
// Ruta para manejar Calificacion
// Ruta para manejar eventos
// Ruta para manejar geolocalizacion
// Ruta para manejar multimedia
// Ruta para manejar notificacion
// Ruta para manejar rol















module.exports = router;
