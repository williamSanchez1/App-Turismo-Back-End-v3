
const LoginModel = require('../../models/Login/Login');
const UsuarioModel= require('../../models/Usuario/Usuario');
const { pool,JWT_SECRET} = require('../../config/db'); // Importa JWT_SECRET
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { sendResetEmail } = require('../../utils/email'); 

const crypto = require('crypto');
require('dotenv').config();
// Función para generar un token JWT
const generarTokenv2 = async (userid) => {
  const token = jwt.sign({ userid }, JWT_SECRET, { expiresIn: '1h' });
  return token;
};
const authController = {
  // Registro de usuario
  register: async (req, res) => {
    try {
      const userData = req.body;

      // Validar que los campos obligatorios estén completos
    if (
      !userData.userNombre ||
      !userData.userPassword ||
      !userData.perCedula ||
      !userData.perCorreo ||
      !userData.perNombre ||
      !userData.perApellido ||
      !userData.perEdad
    ) {
      return res.status(400).json({ message: 'Todos los campos obligatorios deben estar completos' });
    }
     // Validar que la fecha de nacimiento sea válida
     const fechaNacimiento = new Date(userData.perEdad);
     if (isNaN(fechaNacimiento.getTime())) {
       return res.status(400).json({ message: 'La fecha de nacimiento no es válida' });
     }

      const newUser = await UsuarioModel.createLogin(userData);

      const token = jwt.sign(
        { userid: newUser.usuario.userid, rolNombre: newUser.usuario.rolNombre },
        JWT_SECRET,        
        { expiresIn: '1h' }
      );

      res.status(201).json({ usuario: newUser.usuario, token });
    } catch (error) {
        console.error('Error en register:', error); // Imprime el error completo
        res.status(500).json({ message: 'Error al registrar usuario', error });
    }
  },
/////////////////////////
// Generar un token JWT
loginvCliente: async (req, res) => {
  const { usernombre, userpassword, rol } = req.body;

  try {
    // Buscar al usuario por nombre de usuario
    const result = await pool.query('SELECT * FROM Usuario WHERE usernombre = $1', [usernombre]);

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    const usuario = result.rows[0];

    // Verificar contraseña
    const match = await bcrypt.compare(userpassword, usuario.userpassword);
    if (!match) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    // Validar que sea administrador (rolid = 2)
    if (usuario.rolid !== 1) {
      return res.status(403).json({
        message: 'Acceso denegado',
        detail: 'Este usuario no tiene permiso para acceder desde esta aplicación'
      });
    }


    // Generar token
    const token = await generarTokenv2(usuario.userid);

    // Guardar token en la base de datos
    await pool.query('UPDATE Usuario SET token = $1 WHERE userid = $2', [token, usuario.userid]);

    res.status(200).json({ message: 'Inicio de sesión exitoso', token, usuario });

  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
},

loginAdministrador: async (req, res) => {
  const { usernombre, userpassword, rol } = req.body;

  try {
    // Buscar al usuario por nombre de usuario
    const result = await pool.query('SELECT * FROM Usuario WHERE usernombre = $1', [usernombre]);

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    const usuario = result.rows[0];

    // Verificar contraseña
    const match = await bcrypt.compare(userpassword, usuario.userpassword);
    if (!match) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    // Validar que sea administrador (rolid = 2)
    if (usuario.rolid !== 2) {
      return res.status(403).json({
        message: 'Acceso denegado',
        detail: 'Este usuario no tiene permiso para acceder desde esta aplicación'
      });
    }


    // Generar token
    const token = await generarTokenv2(usuario.userid);

    // Guardar token en la base de datos
    await pool.query('UPDATE Usuario SET token = $1 WHERE userid = $2', [token, usuario.userid]);

    res.status(200).json({ message: 'Inicio de sesión exitoso', token, usuario });

  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
},
cerrarSesion: async (req, res) => {
  try {
    const { userid } = req.user; // Extraído del token verificado

    // Llamar al modelo para invalidar la sesión
    const resultado = await LoginModel.cerrarSesion(userid);

    res.status(200).json({ message: resultado.message });
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
},

  actualizarPerfil: async (req, res) => {
    try {
      const { userid } = req.user; // ID del usuario autenticado
  
      console.log('Usuario autenticado:', req.user); // Verifica que el userid esté presente
      if (!userid || isNaN(userid)) {
        return res.status(400).json({ message: 'ID de usuario no válido.' });
      }
  
      const updatedData = req.body;
  
      // Validar que los campos obligatorios estén completos
      if (
        !updatedData.perCorreo ||
        !updatedData.perNombre ||
        !updatedData.perApellido ||
        !updatedData.perEdad
      ) {
        return res.status(400).json({ message: 'Todos los campos obligatorios deben estar completos' });
      }
  
      // Validar que la fecha de nacimiento sea válida
      const fechaNacimiento = new Date(updatedData.perEdad);
      if (isNaN(fechaNacimiento.getTime())) {
        return res.status(400).json({ message: 'La fecha de nacimiento no es válida' });
      }
  
      // Actualizar datos en la base de datos
      const updatedUser = await UsuarioModel.actualizarPerfil(userid, updatedData);
  
      res.status(200).json({ message: 'Perfil actualizado exitosamente', usuario: updatedUser });
    } catch (error) {
      console.error('Error al actualizar perfil:', error);
      res.status(500).json({ message: 'Error al actualizar el perfil', error: error.message });
    }
  },
  actualizarPassword: async (req, res) => {
    try {
      const { userId } = req.user; // ID del usuario autenticado
      const { currentPassword, newPassword } = req.body;
  
      // Validar que se proporcionen ambas contraseñas
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'La contraseña actual y la nueva contraseña son obligatorias' });
      }
  
      // Verificar y actualizar la contraseña
      const success = await UsuarioModel.actualizarPassword(userId, currentPassword, newPassword);
  
      if (!success) {
        return res.status(400).json({ message: 'La contraseña actual es incorrecta' });
      }
  
      res.status(200).json({ message: 'Contraseña actualizada exitosamente' });
    } catch (error) {
      console.error('Error al actualizar contraseña:', error);
      res.status(500).json({ message: 'Error al actualizar la contraseña', error: error.message });
    }
  },
  resetPassword: async (req, res) => {
  const { token, newPassword } = req.body;

  try {
    const user = await pool.query(
      'SELECT * FROM Usuario WHERE reset_token = $1 AND reset_token_expiry > NOW()',
      [token]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({ message: 'Token inválido o expirado' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
console.log('Contraseña hasheada:', hashedPassword); 
    await pool.query(
      'UPDATE Usuario SET userpassword = $1, reset_token = NULL, reset_token_expiry = NULL WHERE reset_token = $2',
      [hashedPassword, token]
    );
console.log('Token recibido:', token);
console.log('Contraseña nueva:', newPassword);
console.log('Contraseña hasheada:', hashedPassword);
console.log('Usuario afectado:', user.rows[0].userid);
    res.json({ message: 'Contraseña actualizada correctamente' });

  } catch (error) {
    console.error('Error en resetPassword:', error);
    res.status(500).json({ message: 'Error al actualizar contraseña' });
  }
},

  forgotPassword: async (req, res) => {
  const { email } = req.body;

  try {
    const userResult = await pool.query(
      'SELECT u.userid, p.perCorreo FROM Usuario u JOIN Persona p ON u.userid = p.userId WHERE p.perCorreo = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: 'Correo no encontrado' });
    }

    const userid = userResult.rows[0].userid;

    // Generar token

    const resetToken = jwt.sign({ email }, JWT_SECRET, { expiresIn: '1h' });
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hora

    await pool.query(
      'UPDATE Usuario SET reset_token = $1, reset_token_expiry = $2 WHERE userid = $3',
      [resetToken, resetTokenExpiry, userid]
    );

    // Enviar correo con el enlace
    const resetLink = `http://localhost:4200/reset-password?token=${resetToken}`;
    await sendResetEmail(email, resetLink); // ✅ Ahora sí funciona


    res.json({ message: 'Se ha enviado un enlace de recuperación a tu correo' });

  } catch (error) {
    console.error('Error en forgotPassword:', error);
    res.status(500).json({ message: 'Error al procesar solicitud' });
  }
},
  eliminarUsuarioLogico: async (req, res) => {
    try {
      const { userId } = req.user; // ID del usuario autenticado
  
      // Realizar eliminación lógica
      await UsuarioModel.eliminarUsuarioLogico(userId);
  
      res.status(200).json({ message: 'Usuario eliminado exitosamente (lógicamente)' });
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      res.status(500).json({ message: 'Error al eliminar el usuario', error: error.message });
    }
  },

  eliminarUsuarioFisico :async (req, res) => {
    try {
      const { userid } = req.params; // ID del usuario a eliminar
  
      // Verificar que el usuario que realiza la solicitud es administrador
      const isAdmin = req.user.rolNombre === 'admin';
      if (!isAdmin) {
        return res.status(403).json({ message: 'Acceso denegado. Solo administradores pueden realizar esta acción.' });
      }
  
      // Realizar eliminación física
      await UsuarioModel.eliminarUsuarioFisico(userid);
  
      res.status(200).json({ message: 'Usuario eliminado exitosamente (físicamente)' });
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      res.status(500).json({ message: 'Error al eliminar el usuario', error: error.message });
    }
  },
  
 
  verifyToken: async (req, res) => {
  const { token } = req.query;

  try {
    const user = await pool.query(
      'SELECT * FROM Usuario WHERE reset_token = $1 AND reset_token_expiry > NOW()',
      [token]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({ message: 'Token inválido o expirado' });
    }

    res.json({ valid: true });
  } catch (error) {
    console.error('Error verificando token:', error);
    res.status(500).json({ message: 'Error interno' });
  }
},



























  // Obtener todos los usuarios
  getUsers: async (req, res) => {
    try {
      const users = await UsuarioModel.findAll();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: 'Error al obtener usuarios', error });
    }
  },

  // Actualizar usuario
  updateUser: async (req, res) => {
    const { userid } = req.params;
    const userData = req.body;
    try {
      const updatedUser = await UsuarioModel.updateUsuariov2(userid, userData);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ message: 'Error al actualizar usuario', error });
    }
  },

  // Recuperar contraseña (solo un ejemplo básico, necesitarías envío de email)
  recoverPassword: async (req, res) => {
    const { userNombre, newPassword } = req.body;
    try {
      const user = await Usuario.findByUsern(userNombre);
      if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const query = 'UPDATE Usuario SET userPassword = $1 WHERE userId = $2 RETURNING *';
      const result = await pool.query(query, [hashedPassword, user.userid]);

      res.json({ message: 'Contraseña actualizada', usuario: result.rows[0] });
    } catch (error) {
      res.status(500).json({ message: 'Error al recuperar contraseña', error });
    }
  },
  requestPasswordRecovery: async (req, res) => {
    const { email } = req.body;
    try {
      const user = await Usuario.findByEmail(email);
      if (!user) return res.status(404).json({ message: 'Correo no encontrado' });

      // Generar token de recuperación (15 minutos de duración)
      const recoveryToken = jwt.sign(
        { userId: user.userid },
        JWT_SECRET,
        { expiresIn: '15m' }
      );

      // Configurar Nodemailer (usando Gmail como ejemplo, ajusta según tu proveedor)
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: 'williamquishpe777999@gmail.com', // Reemplaza con tu correo
          pass: 'hkpgdtsnwvrhvlim', // Usa una contraseña de aplicación de Google si usas 2FA
        },
      });

      // Enviar correo con el enlace de recuperación
      const resetLink = `http://tu-frontend.com/reset-password?token=${recoveryToken}`;
      const mailOptions = {
        from: 'williamquishpe777999@gmail.com',
        to: email,
        subject: 'Recuperación de Contraseña',
        text: `Haz clic en el siguiente enlace para restablecer tu contraseña: ${resetLink}`,
      };

      await transporter.sendMail(mailOptions);

      res.json({ message: 'Correo de recuperación enviado' });
    } catch (error) {
      console.error('Error en requestPasswordRecovery:', error);
      res.status(500).json({ message: 'Error al solicitar recuperación', error: error.message });
    }
  },

  // Validar token de recuperación y mostrar formulario (puedes ajustarlo para front-end)
  validateRecoveryToken: async (req, res) => {
    try {
      const token = req.query.token || (req.headers['authorization'] && req.headers['authorization'].split(' ')[1]);
      if (!token) return res.status(403).json({ message: 'Token de recuperación requerido' });

      jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ message: 'Token de recuperación inválido o expirado' });
        res.json({ message: 'Token válido', userId: decoded.userId });
      });
    } catch (error) {
      console.error('Error en validateRecoveryToken:', error);
      res.status(500).json({ message: 'Error al validar token', error: error.message });
    }
  },

 





};


module.exports = authController;