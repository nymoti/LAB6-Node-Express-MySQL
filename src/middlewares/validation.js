const { body, param, query, validationResult } = require('express-validator');

function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      error: 'Données invalides',
      details: result.array().map((e) => `${e.path} : ${e.msg}`),
    });
  }
  next();
}

const idParam = [
  param('id').isInt({ min: 1 }).withMessage("L'id doit être un entier positif").toInt(),
];

const productRules = [
  body('name').isString().trim().isLength({ min: 3 }).withMessage('Le nom doit contenir au moins 3 caractères'),
  body('price').isFloat({ gt: 0 }).withMessage('Le prix doit être supérieur à 0').toFloat(),
  body('category_id').optional({ values: 'null' }).isInt({ min: 1 }).withMessage('category_id doit être un entier positif').toInt(),
];

const productWithCategoryRules = [
  body('name').isString().trim().isLength({ min: 3 }).withMessage('Le nom doit contenir au moins 3 caractères'),
  body('price').isFloat({ gt: 0 }).withMessage('Le prix doit être supérieur à 0').toFloat(),
  body('category_name').isString().trim().isLength({ min: 2 }).withMessage('Le nom de catégorie doit contenir au moins 2 caractères'),
];

const categoryRules = [
  body('name').isString().trim().isLength({ min: 2 }).withMessage('Le nom doit contenir au moins 2 caractères'),
];

const searchRules = [
  query('name').optional().isString().trim(),
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('minPrice doit être un nombre positif').toFloat(),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('maxPrice doit être un nombre positif').toFloat(),
  query('categoryId').optional().isInt({ min: 1 }).withMessage('categoryId doit être un entier positif').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit doit être entre 1 et 100').toInt(),
  query('offset').optional().isInt({ min: 0 }).withMessage('offset doit être un entier positif ou nul').toInt(),
  query('sort').optional().isIn(['id', 'name', 'price']).withMessage('sort doit valoir id, name ou price'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('order doit valoir asc ou desc'),
];

module.exports = { validate, idParam, productRules, productWithCategoryRules, categoryRules, searchRules };
