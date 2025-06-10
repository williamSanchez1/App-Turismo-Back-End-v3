const pool = require('../../config/db').pool;
const fs = require('fs');
const path = require('path');

class NoticiasModel {
    // Crear una noticia
    static async create2(data) {
      const client = await pool.connect();
    
      try {
        await client.query('BEGIN');
    
        let geoid = data.geoid;
    
        // Si no viene geoid, creamos una nueva geolocalización
        if (!geoid && data.geo_direccion && data.geoLatitud !== undefined && data.geoLongitud !== undefined) {
          const geoQuery = `
            INSERT INTO Geolocalizacion (
              geo_direccion,
              geoLatitud,
              geoLongitud
            ) VALUES ($1, $2, $3)
            RETURNING geoid;
          `;
    
          const geoValues = [
            data.geo_direccion,
            data.geoLatitud,
            data.geoLongitud
          ];
    
          const geoResult = await client.query(geoQuery, geoValues);
          geoid = geoResult.rows[0].geoid;
        }
    
        // Insertar la noticia
        const noticiaQuery = `
          INSERT INTO Noticias (
            noti_titulo,
            noti_descripcion,
            noti_fecha_inicio,
            noti_fecha_fin,
            geoid,
            userid,
            noti_estado
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING noti_id;
        `;
    
        const noticiaValues = [
          data.noti_titulo,
          data.noti_descripcion,
          data.noti_fecha_inicio || null,
          data.noti_fecha_fin || null,
          geoid || null,
          data.userid,
          true // noti_estado por defecto activo
        ];
    
        const noticiaResult = await client.query(noticiaQuery, noticiaValues);
        const noti_id = noticiaResult.rows[0].noti_id;
    
        // Agregar imágenes como multimedia
        if (Array.isArray(data.imagenes) && data.imagenes.length > 0) {
          for (const url of data.imagenes) {
            const multimediaQuery = `
              INSERT INTO Multimedia (
                noti_id,
                mul_tipo,
                mul_url
              ) VALUES ($1, $2, $3)
            `;
    
            const multimediaValues = [
              noti_id,
              'imagen', // tipo por defecto
              url
            ];
    
            await client.query(multimediaQuery, multimediaValues);
          }
        }
    
        // Asociar categorías si existen
        if (Array.isArray(data.catids) && data.catids.length > 0) {
          for (const catid of data.catids) {
            const categoriaQuery = `
              INSERT INTO Noticia_Categoria (noti_id, catid)
              VALUES ($1, $2)
            `;
    
            const categoriaValues = [noti_id, catid];
    
            await client.query(categoriaQuery, categoriaValues);
          }
        }
    
        await client.query('COMMIT');
        return { noti_id, geoid };
      } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error al crear noticia:', error.message);
        throw error;
      } finally {
        client.release();
      }
    }
    static async createNoticia(data, userid) {
      const {
        noti_titulo,
        noti_descripcion,
        noti_fecha_inicio,
        noti_fecha_fin,
        geo_direccion,
        geolatitud,
        geolongitud,
        catids // recibe como string o array
      } = data;
    
      const files = data.files || [];
    
      const client = await pool.connect();
    
      try {
        await client.query('BEGIN');
    
        let geoid = null;
    
        // Crear geolocalización si se proporciona dirección y coordenadas
        if (geo_direccion && geolatitud !== undefined && geolongitud !== undefined) {
          const geoQuery = `
            INSERT INTO Geolocalizacion (geo_direccion, geoLatitud, geoLongitud)
            VALUES ($1, $2, $3)
            RETURNING geoid;
          `;
          const geoValues = [geo_direccion, parseFloat(geolatitud), parseFloat(geolongitud)];
          const geoResult = await client.query(geoQuery, geoValues);
          geoid = geoResult.rows[0].geoid;
        }
    
        // Insertar noticia
        const noticiaQuery = `
          INSERT INTO Noticias (
            noti_titulo,
            noti_descripcion,
            noti_fecha_inicio,
            noti_fecha_fin,
            geoid,
            userid,
            noti_estado
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING noti_id;
        `;
    
        const noticiaValues = [
          noti_titulo,
          noti_descripcion,
          noti_fecha_inicio || null,
          noti_fecha_fin || null,
          geoid || null,
          userid,
          true
        ];
    
        const noticiaResult = await client.query(noticiaQuery, noticiaValues);
        const noti_id = noticiaResult.rows[0].noti_id;
    
        // ---- Aquí viene la corrección importante ----
        let parsedCatids = [];
    
        if (typeof catids === 'string') {
          try {
            parsedCatids = JSON.parse(catids);
          } catch (e) {
            parsedCatids = [];
          }
        } else if (Array.isArray(catids)) {
          parsedCatids = catids;
        }
    
        // Solo continuar si hay categorías válidas
        if (Array.isArray(parsedCatids) && parsedCatids.length > 0) {
          const validCatids = parsedCatids
            .map(id => parseInt(id, 10))
            .filter(id => !isNaN(id));
    
          for (const catid of validCatids) {
            await client.query(
              'INSERT INTO Noticia_Categoria (noti_id, catid) VALUES ($1, $2)',
              [noti_id, catid]
            );
          }
        }
    
        // Subir multimedia
        if (files && files.length > 0) {
          for (const file of files) {
            const filePath = `/uploads/${file.filename}`;
            await client.query(
              'INSERT INTO Multimedia (noti_id, mul_tipo, mul_url,estado_revision) VALUES ($1, $2, $3,$4)',
              [noti_id, 'imagen', filePath,'aceptado']
            );
          }
        }
    
        await client.query('COMMIT');
        return { noti_id, geoid };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    // Obtener todas las noticias visibles actualmente
  static async getAllActive() {
  const query = `
    SELECT 
      n.*,
      g.geoLatitud,
      g.geoLongitud,
      (
        SELECT json_agg(json_build_object('catid', c.catid, 'catnombre', c.catnombre))
        FROM Noticia_Categoria nc
        JOIN Categoria c ON nc.catid = c.catid
        WHERE nc.noti_id = n.noti_id
      ) AS categorias,
      (
        SELECT json_agg(json_build_object('mul_id', m.mul_id, 'mul_tipo', m.mul_tipo, 'mul_url', m.mul_url))
        FROM Multimedia m
        WHERE m.noti_id = n.noti_id
      ) AS multimedia
    FROM Noticias n
    LEFT JOIN Geolocalizacion g ON n.geoid = g.geoId
    WHERE 
      n.noti_estado = TRUE
      AND now()::DATE BETWEEN n.noti_fecha_inicio AND n.noti_fecha_fin;
  `;

  const result = await pool.query(query);
  return result.rows;
}
    static async getAllActivasAdmin() {
      const query = `
    SELECT 
  n.*,
  g.geo_direccion,
  g.geoLatitud,
  g.geoLongitud,
  (
    SELECT json_agg(DISTINCT c_inner)
    FROM (
      SELECT DISTINCT c.catid, c.catnombre
      FROM Categoria c
      INNER JOIN Noticia_Categoria nc ON c.catid = nc.catid
      WHERE nc.noti_id = n.noti_id
    ) AS c_inner
  ) AS categorias,
  (
    SELECT json_agg(DISTINCT m_inner)
    FROM (
      SELECT DISTINCT m.mul_id, m.mul_tipo, m.mul_url
      FROM Multimedia m
      WHERE m.noti_id = n.noti_id
    ) AS m_inner
  ) AS multimedia,
  CASE
    WHEN n.noti_estado = false THEN 'cancelada'
    WHEN CURRENT_DATE > n.noti_fecha_fin THEN 'vencida'
    WHEN CURRENT_DATE BETWEEN n.noti_fecha_inicio AND n.noti_fecha_fin THEN 'activa'
    WHEN CURRENT_DATE + INTERVAL '3 days' >= n.noti_fecha_fin THEN 'próxima_a_vencer'
    ELSE 'inactiva'
  END AS estado_vigencia
FROM Noticias n
LEFT JOIN Geolocalizacion g ON n.geoid = g.geoId
GROUP BY n.noti_id,g.geo_direccion, g.geoLatitud, g.geoLongitud 
ORDER BY n.noti_id DESC;
      `;
  
      const result = await pool.query(query);
      return result.rows;
    }



   static async getAllInactive() {
  const query = `
    SELECT 
      n.*,
      g.geoLatitud,
      g.geoLongitud,
      (
        SELECT json_agg(json_build_object('catid', c.catid, 'catnombre', c.catnombre))
        FROM Noticia_Categoria nc
        JOIN Categoria c ON nc.catid = c.catid
        WHERE nc.noti_id = n.noti_id
      ) AS categorias,
      (
        SELECT json_agg(json_build_object('mul_id', m.mul_id, 'mul_tipo', m.mul_tipo, 'mul_url', m.mul_url))
        FROM Multimedia m
        WHERE m.noti_id = n.noti_id
      ) AS multimedia
    FROM Noticias n
    LEFT JOIN Geolocalizacion g ON n.geoid = g.geoId
    WHERE n.noti_estado = FALSE;
  `;

  const result = await pool.query(query);
  return result.rows;
}


    // Obtener una noticia por ID
    static async getById(noti_id) {
  const query = `
    SELECT 
      n.*,
      g.geoLatitud,
      g.geoLongitud,
      json_agg(DISTINCT jsonb_build_object('catid', c.catid, 'catnombre', c.catnombre)) AS categorias,
      json_agg(DISTINCT jsonb_build_object('mul_id', m.mul_id, 'mul_tipo', m.mul_tipo, 'mul_url', m.mul_url)) AS multimedia
    FROM Noticias n
    LEFT JOIN Geolocalizacion g ON n.geoid = g.geoId
    LEFT JOIN Noticia_Categoria nc ON n.noti_id = nc.noti_id
    LEFT JOIN Categoria c ON nc.catid = c.catid
    LEFT JOIN Multimedia m ON n.noti_id = m.noti_id
    WHERE n.noti_id = $1
    GROUP BY n.noti_id, g.geoLatitud, g.geoLongitud;
  `;

  const result = await pool.query(query, [noti_id]);
  return result.rows[0];
}
  
    // Actualizar una noticia
    
    static async update(noti_id, data, files) {
      const client = await pool.connect();
    
      try {
        await client.query('BEGIN');
    
        // -----------------------------
        // 1. Manejo de geolocalización
        // -----------------------------
        const geoDireccionNueva = data.geo_direccion;
        const geolatitudNueva = data.geolatitud !== undefined ? parseFloat(data.geolatitud) : undefined;
        const geolongitudNueva = data.geolongitud !== undefined ? parseFloat(data.geolongitud) : undefined;
    
        const hayAlgunDatoDeUbicacion = 
          geoDireccionNueva !== undefined || 
          geolatitudNueva !== undefined || 
          geolongitudNueva !== undefined;
    
        let tieneDatosCompletos = false;
    
        if (hayAlgunDatoDeUbicacion) {
          tieneDatosCompletos = Boolean(
            geoDireccionNueva && 
            geolatitudNueva !== undefined && 
            !isNaN(geolatitudNueva) && 
            geolongitudNueva !== undefined && 
            !isNaN(geolongitudNueva)
          );
    
          if (!tieneDatosCompletos) {
            throw new Error('Faltan datos de ubicación. Todos los campos deben estar completos.');
          }
        }
    
        // 👇 Solo actualiza geolocalización si vienen datos nuevos
        if (tieneDatosCompletos) {
          let geoid = data.geoid;
    
          if (!geoid) {
            // Insertar nueva geolocalización
            const geoQuery = `
              INSERT INTO Geolocalizacion (geo_direccion, geolatitud, geolongitud)
              VALUES ($1, $2, $3)
              RETURNING geoid;
            `;
            const geoValues = [geoDireccionNueva, geolatitudNueva, geolongitudNueva];
            const geoResult = await client.query(geoQuery, geoValues);
            geoid = geoResult.rows[0].geoid;
          } else {
            // Actualizar geolocalización existente
            const updateGeoQuery = `
              UPDATE Geolocalizacion 
              SET geo_direccion = $1, geolatitud = $2, geolongitud = $3 
              WHERE geoid = $4
            `;
            await client.query(updateGeoQuery, [
              geoDireccionNueva,
              geolatitudNueva,
              geolongitudNueva,
              geoid
            ]);
          }
    
          await client.query(`UPDATE Noticias SET geoid = $1 WHERE noti_id = $2`, [geoid, noti_id]);
        }
    
        // -----------------------------
        // 2. Actualizar campos principales de la noticia
        // -----------------------------
        const noticiaQuery = `
          UPDATE Noticias
          SET 
            noti_titulo = COALESCE($1, noti_titulo),
            noti_descripcion = COALESCE($2, noti_descripcion),
            noti_fecha_inicio = COALESCE($3, noti_fecha_inicio),
            noti_fecha_fin = COALESCE($4, noti_fecha_fin),
            noti_estado = true
          WHERE noti_id = $5
          RETURNING *;
        `;
    
        const values = [
          data.noti_titulo || null,
          data.noti_descripcion || null,
          data.noti_fecha_inicio || null,
          data.noti_fecha_fin || null,
    
          noti_id
        ];
    
        const result = await client.query(noticiaQuery, values);
    
        if (result.rows.length === 0) {
          throw new Error('No se encontró la noticia');
        }
    
        // -----------------------------
        // 3. Actualizar categorías
        // -----------------------------
        if (data.catids) {
          try {
            await client.query('DELETE FROM Noticia_Categoria WHERE noti_id = $1', [noti_id]);
    
            const parsedCatids = typeof data.catids === 'string' 
              ? JSON.parse(data.catids).map(id => parseInt(id, 10)) 
              : data.catids.map(id => parseInt(id, 10));
    
            for (const catid of parsedCatids) {
              if (!isNaN(catid)) {
                await client.query(
                  'INSERT INTO Noticia_Categoria (noti_id, catid) VALUES ($1, $2)',
                  [noti_id, catid]
                );
              }
            }
          } catch (error) {
            console.error('Error al actualizar categorías:', error.message);
            throw error;
          }
        }
    
        // -----------------------------
        // 4. Actualizar imágenes (si hay nuevas)
        // -----------------------------
        if (files && files.length > 0) {
          for (const file of files) {
            const filePath = `/uploads/${file.filename}`;
            await client.query(
              'INSERT INTO Multimedia (noti_id, mul_tipo, mul_url) VALUES ($1, $2, $3)',
              [noti_id, 'imagen', filePath]
            );
          }
        }
    
        // -----------------------------
        // 5. Confirmar transacción
        // -----------------------------
        await client.query('COMMIT');
    
        return result.rows[0];
    
      } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error al actualizar noticia:', error.message);
        throw error;
      } finally {
        client.release();
      }
    }
    
  static async desactivar(noti_id) {
        const query = `
          UPDATE Noticias
          SET noti_estado = FALSE
          WHERE noti_id = $1
          RETURNING *;
        `;

  const result = await pool.query(query, [noti_id]);

  if (result.rows.length === 0) {
    throw new Error('Noticia no encontrada');
  }

  return result.rows[0];
}
    // Eliminar una noticia
    static async delete(noti_id) {
      const query = `
        DELETE FROM Noticias
        WHERE noti_id = $1
        RETURNING *;
      `;
  
      const result = await pool.query(query, [noti_id]);
      return result.rows[0];
    }




  static async deleteNoticiaDefinitiva(noti_id) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Obtener geoid y multimedia
      const noticiaResult = await client.query(
        'SELECT geoid FROM Noticias WHERE noti_id = $1',
        [noti_id]
      );

      if (noticiaResult.rowCount === 0) {
        throw new Error('Noticia no encontrada');
      }

      const geoid = noticiaResult.rows[0].geoid;

      // Eliminar archivos multimedia del disco
      const multimediaResult = await client.query(
        'SELECT mul_url FROM Multimedia WHERE noti_id = $1',
        [noti_id]
      );

      for (const row of multimediaResult.rows) {
        const filePath = path.join(__dirname, '..', row.mul_url);
        fs.unlink(filePath, err => {
          if (err) {
            console.warn(`No se pudo eliminar archivo: ${filePath}`);
          }
        });
      }

      // Eliminar multimedia
      await client.query('DELETE FROM Multimedia WHERE noti_id = $1', [noti_id]);

      // Eliminar relación con categorías
      await client.query('DELETE FROM Noticia_Categoria WHERE noti_id = $1', [noti_id]);

      // Eliminar la noticia
      await client.query('DELETE FROM Noticias WHERE noti_id = $1', [noti_id]);

      // Verificar si se puede eliminar la geolocalización
      if (geoid) {
        const geoCount = await client.query(
          'SELECT COUNT(*) FROM Noticias WHERE geoid = $1',
          [geoid]
        );

        if (parseInt(geoCount.rows[0].count) === 0) {
          await client.query('DELETE FROM Geolocalizacion WHERE geoid = $1', [geoid]);
        }
      }

      await client.query('COMMIT');
      return { success: true, message: 'Noticia eliminada correctamente' };

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;

    } finally {
      client.release();
    }
  }
}
module.exports = NoticiasModel;