const express = require('express');
const { body, validationResult } = require('express-validator');
const { db } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/messages ─────────────────────────────────────────────────────────
// Returns all conversations for the current user (latest message per thread)
router.get('/', requireAuth, (req, res) => {
  const userId = req.user.user_id;

  const conversations = db.prepare(`
    SELECT
      m.listing_id,
      CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END AS other_user_id,
      u.display_name AS other_user_name,
      l.title AS listing_title,
      l.price AS listing_price,
      l.status AS listing_status,
      (SELECT filename FROM listing_images WHERE listing_id = l.listing_id ORDER BY image_id LIMIT 1) AS listing_thumbnail,
      MAX(m.sent_at) AS last_message_at,
      (SELECT body FROM messages WHERE listing_id = m.listing_id
       AND (sender_id = ? OR receiver_id = ?)
       AND (sender_id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END
            OR receiver_id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END)
       ORDER BY sent_at DESC LIMIT 1) AS last_message_body,
      SUM(CASE WHEN m.receiver_id = ? AND m.is_read = 0 THEN 1 ELSE 0 END) AS unread_count
    FROM messages m
    JOIN users u ON u.user_id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END
    JOIN listings l ON l.listing_id = m.listing_id
    WHERE m.sender_id = ? OR m.receiver_id = ?
    GROUP BY m.listing_id, CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END
    ORDER BY last_message_at DESC
  `).all(userId, userId, userId, userId, userId, userId, userId, userId, userId, userId);

  res.json({ conversations });
});

// ── GET /api/messages/:listingId/:otherUserId ─────────────────────────────────
// Returns full message thread
router.get('/:listingId/:otherUserId', requireAuth, (req, res) => {
  const userId = req.user.user_id;
  const listingId = parseInt(req.params.listingId);
  const otherId = parseInt(req.params.otherUserId);

  const listing = db.prepare(`
    SELECT l.listing_id, l.title, l.price, l.status,
           (SELECT filename FROM listing_images WHERE listing_id = l.listing_id ORDER BY image_id LIMIT 1) AS thumbnail
    FROM listings l WHERE l.listing_id = ?
  `).get(listingId);
  if (!listing) return res.status(404).json({ error: 'Listing not found' });

  const messages = db.prepare(`
    SELECT m.*, u.display_name AS sender_name
    FROM messages m
    JOIN users u ON u.user_id = m.sender_id
    WHERE m.listing_id = ?
      AND ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?))
    ORDER BY m.sent_at ASC
  `).all(listingId, userId, otherId, otherId, userId);

  // Mark received messages as read
  db.prepare(`
    UPDATE messages SET is_read = 1
    WHERE listing_id = ? AND sender_id = ? AND receiver_id = ? AND is_read = 0
  `).run(listingId, otherId, userId);

  const otherUser = db.prepare('SELECT user_id, display_name, email FROM users WHERE user_id = ?').get(otherId);

  res.json({ messages, listing, other_user: otherUser });
});

// ── POST /api/messages ────────────────────────────────────────────────────────
router.post('/', requireAuth, [
  body('listing_id').isInt({ min: 1 }).withMessage('Invalid listing'),
  body('receiver_id').isInt({ min: 1 }).withMessage('Invalid receiver'),
  body('body').trim().notEmpty().withMessage('Message cannot be empty').isLength({ max: 2000 }),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { listing_id, receiver_id, body: msgBody } = req.body;
  const senderId = req.user.user_id;

  if (senderId === parseInt(receiver_id)) return res.status(400).json({ error: 'Cannot message yourself' });

  const listing = db.prepare('SELECT listing_id FROM listings WHERE listing_id = ?').get(listing_id);
  if (!listing) return res.status(404).json({ error: 'Listing not found' });

  const receiver = db.prepare('SELECT user_id FROM users WHERE user_id = ?').get(receiver_id);
  if (!receiver) return res.status(404).json({ error: 'Receiver not found' });

  const result = db.prepare(`
    INSERT INTO messages (listing_id, sender_id, receiver_id, body)
    VALUES (?, ?, ?, ?)
  `).run(parseInt(listing_id), senderId, parseInt(receiver_id), msgBody.trim());

  const message = db.prepare(`
    SELECT m.*, u.display_name AS sender_name
    FROM messages m JOIN users u ON u.user_id = m.sender_id
    WHERE m.message_id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({ message });
});

// ── GET /api/messages/unread/count ────────────────────────────────────────────
router.get('/unread/count', requireAuth, (req, res) => {
  const count = db.prepare('SELECT COUNT(*) as n FROM messages WHERE receiver_id = ? AND is_read = 0').get(req.user.user_id);
  res.json({ unread: count.n });
});

module.exports = router;
