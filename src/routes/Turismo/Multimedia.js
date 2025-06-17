const express = require('express');
const router = express.Router();
const solicitudController = require('../../controllers/SolicitudRegistro/solicitudregistroController');
const MultimediaController = require('../../controllers/Multimedia/multimediaController');
//const LugarTuristicoModel = require("../../models/LugarTuristico/LugarTuristico");

const multer = require('multer');
const path = require('path');

const { verifyToken, isAdmin, isClient } = require('../../middleware/auth');

// Configuración de multer para guardar archivos en una carpeta
// === CONFIGURACIÓN MEJORADA DE MULTER ===
const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = `${Date.now()}-${file.originalname.replace(ext, '')}${ext}`;
    cb(null, filename);
  },
});

// Validación de tipos permitidos y límite de tamaño
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/webm'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de archivo no soportado'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 }, // 100 MB máximo
  fileFilter: fileFilter,
});
// === FIN DE CONFIGURACIÓN ===


//router.post('/lugares-turisticos/multimedia', verifyToken, isClient, upload.array('multimedia'), solicitudController.createMultimedia);
router.post('/lugares-turisticos/multimedia', verifyToken, isClient, upload.array('multimedia'), solicitudController.createMultimediaCP);
router.get('/multimedia/pendientes', verifyToken, isAdmin,MultimediaController.getMultimediaPendientes);


// Rutas para Multimedia
router.get('/multimedia/:lutuid', MultimediaController.obtenerMultimediaPorLugar);
//router.post('/multimedia/:lutuid', verifyToken, MultimediaController.agregarMultimedia);
router.put('/multimedia/:mul_id', verifyToken,isClient, MultimediaController.editarMultimedia);
router.delete('/multimedia/:mul_id', verifyToken,isClient, MultimediaController.eliminarMultimedia);
// Solo definimos la ruta y pasamos el handler del controlador
// Ruta para aprobar multimedia
router.put('/multimedia/:mul_id/aprobar', verifyToken, isAdmin, MultimediaController.aprobarMultimedia);
// Ruta para rechazar multimedia (requiere motivo)
router.put('/multimedia/:mul_id/rechazar', verifyToken, isAdmin, MultimediaController.rechazarMultimedia);

    

module.exports = router;