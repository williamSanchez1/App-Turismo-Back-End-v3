require('dotenv').config(); // Carga variables de entorno desde .env
const express = require("express");
const bodyParser = require('body-parser');
const cors = require('cors');

const path = require('path');


// Rutas
const loginRoutes = require("./routes/Turismo/Login");
const personaRoutes = require("./routes/Turismo/Persona");
const categoriaRoutes = require("./routes/Turismo/Categoria");
const geolocalizacionRoutes = require("./routes/Turismo/Geolocalizacion");
const lugarTuristicoRoutes = require("./routes/Turismo/LugarTuristico");
const calificacionRoutes = require("./routes/Turismo/Calificacion");
const authRoutes = require('./routes/Turismo/authRoutes');
const solicitudRRoutes = require('./routes/Turismo/SolicitudR');
const multimediaRoutes = require('./routes/Turismo/Multimedia');
const reporteRoutes = require('./routes/Turismo/Reporte');
const notificacionRoutes = require('./routes/Turismo/Notificacion');
const eventoRoutes = require('./routes/Turismo/evento');
const rolRoutes = require('./routes/Turismo/RolRoutes');
const noticiaRoutes = require('./routes/Turismo/noticiaRoutes');
const enlace_lugar = require('./routes/Turismo/enlace_lugar');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
//app.use(cors()); // Habilita CORS

// Aumenta el límite de tamaño para JSON
app.use(bodyParser.json({ limit: '10mb' })); // Ajusta el límite según sea necesario (10 MB en este caso)
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
app.options('*', cors());
app.use(cors({
    origin: '*', // Permite solicitudes desde cualquier origen
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(bodyParser.json());


// Rutas
app.get('/api', (req, res) => {
    res.send('API funcionando correctamente');
});

app.use('/api', loginRoutes);
app.use('/api', personaRoutes);
app.use('/api', categoriaRoutes);
app.use('/api', geolocalizacionRoutes);
app.use('/api', lugarTuristicoRoutes);
app.use('/api', calificacionRoutes);
app.use('/api', authRoutes);
app.use('/api', solicitudRRoutes);
app.use('/api', multimediaRoutes);
app.use('/api', reporteRoutes);
app.use('/api', notificacionRoutes);
app.use('/api', eventoRoutes);
app.use('/api',rolRoutes);
app.use('/api',noticiaRoutes);
app.use('/api',enlace_lugar);
// Servir archivos estáticos desde la carpeta "uploads"
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


// Iniciar el servidor (solo una vez)
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor corriendo en http://0.0.0.0:${PORT}`);
});