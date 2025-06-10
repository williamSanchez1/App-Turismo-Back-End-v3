const ReporteModel = require('../../models/Reporte/Reporte');
// Obtener promedio de calificaciones por lugar turístico


const ReporteController = {
obtenerPromedioCalificaciones: async (req, res) => {
 
    try {
      const promedios = await ReporteModel.obtenerPromedioCalificaciones();
      res.status(200).json({
        message: 'Promedio de calificaciones obtenido exitosamente',
        reporte: promedios
      });
    } catch (error) {
      console.error('Error al obtener promedio de calificaciones:', error);
      res.status(500).json({ message: 'Error al obtener promedio de calificaciones', error: error.message });
    }
  },

// Obtener lugares turísticos más populares (por visitas)
obtenerLugaresPopularesPorVisitas :async (req, res) => {
    try {
      const populares = await ReporteModel.obtenerLugaresPopularesPorVisitas();
      res.status(200).json({
        message: 'Lugares turísticos más populares (por visitas) obtenidos exitosamente',
        reporte: populares
      });
    } catch (error) {
      console.error('Error al obtener lugares populares por visitas:', error);
      res.status(500).json({ message: 'Error al obtener lugares populares por visitas', error: error.message });
    }
  },
  // Obtener lugares turísticos más populares (por comentarios)
obtenerLugaresPopularesPorComentarios : async (req, res) => {
    try {
      const populares = await ReporteModel.obtenerLugaresPopularesPorComentarios();
      res.status(200).json({
        message: 'Lugares turísticos más populares (por comentarios) obtenidos exitosamente',
        reporte: populares
      });
    } catch (error) {
      console.error('Error al obtener lugares populares por comentarios:', error);
      res.status(500).json({ message: 'Error al obtener lugares populares por comentarios', error: error.message });
    }
  },
  // Obtener calificaciones filtradas por rango de fechas
obtenerCalificacionesPorFechas : async (req, res) => {
  try {
    const { fechaInicio, fechaFin } = req.query;

    // Validar que se hayan proporcionado ambas fechas
    if (!fechaInicio || !fechaFin) {
      return res.status(400).json({ message: 'Las fechas de inicio y fin son requeridas' });
    }

    const calificaciones = await ReporteModel.obtenerCalificacionesPorFechas(fechaInicio, fechaFin);
    res.status(200).json({
      message: 'Calificaciones filtradas por fechas obtenidas exitosamente',
      reporte: calificaciones.map(calificacion => ({
        ...calificacion,
        califecha: calificacion.califecha.toISOString() // Formato ISO para fechas
      }))
    });
  } catch (error) {
    console.error('Error al obtener calificaciones por fechas:', error);
    res.status(500).json({ message: 'Error al obtener calificaciones por fechas', error: error.message });
  }
}

}
module.exports = ReporteController;