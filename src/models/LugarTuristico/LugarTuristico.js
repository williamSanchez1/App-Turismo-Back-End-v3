const pool = require('../../config/db').pool;

class LugarTuristico {
  
   // Obtener todos los lugares turísticos de un usuario
   static async obtenerLugaresPorUsuariovf(userid) {
    const query = `
      SELECT 
        lt.lutuid,
        lt.userid,
        lt.lututitulo,
        lt.lutudescripcion,
        lt.lutu_fecha,
        lt.lutuhorainicio,
        lt.lutuhorafin,
        lt.lutu_estado,
        lt.lutupropietario,
        lt.lututelefono,
        lt.lutucorreo,
        g.geoid,
        g.geolatitud,
        g.geolongitud,
        g.geo_direccion,
        g.geo_tipo_lugar,
        g.geo_radio_busqueda,
        json_agg(json_build_object(
          'catId', c.catid,
          'catNombre', c.catnombre
        )) FILTER (WHERE c.catid IS NOT NULL) AS categorias
      FROM LugarTuristico lt
      LEFT JOIN Geolocalizacion g ON lt.geoid = g.geoId
      LEFT JOIN Lugar_Categoria lc ON lt.lutuid = lc.lutuid
      LEFT JOIN Categoria c ON lc.catid = c.catid
      WHERE lt.userid = $1 AND lt.lutu_estado = TRUE
      GROUP BY
        lt.lutuid,
        lt.userid,
        lt.lututitulo,
        lt.lutudescripcion,
        lt.lutu_fecha,
        lt.lutuhorainicio,
        lt.lutuhorafin,
        lt.lutu_estado,
        lt.lutupropietario,
        lt.lututelefono,
        lt.lutucorreo,
        g.geoId,
        g.geolatitud,
        g.geolongitud,
        g.geo_direccion,
        g.geo_tipo_lugar,
        g.geo_radio_busqueda
      ORDER BY lt.lututitulo;
    `;
  
    try {
      const result = await pool.query(query, [userid]);
      return result.rows;
    } catch (error) {
      throw new Error(`Error al obtener lugares turísticos del usuario: ${error.message}`);
    }
  }


