const EventoModel = require('../../models/Evento/Evento');
const LugarTuristicoModel = require('../../models/LugarTuristico/LugarTuristico');
const NotificacionModel = require('../../models/Notificacion/Notificacion');

const { traducirTexto } = require('../../utils/translator');
const { verifyToken } = require('../../middleware/auth');
const pool = require('../../config/db').pool;

// Crear un nuevo evento
exports.SolicitarcrearEvento = async (req, res) => {
  try {
    const { lutuid, eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin,eve_hora_inicio,eve_hora_fin } = req.body;
    const userId = req.user.userid;

    // Verificar que el usuario es el propietario del lugar turístico
    const lugar = await LugarTuristicoModel.obtenerLugaresPorUsuariovf(userId);
    if (!lugar.some((l) => l.lutuid == lutuid)) {
      return res.status(403).json({ message: 'No tienes permiso para crear eventos en este lugar turístico.' });
    }

    // Verificar superposición de fechas
    const haySuperposicion = await EventoModel.verificarSuperposicionFechas(lutuid, eve_fechaInicio, eve_fechaFin);
    if (haySuperposicion) {
      return res.status(400).json({ message: 'Ya existe un evento activo en este lugar turístico para las fechas seleccionadas.' });
    }

    const nuevoEvento = await EventoModel.SolicitarcrearEvento({
      lutuid,
      eve_nombre,
      eve_descripcion,
      eve_fechaInicio,
      eve_fechaFin,
      eve_hora_inicio,
      eve_hora_fin,
      userId,
    });

    res.status(201).json({ message: 'Evento creado exitosamente.', evento: nuevoEvento });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al crear el evento.', error: error.message });
  }
};

