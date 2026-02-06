const pool = require('../../config/db').pool;
class Categoria {
    static async getAllCategorias() {
        try {
          const result = await pool.query('SELECT * FROM Categoria ORDER BY catnombre ASC');
          return result.rows;
        } catch (error) {
          throw error;
        }
      }
    
    
      static async getById(catid) {
        try {
          const result = await pool.query('SELECT * FROM Categoria WHERE catid = $1 ORDER BY catnombre ASC', [catid]);
          return result.rows[0]; // Devolver solo el primer resultado
        } catch (error) {
          throw error;
        }
      }
      static async getLugaresTuristicosPorCategoria(catid) {
        try {
          // Validar que se haya proporcionado un categoryId
          if (!catid) {
            throw new Error('El parámetro categoriaId es requerido');
          }
      
          // Consulta SQL actualizada
          const query = `
            SELECT 
              lt.lutuid, 
              lt.lututitulo, 
              lt.lutudescripcion, 
              lt.lutu_fecha, 
              lt.lutuhorainicio, 
              lt.lutuhorafin, 
              lt.lutu_estado, 
              g.geoLatitud AS latitud, 
              g.geoLongitud AS longitud,
              c.catNombre AS categoria_nombre
            FROM 
              LugarTuristico lt
            LEFT JOIN 
              Geolocalizacion g
            ON 
              lt.geoid = g.geoId
            LEFT JOIN 
              Categoria c
            ON 
              lt.catid = c.catId
            WHERE 
              lt.catid = $1;
          `;
      
          // Ejecutar la consulta
          const result = await pool.query(query, [catid]);
      
          // Devolver todos los resultados
          return result.rows;
        } catch (error) {
          console.error('Error al obtener lugares turísticos por categoría:', error);
          throw error; // Relanza el error para que sea manejado por el controlador
        }
      }

      static async getCategoriasConLugaresv2() {
        try {
          const query = `
            SELECT 
              c.catid,
              c.catnombre,
              lt.lutuid,
              lt.lututitulo,
              lt.lutudescripcion,
              lt.lutu_fecha,
              lt.lutuhorainicio,
              lt.lutuhorafin,
              lt.visitas,
              lt.lutu_estado,
              g.geoLatitud AS latitud,
              g.geoLongitud AS longitud,
              COALESCE(
                json_agg(
                  json_build_object(
                    'mul_id', m.mul_id,
                    'lutuid', m.lutuid,
                    'mul_tipo', m.mul_tipo,
                    'mul_url', m.mul_url,
                    'mul_estado', m.mul_estado
                  )
                ) FILTER (WHERE m.mul_id IS NOT NULL),
                '[]'
              ) AS multimedia
            FROM 
              Categoria c
            LEFT JOIN 
              LugarTuristico lt
            ON 
              c.catid = lt.catid
            LEFT JOIN 
              Geolocalizacion g
            ON 
              lt.geoid = g.geoId
            LEFT JOIN 
              Multimedia m
            ON 
              lt.lutuid = m.lutuid
            WHERE 
              lt.lutu_estado = TRUE
            GROUP BY 
              c.catid, c.catnombre, lt.lutuid, lt.lututitulo, lt.lutudescripcion,
              lt.lutu_fecha, lt.lutuhorainicio, lt.lutuhorafin,lt.visitas, lt.lutu_estado,
              g.geoLatitud, g.geoLongitud
            ORDER BY 
              c.catid, lt.lutuid;
          `;
    
          const result = await pool.query(query);
    
          // Agrupar los resultados por categoría
          const categorias = {};
          result.rows.forEach((row) => {
            if (!categorias[row.catnombre]) {
              categorias[row.catnombre] = {
                catid: row.catid,
                catnombre: row.catnombre,
                lugares: [],
              };
            }
    
            if (row.lutuid) {
              categorias[row.catnombre].lugares.push({
                lutuid: row.lutuid,
                lututitulo: row.lututitulo,
                lutudescripcion: row.lutudescripcion,
                lutu_fecha: row.lutu_fecha,
                lutuhorainicio: row.lutuhorainicio,
                lutuhorafin: row.lutuhorafin,
                visitas:row.visitas,
                lutu_estado: row.lutu_estado,
                latitud: row.latitud,
                longitud: row.longitud,
                multimedia: row.multimedia // Incluir multimedia
              });
            }
          });
    
          // Convertir el objeto en un array
          return Object.values(categorias);
        } catch (error) {
          console.error('Error al obtener categorías con lugares:', error);
          throw error;
        }
      }
      static async getCategoriasPrincipales() {
  try {
    const query = `
      SELECT 
        catid,
        catnombre,
        catestado,
        cat_tipo,
        catid_padre
       
      FROM categoria
      WHERE cat_tipo = 'principal'
      ORDER BY catnombre;
    `;
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    console.error('Error al obtener categorías principales:', error.message);
    throw error;
  }
}
      static async postCategoria({ catnombre, catestado = true, cat_tipo, catid_padre }) {
        try {
          // Validación de campos obligatorios
          if (!catnombre || cat_tipo === undefined) {
            throw new Error('catnombre y cat_tipo son obligatorios');
          }

          let query;
          let values;

          if (cat_tipo === 'principal') {
            // Categoría principal
            query = `
              INSERT INTO Categoria (catnombre, catestado, cat_tipo)
              VALUES ($1, $2, $3)
              RETURNING *;
            `;
            values = [catnombre, catestado, 'principal'];
          } else if (cat_tipo === 'derivada') {
            // Categoría derivada → necesita catid_padre
            if (!catid_padre) {
              throw new Error('catid_padre es obligatorio para categorías derivadas');
            }
            query = `
              INSERT INTO Categoria (catnombre, catestado, cat_tipo, catid_padre)
              VALUES ($1, $2, $3, $4)
              RETURNING *;
            `;
            values = [catnombre, catestado, 'derivada', catid_padre];
          } else {
            throw new Error('cat_tipo debe ser "principal" o "derivada"');
          }

          const result = await pool.query(query, values);
          return result.rows[0];
        } catch (error) {
          console.error('Error al crear categoría:', error.message);
          throw error;
        }
      }
    
