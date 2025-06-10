const pool = require('../../config/db').pool;
const bcrypt = require('bcrypt');
class Usuario {
    

     // Función para obtener todos los usuarios
    static async getAllUsuarios() {
        try {
            const { rows } = await pool.query('SELECT * FROM usuario');
        return rows;
        } catch (error) {
            throw error;
        }
    }
    static async findAll() {
      const query = `
        SELECT u.userId, u.userNombre, u.user_estado, r.rolNombre, p.perCedula, p.perCorreo, p.perNombre, p.perApellido,p.perTelefono
        FROM Usuario u
        JOIN Rol r ON u.rolId = r.rolId
        JOIN Persona p ON u.userId = p.userId
        WHERE u.user_estado = true;
      `;
      const result = await pool.query(query);
      return result.rows;
    }



    static async getById(userid) {
      const result = await pool.query('SELECT * FROM usuario WHERE userid = $1', [userid]);
      return result.rows[0];
    }
    static async getByUsername(usernombre) {
      const result = await pool.query('SELECT * FROM usuario WHERE usernombre = $1', [usernombre]);
      return result.rows[0];
    }


    static async postUsuario(usuarioData) {
      console.log('Datos recibidos en el modelo:', usuarioData); // Depuración

      const {
          usernombre,
          userpassword,
          user_estado = true, // Valor por defecto
          rolid=1, // Nuevo campo
      } = usuarioData;

      // Validar que los campos obligatorios no estén vacíos
      if (!usernombre || !userpassword ) {
          throw new Error('Todos los campos son obligatorios');
      }

      try {
          const query = `
              INSERT INTO Usuario (
                  userNombre, userPassword, user_estado, rolId
              ) VALUES ($1, $2, $3, $4)
              RETURNING *;
          `;
          const values = [usernombre, userpassword, user_estado, rolid];

          const { rows } = await pool.query(query, values);
          return rows[0]; // Devuelve el usuario registrado
      } catch (error) {
          throw error;
      }
  }

 

