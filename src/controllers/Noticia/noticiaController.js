// const NoticiasModel = require('../../models/Noticia/Noticia');
 const NoticiasModel= require("../../models/Noticia/Noticia");
 const pool = require('../../config/db').pool;
const { traducirTexto } = require('../../utils/translator');
 const createNoticia = async (req, res) => {
  try {
    const { userid } = req.user; // desde el token
    const data = {
      ...req.body,
      files: req.files || [],
    };

    const nuevaNoticia = await NoticiasModel.createNoticia(data, userid);

    res.status(201).json(nuevaNoticia);
  } catch (error) {
    console.error('Error al crear noticia:', error.message);
    res.status(500).json({ message: 'Error al crear la noticia' });
  }
};


  
  
 const getAllNoticias = async (req, res) => {
  try {
    const lang = req.query.lang || 'es';

    const noticias = await NoticiasModel.getAllActive();

    const noticiasTraducidas = await Promise.all(
      noticias.map(async (noticia) => {
        // 🔹 Categorías traducidas
        let categoriasTraducidas = noticia.categorias;

        if (lang !== 'es' && Array.isArray(noticia.categorias)) {
          categoriasTraducidas = await Promise.all(
            noticia.categorias.map(async (cat) => ({
              ...cat,
              catnombre: await traducirTexto(cat.catnombre, lang),
            }))
          );
        }

        return {
          ...noticia,

          // 🔹 Título
          noti_titulo:
            lang === 'es'
              ? noticia.noti_titulo
              : await traducirTexto(noticia.noti_titulo, lang),

          // 🔹 Descripción
          noti_descripcion:
            lang === 'es'
              ? noticia.noti_descripcion
              : await traducirTexto(noticia.noti_descripcion, lang),

          categorias: categoriasTraducidas,
        };
      })
    );

    res.json(noticiasTraducidas);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener noticias' });
  }
};
  const getAllVigentes = async (req, res) => {
    try {
      const noticias = await NoticiasModel.getAllActivasAdmin();
      res.json(noticias);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error al obtener noticias' });
    }
  };

  const getAllInactivas = async (req, res) => {
  try {
    const lang = req.query.lang || 'es';

    const noticias = await NoticiasModel.getAllInactive();

    const noticiasTraducidas = await Promise.all(
      noticias.map(async (noticia) => {

        // 🔹 Categorías
        let categoriasTraducidas = noticia.categorias;

        if (lang !== 'es' && Array.isArray(noticia.categorias)) {
          categoriasTraducidas = await Promise.all(
            noticia.categorias.map(async (cat) => ({
              ...cat,
              catnombre: await traducirTexto(cat.catnombre, lang),
            }))
          );
        }

        return {
          ...noticia,

          // 🔹 Título
          noti_titulo:
            lang === 'es'
              ? noticia.noti_titulo
              : await traducirTexto(noticia.noti_titulo, lang),

          // 🔹 Descripción
          noti_descripcion:
            lang === 'es'
              ? noticia.noti_descripcion
              : await traducirTexto(noticia.noti_descripcion, lang),

          categorias: categoriasTraducidas,
        };
      })
    );

    res.json(noticiasTraducidas);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener noticias inactivas' });
  }
};
  
  const getNoticiaById = async (req, res) => {
  try {
    const lang = req.query.lang || 'es';

    const noticia = await NoticiasModel.getById(req.params.noti_id);

    if (!noticia) {
      return res.status(404).json({ message: 'Noticia no encontrada' });
    }

    // 🔹 Categorías
    let categoriasTraducidas = noticia.categorias;

    if (lang !== 'es' && Array.isArray(noticia.categorias)) {
      categoriasTraducidas = await Promise.all(
        noticia.categorias.map(async (cat) => ({
          ...cat,
          catnombre: await traducirTexto(cat.catnombre, lang),
        }))
      );
    }

    const noticiaTraducida = {
      ...noticia,

      // 🔹 Título
      noti_titulo:
        lang === 'es'
          ? noticia.noti_titulo
          : await traducirTexto(noticia.noti_titulo, lang),

      // 🔹 Descripción
      noti_descripcion:
        lang === 'es'
          ? noticia.noti_descripcion
          : await traducirTexto(noticia.noti_descripcion, lang),

      categorias: categoriasTraducidas,
    };

    res.json(noticiaTraducida);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener noticia' });
  }
};
  const updateNoticia = async (req, res) => {
    try {
      console.group('Datos recibidos en backend');
      console.log('req.body:', req.body); // 👈 Aquí ves todo lo que llega
      console.log('req.files:', req.files); // Opcional: imágenes nuevas
      console.groupEnd();
  
      const { noti_id } = req.params;
      const data = req.body;
      const files = req.files || [];
  
      const noticiaActualizada = await NoticiasModel.update(noti_id, data, files);
  
      if (!noticiaActualizada) {
        return res.status(404).json({ message: 'Noticia no encontrada' });
      }
  
      res.json(noticiaActualizada);
    } catch (error) {
      console.error('Error al actualizar noticia:', error);
      res.status(500).json({ message: 'Error al actualizar la noticia.' });
    }
  };
  const deleteNoticia = async (req, res) => {
    try {
      const { noti_id } = req.params;
  
      // En lugar de eliminar, desactivamos la noticia
      const resultado = await NoticiasModel.desactivar(noti_id);
  
      if (!resultado) {
        return res.status(404).json({ message: 'Noticia no encontrada' });
      }
  
      res.json(resultado);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error al desactivar la noticia' });
    }
  };
  const deleteImage = async (req,res) => {
    const client = await pool.connect();
    try {
      const { noti_id, mul_id } = req.params;
  
      // Verificar que pertenezca a la noticia (opcional pero recomendado)
      const checkQuery = `
        SELECT 1 FROM Multimedia 
        WHERE mul_id = $1 AND noti_id = $2;
      `;
      const checkResult = await client.query(checkQuery, [mul_id, noti_id]);
  
      if (checkResult.rowCount === 0) {
        return res.status(404).json({ message: 'Imagen no encontrada o no pertenece a esta noticia' });
      }
  
      // Eliminar la imagen de la base de datos
      const deleteQuery = `
        DELETE FROM Multimedia 
        WHERE mul_id = $1 AND noti_id = $2;
      `;
      await client.query(deleteQuery, [mul_id, noti_id]);
  
      res.json({ message: '✅ Imagen eliminada exitosamente' });
    } catch (error) {
      console.error('Error al eliminar imagen:', error);
      res.status(500).json({ message: '❌ Error interno del servidor' });
    } finally {
      client.release();
    }
  }
  const deleteNoticiaE = async (req, res) => {
    const { noti_id } = req.params;
  
    try {
      const result = await NoticiasModel.deleteNoticiaDefinitiva(noti_id);
      res.status(200).json(result);
    } catch (error) {
      console.error('Error al eliminar noticia:', error.message);
      res.status(500).json({ message: error.message || 'Error del servidor' });
    }
  };
  

 
  module.exports = {
    createNoticia,getAllInactivas,
    getAllNoticias,getAllVigentes,deleteImage,
    getNoticiaById,deleteNoticiaE,
    updateNoticia,
    deleteNoticia
  };