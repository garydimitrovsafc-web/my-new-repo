const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body, query, validationResult } = require('express-validator');
const { db } = require('../db/database');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// ── Multer setup for image uploads ───────────────────────────────────────────
const UPLOAD_PATH = process.env.UPLOAD_PATH || './uploads';
if (!fs.existsSync(UPLOAD_PATH)) fs.mkdirSync(UPLOAD_PATH, { recursive: true });

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOAD_PATH),
  filename: (_, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
  },
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function getListingById(id, userId = null) {
  const listing = db.prepare(`
    SELECT l.*, u.display_name AS seller_name, u.email AS seller_email,
           c.name AS category_name,
           (SELECT COUNT(*) FROM favourites WHERE listing_id = l.listing_id) AS favourite_count
    FROM listings l
    JOIN users u ON l.user_id = u.user_id
    JOIN categories c ON l.category_id = c.category_id
    WHERE l.listing_id = ?
  `).get(id);

  if (!listing) return null;

  listing.images = db.prepare('SELECT filename FROM listing_images WHERE listing_id = ? ORDER BY image_id').all(id).map(r => r.filename);
  listing.flag_count = db.prepare('SELECT COUNT(*) as n FROM flags WHERE listing_id = ? AND reviewed = 0').get(id).n;

  if (userId) {
    listing.is_favourited = !!db.prepare('SELECT 1 FROM favourites WHERE user_id = ? AND listing_id = ?').get(userId, id);
    listing.is_own = listing.user_id === userId;
  }

  return listing;
}

