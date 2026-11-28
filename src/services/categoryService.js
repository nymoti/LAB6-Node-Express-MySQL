const categoryRepo = require('../repositories/categoryRepository');
const productRepo = require('../repositories/productRepository');
const httpError = require('./httpError');

async function getAllCategories() {
  return categoryRepo.getAll();
}

async function getCategoryById(id) {
  const category = await categoryRepo.getById(id);
  if (!category) throw httpError(404, `Catégorie ${id} introuvable`);
  return category;
}

async function createCategory(name) {
  return categoryRepo.create(name);
}

async function updateCategory(id, name) {
  await getCategoryById(id);
  return categoryRepo.update(id, name);
}

async function deleteCategory(id) {
  await getCategoryById(id);
  const products = await productRepo.getAll();
  const linked = products.filter((p) => p.category_id === Number(id));
  await categoryRepo.remove(id);
  return { message: `Catégorie ${id} supprimée`, produitsDetaches: linked.length };
}

module.exports = { getAllCategories, getCategoryById, createCategory, updateCategory, deleteCategory };
