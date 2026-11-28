// Tests sur la vraie base lab_product : les données créées sont supprimées à la fin
const { describe, test, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

const suffix = Date.now();
const categoryName = `Test ${suffix}`;
const txCategoryName = `Test tx ${suffix}`;
let categoryId;
let productId;
let productWithoutCategoryId;

after(async () => {
  await pool.execute('DELETE FROM products WHERE name LIKE ?', [`%${suffix}%`]);
  await pool.execute('DELETE FROM categories WHERE name LIKE ?', [`%${suffix}%`]);
  await pool.end();
});

describe('Catégories', () => {
  test('POST crée une catégorie (201)', async () => {
    const res = await request(app).post('/api/categories').send({ name: categoryName });
    assert.equal(res.status, 201);
    assert.equal(res.body.name, categoryName);
    categoryId = res.body.id;
  });

  test('POST refuse un nom déjà utilisé (409)', async () => {
    const res = await request(app).post('/api/categories').send({ name: categoryName });
    assert.equal(res.status, 409);
  });

  test('POST refuse un nom trop court (400)', async () => {
    const res = await request(app).post('/api/categories').send({ name: 'a' });
    assert.equal(res.status, 400);
  });

  test('GET lit la catégorie, 404 si elle n\'existe pas', async () => {
    assert.equal((await request(app).get(`/api/categories/${categoryId}`)).status, 200);
    assert.equal((await request(app).get('/api/categories/999999')).status, 404);
  });
});

describe('Produits', () => {
  test('POST crée un produit lié à la catégorie (201)', async () => {
    const res = await request(app).post('/api/products')
      .send({ name: `Clavier ${suffix}`, price: 49.9, category_id: categoryId });
    assert.equal(res.status, 201);
    assert.equal(res.body.category_id, categoryId);
    assert.equal(res.body.category_name, categoryName);
    productId = res.body.id;
  });

  test('POST sans catégorie enregistre category_id à null', async () => {
    const res = await request(app).post('/api/products').send({ name: `Cable ${suffix}`, price: 12.5 });
    assert.equal(res.status, 201);
    assert.equal(res.body.category_id, null);
    productWithoutCategoryId = res.body.id;
  });

  test('POST refuse un nom trop court et un prix nul (400)', async () => {
    const res = await request(app).post('/api/products').send({ name: 'ab', price: 0 });
    assert.equal(res.status, 400);
    assert.equal(res.body.details.length, 2);
  });

  test('POST refuse une catégorie inexistante (400)', async () => {
    const res = await request(app).post('/api/products')
      .send({ name: `Webcam ${suffix}`, price: 39.9, category_id: 999999 });
    assert.equal(res.status, 400);
  });

  test('GET : 200, 404 si inexistant, 400 si l\'id n\'est pas un nombre', async () => {
    assert.equal((await request(app).get(`/api/products/${productId}`)).status, 200);
    assert.equal((await request(app).get('/api/products/999999')).status, 404);
    assert.equal((await request(app).get('/api/products/abc')).status, 400);
  });

  test('PUT modifie le produit', async () => {
    const res = await request(app).put(`/api/products/${productId}`)
      .send({ name: `Clavier Pro ${suffix}`, price: 59.9, category_id: categoryId });
    assert.equal(res.status, 200);
    assert.equal(res.body.price, 59.9);
  });
});

describe('Recherche', () => {
  test('filtre par catégorie', async () => {
    const res = await request(app).get(`/api/products/search?categoryId=${categoryId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.equal(res.body.data[0].id, productId);
  });

  test('filtre par prix, trie par prix décroissant et respecte limit', async () => {
    const res = await request(app).get('/api/products/search?minPrice=10&maxPrice=1000&sort=price&order=desc&limit=3');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.length <= 3);
    for (let i = 1; i < res.body.data.length; i++) {
      assert.ok(res.body.data[i - 1].price >= res.body.data[i].price);
    }
    res.body.data.forEach((p) => assert.ok(p.price >= 10 && p.price <= 1000));
  });

  test('refuse un tri non autorisé (400)', async () => {
    const res = await request(app).get('/api/products/search?sort=price;DROP');
    assert.equal(res.status, 400);
  });
});

describe('Transaction', () => {
  test('crée la catégorie si elle n\'existe pas', async () => {
    const res = await request(app).post('/api/products/with-category')
      .send({ name: `Lampe ${suffix}`, price: 29.9, category_name: txCategoryName });
    assert.equal(res.status, 201);
    assert.equal(res.body.categoryCreated, true);
    assert.equal(res.body.product.category_name, txCategoryName);
  });

  test('réutilise la catégorie si elle existe déjà', async () => {
    const res = await request(app).post('/api/products/with-category')
      .send({ name: `Ampoule ${suffix}`, price: 7.5, category_name: txCategoryName });
    assert.equal(res.status, 201);
    assert.equal(res.body.categoryCreated, false);
  });
});

describe('Suppression', () => {
  test('supprimer une catégorie détache ses produits', async () => {
    const res = await request(app).delete(`/api/categories/${categoryId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.produitsDetaches, 1);
    const product = await request(app).get(`/api/products/${productId}`);
    assert.equal(product.body.category_id, null);
  });

  test('DELETE supprime le produit (204), puis GET renvoie 404', async () => {
    assert.equal((await request(app).delete(`/api/products/${productId}`)).status, 204);
    assert.equal((await request(app).get(`/api/products/${productId}`)).status, 404);
    assert.equal((await request(app).delete(`/api/products/${productWithoutCategoryId}`)).status, 204);
  });

  test('route inconnue : 404', async () => {
    const res = await request(app).get('/api/inconnue');
    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Route non trouvée');
  });
});
