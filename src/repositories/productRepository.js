const pool = require('../config/db');

const SELECT = `
  SELECT p.id, p.name, p.price, p.category_id, c.name AS category_name, p.created_at
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id`;

// colonnes autorisées pour le tri (pas d'injection SQL)
const SORT_COLUMNS = { id: 'p.id', name: 'p.name', price: 'p.price' };

async function getAll() {
  const [rows] = await pool.execute(`${SELECT} ORDER BY p.id`);
  return rows;
}

async function getById(id) {
  const [rows] = await pool.execute(`${SELECT} WHERE p.id = ?`, [id]);
  return rows[0];
}

async function create({ name, price, category_id }) {
  // mysql2 refuse undefined
  const [result] = await pool.execute(
    'INSERT INTO products (name, price, category_id) VALUES (?, ?, ?)',
    [name, price, category_id ?? null]);
  return getById(result.insertId);
}

async function update(id, { name, price, category_id }) {
  await pool.execute(
    'UPDATE products SET name = ?, price = ?, category_id = ? WHERE id = ?',
    [name, price, category_id ?? null, id]);
  return getById(id);
}

async function remove(id) {
  await pool.execute('DELETE FROM products WHERE id = ?', [id]);
}

async function search({ name, minPrice, maxPrice, categoryId, limit, offset, sort, order }) {
  const conditions = [];
  const params = [];
  if (name) { conditions.push('p.name LIKE ?'); params.push(`%${name}%`); }
  if (minPrice !== undefined) { conditions.push('p.price >= ?'); params.push(minPrice); }
  if (maxPrice !== undefined) { conditions.push('p.price <= ?'); params.push(maxPrice); }
  if (categoryId !== undefined) { conditions.push('p.category_id = ?'); params.push(categoryId); }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const column = SORT_COLUMNS[sort] || SORT_COLUMNS.id;
  const direction = order === 'desc' ? 'DESC' : 'ASC';

  // query et pas execute à cause de LIMIT ? OFFSET ?
  const [rows] = await pool.query(
    `${SELECT} ${where} ORDER BY ${column} ${direction} LIMIT ? OFFSET ?`,
    [...params, limit, offset]);
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM products p ${where}`, params);
  return { total, limit, offset, data: rows };
}

module.exports = { getAll, getById, create, update, remove, search };
