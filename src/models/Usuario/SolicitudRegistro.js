const pool = require('../../config/db').pool;
const { Console } = require('console');
const Geolocalizacion = require('../../models/Geolocalizacion/Geolocalizacion')
const bcrypt = require('bcrypt');
const Solicitud = {
  create: async (data) => {
    const client = await pool.connect(); // Usamos una transacción para garantizar atomicidad
    try {
      await client.query('BEGIN');
  
      console.log('Datos recibidos en Solicitud.create:', data); // Depuración: inspecciona los datos
  
      // Crear geolocalización si se proporcionan los datos
      let geoid;
      if (data.geoLongitud && data.geoLatitud && data.geo_direccion && data.geo_tipo_lugar) {
        console.log('Creando nueva geolocalización con:', {
          geoLongitud: data.geoLongitud,
          geoLatitud: data.geoLatitud,
          geo_direccion: data.geo_direccion,
          geo_tipo_lugar: data.geo_tipo_lugar,
          geo_radio_busqueda: data.geo_radio_busqueda || false
        });
        const geolocalizacion = await Geolocalizacion.create({
          geoLongitud: data.geoLongitud,
          geoLatitud: data.geoLatitud,
          geo_direccion: data.geo_direccion,
          geo_tipo_lugar: data.geo_tipo_lugar,
          geo_radio_busqueda: data.geo_radio_busqueda || false // Opcional, predeterminado a false
        });
        if (!geolocalizacion || !geolocalizacion.geoid) {
          throw new Error('No se pudo crear la geolocalización o obtener geoId');
        }
        console.log('Geolocalización creada, geoid:', geolocalizacion.geoid);
        geoid = geolocalizacion.geoid;
      } else if (data.geoid) {
        // Si se proporciona un geoid existente, usarlo directamente
        console.log('Usando geoid existente:', data.geoid);
        geoid = data.geoId;
      } else {
        throw new Error('Se requiere geoid o datos completos de geolocalización');
      }
  
      console.log('geoid asignado:', geoid);
  
      // Insertar la solicitud usando el geoid creado o proporcionado
      const solicitudQuery = `
        INSERT INTO SolicitudLugarTuristico (geoid, userid, catid,
         lututitulo, lutudescripcion, lutu_fecha, lutuHoraInicio, lutuHoraFin)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *;
      `;
      const solicitudValues = [
        geoid,
        data.userid,
        data.catid,
        data.lututitulo,
        data.lutudescripcion,
        data.lutu_fecha,
        data.lutuHoraInicio,
        data.lutuHoraFin
      ];
      const solicitudResult = await client.query(solicitudQuery, solicitudValues);
  
      await client.query('COMMIT');
      return solicitudResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error al crear solicitud:', error);
      throw error;
    } finally {
      client.release();
    }
  },
  
  create2: async (data) => {
    const client = await pool.connect();
    let solid;

    try {
      await client.query('BEGIN');

      let geoid;

      // Crear geolocalización si es necesario
      if (data.geoLongitud && data.geoLatitud && data.geo_direccion && data.geo_tipo_lugar) {
        const geoResult = await client.query(
          `INSERT INTO Geolocalizacion (
            geoLongitud, geoLatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda
          ) VALUES ($1, $2, $3, $4, $5) RETURNING geoid`,
          [
            data.geoLongitud,
            data.geoLatitud,
            data.geo_direccion,
            data.geo_tipo_lugar,
            data.geo_radio_busqueda || false
          ]
        );
        geoid = geoResult.rows[0].geoid;
      } else if (data.geoid) {
        geoid = data.geoid;
      } else {
        throw new Error('Se requiere geoid o datos completos de geolocalización');
      }

      // Crear solicitud
      const solicitudQuery = `
        INSERT INTO SolicitudLugarTuristico (
          geoid, userid, lututitulo, lutudescripcion, 
          lutu_fecha, lutuHoraInicio, lutuHoraFin, 
          sol_propietario, sol_telefono, sol_correo
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING solid;
      `;

      const solicitudValues = [
        geoid,
        data.userid,
        data.lututitulo,
        data.lutudescripcion,
        data.lutu_fecha,
        data.lutuHoraInicio,
        data.lutuHoraFin,
        data.sol_propietario || null,
        data.sol_telefono || null,
        data.sol_correo || null
      ];

      const solicitudResult = await client.query(solicitudQuery, solicitudValues);
      solid = solicitudResult.rows[0].solid;

      // Insertar categorías relacionadas
      if (Array.isArray(data.catids) && data.catids.length > 0) {
        for (const catid of data.catids) {
          await client.query(
            `INSERT INTO Solicitud_Categoria (solid, catid) VALUES ($1, $2)`,
            [solid, catid]
          );
        }
      }

      await client.query('COMMIT');
      return { solid };
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error al crear solicitud:', error.message);
      throw error;
    } finally {
      client.release();
    }
  },


  findPending: async () => {
    const query = `
  SELECT 
    slt.solId,
    slt.geoid,
    slt.userid,
    slt.lututitulo,
    slt.lutudescripcion,
    slt.lutu_fecha,
    slt.lutuHoraInicio,
    slt.lutuHoraFin,
    slt.sol_estado,
    slt.sol_observacion,
    slt.sol_fecha_creacion,
    slt.sol_propietario,
    slt.sol_telefono,
    slt.sol_correo,
    g.geoLatitud,
    g.geoLongitud,
    json_agg(DISTINCT c.*) AS categorias -- Agregamos categorías como JSON
  FROM SolicitudLugarTuristico slt
  LEFT JOIN Geolocalizacion g ON slt.geoid = g.geoId
  LEFT JOIN Solicitud_Categoria sc ON slt.solId = sc.solId
  LEFT JOIN Categoria c ON sc.catId = c.catId
  WHERE slt.sol_estado = 'pendiente'
  GROUP BY slt.solId, g.geoLatitud, g.geoLongitud;
`;
    const result = await pool.query(query);
    return result.rows;
  },

  updateStatus: async (solId, sol_estado, sol_observacion) => {
    const query = `
      UPDATE SolicitudLugarTuristico 
      SET sol_estado = $1, sol_observacion = $2 
      WHERE solId = $3 RETURNING *;
    `;
    const values = [sol_estado, sol_observacion, solId];
    const result = await pool.query(query, values);
    return result.rows[0];
  },
  // Buscar lugar turístico por ID
  async findById(solid) {
    const query = `
      SELECT 
        slt.solId, 
        slt.geoid, 
        slt.userid, 
        slt.lututitulo, 
        slt.lutudescripcion, 
        slt.lutu_fecha, 
        slt.lutuHoraInicio, 
        slt.lutuHoraFin, 
        slt.sol_estado, 
        slt.sol_observacion,
        slt.sol_propietario,
        slt.sol_telefono,
        slt.sol_correo,
        g.geoLatitud AS latitud,
        g.geoLongitud AS longitud,
        g.geo_direccion,
        g.geo_tipo_lugar,
        g.geo_radio_busqueda,
        json_agg(DISTINCT c.*) AS categorias
      FROM 
        SolicitudLugarTuristico slt
      LEFT JOIN 
        Geolocalizacion g ON slt.geoid = g.geoId
      LEFT JOIN 
        Solicitud_Categoria sc ON slt.solId = sc.solId
      LEFT JOIN 
        Categoria c ON sc.catId = c.catId
      WHERE 
        slt.solId = $1
      GROUP BY 
        slt.solId, g.geoLatitud, g.geoLongitud, g.geo_direccion, g.geo_tipo_lugar, g.geo_radio_busqueda;
    `;
    const result = await pool.query(query, [solid]);
    return result.rows[0];
  }






};

module.exports = Solicitud;