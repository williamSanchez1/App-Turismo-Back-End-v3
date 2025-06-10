const pool = require('../../config/db').pool;
const bcrypt = require('bcrypt');


// Obtener los datos actuales del usuario y de la persona asociada
const getUserProfile = async (userId) => {
  try {
    const userQuery = `
      SELECT u.usernombre, u.userpassword, r.rolnombre,
             p.percedula, p.percorreo, p.pernombre, p.perapellido, p.peredad, p.perdireccion, p.pertelefono
      FROM usuario u
      LEFT JOIN persona p ON u.userid = p.userid
      LEFT JOIN rol r ON u.rolid = r.rolid
      WHERE u.userid = $1 AND u.rolid = 1
    `;
    const result = await pool.query(userQuery, [userId]);
    if (result.rows.length === 0) {
      throw new Error('Usuario no encontrado o no es un cliente.');
    }
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error al obtener el perfil: ${error.message}`);
  }
};
const getUserProfileAdmin = async (userId) => {
  try {
    const userQuery = `
      SELECT u.usernombre, u.userpassword, r.rolnombre,
             p.percedula, p.percorreo, p.pernombre, p.perapellido, p.peredad, p.perdireccion, p.pertelefono
      FROM usuario u
      LEFT JOIN persona p ON u.userid = p.userid
      LEFT JOIN rol r ON u.rolid = r.rolid
      WHERE u.userid = $1 AND u.rolid = 2
    `;
    const result = await pool.query(userQuery, [userId]);
    if (result.rows.length === 0) {
      throw new Error('Usuario no encontrado o no es un cliente.');
    }
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error al obtener el perfil: ${error.message}`);
  }
};
// Actualizar los datos del usuario (usernombre y userpassword)
const updateUser = async (userid, userNombre, userPassword) => {
  try {
    const query = `
      UPDATE usuario
      SET usernombre = $1, userpassword = $2
      WHERE userid = $3 AND rolid = 1
      RETURNING *
    `;
    const values = [userNombre, userPassword, userid];
    const result = await pool.query(query, values);
    if (result.rows.length === 0) {
      throw new Error('No se pudo actualizar el usuario.');
    }
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error al actualizar el usuario: ${error.message}`);
  }
};
const updateUserAdmin = async (userid, userNombre, userPassword) => {
  try {
    const query = `
      UPDATE usuario
      SET usernombre = $1, userpassword = $2
      WHERE userid = $3 AND rolid = 2
      RETURNING *
    `;
    const values = [userNombre, userPassword, userid];
    const result = await pool.query(query, values);
    if (result.rows.length === 0) {
      throw new Error('No se pudo actualizar el usuario.');
    }
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error al actualizar el usuario: ${error.message}`);
  }
};

// Actualizar los datos de la persona (excluyendo perCedula)
const updatePersona = async (userid, perCorreo, perNombre, perApellido, perEdad, perDireccion, perTelefono) => {
  try {
    const query = `
      UPDATE persona
      SET percorreo = $1, pernombre = $2, perapellido = $3, peredad = $4, perdireccion = $5, pertelefono = $6
      WHERE userid = $7
      RETURNING *
    `;
    const values = [perCorreo, perNombre, perApellido, perEdad, perDireccion, perTelefono, userid];
    const result = await pool.query(query, values);
    if (result.rows.length === 0) {
      throw new Error('No se pudo actualizar la información de la persona.');
    }
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error al actualizar la persona: ${error.message}`);
  }
};

// Verificar la contraseña actual del usuario
const verifyCurrentPassword = async (userId, currentPassword) => {
  try {
    const query = 'SELECT userpassword FROM usuario WHERE userid = $1 AND rolid = 1';
    const result = await pool.query(query, [userId]);
    if (result.rows.length === 0) {
      throw new Error('Usuario no encontrado.');
    }
    const storedPassword = result.rows[0].userpassword;
    // Comparar la contraseña proporcionada con el hash almacenado
    return await bcrypt.compare(currentPassword, storedPassword);
  } catch (error) {
    throw new Error(`Error al verificar la contraseña: ${error.message}`);
  }
};

module.exports = {
  getUserProfile,
  updateUser,
  updatePersona,
  verifyCurrentPassword,getUserProfileAdmin,updateUserAdmin
};