const express = require("express");
const router = express.Router();
const CategoriaController = require("../../controllers/Categoria/categoriaController");
const { verifyToken, isAdmin, isClient } = require('../../middleware/auth');



// Obtener todas las categorías
router.get('/categoria', CategoriaController.obtenerCategorias);
//--router.get('/lugarT-categoria/:catid', CategoriaController.obtenerLugarTPorCategorias);
//router.get('/categorias-con-lugares', CategoriaController.obtenerCategoriasConLugares);
//--router.get('/categorias-con-lugares', CategoriaController.obtenerCategoriasConLugaresv2);
///filtros
router.get('/categoria/principal/:catid', CategoriaController.getLugaresPorCategoriaPrincipal);
router.get('/categoria/filtrar-por-subcategoriass', CategoriaController.filtrarPorSubcategoriasExactas);
router.get('/categoria/derivadas/:catid', CategoriaController.getSubcategoriasDerivadas);
router.get('/categoria/principal', verifyToken, isAdmin, CategoriaController.getCategoriasPrincipales);
// Obtener una categoría por ID
//router.get('/categoria/:catid', CategoriaController.buscarPorId);

// Crear una nueva categoría
router.post('/categoria', verifyToken,isAdmin, CategoriaController.crearCategoria);

// Actualizar una categoría por ID
router.put('/categoria/:catid',verifyToken,isAdmin,  CategoriaController.actualizarCategoria);

// Eliminar una categoría lógicamente por ID
router.delete('/eliminarcat/:catid',verifyToken,isAdmin, CategoriaController.eliminarCategoriaLogica);


module.exports = router;