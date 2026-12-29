const router = require('express').Router();
const controller = require('../controllers/productController');
const { validateCreate, validateUpdate, validateId } = require('../validators/productValidator');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/', controller.getProducts);
// these two must stay above /:id
router.get('/search', controller.searchProducts);
router.get('/category/:category', controller.getByCategory);
router.get('/:id', validateId, controller.getProduct);

router.post('/', protect, adminOnly, validateCreate, controller.createProduct);
router.put('/:id', protect, adminOnly, validateId, validateUpdate, controller.updateProduct);
router.delete('/:id', protect, adminOnly, validateId, controller.deleteProduct);

module.exports = router;