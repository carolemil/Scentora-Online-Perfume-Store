const User = require('../models/User');

const allowed = ['name', 'phone', 'address'];

const send = (res, status, message, data) =>
  res.status(status).json({ success: true, message, data });

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return fail(res, 404, 'User not found');
    send(res, 200, 'Profile fetched', user);
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const body = req.body || {};
    const keys = Object.keys(body);

    // role, email and password cannot be changed here
    if (keys.length === 0 || keys.some((key) => !allowed.includes(key))) {
      return fail(res, 400, 'Only name, phone and address can be updated');
    }
    if (keys.some((key) => typeof body[key] !== 'string')) {
      return fail(res, 400, 'Values must be text');
    }
    if (body.name !== undefined && !body.name.trim()) {
      return fail(res, 400, 'Name cannot be empty');
    }

    const user = await User.findByIdAndUpdate(req.user.id, body, {
      new: true,
      runValidators: true,
    }).select('-password');

    if (!user) return fail(res, 404, 'User not found');
    send(res, 200, 'Profile updated', user);
  } catch (err) {
    fail(res, 500, 'Something went wrong');
  }
};
