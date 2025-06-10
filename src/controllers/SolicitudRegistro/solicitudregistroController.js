const SolicitudModel = require('../../models/Usuario/SolicitudRegistro');
const LugarTuristico = require('../../models/LugarTuristico/LugarTuristico');
const Notificacion = require('../../models/Notificacion/Notificacion');
const Multimedia = require('../../models/Multimedia/Multimedia')
const Usuario = require('../../models/Usuario/Usuario');
const pool = require('../../config/db').pool;

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { Console } = require('console');

const solicitudController = {
  createSolicitud: async (req, res) => {
    try {
      const data = { ...req.body, userid: req.user.userid }; // userId del cliente autenticado
      const solicitud = await SolicitudModel.create(data);
      res.status(201).json(solicitud);
    } catch (error) {
      res.status(500).json({ message: 'Error al crear solicitud', error });
    }
  },
  createSolicitud2: async (req, res) => {
    try {
      const {
        catids = [],
        sol_propietario,
        sol_telefono,
        sol_correo,
        geoLongitud,
        geoLatitud,
        geo_direccion,
        geo_tipo_lugar,
        geo_radio_busqueda,
        lututitulo,
        lutudescripcion,
        lutu_fecha,
        lutuHoraInicio,
        lutuHoraFin
      } = req.body;

      const userid = req.user.userid;

      const data = {
        userid,
        geoLongitud,
        geoLatitud,
        geo_direccion,
        geo_tipo_lugar,
        geo_radio_busqueda,
        lututitulo,
        lutudescripcion,
        lutu_fecha,
        lutuHoraInicio,
        lutuHoraFin,
        sol_propietario,
        sol_telefono,
        sol_correo,
        catids // <-- Este se usará solo para la tabla intermedia, no para la principal
      };

      const solicitud = await SolicitudModel.create2(data);

      res.status(201).json(solicitud);
    } catch (error) {
      console.error('Error al crear la solicitud:', error.message);
      res.status(500).json({ message: 'Error al crear solicitud', error: error.message });
    }
  },



  getPendingSolicitudes: async (req, res) => {
    try {
      const solicitudes = await SolicitudModel.findPending();
      res.json(solicitudes);
    } catch (error) {
      res.status(500).json({ message: 'Error al obtener solicitudes', error });
    }
  },

  reviewSolicitud: async (req, res) => {
    const { solId, estado, observacion } = req.body; // estado: 'aceptado' o 'rechazado'
    try {
      const solicitud = await Solicitud.updateStatus(solId, estado, observacion);
      const usuario = await Usuario.findByIdv5(solicitud.userid);
      const mensaje = estado === 'aceptado' 
        ? `Tu solicitud para ${solicitud.lututitulo} ha sido aceptada.` 
        : `Tu solicitud para ${solicitud.lututitulo} ha sido rechazada. Motivo: ${observacion}`;

      await Notificacion.create(solicitud.userid, mensaje);

      if (estado === 'aceptado') {
        // Extraer solo los campos necesarios y asegurarse de que geoid sea un número
        const lugarTuristicoData = {
          geoid: solicitud.geoid, // Asegúrate de que geoid sea un número, no un objeto
          userid: solicitud.userid,
          catid: solicitud.catid,
          lututitulo: solicitud.lututitulo,
          lutudescripcion: solicitud.lutudescripcion,
          lutu_fecha: solicitud.lutu_fecha,
          lutuhorainicio: solicitud.lutuhorainicio,
          lutuhorafin: solicitud.lutuhorafin,
          propietario:solicitud.propietario,
          telefono:solicitud.telefono
        };
        await LugarTuristico.createv2(lugarTuristicoData); // Registrar en LugarTuristico con los campos correctos
      }

      res.json({ message: `Solicitud ${estado}` });
    } catch (error) {
      console.error('Error al revisar solicitud:', error);
      res.status(500).json({ message: 'Error al revisar solicitud', error: error.message });
    }
  },
  // Nuevo endpoint para subir multimedia después de aceptar la solicitud
  
createMultimedia: async (req, res) => {
  try {
    const { lutuid, mul_tipo } = req.body; // Extrae el tipo de multimedia
    const files = req.files; // Archivos subidos

    console.log('Datos recibidos:', { lutuid, mul_tipo, files }); // Agrega logs para depurar

    if (!lutuid) {
      return res.status(400).json({ message: 'lutuid es requerido' });
    }

    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No se proporcionaron archivos' });
    }

    if (!mul_tipo) {
      return res.status(400).json({ message: 'El tipo de multimedia (mul_tipo) es requerido' });
    }

    const lugarTuristico = await LugarTuristico.findById(lutuid);
    if (!lugarTuristico || lugarTuristico.userid !== req.user.userid) {
      return res.status(403).json({ message: 'No autorizado o lugar turístico no encontrado' });
    }

    for (const file of files) {
      await Multimedia.create({
        lutuid: lutuid,
        mul_tipo: mul_tipo, // Usa el tipo proporcionado por el frontend
        mul_url: file.path, // Guarda la ruta del archivo
        mul_estado: true,
      });
    }

    // Devuelve una respuesta exitosa
    return res.status(201).json({ message: 'Multimedia creada con éxito' });
  } catch (error) {
    console.error('Error al crear multimedia:', error);
    // Devuelve una respuesta de error genérica
    return res.status(500).json({ message: 'Error al crear multimedia', error: error.message });
  }
},
createMultimediaCP: async (req, res) => {
  try {
    const { lutuid, mul_tipo } = req.body;
    console.log('Tipo recibido:', mul_tipo); // 👈 agrega esto para verificar

    const files = req.files;

    if (!lutuid) return res.status(400).json({ message: 'lutuid es requerido' });
    if (!files || files.length === 0) return res.status(400).json({ message: 'No se proporcionaron archivos' });
    if (!mul_tipo) return res.status(400).json({ message: 'El tipo de multimedia (mul_tipo) es requerido' });

    const lugarTuristico = await LugarTuristico.findById(lutuid);
    if (!lugarTuristico || lugarTuristico.userid !== req.user.userid) {
      return res.status(403).json({ message: 'No autorizado o lugar turístico no encontrado' });
    }

    for (const file of files) {
      await Multimedia.create({
        lutuid: lutuid,
        mul_tipo: mul_tipo,
        mul_url: file.path,
        mul_estado: false,         // No visible públicamente aún
        estado_revision: 'pendiente', // Estado inicial
        mul_razon_rechazo: null    // Por defecto no hay razón
      });
    }

    return res.status(201).json({ message: 'Multimedia guardada, pendiente de revisión' });
  } catch (error) {
    console.error('Error al crear multimedia:', error);
    return res.status(500).json({ message: 'Error al crear multimedia', error: error.message });
  }
},


