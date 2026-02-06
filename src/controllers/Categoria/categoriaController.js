const CategoriaModel = require("../../models/Categoria/Categoria");
const Joi = require('joi'); // Para validar datos
const pool = require('../../config/db').pool;
const { traducirTexto } = require('../../utils/translator');
// Esquema de validación para crear una categoría
const categoriaCreateSchema = Joi.object({
  catnombre: Joi.string().min(3).max(254).required(),
 
  catestado: Joi.boolean().optional().default(true),
   cat_tipo: Joi.string().valid('principal', 'derivada').required(),
  catid_padre: Joi.number().when('cat_tipo', {
    is: 'derivada',
    then: Joi.required(),
    otherwise: Joi.forbidden()
  })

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
    const lang = req.query.lang || 'es';

    const categorias = await CategoriaModel.getAllCategorias();

    const categoriasTraducidas = await Promise.all(
      categorias.map(async (cat) => ({
        ...cat,
        catnombre:
          lang === 'es'
            ? cat.catnombre
            : await traducirTexto(cat.catnombre, lang),
      }))
    );

    res.status(200).json(categoriasTraducidas);

  } catch (error) {
    console.error('Error al obtener categorías:', error.message);
    res.status(500).json({ message: 'Server error' });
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
    // Validar datos de entrada
    const { error, value } = categoriaCreateSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }

    const nuevaCategoria = await CategoriaModel.postCategoria(value);
    res.status(201).json(nuevaCategoria);
  } catch (err) {
    console.error(`Error interno del servidor:`, err.message);
    res.status(500).send('Server error');
  }
},

 actualizarCategoria: async (req, res) => {
  try {
    const catid = parseInt(req.params.catid, 10);
    const { catnombre, catestado, cat_tipo, catid_padre } = req.body;

    // Validación básica manual (en caso de no usar Joi)
    if (!catnombre || cat_tipo === undefined) {
      return res.status(400).json({ message: 'catnombre y cat_tipo son obligatorios' });
    }

    if (cat_tipo === 'principal' && catid_padre !== undefined) {
      return res.status(400).json({
        message: 'Una categoría principal no puede tener catid_padre'
      });
    }

    if (cat_tipo === 'derivada' && !catid_padre) {
      return res.status(400).json({
        message: 'catid_padre es obligatorio para las categorías derivadas'
      });
    }

    // Llamamos al modelo con todos los datos
    const categoriaActualizada = await CategoriaModel.putCategoria(
      catid,
      catnombre,
      catestado ?? true,
      cat_tipo,
      catid_padre ?? null
    );

    if (!categoriaActualizada) {
      return res.status(404).json({ message: 'Categoría no encontrada' });
    }

    res.status(200).json(categoriaActualizada);
  } catch (err) {
    console.error(`Error interno del servidor:`, err.message);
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
  },
  //filtros
getLugaresPorCategoriaPrincipal: async (req, res) => {
  try {
    const { catid } = req.params;
    const lang = req.query.lang || 'es';

    const lugares = await CategoriaModel.getLugaresByCategorias([parseInt(catid)]);

    if (!lugares || lugares.length === 0) {
      return res.status(404).json({ mensaje: 'No se encontraron lugares.' });
    }

    const lugaresTraducidos = await Promise.all(
      lugares.map(async (lugar) => {

        // 🔹 Traducir título y descripción
        const tituloTraducido =
          lang === 'es'
            ? lugar.lututitulo
            : await traducirTexto(lugar.lututitulo, lang);

        const descripcionTraducida =
          lang === 'es'
            ? lugar.lutudescripcion
            : await traducirTexto(lugar.lutudescripcion, lang);

        // 🔹 Traducir nombres de categorías
        let categoriasTraducidas = lugar.categorias;

        if (lang !== 'es' && Array.isArray(lugar.categorias)) {
          categoriasTraducidas = await Promise.all(
            lugar.categorias.map(async (cat) => ({
              ...cat,
              catnombre: await traducirTexto(cat.catnombre, lang),
            }))
          );
        }

        return {
          ...lugar,
          lututitulo: tituloTraducido,
          lutudescripcion: descripcionTraducida,
          categorias: categoriasTraducidas,
        };
      })
    );

    return res.status(200).json(lugaresTraducidos);

  } catch (error) {
    console.error('Error al obtener lugares:', error.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }

  },
filtrarPorSubcategoriasExactas: async (req, res) => {
  try {
    const { subcategorias, lang = 'es' } = req.query;

    // 🛑 Validación
    if (
      !subcategorias ||
      (!Array.isArray(subcategorias) && isNaN(parseInt(subcategorias)))
    ) {
      return res.status(400).json({
        mensaje: 'Debe proporcionar una lista válida de subcategorías'
      });
    }

    // 📌 Normalizar IDs
    const categoriaIds = Array.isArray(subcategorias)
      ? subcategorias.map(id => parseInt(id))
      : [parseInt(subcategorias)];

    // 🔍 Obtener lugares
    const lugares = await CategoriaModel.getLugaresByCategorias(categoriaIds);

    if (!lugares || lugares.length === 0) {
      return res.status(404).json({
        mensaje: 'No se encontraron lugares con esas subcategorías.'
      });
    }

    // 🌍 TRADUCCIÓN
    const lugaresTraducidos = await Promise.all(
      lugares.map(async (lugar) => {

        // 🟢 TÍTULO
        const tituloTraducido =
          lang === 'es'
            ? lugar.lututitulo
            : await traducirTexto(lugar.lututitulo, lang);

        // 🟢 DESCRIPCIÓN
        const descripcionTraducida =
          lang === 'es'
            ? lugar.lutudescripcion
            : await traducirTexto(lugar.lutudescripcion, lang);

        // 🟢 CATEGORÍAS
        let categorias = lugar.categorias;

        // ⚠️ PostgreSQL devuelve JSON como string
        if (typeof categorias === 'string') {
          try {
            categorias = JSON.parse(categorias);
          } catch (e) {
            categorias = [];
          }
        }

        let categoriasTraducidas = categorias;

        if (lang !== 'es' && Array.isArray(categorias)) {
          categoriasTraducidas = await Promise.all(
            categorias.map(async (cat) => ({
              ...cat,
              catnombre: await traducirTexto(cat.catnombre, lang),
            }))
          );
        }

        // 🔁 RESPUESTA FINAL
        return {
          ...lugar,
          lututitulo: tituloTraducido,
          lutudescripcion: descripcionTraducida,
          categorias: categoriasTraducidas,
        };
      })
    );

    return res.status(200).json(lugaresTraducidos);

  } catch (error) {
    console.error('Error al obtener lugares:', error);
    return res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
},


  getSubcategoriasDerivadas: async (req, res) => {
  const { catid } = req.params;
  const lang = req.query.lang || 'es';

  try {
    const subcategorias = await CategoriaModel.getSubcategoriasDerivadas(
      parseInt(catid)
    );

    if (!subcategorias || subcategorias.length === 0) {
      return res.status(404).json({
        mensaje: 'No se encontraron subcategorías.'
      });
    }

    // 🔥 TRADUCIR SOLO EL NOMBRE
    const subcategoriasTraducidas = await Promise.all(
      subcategorias.map(async (cat) => ({
        ...cat,
        catnombre:
          lang === 'es'
            ? cat.catnombre
            : await traducirTexto(cat.catnombre, lang),
      }))
    );

    return res.json(subcategoriasTraducidas);

  } catch (error) {
    console.error('Error al obtener subcategorías:', error.message);
    return res.status(500).send('Server error');
  }
},

    getCategoriasPrincipales : async (req, res) => {
      try {
        const categorias = await CategoriaModel.getCategoriasPrincipales();
        res.status(200).json(categorias);
      } catch (error) {
        console.error('Error al obtener categorías principales:', error.message);
        res.status(500).json({ error: 'No se pudieron obtener las categorías principales' });
      }
    }
  };

    
module.exports = CategoriaController;