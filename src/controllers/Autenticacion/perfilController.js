const PerfilModel = require('../../models/Usuario/Perfil');

const { getUserProfile, getUserProfileAdmin,updateUser, updateUserAdmin,updatePersona, verifyCurrentPassword } = require('../../models/Usuario/Perfil');

const pool = require('../../config/db').pool;


const bcrypt = require('bcrypt');

// Controlador para obtener el perfil del usuario
const getProfile = async (req, res) => {
  try {
    const userid = req.user.userid; // Obtenido del middleware verifyToken
    const profile = await getUserProfile(userid);
    res.status(200).json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProfileAdmin = async (req, res) => {
  try {
    const userid = req.user.userid; // Obtenido del middleware verifyToken
    const profile = await getUserProfileAdmin(userid);
    res.status(200).json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// Controlador para actualizar el perfil del usuario
const updateProfile = async (req, res) => {
  try {
    const userid = req.user.userid; // Obtenido del middleware verifyToken
    const {
      userNombre,
      userPassword,
      currentPassword, // 2Contraseña actual para validar
      perCorreo,
      perNombre,
      perApellido,
      perEdad,
      perDireccion,
      perTelefono,
    } = req.body;

    // Obtener el perfil actual para comparar
    const currentProfile = await getUserProfile(userid);

    // Si se proporciona un userPassword, validar la contraseña actual
    let finalUserPassword = currentProfile.userpassword;
    if (userPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Debe proporcionar la contraseña actual para cambiar la contraseña.' });
      }

      const isPasswordValid = await verifyCurrentPassword(userid, currentPassword);
      if (!isPasswordValid) {
        return res.status(400).json({ message: 'La contraseña actual no coincide. No se puede actualizar la contraseña.' });
      }

      // Si la contraseña actual es correcta, hashear la nueva contraseña
      finalUserPassword = await bcrypt.hash(userPassword, 10);
    }

    // Actualizar datos en la tabla usuario (usernombre y userpassword)
    const updatedUser = await updateUser(
      userid,
      userNombre || currentProfile.usernombre, // Si no se proporciona, mantener el actual
      finalUserPassword
    );

    // Actualizar datos en la tabla persona (excluyendo perCedula)
    const updatedPersona = await updatePersona(
      userid,
      perCorreo || currentProfile.percorreo,
      perNombre || currentProfile.pernombre,
      perApellido || currentProfile.perapellido,
      perEdad || currentProfile.peredad,
      perDireccion || currentProfile.perdireccion,
      perTelefono || currentProfile.pertelefono
    );

    // Combinar los datos actualizados
    const updatedProfile = {
      ...updatedUser,
      percedula: updatedPersona.percedula, // No se actualiza, se mantiene igual
      percorreo: updatedPersona.percorreo,
      pernombre: updatedPersona.pernombre,
      perapellido: updatedPersona.perapellido,
      peredad: updatedPersona.peredad,
      perdireccion: updatedPersona.perdireccion,
      pertelefono: updatedPersona.pertelefono,
    };

    res.status(200).json({ message: 'Perfil actualizado correctamente.', profile: updatedProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
const updateProfileAdmin = async (req, res) => {
  try {
    const userid = req.user.userid; // Obtenido del middleware verifyToken
    const {
      userNombre,
      userPassword,
      currentPassword, // 2Contraseña actual para validar
      perCorreo,
      perNombre,
      perApellido,
      perEdad,
      perDireccion,
      perTelefono,
    } = req.body;

    // Obtener el perfil actual para comparar
    const currentProfile = await getUserProfileAdmin(userid);

    // Si se proporciona un userPassword, validar la contraseña actual
    let finalUserPassword = currentProfile.userpassword;
    if (userPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Debe proporcionar la contraseña actual para cambiar la contraseña.' });
      }

      const isPasswordValid = await verifyCurrentPassword(userid, currentPassword);
      if (!isPasswordValid) {
        return res.status(400).json({ message: 'La contraseña actual no coincide. No se puede actualizar la contraseña.' });
      }

      // Si la contraseña actual es correcta, hashear la nueva contraseña
      finalUserPassword = await bcrypt.hash(userPassword, 10);
    }

    // Actualizar datos en la tabla usuario (usernombre y userpassword)
    const updatedUser = await updateUserAdmin(
      userid,
      userNombre || currentProfile.usernombre, // Si no se proporciona, mantener el actual
      finalUserPassword
    );

    // Actualizar datos en la tabla persona (excluyendo perCedula)
    const updatedPersona = await updatePersona(
      userid,
      perCorreo || currentProfile.percorreo,
      perNombre || currentProfile.pernombre,
      perApellido || currentProfile.perapellido,
      perEdad || currentProfile.peredad,
      perDireccion || currentProfile.perdireccion,
      perTelefono || currentProfile.pertelefono
    );

    // Combinar los datos actualizados
    const updatedProfile = {
      ...updatedUser,
      percedula: updatedPersona.percedula, // No se actualiza, se mantiene igual
      percorreo: updatedPersona.percorreo,
      pernombre: updatedPersona.pernombre,
      perapellido: updatedPersona.perapellido,
      peredad: updatedPersona.peredad,
      perdireccion: updatedPersona.perdireccion,
      pertelefono: updatedPersona.pertelefono,
    };

    res.status(200).json({ message: 'Perfil actualizado correctamente.', profile: updatedProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getProfile,getProfileAdmin,updateProfileAdmin,
  updateProfile,updateUserAdmin
};