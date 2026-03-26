const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { db } = require('../db/database');
const { generateToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post('/register', [
  body('email')
    .isEmail().withMessage('Invalid email')
    .custom(v => {
      if (!v.endsWith('@brighton.ac.uk')) throw new Error('Must use a @brighton.ac.uk email');
      return true;
    }),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  body('display_name')
    .trim().notEmpty().withMessage('Display name is required')
    .isLength({ max: 50 }).withMessage('Display name too long'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password, display_name } = req.body;

  try {
    const existing = db.prepare('SELECT user_id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const password_hash = await bcrypt.hash(password, 10);
    const result = db.prepare(
      'INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, ?)'
    ).run(email.toLowerCase(), password_hash, display_name.trim());

    const token = generateToken(result.lastInsertRowid);
    const user = db.prepare('SELECT user_id, email, display_name, is_admin, created_at FROM users WHERE user_id = ?')
      .get(result.lastInsertRowid);

    res.status(201).json({ token, user });
  } catch (err) {
    console.error('[register]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', [
  body('email').isEmail().withMessage('Invalid email'),
  body('password').notEmpty().withMessage('Password required'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password } = req.body;

  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });

    const token = generateToken(user.user_id);
    const { password_hash, ...safeUser } = user;

    res.json({ token, user: safeUser });
  } catch (err) {
    console.error('[login]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ── DELETE /api/auth/account ──────────────────────────────────────────────────
router.delete('/account', requireAuth, (req, res) => {
  db.prepare('DELETE FROM users WHERE user_id = ?').run(req.user.user_id);
  res.json({ message: 'Account deleted' });
});

module.exports = router;
