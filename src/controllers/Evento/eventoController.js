const EventoModel = require('../../models/Evento/Evento');
const LugarTuristicoModel = require('../../models/LugarTuristico/LugarTuristico');
const { verifyToken } = require('../../middleware/auth');
const pool = require('../../config/db').pool;

// Crear un nuevo evento
exports.crearEvento = async (req, res) => {
  try {
    const { lutuid, eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin } = req.body;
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

    const nuevoEvento = await EventoModel.crearEvento({
      lutuid,
      eve_nombre,
      eve_descripcion,
      eve_fechaInicio,
      eve_fechaFin,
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
exports.obtenerTodosLosEventos = async (req, res) => {
  try {
    const eventos = await EventoModel.obtenerTodosLosEventos();
    res.status(200).json(eventos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener todos los eventos.', error: error.message });
  }
};

// Editar un evento
exports.editarEvento = async (req, res) => {
  try {
    const { eve_id } = req.params;
    const { eve_nombre, eve_descripcion, eve_fechaInicio, eve_fechaFin } = req.body;
    const userId = req.user.userid;

    // Verificar que el usuario es el creador del evento
    const evento = await pool.query('SELECT * FROM Eventos WHERE eve_id = $1 AND userid = $2', [eve_id, userId]);
    if (evento.rows.length === 0) {
      return res.status(403).json({ message: 'No tienes permiso para editar este evento.' });
    }

    const eventoEditado = await EventoModel.editarEvento(eve_id, {
      eve_nombre,
      eve_descripcion,
      eve_fechaInicio,
      eve_fechaFin,
    });

    res.status(200).json({ message: 'Evento editado exitosamente.', evento: eventoEditado });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al editar el evento.', error: error.message });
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