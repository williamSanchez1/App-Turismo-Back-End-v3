const GeolocalizacionModel = require("../../models/Geolocalizacion/Geolocalizacion");
const Joi = require('joi'); // Para validar datos

// Esquema de validación para crear una geolocalización
const geolocalizacionCreateSchema = Joi.object({
  geolongitud: Joi.number().required(),
  geolatitud: Joi.number().required(),
  geo_direccion: Joi.string().max(254).optional(),
  geo_tipo_lugar: Joi.string().max(254).required(),
  geo_radio_busqueda: Joi.boolean().optional().default(false)
});

// Esquema de validación para actualizar una geolocalización
const geolocalizacionUpdateSchema = Joi.object({
  geolongitud: Joi.number().optional(),
  geolatitud: Joi.number().optional(),
  geo_direccion: Joi.string().max(254).optional(),
  geo_tipo_lugar: Joi.string().max(254).optional(),
  geo_radio_busqueda: Joi.boolean().optional()
});

const GeolocalizacionController = {
  obtenerGeolocalizaciones: async (req, res) => {
    try {
      const geolocalizaciones = await GeolocalizacionModel.getAllGeolocalizacion();
      res.status(200).json(geolocalizaciones);
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },

  buscarPorId: async (req, res) => {
    try {
      const geoid = parseInt(req.params.geoid, 10); // Convertir a entero
      console.log(`Buscando geolocalización con ID: ${geoid}`); // Log de depuración
      const geolocalizacion = await GeolocalizacionModel.getById(geoid);
      console.log(`Resultado de la consulta:`, geolocalizacion); // Log de depuración
      if (geolocalizacion) {
        res.status(200).json(geolocalizacion);
      } else {
        res.status(404).json({ message: 'Geolocalización no encontrada' });
      }
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },

  crearGeolocalizacion: async (req, res) => {
    try {
      // Validar los datos de entrada
      const { error, value } = geolocalizacionCreateSchema.validate(req.body);
      if (error) {
        console.error(`Error de validación:`, error.details[0].message); // Log de depuración
        return res.status(400).json({ message: error.details[0].message });
      }

      const { geolongitud, geolatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda } = value;
      console.log(`Creando geolocalización con datos:`, req.body); // Log de depuración
      const nuevaGeolocalizacion = await GeolocalizacionModel.postGeolocalizacion(
        geolongitud,
        geolatitud,
        geo_direccion,
        geo_tipo_lugar,
        geo_radio_busqueda
      );
      console.log(`Nueva geolocalización creada:`, nuevaGeolocalizacion); // Log de depuración
      res.status(201).json(nuevaGeolocalizacion);
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },

  actualizarGeolocalizacion: async (req, res) => {
    try {
      const geoid = parseInt(req.params.geoid, 10); // Convertir a entero
      console.log(`Actualizando geolocalización con ID: ${geoid} y datos:`, req.body); // Log de depuración

      // Validar los datos de entrada
      const { error, value } = geolocalizacionUpdateSchema.validate(req.body);
      if (error) {
        console.error(`Error de validación:`, error.details[0].message); // Log de depuración
        return res.status(400).json({ message: error.details[0].message });
      }

      const { geolongitud, geolatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda } = value;

      const geolocalizacionActualizada = await GeolocalizacionModel.putGeolocalizacion(
        geoid,
        geolongitud,
        geolatitud,
        geo_direccion,
        geo_tipo_lugar,
        geo_radio_busqueda
      );
      console.log(`Geolocalización actualizada:`, geolocalizacionActualizada); // Log de depuración

      if (geolocalizacionActualizada) {
        res.status(200).json(geolocalizacionActualizada);
      } else {
        res.status(404).json({ message: 'Geolocalización no encontrada' });
      }
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },

  eliminarGeolocalizacionLogica: async (req, res) => {
    try {
      const geoid = parseInt(req.params.geoid, 10); // Convertir a entero
      console.log(`Eliminando geolocalización lógicamente con ID: ${geoid}`); // Log de depuración

      const geolocalizacionEliminada = await GeolocalizacionModel.deleteLogico(geoid);
      console.log(`Resultado de la eliminación lógica:`, geolocalizacionEliminada); // Log de depuración

      if (geolocalizacionEliminada) {
        res.status(200).json({ message: 'Geolocalización eliminada lógicamente exitosamente' });
      } else {
        res.status(404).json({ message: 'Geolocalización no encontrada' });
      }
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  }
};

module.exports = GeolocalizacionController;