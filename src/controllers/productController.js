const { matchedData } = require('express-validator');
const productService = require('../services/productService');

async function getAll(req, res) {
  res.json(await productService.getAllProducts());
}

async function getById(req, res) {
  res.json(await productService.getProductById(req.params.id));
}

async function search(req, res) {
  const q = matchedData(req, { locations: ['query'] });
  res.json(await productService.searchProducts({
    name: q.name,
    minPrice: q.minPrice,
    maxPrice: q.maxPrice,
    categoryId: q.categoryId,
    limit: q.limit ?? 10,
    offset: q.offset ?? 0,
    sort: q.sort ?? 'id',
    order: q.order ?? 'asc',
  }));
}

async function create(req, res) {
  const { name, price, category_id } = matchedData(req, { locations: ['body'] });
  res.status(201).json(await productService.createProduct({ name, price, category_id }));
}

async function createWithCategory(req, res) {
  const { name, price, category_name } = matchedData(req, { locations: ['body'] });
  res.status(201).json(await productService.createProductWithCategory({ name, price, category_name }));
}

async function update(req, res) {
  const { name, price, category_id } = matchedData(req, { locations: ['body'] });
  res.json(await productService.updateProduct(req.params.id, { name, price, category_id }));
}

async function remove(req, res) {
  await productService.deleteProduct(req.params.id);
  res.status(204).end();
}

module.exports = { getAll, getById, search, create, createWithCategory, update, remove };
