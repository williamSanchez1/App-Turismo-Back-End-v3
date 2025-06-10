const pool = require('../../config/db').pool;

class Geolocalizacion {
  static async getAllGeolocalizacion() {
    try {
      const result = await pool.query('SELECT * FROM Geolocalizacion');
      return result.rows;
    } catch (error) {
      throw error;
    }
  }

  
  static async  findById(geoId) {
      const query = `SELECT * FROM Geolocalizacion WHERE geoId = $1;`;
      const result = await pool.query(query, [geoId]);
      return result.rows[0];
    }
  
  static async getById(geoid) {
    try {
      const result = await pool.query('SELECT * FROM Geolocalizacion WHERE geoid = $1', [geoid]);
      return result.rows[0]; // Devolver solo el primer resultado
    } catch (error) {
      throw error;
    }
  }
  static async create (data)  {
    console.log('Datos enviados a Geolocalizacion.create:', data);
    try {
      const query = `
        INSERT INTO Geolocalizacion (geoLongitud, geoLatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda)
        VALUES ($1, $2, $3, $4, $5) RETURNING *;
      `;
      const values = [
        data.geoLongitud,
        data.geoLatitud,
        data.geo_direccion,
        data.geo_tipo_lugar,
        data.geo_radio_busqueda !== undefined ? data.geo_radio_busqueda : false
      ];
      const result = await pool.query(query, values);
      console.log('Resultado de Geolocalizacion.create:', result.rows[0]);
      if (!result.rows[0] || !result.rows[0].geoid) {
        throw new Error('No se pudo obtener geoId después de la inserción');
      }
      return result.rows[0];
    } catch (error) {
      console.error('Error en Geolocalizacion.create:', error);
      throw error;
    }
  }
  static async createv2 (data)  {
    const query = `
      INSERT INTO Geolocalizacion (geoLongitud, geoLatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda)
      VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    const values = [data.geoLongitud, data.geoLatitud, data.geo_direccion, data.geo_tipo_lugar, data.geo_radio_busqueda];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async postGeolocalizacion(geolongitud, geolatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda = false) {
    try {
      console.log('Datos recibidos en el modelo:', { geolongitud, geolatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda }); // Depuración

      // Validar que los campos obligatorios no estén vacíos
      if (geolongitud === undefined || geolatitud === undefined || geo_direccion === undefined || geo_tipo_lugar === undefined) {
        throw new Error('Todos los campos obligatorios son obligatorios');
      }

      const query = `
        INSERT INTO Geolocalizacion (geolongitud, geolatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda) 
        VALUES ($1, $2, $3, $4, $5) 
        RETURNING *;
      `;
      const values = [
        geolongitud,
        geolatitud,
        geo_direccion,
        geo_tipo_lugar,
        geo_radio_busqueda,
      ];

      const result = await pool.query(query, values);
      return result.rows[0]; // Devuelve la geolocalización creada
    } catch (error) {
      throw error;
    }
  }

  static async putGeolocalizacion(geoid, geolongitud, geolatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda) {
    try {
      console.log('Datos recibidos en el modelo:', { geoid, geolongitud, geolatitud, geo_direccion, geo_tipo_lugar, geo_radio_busqueda }); // Depuración

      // Validar que los campos obligatorios no estén vacíos
      if (geolongitud === undefined || geolatitud === undefined || geo_direccion === undefined || geo_tipo_lugar === undefined || geo_radio_busqueda === undefined) {
        throw new Error('Todos los campos son obligatorios');
      }

      const query = `
        UPDATE Geolocalizacion
        SET
          geolongitud = $1,
          geolatitud = $2,
          geo_direccion = $3,
          geo_tipo_lugar = $4,
          geo_radio_busqueda = $5
        WHERE geoid = $6
        RETURNING *;
      `;
      const values = [
        geolongitud,
        geolatitud,
        geo_direccion,
        geo_tipo_lugar,
        geo_radio_busqueda,
        geoid,
      ];

      const result = await pool.query(query, values);
      return result.rows[0]; // Devuelve la geolocalización actualizada
    } catch (error) {
      throw error;
    }
  }

  static async deleteLogico(geoid) {
    try {
        console.log('Eliminando geolocalización lógicamente con ID:', geoid); // Depuración
  
        // Buscar la geolocalización por ID
        const geolocalizacion = await this.getById(geoid);
        if (!geolocalizacion) {
          console.log(`Geolocalización no encontrada con ID: ${geoid}`); // Log de depuración
          throw new Error('Geolocalización no encontrada');
        }
  
        const query = `
          UPDATE Geolocalizacion
          SET geo_radio_busqueda = false
          WHERE geoid = $1
          RETURNING *;
        `;
        const values = [geoid];
  
        const result = await pool.query(query, values);
        return result.rows[0]; // Devuelve la geolocalización marcada como eliminada
      } catch (error) {
        throw error;
      }
    }
}

module.exports = Geolocalizacion;