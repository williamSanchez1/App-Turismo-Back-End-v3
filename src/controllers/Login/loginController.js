
const UsuarioModel = require("../../models/Usuario/Usuario");
const bcrypt = require('bcryptjs'); // Para comparar contraseñas
const Joi = require('joi'); // Para validar datos

// Esquema de validación


const UsuarioController = {
  obtenerUsuarios: async (req, res) => {
    try {
      const usuarios = await UsuarioModel.getAllUsuarios();
      return res.status(200).json({
          success: true,
          message: 'Usuarios obtenidos exitosamente',
          data: usuarios,
      });
  } catch (error) {
      console.error('Error al obtener usuarios:', error.message);
      return res.status(500).json({
          success: false,
          message: error.message || 'Ocurrió un error al obtener los usuarios',
      });
  }
},

  buscarPorId: async (req, res) => {
    try {
      const userid = parseInt(req.params.userid, 10); // Convertir a entero
      console.log(`Buscando usuario con ID: ${userid}`); // Log de depuración
      console.log(`Tipo de userId:`, typeof userid); // Log de depuración
      const usuario = await UsuarioModel.getById(userid);
      console.log(`Resultado de la consulta:`, usuario); // Log de depuración
      if (usuario) {
        res.status(200).json(usuario);
      } else {
        res.status(404).json({ message: 'Usuario no encontrado' });
      }
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  },

  crearUsuario: async (req, res) => {
    try {
      // Validar los datos de entrada con Joi
      const { error, value } = usuarioSchema.validate(req.body);
      if (error) {
          return res.status(400).json({ message: error.details[0].message });
      }

      // Extraer los datos validados
      const { usernombre, userpassword, user_estado, rolid } = value;

      console.log(`Creando usuario con datos:`, value); // Log de depuración

      // Generar un hash de la contraseña
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(userpassword, salt);

      // Llamar al modelo para crear el usuario
      const nuevoUsuario = await UsuarioModel.postUsuario({
          usernombre,
          userpassword: hashedPassword,
          user_estado:true,
          rolid: 1,
      });

      console.log(`Nuevo usuario creado:`, nuevoUsuario); // Log de depuración

      // Devolver una respuesta exitosa
      res.status(201).json({
          success: true,
          message: 'Usuario creado exitosamente',
          data: nuevoUsuario,
      });
  } catch (err) {
      console.error('Error al crear el usuario:', err.message);
      res.status(500).json({
          success: false,
          message: 'Ocurrió un error al crear el usuario',
      });
  }
  },

  actualizarUsuario: async (req, res) => {
    try {
      const userid = parseInt(req.params.userid, 10); // Convertir a entero
      console.log(`Actualizando usuario con ID: ${userid} y datos:`, req.body); // Log de depuración

      // Validar los datos de entrada con Joi
      const { error, value } = usuarioUpdateSchema.validate(req.body);
      if (error) {
          console.error(`Error de validación:`, error.details[0].message); // Log de depuración
          return res.status(400).json({ message: error.details[0].message });
      }

      // Extraer los datos validados
      const { usernombre, userpassword, user_estado, rolid } = value;

      // Hashing de la contraseña si se proporciona
      let hashedPassword = null;
      if (userpassword) {
          const salt = await bcrypt.genSalt(10);
          hashedPassword = await bcrypt.hash(userpassword, salt);
      }

      // Construir el objeto con los datos a actualizar
      const usuarioData = {
          usernombre,
          userpassword: hashedPassword, // Puede ser null si no se proporciona
          user_estado,
          rolid,
      };

      // Llamar al modelo para actualizar el usuario
      const usuarioActualizado = await UsuarioModel.putUsuario(userid, usuarioData);

      console.log(`Usuario actualizado:`, usuarioActualizado); // Log de depuración

      // Verificar si se encontró y actualizó el usuario
      if (!usuarioActualizado) {
          return res.status(404).json({
              success: false,
              message: 'Usuario no encontrado',
          });
      }

      // Devolver una respuesta exitosa
      res.status(200).json({
          success: true,
          message: 'Usuario actualizado exitosamente',
          data: usuarioActualizado,
      });
  } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).json({
          success: false,
          message: 'Ocurrió un error al actualizar el usuario',
      });
  }
},
  eliminarCuenta: async (req, res) => {
    try {
      // Validar los datos de entrada
      const { error, value } = eliminarCuentaSchema.validate(req.body);
      if (error) {
        console.error(`Error de validación:`, error.details[0].message); // Log de depuración
        return res.status(400).json({ message: error.details[0].message });
      }

      const { usernombre, userpassword, confirmacion } = value;
      console.log(`Eliminando cuenta con datos:`, req.body); // Log de depuración

      // Verificar si la confirmación es correcta
      if (confirmacion.toLowerCase() !== 'eliminar') {
        return res.status(400).json({ message: 'Confirmación incorrecta' });
      }

      // Buscar el usuario por nombre de usuario
      const usuario = await UsuarioModel.getByUsername(usernombre);
      console.log(`Usuario encontrado:`, usuario); // Log de depuración
      if (!usuario) {
        return res.status(404).json({ message: 'Usuario no encontrado' });
      }

      // Comparar la contraseña ingresada con la almacenada
      const isMatch = await bcrypt.compare(userpassword, usuario.userpassword);
      console.log(`Contraseñas coinciden:`, isMatch); // Log de depuración
      if (!isMatch) {
        return res.status(400).json({ message: 'Contraseña incorrecta' });
      }

      // Actualizar el estado del usuario a false
      const usuarioActualizado = await UsuarioModel.deleteLogicoUsuario(usuario.userid, false);
      console.log(`Resultado de la actualización:`, usuarioActualizado); // Log de depuración
      if (usuarioActualizado) {
        res.status(200).json({ message: 'Cuenta eliminada exitosamente' });
      } else {
        res.status(404).json({ message: 'No se pudo actualizar el estado del usuario' });
      }
    } catch (err) {
      console.error(`Error interno del servidor:`, err.message); // Log de depuración
      res.status(500).send('Server error');
    }
  }
};

module.exports = UsuarioController;