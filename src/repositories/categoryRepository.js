const pool = require('../config/db');

async function getAll() {
  const [rows] = await pool.execute('SELECT id, name, created_at FROM categories ORDER BY id');
  return rows;
}

async function getById(id) {
  const [rows] = await pool.execute('SELECT id, name, created_at FROM categories WHERE id = ?', [id]);
  return rows[0];
}

async function create(name) {
  const [result] = await pool.execute('INSERT INTO categories (name) VALUES (?)', [name]);
  return getById(result.insertId);
}

async function update(id, name) {
  await pool.execute('UPDATE categories SET name = ? WHERE id = ?', [name, id]);
  return getById(id);
}

async function remove(id) {
  await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
}

module.exports = { getAll, getById, create, update, remove };
