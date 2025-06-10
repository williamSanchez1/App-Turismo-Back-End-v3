const express = require("express");
const router = express.Router();

const PersonaController = require("../../controllers/Persona/personaController");
router.get('/persona', PersonaController.obtenerPersonas);
router.post('/persona', PersonaController.registrarPersona);
router.delete('/persona/:percedula', PersonaController.eliminarLogicoPersona);

module.exports = router;
