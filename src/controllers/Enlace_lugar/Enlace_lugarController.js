
const Enlace_lugarModel = require("../../models/Enlace_lugar/Enlace_lugar");
const Joi = require('joi'); // Para validar datos
const pool = require('../../config/db').pool;


// GET: Público – ver enlaces activos de un lugar
exports.getEnlacesByLugar = async (req, res) => {
  const { lutuid } = req.params;
  try {
    const enlaces = await Enlace_lugarModel.findByLugarId(lutuid);
    
    res.json(enlaces);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener enlaces' });
  }
};

// POST: Dueño – crear nuevo enlace
exports.createEnlace = async (req, res) => {
  const { lutuid, enlace_url, enlace_tipo } = req.body;
  try {
    const enlace = await Enlace_lugarModel.create({ lutuid, enlace_url, enlace_tipo });
    res.status(201).json(enlace);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Error al crear enlace' });
  }
};

// PUT: Dueño – editar enlace
exports.updateEnlace = async (req, res) => {
  const { enlace_id } = req.params;
  const { enlace_url, enlace_tipo, enlace_estado } = req.body;
  try {
    const enlace = await Enlace_lugarModel.update(enlace_id, { enlace_url, enlace_tipo, enlace_estado });
    if (!enlace) {
      return res.status(404).json({ error: 'Enlace no encontrado' });
    }
    res.json(enlace);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Error al actualizar enlace' });
  }
};

// DELETE: Dueño – eliminar enlace (físicamente)
exports.deleteEnlace = async (req, res) => {
  const { enlace_id } = req.params;
  try {
    const result = await Enlace_lugarModel.delete(enlace_id);
    if (!result) {
      return res.status(404).json({ error: 'Enlace no encontrado' });
    }
    res.status(204).send(); // Sin contenido
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar enlace' });
  }
};