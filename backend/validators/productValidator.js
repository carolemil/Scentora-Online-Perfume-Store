const mongoose = require('mongoose');

const fields = ['name', 'brand', 'description', 'price', 'category', 'image', 'stock'];
const categories = ['women', 'men', 'unisex'];

const fail = (res, message) => res.status(400).json({ success: false, message });

const checkBody = (isUpdate) => (req, res, next) => {
  const body = req.body || {};
  const keys = Object.keys(body);

  if (keys.length === 0) return fail(res, 'No data sent');
  if (keys.some((key) => !fields.includes(key))) return fail(res, 'Unexpected field');

  for (const field of fields) {
    const value = body[field];
    // on update, only check the fields that were sent
    if (isUpdate && value === undefined) continue;

    if (field === 'price') {
      if (typeof value !== 'number' || value <= 0) return fail(res, 'Price must be greater than zero');
    } else if (field === 'stock') {
      if (!Number.isInteger(value) || value < 0) return fail(res, 'Stock must be zero or more');
    } else if (typeof value !== 'string' || !value.trim()) {
      return fail(res, `${field} is required`);
    }
  }

  if (body.category !== undefined && !categories.includes(body.category)) {
    return fail(res, 'Category must be women, men or unisex');
  }
  next();
};

exports.validateCreate = checkBody(false);
exports.validateUpdate = checkBody(true);

exports.validateId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 'Invalid product ID');
  next();
};