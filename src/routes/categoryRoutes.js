const { Router } = require('express');
const controller = require('../controllers/categoryController');
const { validate, idParam, categoryRules } = require('../middlewares/validation');

const router = Router();

router.get('/', controller.getAll);
router.get('/:id', idParam, validate, controller.getById);
router.post('/', categoryRules, validate, controller.create);
router.put('/:id', idParam, categoryRules, validate, controller.update);
router.delete('/:id', idParam, validate, controller.remove);

module.exports = router;
