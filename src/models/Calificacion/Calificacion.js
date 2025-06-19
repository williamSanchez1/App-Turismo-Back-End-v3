const pool = require('../../config/db').pool;

class Calificacion {
 
  static async ReseniasPendientes() {
  const query = `
    SELECT 
      c.calid,
      c.userid,
      u.userNombre AS usuario,
      c.lutuid,
      l.lututitulo AS lugar,
      c.caliPuntaje,
      c.caliComentario,
      c.caliFecha,
      c.cali_estado_revision
    FROM Calificacion c
    JOIN Usuario u ON c.userid = u.userid
    JOIN LugarTuristico l ON c.lutuid = l.lutuid
    WHERE c.cali_estado_revision = 'pendiente';
  `;
  const result = await pool.query(query);
  return result.rows;
}
  // Crear una nueva calificación
  static async create2(data) {
    const query = `
      INSERT INTO Calificacion (userid, lutuid, caliPuntaje, caliComentario, cali_estado, caliFecha)
      VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) RETURNING *;
    `;
    const values = [data.userid, data.lutuid, data.caliPuntaje, data.caliComentario, data.cali_estado];
    const result = await pool.query(query, values);
    return result.rows[0];
  }
  // Crear una nueva calificación (sin aprobar aún)
  static async create(data) {
    const query = `
      INSERT INTO Calificacion (
        userid, lutuid, calipuntaje, calicomentario, 
        cali_estado, cali_estado_revision
      )
      VALUES ($1, $2, $3, $4, FALSE, 'pendiente') 
      RETURNING *;
    `;
    const values = [data.userid, data.lutuid, data.calipuntaje, data.calicomentario];
    const result = await pool.query(query, values);
    return result.rows[0];
  }
  static async getCalificacionesAgrupadasPorLugar  (userId)  {
  const query = `
    SELECT 
      l.*,
      c.calid,
      u.userNombre AS usuario_califica,
      c.caliPuntaje,
      c.caliComentario,
      c.cali_estado_revision AS estado_revision,
      C.cali_estado,
      c.califecha
    FROM Calificacion c
    JOIN LugarTuristico l ON c.lutuid = l.lutuid
    JOIN Usuario u ON c.userId = u.userId
    WHERE l.userid = $1
    ORDER BY l.lutuid, c.calid DESC;
  `;
  const result = await pool.query(query, [userId]);
  
  // Agrupamos por lutuid
  const lugaresConCalificaciones = result.rows.reduce((acc, row) => {
    const {
      lutuid,
      lututitulo,
      calid,
      usuario_califica,
      calipuntaje,
      calicomentario,
      estado_revision,
      cali_estado,
      califecha
    } = row;

    if (!acc[lutuid]) {
      acc[lutuid] = {
        lutuid,
        lututitulo,
        calificaciones: []
      };
    }

    acc[lutuid].calificaciones.push({
      calid,
      usuario_califica,
      calipuntaje,
      calicomentario,
      estado_revision,
      cali_estado,
      califecha
    });

    return acc;
  }, {});

  return Object.values(lugaresConCalificaciones);
}


  // Actualizar revisión
 static async updateRevision(calid, estadoRevision, cali_estado, razonRechazo) {
  const query = `
    UPDATE calificacion
    SET cali_estado_revision = $1,
        cali_estado = $2,
        cali_fecha_revision = CURRENT_DATE,
        cali_razon_rechazo = $3
    WHERE calid = $4
    RETURNING *;
  `;
  const cleanRazon = estadoRevision === 'rechazado' ? razonRechazo : null;
  const values = [estadoRevision, cali_estado, cleanRazon, calid];
  const result = await pool.query(query, values);
  return result.rows[0];
}




  // Verificar si un usuario ya calificó un lugar turístico
  static async findCalificacionByUserAndLugar(userid, lutuid) {
    const query = `
      SELECT * FROM Calificacion 
      WHERE userid = $1 AND lutuid = $2 AND cali_estado = TRUE;
    `;
    const result = await pool.query(query, [userid, lutuid]);
    return result.rows[0];
  }


  // Editar una calificación
  static async update(calid, userid, puntaje, comentario) {
  const query = `
    UPDATE Calificacion 
    SET 
      calipuntaje = COALESCE($1, calipuntaje), 
      calicomentario = COALESCE($2, calicomentario),
      cali_estado_revision = 'pendiente',
      cali_estado = FALSE
    WHERE calid = $3 AND userid = $4
    RETURNING *;
  `;
  const result = await pool.query(query, [puntaje, comentario, calid, userid]);
  return result.rows[0];
}


  // Eliminar lógicamente una calificación
  static async deleteLogical(calid, userid) {
    const query = `
      UPDATE Calificacion 
      SET cali_estado = FALSE
      WHERE calid = $1 AND userid = $2 AND cali_estado = TRUE
      RETURNING *;
    `;
    const result = await pool.query(query, [calid, userid]);
    return result.rows[0];
  }

  // Listar todas las calificaciones activas de un lugar turístico
  static async findAllByLugar(lutuid) {
    const query = `
      SELECT c.calid, c.userid, c.lutuid, c.caliPuntaje, c.caliComentario, c.cali_estado, c.caliFecha, u.usernombre
      FROM Calificacion c
      INNER JOIN Usuario u ON c.userid = u.userid
      WHERE c.lutuid = $1 AND c.cali_estado = TRUE AND c.cali_estado_revision = 'aceptado'
      ORDER BY c.caliFecha DESC; 
    `;
    const result = await pool.query(query, [lutuid]);
    return result.rows;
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

// Obtener detalles de un lugar turístico
static async findById(lutuid) {
  const query = `
    SELECT * FROM LugarTuristico 
    WHERE lutuid = $1 AND lutu_estado = TRUE;
  `;
  const result = await pool.query(query, [lutuid]);
  return result.rows[0];
}
static async findByIdCalificacion(calid) {
  const query = `
    SELECT * FROM calificacion 
    WHERE calid = $1 AND cali_estado = TRUE;
  `;
  const result = await pool.query(query, [calid]);
  return result.rows[0];
}



}

module.exports = Calificacion;

