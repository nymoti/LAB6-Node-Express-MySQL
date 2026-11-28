const pool = require('../config/db');
const productRepo = require('../repositories/productRepository');
const categoryRepo = require('../repositories/categoryRepository');
const httpError = require('./httpError');

async function getAllProducts() {
  return productRepo.getAll();
}

async function getProductById(id) {
  const product = await productRepo.getById(id);
  if (!product) throw httpError(404, `Produit ${id} introuvable`);
  return product;
}

async function checkCategory(categoryId) {
  if (categoryId !== undefined && categoryId !== null && !(await categoryRepo.getById(categoryId))) {
    throw httpError(400, `La catégorie ${categoryId} n'existe pas`);
  }
}

async function createProduct(data) {
  await checkCategory(data.category_id);
  return productRepo.create(data);
}

async function updateProduct(id, data) {
  await getProductById(id);
  await checkCategory(data.category_id);
  return productRepo.update(id, data);
}

async function deleteProduct(id) {
  await getProductById(id);
  await productRepo.remove(id);
}

async function searchProducts(filters) {
  return productRepo.search(filters);
}

// transaction : catégorie si besoin + produit
async function createProductWithCategory({ name, price, category_name }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [found] = await connection.execute(
      'SELECT id FROM categories WHERE name = ? FOR UPDATE', [category_name]);
    let categoryId;
    let categoryCreated = false;
    if (found.length > 0) {
      categoryId = found[0].id;
    } else {
      const [result] = await connection.execute('INSERT INTO categories (name) VALUES (?)', [category_name]);
      categoryId = result.insertId;
      categoryCreated = true;
    }

    const [result] = await connection.execute(
      'INSERT INTO products (name, price, category_id) VALUES (?, ?, ?)', [name, price, categoryId]);

    await connection.commit();
    const product = await productRepo.getById(result.insertId);
    return { product, categoryCreated };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  getAllProducts, getProductById, createProduct, updateProduct, deleteProduct,
  searchProducts, createProductWithCategory,
};
