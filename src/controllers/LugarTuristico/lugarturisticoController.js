const LugarTuristicoModel = require("../../models/LugarTuristico/LugarTuristico");
const Geolocalizacion = require('../../models/Geolocalizacion/Geolocalizacion');
const Multimedia = require('../../models/Multimedia/Multimedia');

const LugarTuristicoController = {
  obtenerLugaresTuristicos: async (req, res) => {
    try {
      // Aquí podrías implementar lógica para listar lugares turísticos aprobados
      const lugaresTuristicos = await LugarTuristicoModel.getAll();
      res.status(200).json(lugaresTuristicos);
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },
  obtenerLugaresPorUsuario: async (req, res) => {
    const { userid } = req.params;
  
    // Opcional: Validar que el token corresponda al mismo usuario (para mayor seguridad)
    if (req.user.userid != userid) {
      return res.status(403).json({ message: 'No tienes permiso para ver estos datos' });
    }
  
    try {
      const lugares = await LugarTuristicoModel.obtenerLugaresPorUsuariovf(userid);
  
      if (!lugares.length) {
        return res.status(404).json({ message: 'Este usuario no tiene lugares registrados' });
      }
  
      const response = lugares.map(lugar => ({
        lutuid: lugar.lutuid,
        userid: lugar.userid,
        lututitulo: lugar.lututitulo,
        lutudescripcion: lugar.lutudescripcion,
        lutu_fecha: lugar.lutu_fecha,
        lutuhorainicio: lugar.lutuhorainicio,
        lutuhorafin: lugar.lutuhorafin,
        lutu_estado: lugar.lutu_estado,
        lutupropietario: lugar.lutupropietario,
        lututelefono: lugar.lututelefono,
        lutucorreo:lugar.lutucorreo,
        geolocalizacion: {
          geoid: lugar.geoid,
          geoLatitud: lugar.geoLatitud,
          geoLongitud: lugar.geoLongitud,
          geo_direccion: lugar.geo_direccion,
          geo_tipo_lugar: lugar.geo_tipo_lugar,
          geo_radio_busqueda: lugar.geo_radio_busqueda,
        },
        categorias: lugar.categorias || []
      }));
  
      res.status(200).json(response);
    } catch (error) {
      console.error('Error al obtener lugares del usuario:', error);
      res.status(500).json({ error: error.message });
    }
  },
  editarLugarTuristico: async (req, res) => {
    console.log('req.params:', req.params); // Log para depuración
    const { lutuid } = req.params;
    const lugarData = req.body;

    try {
      // Validar datos obligatorios
      const {
        geoid,
        geo_direccion,
        geoLatitud,
        geoLongitud,
        catids,
        lututitulo,
        lutudescripcion,
        lutu_fecha,
        lutuhorainicio,
        lutuhorafin,
        lutu_estado,
        lutupropietario,
        lututelefono,
        lutucorreo
      } = lugarData;
      console.log('req.params22:',lugarData); // Log para depuración

      if (!geoid || !geo_direccion || geoLatitud === undefined || geoLongitud === undefined) {
        return res.status(400).json({ error: 'Faltan datos de geolocalización' });
      }
  
      if (!Array.isArray(catids)) {
        return res.status(400).json({ error: 'Las categorías deben ser un arreglo' });
      }
  
      // Editar lugar turístico
      const lugarEditado = await LugarTuristicoModel.editarLugarTuristico(lutuid, lugarData);
      res.status(200).json(lugarEditado);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
  eliminarLugarTuristico: async (req, res) => {
    const { lutuid } = req.params;
  
    try {
      const lugarEliminado = await LugarTuristicoModel.eliminarLugarTuristico(lutuid);
  
      if (!lugarEliminado) {
        return res.status(404).json({ message: 'Lugar turístico no encontrado' });
      }
  
      res.status(200).json({
        message: 'Lugar turístico desactivado exitosamente',
        data: lugarEliminado
      });
    } catch (error) {
      console.error('Error al eliminar lugar turístico:', error.message);
      res.status(500).json({ error: error.message });
    }
  },



  getAll: async (req, res) => {
    try {
      const lugares = await LugarTuristicoModel.findAll();
  
      const response = lugares.map(lugar => ({
        userid: lugar.userid,
        lutuid: lugar.lutuid,
        lututitulo: lugar.lututitulo,
        lutudescripcion: lugar.lutudescripcion,
        lutu_fecha: lugar.lutu_fecha,
        lutuHoraInicio: lugar.lutuHoraInicio,
        lutuHoraFin: lugar.lutuHoraFin,
        lutu_estado: lugar.lutu_estado,
        lutupropietario: lugar.lutupropietario,
        lututelefono: lugar.lututelefono,
        lutucorreo: lugar.lutucorreo,
        geolocalizacion: {
          geoId: lugar.geoid,
          geoLatitud: lugar.geoLatitud,
          geoLongitud: lugar.geoLongitud,
          geo_direccion: lugar.geo_direccion,
          geo_tipo_lugar: lugar.geo_tipo_lugar,
          geo_radio_busqueda: lugar.geo_radio_busqueda
        },
        categorias: lugar.categorias || [],
        multimedia: lugar.multimedia || []
      }));
  
      res.json(response);
    } catch (error) {
      console.error('Error al listar lugares turísticos:', error);
      res.status(500).json({ message: 'Error al listar lugares turísticos', error: error.message });
    }
  },
  getById: async (req, res) => {
    try {
      const lutuid = req.params.lutuid;
      const lugar = await LugarTuristicoModel.findById(lutuid);
  
      if (!lugar) {
        return res.status(404).json({ message: 'Lugar turístico no encontrado' });
      }
  
      const multimedia = await Multimedia.findByLutuid(lutuid);
  
      const response = {
        userid: lugar.userid,
        lutuid: lugar.lutuid,
        lututitulo: lugar.lututitulo,
        lutudescripcion: lugar.lutudescripcion,
        lutu_fecha: lugar.lutu_fecha,
        lutuHoraInicio: lugar.lutuhorainicio,
        lutuHoraFin: lugar.lutuhorafin,
        lutu_estado: lugar.lutu_estado,
        visitas: lugar.visitas,
        lutupropietario: lugar.lutupropietario,
        lututelefono: lugar.lututelefono,
        lutucorreo: lugar.lutucorreo,
        
        geolocalizacion: {
          geoId: lugar.geoId,
          geoLatitud: lugar.geo_latitud,
          geoLongitud: lugar.geo_longitud,
          geo_direccion: lugar.geo_direccion,
          geo_tipo_lugar: lugar.geo_tipo_lugar,
          geo_radio_busqueda: lugar.geo_radio_busqueda,
        },
        categorias: lugar.categorias || [],
        multimedia: multimedia.map(media => ({
          mul_id: media.mul_id,
          lutuid: media.lutuid,
          mul_tipo: media.mul_tipo,
          mul_url: media.mul_url,
          mul_estado: media.mul_estado,
        })),
      };
  
      res.json(response);
    } catch (error) {
      console.error('Error al obtener lugar turístico:', error);
      res.status(500).json({ message: 'Error al obtener lugar turístico', error: error.message });
    }
  },



  buscarPorNombre: async (req, res) => {
      const { q } = req.query;

      if (!q || typeof q !== 'string' || q.trim() === '') {
        return res.status(400).json({ error: "Parámetro 'q' es requerido" });
      }

      try {
        const lugares = await LugarTuristicoModel.buscarPorNombre(q.trim());
        res.json(lugares);
      } catch (error) {
        console.error("Error al buscar lugares por nombre:", error);
        res.status(500).json({ error: "Error interno del servidor" });
      }
  },
  
filtrarPorCategorias: async (req, res) => {
    let { categorias } = req.query;

    if (!categorias || !Array.isArray(categorias)) {
      categorias = [categorias].filter(Boolean); // Convertir a array si viene como string
    }

    if (!categorias || categorias.length === 0) {
      return res.status(400).json({ error: "Debe proporcionar al menos una categoría" });
    }

    const categoriasLimpas = categorias.map(cat => cat.trim()).filter(Boolean);
    if (categoriasLimpas.length === 0) {
      return res.status(400).json({ error: "Categorías inválidas" });
    }

    try {
      const lugares = await LugarTuristicoModel.filtrarPorCategorias(categoriasLimpas);
      res.json(lugares);
    } catch (error) {
      console.error("Error al filtrar lugares por categorías:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  },



// Incrementar contador de visitas
incrementarVisitas : async (req, res) => {
  try {
    const { lutuid } = req.params;

    // Validar que se haya proporcionado un ID de lugar turístico
    if (!lutuid) {
      return res.status(400).json({ message: 'El ID del lugar turístico es requerido' });
    }

    // Incrementar visitas
    const nuevasVisitas = await LugarTuristicoModel.incrementarVisitas(lutuid);

    // Si no existe el lugar turístico o está inactivo
    if (nuevasVisitas === 0) {
      return res.status(404).json({ message: 'Lugar turístico no encontrado o inactivo' });
    }

    res.status(200).json({
      message: 'Visita registrada exitosamente',
      visitas: nuevasVisitas
    });
  } catch (error) {
    console.error('Error al incrementar visitas:', error);
    res.status(500).json({ message: 'Error al registrar visita', error: error.message });
  }
},

// Obtener detalles de un lugar turístico (incluyendo visitas)
obtenerLugarTuristicoPortID : async (req, res) => {
  try {
    const { lutuid } = req.params;

    // Buscar el lugar turístico
    const lugar = await LugarTuristicoModel.findById(lutuid);
    if (!lugar) {
      return res.status(404).json({ message: 'Lugar turístico no encontrado o inactivo' });
    }

    res.status(200).json({
      message: 'Detalles del lugar turístico obtenidos exitosamente',
      lugar: lugar
    });
  } catch (error) {
    console.error('Error al obtener lugar turístico:', error);
    res.status(500).json({ message: 'Error al obtener lugar turístico', error: error.message });
  }

}
}

module.exports = LugarTuristicoController;