      static async putCategoria(catid, catnombre, catestado = true, cat_tipo, catid_padre = null) {
        try {
          console.log('Datos recibidos en el modelo:', {
            catid,
            catnombre,
            catestado,
            cat_tipo,
            catid_padre,
          });

          // Verificar existencia de la categoría a actualizar
          const checkQuery = 'SELECT * FROM categoria WHERE catid = $1';
          const checkResult = await pool.query(checkQuery, [catid]);

          if (!checkResult.rows.length) {
            return null;
          }

          let query = '';
          let values = [];

          if (cat_tipo === 'principal') {
            query = `
              UPDATE Categoria
              SET 
                catnombre = $1,
                catestado = $2,
                cat_tipo = $3
              WHERE catid = $4
              RETURNING *;
            `;
            values = [catnombre, catestado, 'principal', catid];
          } else if (cat_tipo === 'derivada') {
            query = `
              UPDATE Categoria
              SET 
                catnombre = $1,
                catestado = $2,
                cat_tipo = $3,
                catid_padre = $4
              WHERE catid = $5
              RETURNING *;
            `;
            values = [catnombre, catestado, 'derivada', catid_padre, catid];
          } else {
            throw new Error('cat_tipo debe ser "principal" o "derivada"');
          }

          const result = await pool.query(query, values);

          return result.rows[0];
        } catch (error) {
          console.error('Error al actualizar categoría:', error.message);
          throw error;
        }
      }
    
      static async deleteLogico(catid) {
        try {
          console.log('Eliminando categoría lógicamente con ID:', catid); // Depuración
    
          const query = `
            UPDATE Categoria
            SET catestado = false
            WHERE catid = $1
            RETURNING *;
          `;
          const values = [catid];
    
          const result = await pool.query(query, values);
          return result.rows[0]; // Devuelve la categoría marcada como eliminada
        } catch (error) {
          throw error;
        }
      }

      static async getDerivadasByPrincipal(catid_principal)  {
          const query = `
            SELECT catid, catnombre
            FROM categoria
            WHERE cat_tipo = 'derivada' AND catid_padre = $1
          `;
          const result = await pool.query(query, [catid_principal]);
          return result.rows;
      }

        // Obtener lugares por lista de catid
     static async getLugaresByCategorias(categoriaIds) {
      const query = `
      WITH RECURSIVE categorias_derivadas AS (
        SELECT catid FROM categoria WHERE catid = ANY($1)
        UNION ALL
        SELECT c.catid
        FROM categoria c
        INNER JOIN categorias_derivadas cd ON c.catid_padre = cd.catid
      )
      SELECT 
        lt.lutuid,
        lt.lututitulo,
        lt.lutudescripcion,
        lt.lutu_fecha,
        lt.lutuHoraInicio,
        lt.lutuHoraFin,
        lt.lutupropietario,
        lt.lututelefono,
        lt.lutu_estado,
        lt.lutucorreo,
        lt.visitas,
        g.geoid,
        g.geoLatitud AS geo_latitud,
        g.geoLongitud AS geo_longitud,
        g.geo_direccion,
        g.geo_tipo_lugar,
        g.geo_radio_busqueda,
        (
          SELECT ca.ca_calificacion
          FROM calificacion_admin ca
          WHERE ca.lutuid = lt.lutuid
        ) AS calificacion_admin,
        (
          SELECT COALESCE(json_agg(DISTINCT jsonb_build_object(
            'catid', c.catid,
            'catnombre', c.catnombre
          )), '[]')
          FROM Lugar_Categoria lc
          JOIN Categoria c ON lc.catid = c.catid
          WHERE lc.lutuid = lt.lutuid
        ) AS categorias,
        (
          SELECT COALESCE(json_agg(jsonb_build_object(
            'mul_id', m.mul_id,
            'mul_tipo', m.mul_tipo,
            'mul_url', m.mul_url,
            'mul_estado', m.mul_estado
          ) ORDER BY m.mul_id), '[]')
          FROM Multimedia m
          WHERE m.lutuid = lt.lutuid
        ) AS multimedia
      FROM LugarTuristico lt
      LEFT JOIN Geolocalizacion g ON lt.geoid = g.geoid
      WHERE lt.lutu_estado = TRUE
        AND EXISTS (
          SELECT 1
          FROM Lugar_Categoria lc
          WHERE lc.lutuid = lt.lutuid
            AND lc.catid IN (SELECT catid FROM categorias_derivadas)
        )
      GROUP BY 
        lt.lutuid,
        g.geoid
      ORDER BY lt.lututitulo;
    `;

      try {
        const result = await pool.query(query, [categoriaIds]);
        return result.rows;
      } catch (error) {
        console.error('Error al obtener lugares:', error.message);
        throw new Error('No se pudieron obtener los lugares turísticos');
      }
}
static async getSubcategoriasDerivadas(catid) {
  const query = `
    WITH RECURSIVE categorias_derivadas AS (
      SELECT catid, catnombre FROM categoria WHERE catid = $1
      UNION ALL
      SELECT c.catid, c.catnombre
      FROM categoria c
      INNER JOIN categorias_derivadas cd ON c.catid_padre = cd.catid
    )
    SELECT * FROM categorias_derivadas WHERE catid != $1;
  `;
  const result = await pool.query(query, [catid]);
  return result.rows;
}

}
module.exports = Categoria;
