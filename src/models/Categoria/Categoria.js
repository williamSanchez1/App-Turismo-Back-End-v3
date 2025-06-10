const pool = require('../../config/db').pool;
class Categoria {
    static async getAllCategorias() {
        try {
          const result = await pool.query('SELECT * FROM Categoria');
          return result.rows;
        } catch (error) {
          throw error;
        }
      }
    
    
      static async getById(catid) {
        try {
          const result = await pool.query('SELECT * FROM Categoria WHERE catid = $1', [catid]);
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
      static async postCategoria(catnombre,catestado = true,caticono) {
        try {
          console.log('Datos recibidos en el modelo:', { catnombre, catestado ,caticono,}); // Depuración
    
          // Validar que los campos obligatorios no estén vacíos
          if (!catnombre ||  !catestado||  !caticono=== undefined) {
            throw new Error('Todos los campos son obligatorios');
          }
    
          const query = `
            INSERT INTO Categoria (catnombre, catestado,caticono) VALUES ($1, $2,$3) RETURNING *;
          `;
          const values = [
            catnombre,
            catestado,
            caticono,
            
          ];
    
          const result = await pool.query(query, values);
          return result.rows[0]; // Devuelve la categoría creada
        } catch (error) {
          throw error;
        }
      }
    
      static async putCategoria(catid, catnombre, catestado=true,caticono) {
        try {
          console.log('Datos recibidos en el modelo:', { catid, catnombre, catestado,caticono }); // Depuración
    
          // Validar que los campos obligatorios no estén vacíos
          if (!catid || !catnombre ||!caticono || catestado === undefined) {
            throw new Error('Todos los campos son obligatorios');
          }
    
          const query = `
            UPDATE Categoria
            SET
              catnombre = $1,
              catestado = $2,
              caticono = $3
            WHERE catid = $4
            RETURNING *;
          `;
          const values = [
            catnombre,
            catestado,
            caticono,
            catid,
          ];
    
          const result = await pool.query(query, values);
          return result.rows[0]; // Devuelve la categoría actualizada
        } catch (error) {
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

}
module.exports = Categoria;
