const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || './db/brightswap.db';
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id     INTEGER PRIMARY KEY AUTOINCREMENT,
      email       TEXT    NOT NULL UNIQUE,
      password_hash TEXT  NOT NULL,
      display_name TEXT   NOT NULL,
      is_admin    INTEGER DEFAULT 0,
      created_at  TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      category_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS listings (
      listing_id  INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      title       TEXT    NOT NULL,
      description TEXT    NOT NULL,
      price       REAL    NOT NULL,
      condition   TEXT    NOT NULL CHECK(condition IN ('New','Like New','Good','Fair','Poor')),
      category_id INTEGER NOT NULL REFERENCES categories(category_id),
      status      TEXT    DEFAULT 'active' CHECK(status IN ('active','sold','removed')),
      views       INTEGER DEFAULT 0,
      created_at  TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS listing_images (
      image_id    INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id  INTEGER NOT NULL REFERENCES listings(listing_id) ON DELETE CASCADE,
      filename    TEXT    NOT NULL,
      created_at  TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS messages (
      message_id  INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id  INTEGER NOT NULL REFERENCES listings(listing_id) ON DELETE CASCADE,
      sender_id   INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      receiver_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      body        TEXT    NOT NULL,
      is_read     INTEGER DEFAULT 0,
      sent_at     TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS flags (
      flag_id     INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id  INTEGER NOT NULL REFERENCES listings(listing_id) ON DELETE CASCADE,
      reporter_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      reason      TEXT    NOT NULL,
      reviewed    INTEGER DEFAULT 0,
      created_at  TEXT    DEFAULT (datetime('now')),
      UNIQUE(listing_id, reporter_id)
    );

    CREATE TABLE IF NOT EXISTS favourites (
      favourite_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id      INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      listing_id   INTEGER NOT NULL REFERENCES listings(listing_id) ON DELETE CASCADE,
      saved_at     TEXT    DEFAULT (datetime('now')),
      UNIQUE(user_id, listing_id)
    );

    CREATE INDEX IF NOT EXISTS idx_listings_user    ON listings(user_id);
    CREATE INDEX IF NOT EXISTS idx_listings_status  ON listings(status);
    CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category_id);
    CREATE INDEX IF NOT EXISTS idx_messages_sender  ON messages(sender_id);
    CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
    CREATE INDEX IF NOT EXISTS idx_messages_listing ON messages(listing_id);
  `);

  // Seed categories
  const cats = ['Textbooks', 'Electronics', 'Furniture', 'Clothing', 'Stationery', 'Sports', 'Other'];
  const insertCat = db.prepare(`INSERT OR IGNORE INTO categories (name) VALUES (?)`);
  cats.forEach(c => insertCat.run(c));

  // Seed users (only if empty)
  const userCount = db.prepare('SELECT COUNT(*) as n FROM users').get();
  if (userCount.n === 0) {
    const hash = (pw) => bcrypt.hashSync(pw, 10);

    const insertUser = db.prepare(`
      INSERT INTO users (email, password_hash, display_name, is_admin)
      VALUES (@email, @password_hash, @display_name, @is_admin)
    `);

    insertUser.run({ email: 'admin@brighton.ac.uk',   password_hash: hash('Admin1234'),   display_name: 'Admin',         is_admin: 1 });
    insertUser.run({ email: 'alex.chen@brighton.ac.uk', password_hash: hash('Password1'), display_name: 'Alex Chen',     is_admin: 0 });
    insertUser.run({ email: 'priya.k@brighton.ac.uk',   password_hash: hash('Password1'), display_name: 'Priya K',       is_admin: 0 });
    insertUser.run({ email: 'tom.w@brighton.ac.uk',     password_hash: hash('Password1'), display_name: 'Tom W',         is_admin: 0 });
    insertUser.run({ email: 'sara.n@brighton.ac.uk',    password_hash: hash('Password1'), display_name: 'Sara N',        is_admin: 0 });

    // Seed listings
    const getCat = db.prepare('SELECT category_id FROM categories WHERE name = ?');
    const insertListing = db.prepare(`
      INSERT INTO listings (user_id, title, description, price, condition, category_id, status, views)
      VALUES (@user_id, @title, @description, @price, @condition, @category_id, @status, @views)
    `);
    const insertImage = db.prepare(`INSERT INTO listing_images (listing_id, filename) VALUES (?, ?)`);

    const seeds = [
      { user_id: 2, title: "Calculus: Early Transcendentals", description: "James Stewart 8th edition. Some highlighting in chapters 1–3, otherwise clean. Perfect for Maths modules.", price: 18, condition: "Good",      category: "Textbooks",   status: "active", views: 34 },
      { user_id: 3, title: "Dell 27\" Monitor 1080p",          description: "Used for one semester only. No dead pixels, comes with original HDMI + power cable.",                         price: 65, condition: "Like New",  category: "Electronics", status: "active", views: 89 },
      { user_id: 4, title: "IKEA KALLAX Shelf Unit (2x4)",     description: "White, fits perfectly in student rooms. Light scuffs on base. Disassembled — you collect from Moulsecoomb.", price: 22, condition: "Good",      category: "Furniture",   status: "active", views: 21 },
      { user_id: 5, title: "North Face Puffer Jacket – M",     description: "Navy blue, size M. Worn two winters. No tears, zipper fully functional.",                                     price: 40, condition: "Good",      category: "Clothing",    status: "active", views: 57 },
      { user_id: 2, title: "Logitech MX Master 3 Mouse",       description: "Barely used. Comes with USB-C cable. Perfect for productivity.",                                              price: 35, condition: "Like New",  category: "Electronics", status: "active", views: 44 },
      { user_id: 3, title: "Introduction to Psychology",       description: "Atkinson edition. Lots of notes inside. Missing back cover.",                                                 price: 12, condition: "Fair",      category: "Textbooks",   status: "active", views: 18 },
      { user_id: 5, title: "Yoga Mat + Blocks Set",            description: "Purple mat with two foam blocks. Used lightly. Non-slip surface still works well.",                          price: 15, condition: "Good",      category: "Sports",      status: "sold",   views: 29 },
      { user_id: 4, title: "Mechanical Keyboard (TKL)",        description: "Keychron K2, Brown tactile switches. Comes with USB-C cable and extra keycaps.",                             price: 45, condition: "Like New",  category: "Electronics", status: "active", views: 102 },
    ];

    seeds.forEach(s => {
      const { category, ...data } = s;
      const cat = getCat.get(category);
      const res = insertListing.run({ ...data, category_id: cat.category_id });
      insertImage.run(res.lastInsertRowid, 'placeholder.jpg');
    });

    // Seed a conversation
    const insertMsg = db.prepare(`INSERT INTO messages (listing_id, sender_id, receiver_id, body) VALUES (?, ?, ?, ?)`);
    insertMsg.run(2, 2, 3, 'Hi, is the monitor still available?');
    insertMsg.run(2, 3, 2, 'Yes! Still available, feel free to collect.');
  }

  console.log('[DB] Database initialized successfully');
}

module.exports = { db, initDatabase };