  static async actualizarPassword(userid, currentPassword, newPassword) {
    const client = await pool.connect();
  
    try {
      await client.query('BEGIN');
  
      // Obtener el hash de la contraseña almacenada
      const userQuery = `
        SELECT userPassword FROM Usuario WHERE userid = $1;
      `;
      const userResult = await client.query(userQuery, [userid]);
      const storedHash = userResult.rows[0]?.userPassword;
  
      // Comparar la contraseña actual con el hash almacenado
      const match = await bcrypt.compare(currentPassword, storedHash);
      if (!match) {
        return false; // Contraseña actual incorrecta
      }
  
      // Encriptar la nueva contraseña
      const hashedPassword = await bcrypt.hash(newPassword, 10);
  
      // Actualizar la contraseña en la base de datos
      const updateQuery = `
        UPDATE Usuario
        SET userPassword = $1
        WHERE userid = $2;
      `;
      await client.query(updateQuery, [hashedPassword, userid]);
  
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  static async eliminarUsuarioLogico(userid) {
    const client = await pool.connect();
  
    try {
      await client.query('BEGIN');
  
      // Cambiar el estado del usuario a inactivo
      const userQuery = `
        UPDATE Usuario
        SET user_estado = false
        WHERE userid = $1;
      `;
      await client.query(userQuery, [userid]);
  
      // Cambiar el estado de la persona asociada a inactiva
      const personaQuery = `
        UPDATE Persona
        SET per_estado = false
        WHERE userid = $1;
      `;
      await client.query(personaQuery, [userid]);
  
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  static async eliminarUsuarioFisico(userid) {
    const client = await pool.connect();
  
    try {
      await client.query('BEGIN');
  
      // Eliminar la persona asociada
      const personaQuery = `
        DELETE FROM Persona
        WHERE userid = $1;
      `;
      await client.query(personaQuery, [userid]);
  
      // Eliminar el usuario
      const userQuery = `
        DELETE FROM Usuario
        WHERE userid = $1;
      `;
      await client.query(userQuery, [userid]);
  
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }





  static async putUsuario(userid, usuarioData) {
    const {
        usernombre,
        userpassword,
        user_estado,
        rolid, // Nuevo campo
    } = usuarioData;

    try {
        const query = `
            UPDATE Usuario
            SET
                usernombre = $1,
                userpassword = $2,
                user_estado = $3,
                rolid = $4
            WHERE userid = $5
            RETURNING *;
        `;
        const values = [usernombre, userpassword, user_estado, rolid, userid];

        const { rows } = await pool.query(query, values);
        return rows[0]; // Devuelve el usuario actualizado
    } catch (error) {
        throw error;
    }
}
  

static async deleteLogicoUsuario(userid) {
  try {
      const query = `
          UPDATE Usuario
          SET user_estado = false
          WHERE userId = $1
          RETURNING *;
      `;
      const values = [userid];

      const { rows } = await pool.query(query, values);
      return rows[0]; // Devuelve el usuario marcado como eliminado
  } catch (error) {
      throw error;
  }
}
  //login
  static async createLogin(userData) {
    const {
      userNombre,
      userPassword,
      rolId,
      perCedula,
      perCorreo,
      perNombre,
      perApellido,
      perEdad, // Nuevo campo
      perDireccion,
      perTelefono,
    } = userData;
  
    // Validar que la fecha de nacimiento sea válida
    const fechaNacimiento = new Date(perEdad);
    if (isNaN(fechaNacimiento.getTime())) {
      throw new Error('La fecha de nacimiento no es válida');
    }
  
    const hashedPassword = await bcrypt.hash(userPassword, 10); // Encriptar contraseña
    const client = await pool.connect(); // Obtener un cliente de la piscina
  
    try {
      await client.query('BEGIN');
  
      // Insertar en la tabla Usuario
      const userQuery = `
        INSERT INTO Usuario (userNombre, userPassword, user_estado, rolId)
        VALUES ($1, $2, true, 1) RETURNING *;
      `;
      const userValues = [userNombre, hashedPassword];
      const userResult = await client.query(userQuery, userValues);
  
      // Insertar en la tabla Persona
      const personaQuery = `
        INSERT INTO Persona (
          perCedula, userId, perCorreo, perNombre, perApellido, perEdad, perDireccion, perTelefono, per_estado
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true) RETURNING *;
      `;
      const personaValues = [
        perCedula,
        userResult.rows[0].userid,
        perCorreo,
        perNombre,
        perApellido,
        perEdad, // Usa la fecha validada
        perDireccion,
        perTelefono,
      ];
      const personaResult = await client.query(personaQuery, personaValues);
  
      await client.query('COMMIT');
      return { usuario: userResult.rows[0], persona: personaResult.rows[0] };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  // Buscar usuario por nombre
  static async findByUsernamev2(userNombre)  {
    const query = `
      SELECT u.*, r.rolNombre 
      FROM Usuario u 
      JOIN Rol r ON u.rolId = r.rolId 
      WHERE u.userNombre = $1 AND u.user_estado = true;
    `;
    const result = await pool.query(query, [userNombre]);
    return result.rows[0];
  }

  // Obtener todos los usuarios
  async findAllv2() {
    const query = `
      SELECT u.userId, u.userNombre, u.user_estado, r.rolNombre, p.perCedula, p.perCorreo, p.perNombre, p.perApellido
      FROM Usuario u
      JOIN Rol r ON u.rolId = r.rolId
      JOIN Persona p ON u.userId = p.userId
      WHERE u.user_estado = true;
    `;
    const result = await pool.query(query);
    return result.rows;
  }
  // Actualizar usuario
  static async updateUsuariov2(userid, userData) {
    const { usernombre, userpassword, rolid } = userData;
    let query = 'UPDATE Usuario SET usernombre = $1, rolid = $2';
    const values = [usernombre, rolid];

    if (userpassword) {
      const hashedPassword = await bcrypt.hash(userpassword, 10);
      query += ', userpassword = $3 WHERE userid = $4 RETURNING *';
      values.push(hashedPassword, userid);
    } else {
      query += ' WHERE userid = $3 RETURNING *';
      values.push(userid);
    }

    const result = await pool.query(query, values);
    return result.rows[0];
  }

// Buscar usuario por correo (usando Persona.perCorreo)
static async findByEmail (email) {
  const query = `
    SELECT u.*, r.rolNombre, p.perCorreo
    FROM Usuario u
    JOIN Rol r ON u.rolId = r.rolId
    JOIN Persona p ON u.userId = p.userId
    WHERE p.perCorreo = $1 AND u.user_estado = true;
  `;
  const result = await pool.query(query, [email]);
  return result.rows[0];
}

// Actualizar contraseña
static async updatePassword (userId, newPassword)  {
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  const query = 'UPDATE Usuario SET userPassword = $1 WHERE userId = $2 RETURNING *';
  const result = await pool.query(query, [hashedPassword, userId]);
  return result.rows[0];
}


    static async findByIdv5 (userId)  {
      const query = `
        SELECT u.*, r.rolNombre 
        FROM Usuario u 
        JOIN Rol r ON u.rolId = r.rolId 
        WHERE u.userId = $1 AND u.user_estado = true;
      `;
      const result = await pool.query(query, [userId]);
      return result.rows[0];
    }
     // Invalidar el token del usuario
  static async cerrarSesion (userId)  {
    try {
      // Eliminar el token del usuario
      const result = await pool.query(
        'UPDATE Usuario SET token = NULL WHERE userId = $1 RETURNING *',
        [userId]
      );

      if (result.rows.length === 0) {
        throw new Error('Usuario no encontrado');
      }

      return { message: 'Sesión cerrada correctamente', usuario: result.rows[0] };
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      throw error;
    }
  }



}




module.exports = Usuario;