  // Editar un lugar turístico
  static async editarLugarTuristico(lutuid, lugarData) {
    const {
      geoid,
      geo_direccion,
      geoLatitud,
      geoLongitud,
      catids = [], // Ahora aceptamos múltiples categorías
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
  
    const client = await pool.connect();
  
    try {
      await client.query('BEGIN');
  
      // Actualizar Geolocalizacion
      const geoQuery = `
        UPDATE Geolocalizacion
        SET 
          geo_direccion = $1,
          geoLatitud = $2,
          geoLongitud = $3
        WHERE geoId = $4
        RETURNING *
      `;
      const geoResult = await client.query(geoQuery, [
        geo_direccion,
        geoLatitud,
        geoLongitud,
        geoid
      ]);
  
      if (geoResult.rows.length === 0) {
        throw new Error('No se encontró la geolocalización para actualizar');
      }
  
      // Actualizar LugarTuristico
      const lugarQuery = `
        UPDATE LugarTuristico
        SET 
          geoid = $1,
          lututitulo = $2,
          lutudescripcion = $3,
          lutu_fecha = $4,
          lutuhorainicio = $5,
          lutuhorafin = $6,
          lutu_estado = $7,
          lutupropietario = $8,
          lututelefono = $9,
          lutucorreo = $10
        WHERE lutuid = $11
        RETURNING *
      `;
      const lugarResult = await client.query(lugarQuery, [
        geoid,
        lututitulo,
        lutudescripcion,
        lutu_fecha,
        lutuhorainicio,
        lutuhorafin,
        lutu_estado,
        lutupropietario || null,
        lututelefono || null,
        lutucorreo,
        lutuid
      ]);
  
      if (lugarResult.rows.length === 0) {
        throw new Error('No se encontró el lugar turístico para actualizar');
      }
  
      // Eliminar categorías anteriores
      await client.query(`DELETE FROM Lugar_Categoria WHERE lutuid = $1`, [lutuid]);
  
      // Insertar nuevas categorías si existen
      if (catids && Array.isArray(catids) && catids.length > 0) {
        const insertQuery = `
          INSERT INTO Lugar_Categoria (lutuid, catid)
          VALUES ($1, $2)
        `;
  
        for (const catid of catids) {
          await client.query(insertQuery, [lutuid, catid]);
        }
      }
  
      await client.query('COMMIT');
  
      // Devolver lugar actualizado con todos los datos
      const finalQuery = `
        SELECT 
          lt.lutuid,
          lt.userid,
          lt.lututitulo,
          lt.lutudescripcion,
          lt.lutu_fecha,
          lt.lutuhorainicio,
          lt.lutuhorafin,
          lt.lutu_estado,
          lt.lutupropietario,
          lt.lututelefono,
          lt.lutucorreo,
          g.geoId,
          g.geo_direccion,
          g.geoLatitud,
          g.geoLongitud,
          json_agg(json_build_object(
            'catid', c.catid,
            'catnombre', c.catnombre
          )) FILTER (WHERE c.catid IS NOT NULL) AS categorias
        FROM LugarTuristico lt
        LEFT JOIN Geolocalizacion g ON lt.geoid = g.geoId
        LEFT JOIN Lugar_Categoria lc ON lt.lutuid = lc.lutuid
        LEFT JOIN Categoria c ON lc.catid = c.catid
        WHERE lt.lutuid = $1
        GROUP BY lt.lutuid, g.geoId;
      `;
  
      const result = await client.query(finalQuery, [lutuid]);
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw new Error(`Error al editar lugar turístico: ${error.message}`);
    } finally {
      client.release();
    }
  }

  // Eliminar un lugar turístico
  static async eliminarLugarTuristico(lutuid) {
    const query = `
      UPDATE LugarTuristico
      SET lutu_estado = FALSE
      WHERE lutuid = $1
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [lutuid]);
      return result.rows[0]; // Devuelve el lugar actualizado o null si no existe
    } catch (error) {
      throw new Error(`Error al eliminar lugar turístico: ${error.message}`);
    }
  }

static async getAll() {
  try {
    const query = `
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
      ORDER BY lt.lututitulo;
    `;

    const result = await pool.query(query);

    // 👇 Solo parsea si es string; si ya es objeto, déjalo así
    return result.rows.map(row => ({
      ...row,
      categorias: typeof row.categorias === 'string' 
        ? JSON.parse(row.categorias) 
        : Array.isArray(row.categorias) ? row.categorias : [],
      multimedia: typeof row.multimedia === 'string' 
        ? JSON.parse(row.multimedia) 
        : Array.isArray(row.multimedia) ? row.multimedia : []
    }));
  } catch (error) {
    console.error('Error al obtener lugares turísticos:', error);
    throw new Error('No se pudieron obtener los lugares turísticos');
  }
}


  static async findAll() {
  const query = `
    SELECT 
      lt.lutuid,
      lt.userid,
      lt.lututitulo,
      lt.lutudescripcion,
      lt.lutu_fecha,
      lt.lutuhorainicio AS lutuHoraInicio,
      lt.lutuhorafin AS lutuHoraFin,
      lt.lutu_estado,
      lt.lutupropietario,
      lt.lututelefono,
      lt.lutucorreo,
      g.geoid AS geoId,
      g.geolatitud AS geoLatitud,
      g.geolongitud AS geoLongitud,
      g.geo_direccion,
      g.geo_tipo_lugar,
      g.geo_radio_busqueda,
      caadmin.ca_calificacion,
      json_agg(
        json_build_object('catid', c.catid, 'catnombre', c.catnombre)
      ) FILTER (WHERE c.catid IS NOT NULL) AS categorias,
      json_agg(
        json_build_object('mul_id', m.mul_id, 'mul_tipo', m.mul_tipo, 'mul_url', m.mul_url, 'mul_estado', m.mul_estado)
      ) FILTER (WHERE m.mul_id IS NOT NULL) AS multimedia
    FROM lugarturistico lt
    LEFT JOIN geolocalizacion g ON lt.geoid = g.geoid
    LEFT JOIN calificacion_admin caadmin ON lt.lutuid = caadmin.lutuid
    LEFT JOIN lugar_categoria lc ON lt.lutuid = lc.lutuid
    LEFT JOIN categoria c ON lc.catid = c.catid
    LEFT JOIN multimedia m ON lt.lutuid = m.lutuid
    WHERE lt.lutu_estado = TRUE
    GROUP BY
      lt.lutuid,
      lt.userid,
      lt.lututitulo,
      lt.lutudescripcion,
      lt.lutu_fecha,
      lt.lutuhorainicio,
      lt.lutuhorafin,
      lt.lutu_estado,
      lt.lutupropietario,
      lt.lututelefono,
      lt.lutucorreo,
      g.geoid,
      g.geolatitud,
      g.geolongitud,
      g.geo_direccion,
      g.geo_tipo_lugar,
      g.geo_radio_busqueda,
      caadmin.ca_calificacion
    ORDER BY lt.lututitulo;
  `;

  try {
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    throw new Error(`Error al listar lugares turísticos: ${error.message}`);
  }
}
   // Buscar lugar turístico por ID
 static async findById(lutuid) {
  const query = `
    SELECT 
      lt.lutuid,
      lt.userid,
      lt.lututitulo,
      lt.lutudescripcion,
      lt.lutu_fecha,
      lt.lutuhorainicio,
      lt.lutuhorafin,
      lt.lutu_estado,
      lt.visitas,
      lt.lutupropietario,
      lt.lututelefono,
      lt.lutucorreo, 
      g.geoId,
      g.geoLatitud AS geo_latitud,
      g.geoLongitud AS geo_longitud,
      g.geo_direccion,
      g.geo_tipo_lugar,
      g.geo_radio_busqueda,
      caadmin.ca_calificacion, 
      json_agg(json_build_object(
        'catId', c.catid,
        'catNombre', c.catnombre,
        'catEstado', c.catestado
      )) FILTER (WHERE c.catid IS NOT NULL) AS categorias
    FROM LugarTuristico lt
    LEFT JOIN Geolocalizacion g ON lt.geoid = g.geoId
    LEFT JOIN calificacion_admin caadmin ON lt.lutuid = caadmin.lutuid  -- 👈 ¡Nuevo JOIN!
    LEFT JOIN Lugar_Categoria lc ON lt.lutuid = lc.lutuid
    LEFT JOIN Categoria c ON lc.catid = c.catid
    WHERE lt.lutuid = $1 AND lt.lutu_estado = TRUE
    GROUP BY
      lt.lutuid,
      lt.userid,
      lt.lututitulo,
      lt.lutudescripcion,
      lt.lutu_fecha,
      lt.lutuhorainicio,
      lt.lutuhorafin,
      lt.lutu_estado,
      lt.visitas,
      lt.lutupropietario,
      lt.lututelefono,
      lt.lutucorreo,
      g.geoId,
      g.geoLatitud,
      g.geoLongitud,
      g.geo_direccion,
      g.geo_tipo_lugar,
      g.geo_radio_busqueda,
      caadmin.ca_calificacion;  
  `;

  try {
    const result = await pool.query(query, [lutuid]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error al obtener lugar turístico: ${error.message}`);
  }
}
 static async buscarPorNombre(termino) {
  const query = `
    SELECT 
      lt.lutuid,
      lt.lututitulo,
      lt.lutudescripcion,
      lt.lutu_fecha,
      lt.lutuhorainicio,
      lt.lutuhorafin,
      lt.lutupropietario,
      lt.lututelefono,
      lt.lutucorreo,
      g.geolatitud,
      g.geolongitud,
      g.geo_direccion AS geodireccion,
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
        WHERE m.lutuid = lt.lutuid AND m.mul_estado = TRUE
      ) AS multimedia
    FROM LugarTuristico lt
    LEFT JOIN Geolocalizacion g ON lt.geoid = g.geoid
    WHERE lt.lutu_estado = TRUE AND lt.lututitulo ILIKE $1
    ORDER BY lt.lututitulo ASC;
  `;

  const values = [`%${termino}%`];

  try {
    const result = await pool.query(query, values);
    return result.rows;
  } catch (error) {
    throw new Error(`Error al buscar lugares por nombre: ${error.message}`);
  }
}
static async filtrarPorCategorias(categorias) {
  const placeholders = categorias.map((_, i) => `$${i + 1}`).join(', ');

  const query = `
    SELECT 
      lt.lutuid,
      lt.lututitulo,
      lt.lutudescripcion,
      lt.lutu_fecha,
      lt.lutuhorainicio,
      lt.lutuhorafin,
      lt.lutupropietario,
      lt.lututelefono,
      lt.lutucorreo,
      lt.visitas,
      COALESCE(caa.ca_calificacion, 0) AS calificacion_admi,
      g.geoLatitud AS geolatitud,
      g.geoLongitud AS geolongitud,
      g.geo_direccion AS geodireccion,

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
        WHERE m.lutuid = lt.lutuid AND m.mul_estado = TRUE
      ) AS multimedia
    FROM LugarTuristico lt
    LEFT JOIN Geolocalizacion g ON lt.geoid = g.geoid 
    LEFT JOIN calificacion_admin caa ON lt.lutuid = caa.lutuid 
    WHERE lt.lutu_estado = TRUE
      AND lt.lutuid IN (
        SELECT DISTINCT lc.lutuid
        FROM Lugar_Categoria lc
        INNER JOIN Categoria c ON lc.catid = c.catid
        WHERE c.catnombre ILIKE ANY(ARRAY[${placeholders}])
      )
    ORDER BY lt.lututitulo ASC;
  `;

  const values = categorias.map(cat => `%${cat}%`);

  try {
    const result = await pool.query(query, values);
    console.log("Primera fila de resultado:", result.rows[0]); // 👈 AÑADE ESTO
    return result.rows;
  } catch (error) {
    throw new Error(`Error al filtrar lugares por categorías: ${error.message}`);
  }
}



  static async createv2(data) {
    console.log('Datos recibidos en LugarTuristico.create:', data);
    const query = `
      INSERT INTO LugarTuristico (
        geoid, userid, lututitulo, lutudescripcion, 
        lutu_fecha, lutuhorainicio, lutuhorafin, 
         lutupropietario,lututelefono,lutucorreo,lutu_estado
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,true)
      RETURNING *;
    `;
    const values = [
      data.geoid,
      data.userid,
      data.lututitulo,
      data.lutudescripcion,
      data.lutu_fecha,
      data.lutuhorainicio,
      data.lutuhorafin,
      data.lutupropietario || null,
      data.lututelefono || null,
      data.lutucorreo
    ];
  
    const result = await pool.query(query, values);
  
    if (!result.rows || !result.rows[0]) {
      throw new Error('No se pudo obtener el ID del lugar turístico');
    }
  
    return result.rows[0];
  }

 



    // Incrementar contador de visitas
    static async incrementarVisitas(lutuid) {
      const query = `
        UPDATE LugarTuristico 
        SET visitas = visitas + 1
        WHERE lutuid = $1 AND lutu_estado = TRUE
        RETURNING visitas;
      `;
      const result = await pool.query(query, [lutuid]);
      return result.rows[0]?.visitas || 0;
    }




}

module.exports = LugarTuristico;