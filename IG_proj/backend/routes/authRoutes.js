const express = require('express');
const { register, login } = require('../controllers/authController');
const validateBody = require('../middlewares/validateBody');

const router = express.Router();

router.post(
  '/register',
  validateBody({ required: ['email', 'fullName', 'username', 'password'] }),
  register
);
router.post('/login', validateBody({ required: ['login', 'password'] }), login);

module.exports = router;
