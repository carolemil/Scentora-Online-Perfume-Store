const Product = require('../models/Product');

const categories = ['women', 'men', 'unisex'];

const send = (res, status, message, data) =>
  res.status(status).json({ success: true, message, data });

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

// matches name or brand, ignoring upper/lower case
const searchFilter = (text) => {
  const regex = new RegExp(String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return [{ name: regex }, { brand: regex }];
};

exports.getProducts = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, page, limit } = req.query;
    const filter = {};

    if (category) filter.category = String(category);
    if (search) filter.$or = searchFilter(search);
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
      if (Object.values(filter.price).some(Number.isNaN)) return fail(res, 400, 'Invalid price');
    }

    const query = Product.find(filter);
    if (limit) {
      const size = Math.max(parseInt(limit) || 10, 1);
      const current = Math.max(parseInt(page) || 1, 1);
      query.skip((current - 1) * size).limit(size);
    }

    send(res, 200, 'Products fetched', await query);
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};

exports.searchProducts = async (req, res) => {
  try {
    if (!req.query.q) return fail(res, 400, 'Search text is required');
    const products = await Product.find({ $or: searchFilter(req.query.q) });
    send(res, 200, 'Products fetched', products);
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};

exports.getByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    if (!categories.includes(category)) return fail(res, 400, 'Invalid category');
    send(res, 200, 'Products fetched', await Product.find({ category }));
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};

exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return fail(res, 404, 'Product not found');
    send(res, 200, 'Product fetched', product);
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};

exports.createProduct = async (req, res) => {
  try {
    send(res, 201, 'Product created', await Product.create(req.body));
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return fail(res, 404, 'Product not found');
    send(res, 200, 'Product updated', product);
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return fail(res, 404, 'Product not found');
    send(res, 200, 'Product deleted', {});
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};