const express = require('express');
const { register, login, forgotPassword, resetPassword } = require('../controllers/authController');
const validateBody = require('../middlewares/validateBody');

const router = express.Router();

router.post(
  '/register',
  validateBody({ required: ['email', 'fullName', 'username', 'password'] }),
  register
);
router.post('/login', validateBody({ required: ['login', 'password'] }), login);

// Сброс пароля: 1) запросить ссылку, 2) задать новый пароль по токену из ссылки
router.post('/forgot-password', validateBody({ required: ['login'] }), forgotPassword);
router.post('/reset-password/:token', validateBody({ required: ['password'] }), resetPassword);

module.exports = router;
