const PersonaModel = require("../../models/Persona/Persona");
const bcrypt = require('bcryptjs'); // Para comparar contraseñas
const Joi = require('joi'); // Para validar datos

const PersonaController = {
 
  obtenerPersonas: async (req, res) => {
    try {
      const personas = await PersonaModel.getAllPersonas();
      res.status(200).json(personas);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server error');
    }
  },
 

    registrarPersona: async (req, res) => {
      try {
        // Extraer datos del cuerpo de la solicitud
        const { percedula, userid, percorreo, pernombre, perapellido, peredad, perdireccion, pertelefono, per_estado } = req.body;

        // Validación adicional en el controlador
        if (!/^\d{10,}$/.test(pertelefono)) {
            return res.status(400).json({
                success: false,
                message: 'El teléfono debe contener al menos 10 dígitos numéricos',
            });
        }

        // Crear un objeto con los datos validados
        const personaData = {
            percedula,
            userid,
            percorreo,
            pernombre,
            perapellido,
            peredad,
            perdireccion,
            pertelefono,
            per_estado,
        };

            // Llamar al modelo
            const nuevaPersona = await PersonaModel.postPersona(personaData);

            // Devolver una respuesta exitosa
            return res.status(201).json({
                success: true,
                message: 'Persona creada exitosamente',
                data: nuevaPersona,
            });
        } catch (error) {
            console.error('Error al crear la persona:', error.message);
            return res.status(500).json({
                success: false,
                message: error.message || 'Ocurrió un error al crear la persona',
            });
        }
    },

    
    



      eliminarLogicoPersona: async (req, res) => {
        try {
          // 1. Extraer el parámetro de la URL (percedula)
          const { percedula } = req.params;
  
          // 2. Llamar al modelo para realizar la eliminación lógica
          const personaEliminada = await PersonaModel.deleteLogicoPersona(percedula);
  
          // 3. Verificar si se encontró y actualizó la persona
          if (!personaEliminada) {
              return res.status(404).json({
                  success: false,
                  message: 'Persona no encontrada',
              });
          }
  
          // 4. Devolver una respuesta exitosa
          return res.status(200).json({
              success: true,
              message: 'Persona marcada como eliminada exitosamente',
              data: personaEliminada,
          });
      } catch (error) {
          // 5. Manejar errores y devolver una respuesta de error
          console.error('Error al eliminar lógicamente la persona:', error.message);
          return res.status(500).json({
              success: false,
              message: error.message || 'Ocurrió un error al eliminar lógicamente la persona',
          });
      }
    }
}
module.exports = PersonaController;