const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const { verifyToken, isAdmin } = require('../../middleware/auth');
const {
  createNoticia,deleteImage,deleteNoticiaE,
  getAllInactivas,
  getAllVigentes,
  getAllNoticias,
  getNoticiaById,
  updateNoticia,
  deleteNoticia
} = require('../../controllers/Noticia/noticiaController');

const router = express.Router();

// Carpeta donde se guardarán las imágenes
const uploadsDir = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Configura multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir); // Guarda las imágenes en la carpeta uploads
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // Límite de 5 MB por imagen
});

// Rutas
router.post('/noticia', verifyToken, isAdmin, upload.array('imagenes'), createNoticia);
router.get('/noticia/activadas', getAllNoticias);
router.get('/noticia/vigentes', verifyToken, isAdmin, getAllVigentes);
router.get('/noticia/inactivas', getAllInactivas);

router.get('/noticia/:noti_id', getNoticiaById);
router.put('/noticia/:noti_id', verifyToken, isAdmin, upload.array('imagenes'), updateNoticia);
router.delete('/noticia/:noti_id', verifyToken, isAdmin, deleteNoticia);

router.delete('/noticia/:noti_id/imagenes/:mul_id', verifyToken, isAdmin, deleteImage);
router.delete('/noticia/definitiva/:noti_id', verifyToken, isAdmin, deleteNoticiaE);

module.exports = router;