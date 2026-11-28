function notFound(req, res) {
  res.status(404).json({ error: 'Route non trouvée' });
}

function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON invalide' });
  }
  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Cette valeur existe déjà' });
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: "La catégorie indiquée n'existe pas" });
  }
  // le reste : 500
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
}

module.exports = { notFound, errorHandler };
