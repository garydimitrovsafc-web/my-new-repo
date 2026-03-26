const express = require('express');
const { db } = require('../db/database');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/admin/flags ──────────────────────────────────────────────────────
router.get('/flags', requireAdmin, (req, res) => {
  const flags = db.prepare(`
    SELECT f.flag_id, f.reason, f.created_at,
           l.listing_id, l.title, l.price, l.status,
           u_seller.display_name AS seller_name,
           u_reporter.display_name AS reporter_name,
           (SELECT filename FROM listing_images WHERE listing_id = l.listing_id ORDER BY image_id LIMIT 1) AS thumbnail
    FROM flags f
    JOIN listings l ON l.listing_id = f.listing_id
    JOIN users u_seller ON u_seller.user_id = l.user_id
    JOIN users u_reporter ON u_reporter.user_id = f.reporter_id
    WHERE f.reviewed = 0
    ORDER BY f.created_at DESC
  `).all();
  res.json({ flags });
});

// ── POST /api/admin/flags/:flagId/approve ─────────────────────────────────────
router.post('/flags/:flagId/approve', requireAdmin, (req, res) => {
  const flag = db.prepare('SELECT * FROM flags WHERE flag_id = ?').get(parseInt(req.params.flagId));
  if (!flag) return res.status(404).json({ error: 'Flag not found' });
  db.prepare('UPDATE flags SET reviewed = 1 WHERE flag_id = ?').run(flag.flag_id);
  res.json({ message: 'Flag dismissed — listing approved' });
});

// ── POST /api/admin/flags/:flagId/remove ──────────────────────────────────────
router.post('/flags/:flagId/remove', requireAdmin, (req, res) => {
  const flag = db.prepare('SELECT * FROM flags WHERE flag_id = ?').get(parseInt(req.params.flagId));
  if (!flag) return res.status(404).json({ error: 'Flag not found' });
  db.prepare('UPDATE flags SET reviewed = 1 WHERE flag_id = ?').run(flag.flag_id);
  db.prepare("UPDATE listings SET status = 'removed' WHERE listing_id = ?").run(flag.listing_id);
  res.json({ message: 'Listing removed' });
});

// ── GET /api/admin/stats ──────────────────────────────────────────────────────
router.get('/stats', requireAdmin, (req, res) => {
  const stats = {
    total_users:    db.prepare('SELECT COUNT(*) as n FROM users WHERE is_admin = 0').get().n,
    total_listings: db.prepare('SELECT COUNT(*) as n FROM listings').get().n,
    active_listings:db.prepare("SELECT COUNT(*) as n FROM listings WHERE status = 'active'").get().n,
    sold_listings:  db.prepare("SELECT COUNT(*) as n FROM listings WHERE status = 'sold'").get().n,
    total_messages: db.prepare('SELECT COUNT(*) as n FROM messages').get().n,
    open_flags:     db.prepare('SELECT COUNT(*) as n FROM flags WHERE reviewed = 0').get().n,
  };
  res.json({ stats });
});

// ── GET /api/admin/users ──────────────────────────────────────────────────────
router.get('/users', requireAdmin, (req, res) => {
  const users = db.prepare(`
    SELECT user_id, email, display_name, is_admin, created_at,
           (SELECT COUNT(*) FROM listings WHERE user_id = u.user_id) AS listing_count
    FROM users u ORDER BY created_at DESC
  `).all();
  res.json({ users });
});

// ── DELETE /api/admin/users/:id ───────────────────────────────────────────────
router.delete('/users/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id);
  const user = db.prepare('SELECT * FROM users WHERE user_id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.is_admin) return res.status(403).json({ error: 'Cannot delete admin' });
  db.prepare('DELETE FROM users WHERE user_id = ?').run(id);
  res.json({ message: 'User deleted' });
});

module.exports = router;