// ── GET /api/listings ─────────────────────────────────────────────────────────
router.get('/', optionalAuth, (req, res) => {
  const { search, category, condition, min_price, max_price, status = 'active', sort = 'newest', page = 1, limit = 20 } = req.query;

  let where = ['l.status = ?'];
  let params = [status];

  if (search) {
    where.push("(l.title LIKE ? OR l.description LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    where.push("c.name = ?");
    params.push(category);
  }
  if (condition) {
    where.push("l.condition = ?");
    params.push(condition);
  }
  if (min_price) {
    where.push("l.price >= ?");
    params.push(parseFloat(min_price));
  }
  if (max_price) {
    where.push("l.price <= ?");
    params.push(parseFloat(max_price));
  }

  const orderMap = { newest: 'l.created_at DESC', oldest: 'l.created_at ASC', price_asc: 'l.price ASC', price_desc: 'l.price DESC', popular: 'l.views DESC' };
  const orderBy = orderMap[sort] || 'l.created_at DESC';

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const whereClause = where.join(' AND ');

  const total = db.prepare(`
    SELECT COUNT(*) as n FROM listings l
    JOIN categories c ON l.category_id = c.category_id
    WHERE ${whereClause}
  `).get(...params).n;

  const rows = db.prepare(`
    SELECT l.listing_id, l.title, l.price, l.condition, l.status, l.views, l.created_at,
           u.display_name AS seller_name,
           c.name AS category_name,
           (SELECT filename FROM listing_images WHERE listing_id = l.listing_id ORDER BY image_id LIMIT 1) AS thumbnail
    FROM listings l
    JOIN users u ON l.user_id = u.user_id
    JOIN categories c ON l.category_id = c.category_id
    WHERE ${whereClause}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(limit), offset);

  if (req.user) {
    const favs = new Set(db.prepare('SELECT listing_id FROM favourites WHERE user_id = ?').all(req.user.user_id).map(r => r.listing_id));
    rows.forEach(r => { r.is_favourited = favs.has(r.listing_id); });
  }

  res.json({ listings: rows, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
});

// ── GET /api/listings/:id ─────────────────────────────────────────────────────
router.get('/:id', optionalAuth, (req, res) => {
  const listing = getListingById(parseInt(req.params.id), req.user?.user_id);
  if (!listing) return res.status(404).json({ error: 'Listing not found' });

  // Increment view count (only for non-owners)
  if (!req.user || req.user.user_id !== listing.user_id) {
    db.prepare('UPDATE listings SET views = views + 1 WHERE listing_id = ?').run(listing.listing_id);
    listing.views += 1;
  }

  res.json({ listing });
});

// ── POST /api/listings ────────────────────────────────────────────────────────
router.post('/', requireAuth, upload.array('images', 4), [
  body('title').trim().notEmpty().withMessage('Title required').isLength({ max: 100 }),
  body('description').trim().notEmpty().withMessage('Description required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('condition').isIn(['New', 'Like New', 'Good', 'Fair', 'Poor']).withMessage('Invalid condition'),
  body('category').trim().notEmpty().withMessage('Category required'),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Clean up uploaded files on validation error
    req.files?.forEach(f => fs.unlink(f.path, () => {}));
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, description, price, condition, category } = req.body;

  const cat = db.prepare('SELECT category_id FROM categories WHERE name = ?').get(category);
  if (!cat) return res.status(400).json({ error: 'Invalid category' });

  const result = db.prepare(`
    INSERT INTO listings (user_id, title, description, price, condition, category_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user.user_id, title, description, parseFloat(price), condition, cat.category_id);

  const listingId = result.lastInsertRowid;

  if (req.files && req.files.length > 0) {
    const insertImage = db.prepare('INSERT INTO listing_images (listing_id, filename) VALUES (?, ?)');
    req.files.forEach(f => insertImage.run(listingId, f.filename));
  }

  const listing = getListingById(listingId, req.user.user_id);
  res.status(201).json({ listing });
});

// ── PATCH /api/listings/:id ───────────────────────────────────────────────────
router.patch('/:id', requireAuth, [
  body('title').optional().trim().notEmpty().isLength({ max: 100 }),
  body('description').optional().trim().notEmpty(),
  body('price').optional().isFloat({ min: 0 }),
  body('condition').optional().isIn(['New', 'Like New', 'Good', 'Fair', 'Poor']),
  body('status').optional().isIn(['active', 'sold']),
], (req, res) => {
  const listing = db.prepare('SELECT * FROM listings WHERE listing_id = ?').get(parseInt(req.params.id));
  if (!listing) return res.status(404).json({ error: 'Listing not found' });
  if (listing.user_id !== req.user.user_id && !req.user.is_admin) return res.status(403).json({ error: 'Forbidden' });

  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const allowed = ['title', 'description', 'price', 'condition', 'status'];
  const updates = [];
  const values = [];

  allowed.forEach(field => {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  });

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  values.push(listing.listing_id);
  db.prepare(`UPDATE listings SET ${updates.join(', ')} WHERE listing_id = ?`).run(...values);

  res.json({ listing: getListingById(listing.listing_id, req.user.user_id) });
});

// ── DELETE /api/listings/:id ──────────────────────────────────────────────────
router.delete('/:id', requireAuth, (req, res) => {
  const listing = db.prepare('SELECT * FROM listings WHERE listing_id = ?').get(parseInt(req.params.id));
  if (!listing) return res.status(404).json({ error: 'Listing not found' });
  if (listing.user_id !== req.user.user_id && !req.user.is_admin) return res.status(403).json({ error: 'Forbidden' });

  // Clean up images
  const images = db.prepare('SELECT filename FROM listing_images WHERE listing_id = ?').all(listing.listing_id);
  images.forEach(img => {
    const p = path.join(UPLOAD_PATH, img.filename);
    if (fs.existsSync(p)) fs.unlink(p, () => {});
  });

  db.prepare('DELETE FROM listings WHERE listing_id = ?').run(listing.listing_id);
  res.json({ message: 'Listing deleted' });
});

// ── POST /api/listings/:id/favourite ─────────────────────────────────────────
router.post('/:id/favourite', requireAuth, (req, res) => {
  const id = parseInt(req.params.id);
  const listing = db.prepare('SELECT listing_id FROM listings WHERE listing_id = ?').get(id);
  if (!listing) return res.status(404).json({ error: 'Listing not found' });

  const existing = db.prepare('SELECT 1 FROM favourites WHERE user_id = ? AND listing_id = ?').get(req.user.user_id, id);

  if (existing) {
    db.prepare('DELETE FROM favourites WHERE user_id = ? AND listing_id = ?').run(req.user.user_id, id);
    return res.json({ favourited: false });
  } else {
    db.prepare('INSERT INTO favourites (user_id, listing_id) VALUES (?, ?)').run(req.user.user_id, id);
    return res.json({ favourited: true });
  }
});

// ── POST /api/listings/:id/flag ───────────────────────────────────────────────
router.post('/:id/flag', requireAuth, [
  body('reason').trim().notEmpty().withMessage('Reason required').isLength({ max: 500 }),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const id = parseInt(req.params.id);
  const listing = db.prepare('SELECT * FROM listings WHERE listing_id = ?').get(id);
  if (!listing) return res.status(404).json({ error: 'Listing not found' });
  if (listing.user_id === req.user.user_id) return res.status(400).json({ error: 'Cannot flag your own listing' });

  try {
    db.prepare('INSERT INTO flags (listing_id, reporter_id, reason) VALUES (?, ?, ?)').run(id, req.user.user_id, req.body.reason);
    res.json({ message: 'Listing reported' });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'You have already reported this listing' });
    throw err;
  }
});

// ── GET /api/listings/user/me ─────────────────────────────────────────────────
router.get('/user/me', requireAuth, (req, res) => {
  const listings = db.prepare(`
    SELECT l.listing_id, l.title, l.price, l.condition, l.status, l.views, l.created_at,
           c.name AS category_name,
           (SELECT filename FROM listing_images WHERE listing_id = l.listing_id ORDER BY image_id LIMIT 1) AS thumbnail
    FROM listings l
    JOIN categories c ON l.category_id = c.category_id
    WHERE l.user_id = ?
    ORDER BY l.created_at DESC
  `).all(req.user.user_id);

  res.json({ listings });
});

// ── GET /api/listings/user/favourites ─────────────────────────────────────────
router.get('/user/favourites', requireAuth, (req, res) => {
  const listings = db.prepare(`
    SELECT l.listing_id, l.title, l.price, l.condition, l.status, l.views, l.created_at,
           u.display_name AS seller_name, c.name AS category_name,
           (SELECT filename FROM listing_images WHERE listing_id = l.listing_id ORDER BY image_id LIMIT 1) AS thumbnail,
           f.saved_at
    FROM favourites f
    JOIN listings l ON l.listing_id = f.listing_id
    JOIN users u ON l.user_id = u.user_id
    JOIN categories c ON l.category_id = c.category_id
    WHERE f.user_id = ?
    ORDER BY f.saved_at DESC
  `).all(req.user.user_id);

  res.json({ listings });
});

module.exports = router;
