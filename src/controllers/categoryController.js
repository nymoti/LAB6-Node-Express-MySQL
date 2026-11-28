const categoryService = require('../services/categoryService');

async function getAll(req, res) {
  res.json(await categoryService.getAllCategories());
}

async function getById(req, res) {
  res.json(await categoryService.getCategoryById(req.params.id));
}

async function create(req, res) {
  res.status(201).json(await categoryService.createCategory(req.body.name));
}

async function update(req, res) {
  res.json(await categoryService.updateCategory(req.params.id, req.body.name));
}

async function remove(req, res) {
  res.json(await categoryService.deleteCategory(req.params.id));
}

module.exports = { getAll, getById, create, update, remove };