// Obtener eventos de un lugar turístico
exports.obtenerEventosPorPropietario = async (req, res) => {
  try {
    const { userid } = req.user; // Suponiendo que el usuario está autenticado y su ID está disponible en `req.user`
    const eventos = await EventoModel.obtenerEventosPorPropietario(userid);
    res.status(200).json(eventos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener los eventos del propietario.', error: error.message });
  }
};

exports.obtenerSolicitudesEventos = async (req, res) => {
  try {
    const solicitudes = await pool.query(`
      SELECT e.*, lt.lututitulo AS lugar_turistico
      FROM Eventos e
      JOIN LugarTuristico lt ON e.lutuid = lt.lutuid
      WHERE e.eve_estado = 'pendiente'
    `);

    res.status(200).json(solicitudes.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener las solicitudes de eventos.' });
  }
};
exports.obtenerTodosLosEventos = async (req, res) => {
  try {
    const lang = req.query.lang || 'es';

    const eventos = await EventoModel.obtenerTodosLosEventos();

    const eventosTraducidos = await Promise.all(
      eventos.map(async (evento) => ({
        ...evento,

        // 🔹 Nombre del evento
        eve_nombre:
          lang === 'es'
            ? evento.eve_nombre
            : await traducirTexto(evento.eve_nombre, lang),

        // 🔹 Descripción del evento
        eve_descripcion:
          lang === 'es'
            ? evento.eve_descripcion
            : await traducirTexto(evento.eve_descripcion, lang),

        // 🔹 Título del lugar turístico
        lututitulo:
          lang === 'es'
            ? evento.lututitulo
            : await traducirTexto(evento.lututitulo, lang),
      }))
    );

    res.status(200).json(eventosTraducidos);

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Error al obtener todos los eventos.',
      error: error.message
    });
  }
};
exports.obtenerTodosLosEventosPendientes = async (req, res) => {
  try {
    const eventos = await EventoModel.obtenerTodosLosEventosPendientes();
    res.status(200).json(eventos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener todos los eventos pendientes.', error: error.message });
  }
};

// Editar un evento
exports.editarEvento = async (req, res) => {
  try {
    const { eve_id } = req.params;
    const { 
      eve_nombre, 
      eve_descripcion, 
      eve_fechaInicio, 
      eve_fechaFin, 
      eve_hora_inicio, 
      eve_hora_fin,
      lutuid // ✅ Agregado
    } = req.body;

    const userId = req.user.userid;

    // Verificar permisos
    const evento = await pool.query('SELECT * FROM Eventos WHERE eve_id = $1 AND userid = $2', [eve_id, userId]);
    if (evento.rows.length === 0) {
      return res.status(403).json({ message: 'No tienes permiso para editar este evento.' });
    }

    // Llamar al modelo con todos los campos
    const eventoEditado = await EventoModel.editarEvento(eve_id, {
      eve_nombre,
      eve_descripcion,
      eve_fechaInicio,
      eve_fechaFin,
      eve_hora_inicio,
      eve_hora_fin,
      lutuid // ✅ Pasamos el lugar turístico
    });

    res.status(200).json({
      message: 'Evento actualizado y enviado para revisión.',
      evento: eventoEditado
    });

  } catch (error) {
    console.error('Error al editar evento:', error.message);
    res.status(500).json({ message: 'Error al guardar cambios.', error: error.message });
  }
};

exports.aprobarEvento = async (req, res) => {
  const { eve_id } = req.params;

  try {
    // Actualizar evento a estado 'activo'
    const resultado = await EventoModel.aprobarEvento(eve_id);
    if (!resultado || resultado.rows.length === 0) {
      return res.status(404).json({ message: 'Evento no encontrado.' });
    }

    const evento = resultado.rows[0];

    // Enviar notificación al propietario
    const mensaje = `Tu evento "${evento.eve_nombre}" ha sido aprobado.`;
    await NotificacionModel.crearNotificacion(evento.userid, mensaje);

    res.json({ message: 'Evento aprobado correctamente.', evento });
  } catch (error) {
    console.error('Error al aprobar evento:', error.message);
    res.status(500).json({ message: 'No se pudo aprobar el evento.', error: error.message });
  }
};
exports.rechazarEvento = async (req, res) => {
  const { eve_id } = req.params;
  const { motivoRechazo } = req.body;

  if (!motivoRechazo || motivoRechazo.trim().length < 5) {
    return res.status(400).json({ message: 'El motivo del rechazo es obligatorio y debe tener al menos 5 caracteres.' });
  }

  try {
    // Obtener evento antes de actualizarlo
    const eventoResult = await pool.query('SELECT * FROM Eventos WHERE eve_id = $1', [eve_id]);
    if (eventoResult.rows.length === 0) {
      return res.status(404).json({ message: 'Evento no encontrado.' });
    }

    const evento = eventoResult.rows[0];
    // Actualizar evento a estado 'rechazado'
    await EventoModel.rechazarEvento(eve_id, motivoRechazo);
    // Enviar notificación
    const mensajeRechazado = `Tu evento "${evento.eve_nombre}" ha sido rechazado. Motivo: ${motivoRechazo}`;
    await NotificacionModel.crearNotificacion(evento.userid, mensajeRechazado);
    res.json({ message: 'Evento rechazado y notificado.', evento });
  } catch (error) {
    console.error('Error al rechazar evento:', error.message);
    res.status(500).json({ message: 'No se pudo rechazar el evento.', error: error.message });
  }
};

// Eliminar un evento
exports.eliminarEvento = async (req, res) => {
  try {
    const { eve_id } = req.params;
    const userid = req.user.userid;

    // Verificar que el usuario es el creador del evento
    const evento = await pool.query('SELECT * FROM Eventos WHERE eve_id = $1 AND userid = $2', [eve_id, userid]);
    if (evento.rows.length === 0) {
      return res.status(403).json({ message: 'No tienes permiso para eliminar este evento.' });
    }

    const eventoEliminado = await EventoModel.eliminarEvento(eve_id);
    res.status(200).json({ message: 'Evento eliminado exitosamente.', evento: eventoEliminado });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al eliminar el evento.', error: error.message });
  }
};