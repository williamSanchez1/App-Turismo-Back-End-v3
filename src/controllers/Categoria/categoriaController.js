const CategoriaModel = require("../../models/Categoria/Categoria");
const Joi = require('joi'); // Para validar datos
const pool = require('../../config/db').pool;
// Esquema de validación para crear una categoría
const categoriaCreateSchema = Joi.object({
  catnombre: Joi.string().min(3).max(254).required(),
  caticono: Joi.string().min(3).max(254).required(),
  
  catestado: Joi.boolean().optional().default(true),
  

});

// Esquema de validación para actualizar una categoría
const categoriaUpdateSchema = Joi.object({
  catnombre: Joi.string().min(3).max(254).optional(),
  caticono: Joi.string().min(3).max(254).optional(),
  catestado: Joi.boolean().optional()
});

const CategoriaController = {
  obtenerCategorias: async (req, res) => {
    try {
      const categorias = await CategoriaModel.getAllCategorias();
      res.status(200).json(categorias);
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },
  obtenerLugarTPorCategorias: async (req, res) => {
    try {
      const { catid } = req.params; // Usar req.params en lugar de req.query
  
      if (!catid) {
        return res.status(400).json({ message: 'El parámetro categoriaId es requerido' });
      }
  
      // Llamar al modelo para obtener los lugares turísticos
      const lugares = await CategoriaModel.getLugaresTuristicosPorCategoria(catid);
  
      // Devolver la respuesta
      res.json(lugares);
    } catch (error) {
      console.error('Error en el endpoint /lugares-turisticos:', error);
      res.status(500).json({ message: 'Error al obtener los lugares turísticos' });
    }
  },
  obtenerCategoriasConLugares: async (req, res) => {
    try {
      // Consulta SQL para obtener categorías y sus lugares turísticos
      const query = `
        SELECT 
          c.catId,
          c.catNombre,
          lt.lutuid,
          lt.lututitulo,
          lt.lutudescripcion,
          lt.lutu_fecha,
          lt.lutuhorainicio,
          lt.lutuhorafin,
          lt.lutu_estado,
          g.geoLatitud AS latitud,
          g.geoLongitud AS longitud
        FROM 
          Categoria c
        LEFT JOIN 
          LugarTuristico lt
        ON 
          c.catId = lt.catid
        LEFT JOIN 
          Geolocalizacion g
        ON 
          lt.geoid = g.geoId;
      `;
  
      const result = await pool.query(query);
  
      // Agrupar los resultados por categoría
      const categorias = {};
      result.rows.forEach((row) => {
        if (!categorias[row.catNombre]) {
          categorias[row.catNombre] = {
            catId: row.catId,
            catNombre: row.catNombre,
            lugares: [],
          };
        }
  
        if (row.lutuid) {
          categorias[row.catNombre].lugares.push({
            lutuid: row.lutuid,
            lututitulo: row.lututitulo,
            lutudescripcion: row.lutudescripcion,
            lutu_fecha: row.lutu_fecha,
            lutuhorainicio: row.lutuhorainicio,
            lutuhorafin: row.lutuhorafin,
            lutu_estado: row.lutu_estado,
            latitud: row.latitud,
            longitud: row.longitud,
          });
        }
      });
  
      // Convertir el objeto en un array
      const categoriasArray = Object.values(categorias);
  
      // Devolver la respuesta
      res.json(categoriasArray);
    } catch (error) {
      console.error('Error al obtener categorías con lugares:', error);
      res.status(500).json({ message: 'Error al obtener categorías con lugares' });
    }
  },


obtenerCategoriasConLugaresv2 : async (req, res) => {
  try {
    const categorias = await CategoriaModel.getCategoriasConLugaresv2();
    res.json(categorias);
  } catch (error) {
    console.error('Error en el endpoint /categorias-con-lugares:', error);
    res.status(500).json({ message: 'Error al obtener categorías con lugares' });
  }
},


  buscarPorId: async (req, res) => {
    try {
      const catid = parseInt(req.params.catid, 10); // Convertir a entero
      console.log(`Buscando categoría con ID: ${catid}`); // Log de depuración
      const categoria = await CategoriaModel.getById(catid);
      console.log(`Resultado de la consulta:`, categoria); // Log de depuración
      if (categoria) {
        res.status(200).json(categoria);
      } else {
        res.status(404).json({ message: 'Categoría no encontrada' });
      }
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },

  crearCategoria: async (req, res) => {
    try {
      // Validar los datos de entrada
      const { error, value } = categoriaCreateSchema.validate(req.body);
      if (error) {
        console.error(`Error de validación:`, error.details[0].message); // Log de depuración
        return res.status(400).json({ message: error.details[0].message });
      }

      const { catnombre, catestado,caticono, } = value;
      console.log(`Creando categoría con datos:`, req.body); // Log de depuración
      const nuevaCategoria = await CategoriaModel.postCategoria(catnombre,catestado,caticono);
      console.log(`Nueva categoría creada:`, nuevaCategoria); // Log de depuración
      res.status(201).json(nuevaCategoria);
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },

  actualizarCategoria: async (req, res) => {
    try {
      const catid = parseInt(req.params.catid, 10); // Convertir a entero
      console.log(`Actualizando categoría con ID: ${catid} y datos:`, req.body); // Log de depuración

      // Validar los datos de entrada
      const { error, value } = categoriaUpdateSchema.validate(req.body);
      if (error) {
        console.error(`Error de validación:`, error.details[0].message); // Log de depuración
        return res.status(400).json({ message: error.details[0].message });
      }

      const { catnombre, catestado,caticono } = value;

      const categoriaActualizada = await CategoriaModel.putCategoria(catid, catnombre, catestado,caticono);
      console.log(`Categoría actualizada:`, categoriaActualizada); // Log de depuración

      if (categoriaActualizada) {
        res.status(200).json(categoriaActualizada);
      } else {
        res.status(404).json({ message: 'Categoría no encontrada' });
      }
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  },

  eliminarCategoriaLogica: async (req, res) => {
    try {
      const catid = parseInt(req.params.catid, 10); // Convertir a entero
      console.log(`Eliminando categoría lógicamente con ID: ${catid}`); // Log de depuración

      const categoriaEliminada = await CategoriaModel.deleteLogico(catid);
      console.log(`Resultado de la eliminación lógica:`, categoriaEliminada); // Log de depuración

      if (categoriaEliminada) {
        res.status(200).json({ message: 'Categoría eliminada lógicamente exitosamente' });
      } else {
        res.status(404).json({ message: 'Categoría no encontrada' });
      }
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  }
};

module.exports = CategoriaController;