// Notificar automáticamente cuando se aprueba/rechaza
notificarCambioEstado : async (mulid, userid, estado, razon = '') => {
  let mensaje = '';
  if (estado === 'aceptado') {
    mensaje = `Tu multimedia ha sido aceptada y ahora está visible públicamente.`;
  } else if (estado === 'rechazado') {
    mensaje = `Tu multimedia fue rechazada. Razón: ${razon}`;
  }

  await Notificacion.create(userid, mensaje);
},













  reviewSolicitudv23: async (req, res) => {
    try {
      const { solId, estado, observacion } = req.body;
  
      // Buscar la solicitud por su ID
      const solicitud = await SolicitudModel.findById(solId);
      if (!solicitud) {
        return res.status(404).json({ message: 'Solicitud no encontrada' });
      }
  
      // Actualizar el estado y la observación de la solicitud
      solicitud.sol_estado = estado;
      solicitud.sol_observacion = observacion || null;
      await solicitud.save();
  
      // Crear una notificación para el usuario
      const mensajeNotificacion = estado === 'aceptado'
        ? `Tu solicitud para "${solicitud.lututitulo}" ha sido aceptada.`
        : `Tu solicitud para "${solicitud.lututitulo}" ha sido rechazada.`;
  
      const nuevaNotificacion = new Notificacion({
        userId: solicitud.userid, // ID del usuario que realizó la solicitud
        mensaje: mensajeNotificacion,
      });
  
      await nuevaNotificacion.save();
  
      // Respuesta exitosa
      res.status(200).json({ message: 'Solicitud revisada y notificación enviada' });
    } catch (error) {
      console.error('Error al revisar la solicitud:', error);
      res.status(500).json({ message: 'Error interno del servidor' });
    }
  },
  reviewSolicitudv2: async (req, res) => {
    const { solId, estado, observacion } = req.body;
  
    try {
      // Validar el estado
      if (!['aceptado', 'rechazado'].includes(estado)) {
        return res.status(400).json({ message: 'Estado inválido. Debe ser "aceptado" o "rechazado".' });
      }
  
      // Si el estado es "rechazado", asegurarse de que haya una observación
      if (estado === 'rechazado' && !observacion) {
        return res.status(400).json({ message: 'Debe proporcionar una observación para rechazar la solicitud.' });
      }
  
      // Buscar la solicitud por su ID
      const solicitud = await SolicitudModel.findById(solId);
      if (!solicitud) {
        return res.status(404).json({ message: 'Solicitud no encontrada' });
      }
  
      // Actualizar el estado y la observación de la solicitud
      const queryUpdate = `
        UPDATE SolicitudLugarTuristico
        SET sol_estado = $1, sol_observacion = $2
        WHERE solId = $3
        RETURNING *;
      `;
      const updatedSolicitud = await pool.query(queryUpdate, [estado, observacion, solId]);
  
      // Crear una notificación para el usuario
      let mensajeNotificacion = '';
      if (estado === 'aceptado') {
        mensajeNotificacion = `Tu solicitud para "${solicitud.lututitulo}" ha sido aceptada.`;
      } else if (estado === 'rechazado') {
        mensajeNotificacion = `Tu solicitud para "${solicitud.lututitulo}" ha sido rechazada. Razón: ${observacion || 'No especificada'}`;
      }
  
      const queryNotificacion = `
        INSERT INTO Notificacion (userid, men_mensaje, fecha_envio, menEstado)
        VALUES ($1, $2, CURRENT_DATE, FALSE)
        RETURNING *;
      `;
      const notificacion = await pool.query(queryNotificacion, [solicitud.userid, mensajeNotificacion]);
      console.log('Notificación creada:', notificacion.rows[0]);
  
      // Si la solicitud es aceptada, crear un registro en LugarTuristico
      let lugarTuristico = null;
      if (estado === 'aceptado') {
        try {
          // Preparar datos para insertar en LugarTuristico
          const lugarData = {
            geoid: solicitud.geoid,
            userid: solicitud.userid,
            lututitulo: solicitud.lututitulo,
            lutudescripcion: solicitud.lutudescripcion,
            lutu_fecha: solicitud.lutu_fecha,
            lutuhorainicio: solicitud.lutuhorainicio,
            lutuhorafin: solicitud.lutuhorafin,
            lutupropietario: solicitud.sol_propietario,
            lututelefono: solicitud.sol_telefono,
            lutucorreo:solicitud.sol_correo
          };
  
          // Crear el lugar turístico
          lugarTuristico = await LugarTuristico.createv2(lugarData);
          console.log('Lugar turístico creado con ID:', lugarTuristico.lutuid); // Accede a lutuid

          if (!lugarTuristico || !lugarTuristico.lutuid) {
            throw new Error('No se obtuvo un ID válido para el lugar turístico');
          }
          // Obtener las categorías asociadas a la solicitud
         // Asociar categorías
            const queryCategorias = `
            SELECT c.catId FROM Solicitud_Categoria sc
            JOIN Categoria c ON sc.catId = c.catId
            WHERE sc.solId = $1;
            `;
            const categoriasResult = await pool.query(queryCategorias, [solId]);
            const catids = categoriasResult.rows.map(row => row.catid);

            if (catids.length > 0) {
            const categoriaInsertQueries = catids.map(catid => {
              return pool.query(
                `INSERT INTO Lugar_Categoria (lutuid, catId) VALUES ($1, $2)`,
                [lugarTuristico.lutuid, catid]
              );
            });

            await Promise.all(categoriaInsertQueries);
            console.log(`✅ ${catids.length} categorías asociadas al lugar turístico`);
            }
        } catch (error) {
          console.error('Error al crear lugar turístico:', error.message);
          return res.status(500).json({
            message: 'Solicitud actualizada, pero no se pudo crear el lugar turístico',
            error: error.message,
          });
        }
      }
  
      // Respuesta exitosa
      res.status(200).json({
        message: 'Solicitud revisada, notificación enviada' + (lugarTuristico ? ' y lugar turístico creado' : ''),
        solicitud: updatedSolicitud.rows[0],
        lugarTuristico: lugarTuristico || null,
      });
  
    } catch (error) {
      console.error('Error al revisar la solicitud:', error.message);
      res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
  },








};





module.exports = solicitudController;