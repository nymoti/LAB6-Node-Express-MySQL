require('dotenv').config({ quiet: true });
const express = require('express');
const pool = require('./config/db');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);

app.use(notFound);
app.use(errorHandler);

// lancé avec node src/app.js (pas dans les tests)
if (require.main === module) {
  app.listen(PORT, async () => {
    console.log(`Serveur démarré sur le port ${PORT}`);
    try {
      await pool.query('SELECT 1');
      console.log(`Connecté à MySQL : base ${process.env.DB_NAME} (utilisateur ${process.env.DB_USER})`);
    } catch (error) {
      console.error(`Connexion à MySQL impossible : ${error.message}`);
    }
  });
}

module.exports = app;
