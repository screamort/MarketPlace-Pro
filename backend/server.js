const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const http = require('http');
const WebSocket = require('ws');
const nodemailer = require('nodemailer');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'leboncoin_secret_key';

// Email configuration
const emailConfig = {
  enabled: process.env.EMAIL_ENABLED === 'true',
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  from: process.env.EMAIL_FROM || 'MarketPlace Pro <noreply@marketplace.com>'
};

// Create email transporter
let emailTransporter = null;
if (emailConfig.enabled && emailConfig.auth.user && emailConfig.auth.pass) {
  emailTransporter = nodemailer.createTransport({
    host: emailConfig.host,
    port: emailConfig.port,
    secure: emailConfig.secure,
    auth: emailConfig.auth
  });
  console.log('Email notifications enabled');
} else {
  console.log('Email notifications disabled (set EMAIL_ENABLED=true and configure EMAIL_* env vars)');
}

// Email helper function
async function sendEmail(to, subject, html) {
  if (!emailTransporter) {
    console.log('Email not sent (transporter not configured):', { to, subject });
    return false;
  }
  
  try {
    await emailTransporter.sendMail({
      from: emailConfig.from,
      to,
      subject,
      html
    });
    console.log('Email sent successfully to:', to);
    return true;
  } catch (error) {
    console.error('Error sending email:', error.message);
    return false;
  }
}

// Store connected clients with their user IDs
const clients = new Map();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit per file
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve uploaded images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'marketplace',
  user: process.env.DB_USER || 'user',
  password: process.env.DB_PASSWORD || 'password',
});

// Create tables if they don't exist
const initDatabase = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(100) NOT NULL,
        role VARCHAR(20) DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Add role column if it doesn't exist (migration)
    await pool.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='users' AND column_name='role') THEN
          ALTER TABLE users ADD COLUMN role VARCHAR(20) DEFAULT 'user';
        END IF;
      END $$;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS ads (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        title VARCHAR(100) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2),
        category VARCHAR(50),
        subcategory VARCHAR(50),
        location VARCHAR(100),
        department VARCHAR(50),
        postal_code VARCHAR(10),
        city VARCHAR(100),
        image_url TEXT,
        images TEXT[],
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP,
        is_expired BOOLEAN DEFAULT FALSE,
        renewed_at TIMESTAMP
      )
    `);

    // Add new columns if they don't exist (migration for existing databases)
    await pool.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='image_url') THEN
          ALTER TABLE ads ADD COLUMN image_url TEXT;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='subcategory') THEN
          ALTER TABLE ads ADD COLUMN subcategory VARCHAR(50);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='department') THEN
          ALTER TABLE ads ADD COLUMN department VARCHAR(50);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='images') THEN
          ALTER TABLE ads ADD COLUMN images TEXT[];
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='postal_code') THEN
          ALTER TABLE ads ADD COLUMN postal_code VARCHAR(10);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='city') THEN
          ALTER TABLE ads ADD COLUMN city VARCHAR(100);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='expires_at') THEN
          ALTER TABLE ads ADD COLUMN expires_at TIMESTAMP;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='is_expired') THEN
          ALTER TABLE ads ADD COLUMN is_expired BOOLEAN DEFAULT FALSE;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='ads' AND column_name='renewed_at') THEN
          ALTER TABLE ads ADD COLUMN renewed_at TIMESTAMP;
        END IF;
      END $$;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        sender_id INTEGER REFERENCES users(id),
        receiver_id INTEGER REFERENCES users(id),
        ad_id INTEGER REFERENCES ads(id),
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP,
        is_edited BOOLEAN DEFAULT FALSE
      )
    `);

    // Add new columns for message editing if they don't exist
    await pool.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='messages' AND column_name='updated_at') THEN
          ALTER TABLE messages ADD COLUMN updated_at TIMESTAMP;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                      WHERE table_name='messages' AND column_name='is_edited') THEN
          ALTER TABLE messages ADD COLUMN is_edited BOOLEAN DEFAULT FALSE;
        END IF;
      END $$;
    `);

    // Create favorites table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS favorites (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        ad_id INTEGER REFERENCES ads(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, ad_id)
      )
    `);

    // Create ratings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ratings (
        id SERIAL PRIMARY KEY,
        rated_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        rater_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        ad_id INTEGER REFERENCES ads(id) ON DELETE CASCADE,
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(rated_user_id, rater_user_id, ad_id)
      )
    `);

    // Create view history table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS view_history (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        ad_id INTEGER REFERENCES ads(id) ON DELETE CASCADE,
        viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create reports table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reports (
        id SERIAL PRIMARY KEY,
        reporter_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        reported_ad_id INTEGER REFERENCES ads(id) ON DELETE CASCADE,
        reported_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        report_type VARCHAR(50) NOT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        resolved_at TIMESTAMP,
        resolved_by INTEGER REFERENCES users(id),
        CHECK ((reported_ad_id IS NOT NULL) OR (reported_user_id IS NOT NULL))
      )
    `);

    console.log('Database initialized successfully');
  } catch (err) {
    console.error('Error initializing database:', err);
  }
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Admin middleware
const requireAdmin = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT role FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0 || result.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  } catch (err) {
    console.error('Error checking admin status:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// WebSocket connection handler
wss.on('connection', (ws, req) => {
  console.log('New WebSocket connection');
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      // Authenticate user via token
      if (data.type === 'auth' && data.token) {
        jwt.verify(data.token, JWT_SECRET, (err, user) => {
          if (!err) {
            clients.set(ws, user.id);
            console.log(`User ${user.id} authenticated via WebSocket`);
            ws.send(JSON.stringify({ type: 'auth_success', userId: user.id }));
            
            // Broadcast user online status to all clients
            broadcastUserStatus(user.id, 'online');
          }
        });
      }
      
      // Handle typing indicator
      if (data.type === 'typing') {
        const userId = clients.get(ws);
        if (userId) {
          broadcastToUser(data.recipientId, {
            type: 'user_typing',
            userId: userId,
            adId: data.adId
          });
        }
      }
      
      // Handle stop typing
      if (data.type === 'stop_typing') {
        const userId = clients.get(ws);
        if (userId) {
          broadcastToUser(data.recipientId, {
            type: 'user_stop_typing',
            userId: userId,
            adId: data.adId
          });
        }
      }
    } catch (err) {
      console.error('WebSocket message error:', err);
    }
  });
  
  ws.on('close', () => {
    const userId = clients.get(ws);
    if (userId) {
      // Broadcast user offline status
      broadcastUserStatus(userId, 'offline');
    }
    clients.delete(ws);
    console.log('WebSocket connection closed');
  });
});

// Broadcast message update to connected clients
function broadcastMessageUpdate(type, data) {
  const message = JSON.stringify({ type, data });
  clients.forEach((userId, ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
}

// Broadcast to specific user
function broadcastToUser(userId, data) {
  clients.forEach((clientUserId, ws) => {
    if (clientUserId === userId && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  });
}

// Broadcast user online/offline status
function broadcastUserStatus(userId, status) {
  const message = JSON.stringify({ 
    type: 'user_status', 
    userId: userId, 
    status: status 
  });
  clients.forEach((clientUserId, ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
}

// Get online users
function getOnlineUsers() {
  const onlineUsers = [];
  clients.forEach((userId) => {
    if (!onlineUsers.includes(userId)) {
      onlineUsers.push(userId);
    }
  });
  return onlineUsers;
}

// Routes

// Upload image endpoint
app.post('/api/upload', authenticateToken, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    // Return the URL path to access the uploaded image
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ imageUrl });
  } catch (err) {
    res.status(500).json({ error: 'Failed to upload image' });
  }
});

// Upload multiple images endpoint
app.post('/api/upload-multiple', authenticateToken, upload.array('images', 5), (req, res) => {
  try {
    console.log('Upload multiple request received');
    console.log('Files received:', req.files ? req.files.length : 0);
    
    if (!req.files || req.files.length === 0) {
      console.log('No files uploaded');
      return res.status(400).json({ error: 'No files uploaded' });
    }
    
    console.log('Processing files...');
    const imageUrls = req.files.map(file => {
      console.log('File processed:', file.filename);
      return `/uploads/${file.filename}`;
    });
    
    console.log('Upload successful, returning image URLs:', imageUrls);
    res.json({ imageUrls });
  } catch (err) {
    console.error('Error uploading images:', err);
    res.status(500).json({ error: 'Failed to upload images: ' + err.message });
  }
});

// User registration
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const result = await pool.query(
      'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username, email',
      [username, email, hashedPassword]
    );
    
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
    
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.code === '23505') {
      res.status(400).json({ error: 'Username or email already exists' });
    } else {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// User login
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const result = await pool.query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );
    
    const user = result.rows[0];
    
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET);
    
    res.json({ 
      user: { id: user.id, username: user.username, email: user.email, role: user.role },
      token 
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user profile
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, email, role FROM users WHERE id = $1',
      [req.user.id]
    );
    
    const user = result.rows[0];
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create an ad
app.post('/api/ads', authenticateToken, async (req, res) => {
  try {
    const { title, description, price, category, subcategory, location, department, postal_code, city, image_url, images } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    // Set expiration date (60 days from now by default)
    const expirationDays = parseInt(process.env.AD_EXPIRATION_DAYS || '60');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expirationDays);

    const result = await pool.query(
      'INSERT INTO ads (user_id, title, description, price, category, subcategory, location, department, postal_code, city, image_url, images, expires_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *',
      [req.user.id, title, description, price, category, subcategory, location, department, postal_code, city, image_url, images || [], expiresAt]
    );
    
    const ad = result.rows[0];
    res.status(201).json({ ad });
  } catch (err) {
    console.error('Error creating ad:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update an ad
app.put('/api/ads/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, price, category, subcategory, location, department, postal_code, city, image_url, images } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    // Check if the ad belongs to the user
    const checkResult = await pool.query('SELECT * FROM ads WHERE id = $1', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    if (checkResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own ads' });
    }

    const existingAd = checkResult.rows[0];
    
    // Use new images if provided, otherwise keep existing ones
    const finalImageUrl = image_url !== undefined ? image_url : existingAd.image_url;
    const finalImages = images !== undefined ? images : existingAd.images;

    const result = await pool.query(
      'UPDATE ads SET title = $1, description = $2, price = $3, category = $4, subcategory = $5, location = $6, department = $7, postal_code = $8, city = $9, image_url = $10, images = $11 WHERE id = $12 RETURNING *',
      [title, description, price, category, subcategory, location, department, postal_code, city, finalImageUrl, finalImages || [], id]
    );
    
    const ad = result.rows[0];
    res.json({ ad });
  } catch (err) {
    console.error('Error updating ad:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete an ad
app.delete('/api/ads/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if the ad exists
    const checkResult = await pool.query('SELECT user_id FROM ads WHERE id = $1', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    
    // Check if user is admin
    const userResult = await pool.query('SELECT role FROM users WHERE id = $1', [req.user.id]);
    const isAdmin = userResult.rows[0] && userResult.rows[0].role === 'admin';
    
    // Allow deletion if user owns the ad OR is admin
    if (checkResult.rows[0].user_id !== req.user.id && !isAdmin) {
      return res.status(403).json({ error: 'You can only delete your own ads' });
    }

    await pool.query('DELETE FROM ads WHERE id = $1', [id]);
    res.json({ message: 'Ad deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Renew an ad (extend expiration)
app.post('/api/ads/:id/renew', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if the ad belongs to the user
    const checkResult = await pool.query('SELECT * FROM ads WHERE id = $1', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    if (checkResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only renew your own ads' });
    }

    // Extend expiration by configured days (default 60)
    const expirationDays = parseInt(process.env.AD_EXPIRATION_DAYS || '60');
    const newExpiresAt = new Date();
    newExpiresAt.setDate(newExpiresAt.getDate() + expirationDays);

    const result = await pool.query(
      'UPDATE ads SET expires_at = $1, renewed_at = NOW() WHERE id = $2 RETURNING *',
      [newExpiresAt, id]
    );
    
    const ad = result.rows[0];
    res.json({ ad, message: 'Ad renewed successfully' });
  } catch (err) {
    console.error('Error renewing ad:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all ads with advanced filters
app.get('/api/ads', async (req, res) => {
  try {
    const { category, location, search, sort, minPrice, maxPrice, department, city, includeExpired } = req.query;
    
    let query = `
      SELECT ads.*, users.username as seller_name,
             CASE WHEN ads.expires_at < NOW() THEN TRUE ELSE FALSE END as is_expired
      FROM ads 
      JOIN users ON ads.user_id = users.id
    `;
    
    const params = [];
    const conditions = [];
    
    // By default, exclude expired ads unless explicitly requested
    if (includeExpired !== 'true') {
      conditions.push('(ads.expires_at IS NULL OR ads.expires_at >= NOW())');
    }
    
    if (category) {
      conditions.push(`category = $${params.length + 1}`);
      params.push(category);
    }
    
    if (location) {
      conditions.push(`(location ILIKE $${params.length + 1} OR city ILIKE $${params.length + 1} OR department ILIKE $${params.length + 1})`);
      params.push(`%${location}%`);
    }
    
    if (department) {
      conditions.push(`department ILIKE $${params.length + 1}`);
      params.push(`%${department}%`);
    }
    
    if (city) {
      conditions.push(`city ILIKE $${params.length + 1}`);
      params.push(`%${city}%`);
    }
    
    if (search) {
      conditions.push(`(title ILIKE $${params.length + 1} OR description ILIKE $${params.length + 2})`);
      params.push(`%${search}%`);
      params.push(`%${search}%`);
    }
    
    // Price filters
    if (minPrice !== undefined && minPrice !== '') {
      conditions.push(`price >= $${params.length + 1}`);
      params.push(parseFloat(minPrice));
    }
    
    if (maxPrice !== undefined && maxPrice !== '') {
      conditions.push(`price <= $${params.length + 1}`);
      params.push(parseFloat(maxPrice));
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    // Add sorting
    let orderBy = 'created_at DESC'; // default: newest first
    
    if (sort === 'oldest') {
      orderBy = 'created_at ASC';
    } else if (sort === 'price_asc') {
      orderBy = 'price ASC NULLS LAST';
    } else if (sort === 'price_desc') {
      orderBy = 'price DESC NULLS LAST';
    } else if (sort === 'newest') {
      orderBy = 'created_at DESC';
    }
    
    query += ` ORDER BY ${orderBy}`;
    
    const result = await pool.query(query, params);
    const ads = result.rows;
    
    res.json({ ads });
  } catch (err) {
    console.error('Error fetching ads:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a specific ad
app.get('/api/ads/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT ads.*, users.username as seller_name 
      FROM ads 
      JOIN users ON ads.user_id = users.id
      WHERE ads.id = $1
    `, [id]);
    
    const ad = result.rows[0];
    
    if (!ad) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    
    res.json({ ad });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's own ads
app.get('/api/user/ads', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT ads.*, users.username as seller_name 
      FROM ads 
      JOIN users ON ads.user_id = users.id
      WHERE ads.user_id = $1
      ORDER BY ads.created_at DESC
    `, [req.user.id]);
    
    const ads = result.rows;
    res.json({ ads });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user statistics
app.get('/api/user/stats', authenticateToken, async (req, res) => {
  try {
    // Get total ads count
    const adsResult = await pool.query(
      'SELECT COUNT(*) as total_ads FROM ads WHERE user_id = $1',
      [req.user.id]
    );
    
    // Get total views on user's ads
    const viewsResult = await pool.query(`
      SELECT COUNT(*) as total_views
      FROM view_history vh
      JOIN ads a ON vh.ad_id = a.id
      WHERE a.user_id = $1
    `, [req.user.id]);
    
    // Get total messages received
    const messagesResult = await pool.query(
      'SELECT COUNT(*) as total_messages FROM messages WHERE receiver_id = $1',
      [req.user.id]
    );
    
    // Get total favorites on user's ads
    const favoritesResult = await pool.query(`
      SELECT COUNT(*) as total_favorites
      FROM favorites f
      JOIN ads a ON f.ad_id = a.id
      WHERE a.user_id = $1
    `, [req.user.id]);
    
    // Get most viewed ad
    const mostViewedResult = await pool.query(`
      SELECT a.id, a.title, COUNT(vh.id) as view_count
      FROM ads a
      LEFT JOIN view_history vh ON a.id = vh.ad_id
      WHERE a.user_id = $1
      GROUP BY a.id, a.title
      ORDER BY view_count DESC
      LIMIT 1
    `, [req.user.id]);
    
    // Get most favorited ad
    const mostFavoritedResult = await pool.query(`
      SELECT a.id, a.title, COUNT(f.id) as favorite_count
      FROM ads a
      LEFT JOIN favorites f ON a.id = f.ad_id
      WHERE a.user_id = $1
      GROUP BY a.id, a.title
      ORDER BY favorite_count DESC
      LIMIT 1
    `, [req.user.id]);
    
    res.json({
      totalAds: parseInt(adsResult.rows[0].total_ads),
      totalViews: parseInt(viewsResult.rows[0].total_views),
      totalMessages: parseInt(messagesResult.rows[0].total_messages),
      totalFavorites: parseInt(favoritesResult.rows[0].total_favorites),
      mostViewedAd: mostViewedResult.rows[0] || null,
      mostFavoritedAd: mostFavoritedResult.rows[0] || null
    });
  } catch (err) {
    console.error('Error fetching user stats:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send a message
app.post('/api/messages', authenticateToken, async (req, res) => {
  try {
    const { receiver_id, ad_id, content } = req.body;
    
    if (!receiver_id || !ad_id || !content) {
      return res.status(400).json({ error: 'Receiver ID, ad ID, and content are required' });
    }

    const result = await pool.query(
      'INSERT INTO messages (sender_id, receiver_id, ad_id, content) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user.id, receiver_id, ad_id, content]
    );
    
    const message = result.rows[0];
    
    // Get receiver info and ad details for email notification
    const receiverResult = await pool.query('SELECT username, email FROM users WHERE id = $1', [receiver_id]);
    const adResult = await pool.query('SELECT title FROM ads WHERE id = $1', [ad_id]);
    const senderResult = await pool.query('SELECT username FROM users WHERE id = $1', [req.user.id]);
    
    if (receiverResult.rows.length > 0 && adResult.rows.length > 0) {
      const receiver = receiverResult.rows[0];
      const ad = adResult.rows[0];
      const sender = senderResult.rows[0];
      
      // Send email notification
      const emailHtml = `
        <h2>Nouveau message sur MarketPlace Pro</h2>
        <p>Bonjour ${receiver.username},</p>
        <p>Vous avez reçu un nouveau message de <strong>${sender.username}</strong> concernant votre annonce :</p>
        <h3>${ad.title}</h3>
        <blockquote style="border-left: 3px solid #667eea; padding-left: 15px; color: #555;">
          ${content}
        </blockquote>
        <p><a href="http://localhost/messages" style="background: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Voir le message</a></p>
        <hr>
        <p style="color: #999; font-size: 12px;">Vous recevez cet email car vous avez une annonce sur MarketPlace Pro.</p>
      `;
      
      sendEmail(receiver.email, `Nouveau message de ${sender.username}`, emailHtml);
    }
    
    // Broadcast new message via WebSocket
    broadcastMessageUpdate('message_created', { 
      messageId: message.id, 
      adId: ad_id,
      senderId: req.user.id,
      receiverId: receiver_id
    });
    
    res.status(201).json({ message });
  } catch (err) {
    console.error('Error sending message:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get messages for a user (grouped by conversation)
app.get('/api/messages', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT messages.*, 
             u1.username as sender_name, 
             u2.username as receiver_name,
             ads.title as ad_title,
             ads.images as ad_images
      FROM messages 
      JOIN users u1 ON messages.sender_id = u1.id
      JOIN users u2 ON messages.receiver_id = u2.id
      JOIN ads ON messages.ad_id = ads.id
      WHERE messages.sender_id = $1 OR messages.receiver_id = $1
      ORDER BY messages.created_at DESC
    `, [req.user.id]);
    
    const messages = result.rows;
    
    // Group messages by conversation (ad + other user)
    const conversations = {};
    messages.forEach(msg => {
      const otherUserId = msg.sender_id === req.user.id ? msg.receiver_id : msg.sender_id;
      const conversationKey = `${msg.ad_id}_${otherUserId}`;
      
      if (!conversations[conversationKey]) {
        conversations[conversationKey] = {
          adId: msg.ad_id,
          adTitle: msg.ad_title,
          adImages: msg.ad_images,
          otherUserId: otherUserId,
          otherUserName: msg.sender_id === req.user.id ? msg.receiver_name : msg.sender_name,
          messages: [],
          lastMessage: msg.created_at,
          unreadCount: 0
        };
      }
      
      conversations[conversationKey].messages.push(msg);
      
      // Count unread messages (messages sent to current user)
      if (msg.receiver_id === req.user.id) {
        conversations[conversationKey].unreadCount++;
      }
    });
    
    res.json({ 
      messages,
      conversations: Object.values(conversations),
      onlineUsers: getOnlineUsers()
    });
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a message
app.put('/api/messages/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    // Check if the message belongs to the user
    const checkResult = await pool.query('SELECT * FROM messages WHERE id = $1', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }
    if (checkResult.rows[0].sender_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own messages' });
    }

    const result = await pool.query(
      'UPDATE messages SET content = $1, updated_at = CURRENT_TIMESTAMP, is_edited = TRUE WHERE id = $2 RETURNING *',
      [content, id]
    );
    
    const message = result.rows[0];
    const originalMessage = checkResult.rows[0];
    
    // Broadcast message update via WebSocket
    broadcastMessageUpdate('message_updated', { 
      messageId: message.id, 
      adId: originalMessage.ad_id,
      senderId: req.user.id,
      receiverId: originalMessage.receiver_id
    });
    
    res.json({ message });
  } catch (err) {
    console.error('Error updating message:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a message
app.delete('/api/messages/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if the message belongs to the user
    const checkResult = await pool.query('SELECT * FROM messages WHERE id = $1', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }
    if (checkResult.rows[0].sender_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own messages' });
    }

    const deletedMessage = checkResult.rows[0];
    await pool.query('DELETE FROM messages WHERE id = $1', [id]);
    
    // Broadcast message deletion via WebSocket
    broadcastMessageUpdate('message_deleted', { 
      messageId: parseInt(id), 
      adId: deletedMessage.ad_id,
      senderId: req.user.id,
      receiverId: deletedMessage.receiver_id
    });
    
    res.json({ message: 'Message deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============ FAVORITES ROUTES ============

// Get user's favorites
app.get('/api/favorites', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT f.*, a.*, u.username as seller_name
      FROM favorites f
      JOIN ads a ON f.ad_id = a.id
      JOIN users u ON a.user_id = u.id
      WHERE f.user_id = $1
      ORDER BY f.created_at DESC
    `, [req.user.id]);
    
    res.json({ favorites: result.rows });
  } catch (err) {
    console.error('Error fetching favorites:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add to favorites
app.post('/api/favorites', authenticateToken, async (req, res) => {
  try {
    const { ad_id } = req.body;
    
    if (!ad_id) {
      return res.status(400).json({ error: 'Ad ID is required' });
    }
    
    // Check if ad exists
    const adCheck = await pool.query('SELECT id FROM ads WHERE id = $1', [ad_id]);
    if (adCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    
    // Add to favorites (ON CONFLICT DO NOTHING handles duplicates)
    const result = await pool.query(`
      INSERT INTO favorites (user_id, ad_id)
      VALUES ($1, $2)
      ON CONFLICT (user_id, ad_id) DO NOTHING
      RETURNING *
    `, [req.user.id, ad_id]);
    
    res.status(201).json({ 
      message: 'Added to favorites',
      favorite: result.rows[0]
    });
  } catch (err) {
    console.error('Error adding favorite:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove from favorites
app.delete('/api/favorites/:adId', authenticateToken, async (req, res) => {
  try {
    const { adId } = req.params;
    
    const result = await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND ad_id = $2 RETURNING *',
      [req.user.id, adId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Favorite not found' });
    }
    
    res.json({ message: 'Removed from favorites' });
  } catch (err) {
    console.error('Error removing favorite:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Check if ad is favorited by user
app.get('/api/favorites/check/:adId', authenticateToken, async (req, res) => {
  try {
    const { adId } = req.params;
    
    const result = await pool.query(
      'SELECT id FROM favorites WHERE user_id = $1 AND ad_id = $2',
      [req.user.id, adId]
    );
    
    res.json({ isFavorited: result.rows.length > 0 });
  } catch (err) {
    console.error('Error checking favorite:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============ RATINGS ROUTES ============

// Add or update a rating
app.post('/api/ratings', authenticateToken, async (req, res) => {
  try {
    const { rated_user_id, ad_id, rating, comment } = req.body;
    
    if (!rated_user_id || !ad_id || !rating) {
      return res.status(400).json({ error: 'Rated user ID, ad ID, and rating are required' });
    }
    
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    
    // Prevent self-rating
    if (rated_user_id === req.user.id) {
      return res.status(400).json({ error: 'You cannot rate yourself' });
    }
    
    // Insert or update rating
    const result = await pool.query(`
      INSERT INTO ratings (rated_user_id, rater_user_id, ad_id, rating, comment)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (rated_user_id, rater_user_id, ad_id)
      DO UPDATE SET rating = $4, comment = $5, created_at = CURRENT_TIMESTAMP
      RETURNING *
    `, [rated_user_id, req.user.id, ad_id, rating, comment || null]);
    
    res.status(201).json({
      message: 'Rating submitted successfully',
      rating: result.rows[0]
    });
  } catch (err) {
    console.error('Error adding rating:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's ratings (received)
app.get('/api/ratings/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const result = await pool.query(`
      SELECT r.*, u.username as rater_name
      FROM ratings r
      JOIN users u ON r.rater_user_id = u.id
      WHERE r.rated_user_id = $1
      ORDER BY r.created_at DESC
    `, [userId]);
    
    const ratings = result.rows;
    
    // Calculate average
    const average = ratings.length > 0
      ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1)
      : 0;
    
    res.json({
      ratings,
      average: parseFloat(average),
      count: ratings.length
    });
  } catch (err) {
    console.error('Error fetching ratings:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Check if user can rate (has exchanged messages)
app.get('/api/ratings/can-rate/:userId/:adId', authenticateToken, async (req, res) => {
  try {
    const { userId, adId } = req.params;
    
    // Check if users have exchanged messages on this ad
    const result = await pool.query(`
      SELECT COUNT(*) as count
      FROM messages
      WHERE ad_id = $1
      AND (
        (sender_id = $2 AND receiver_id = $3)
        OR (sender_id = $3 AND receiver_id = $2)
      )
    `, [adId, req.user.id, userId]);
    
    const canRate = parseInt(result.rows[0].count) > 0;
    
    // Check if already rated
    const ratingCheck = await pool.query(
      'SELECT id FROM ratings WHERE rated_user_id = $1 AND rater_user_id = $2 AND ad_id = $3',
      [userId, req.user.id, adId]
    );
    
    res.json({
      canRate,
      alreadyRated: ratingCheck.rows.length > 0
    });
  } catch (err) {
    console.error('Error checking rating permission:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============ VIEW HISTORY ROUTES ============

// Track ad view
app.post('/api/view-history', authenticateToken, async (req, res) => {
  try {
    const { ad_id } = req.body;
    
    if (!ad_id) {
      return res.status(400).json({ error: 'Ad ID is required' });
    }
    
    // Insert view
    await pool.query(`
      INSERT INTO view_history (user_id, ad_id, viewed_at)
      VALUES ($1, $2, CURRENT_TIMESTAMP)
    `, [req.user.id, ad_id]);
    
    res.status(201).json({ message: 'View tracked successfully' });
  } catch (err) {
    console.error('Error tracking view:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's view history (latest view per ad)
app.get('/api/view-history', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT ON (vh.ad_id) vh.*, a.*, u.username as seller_name
      FROM view_history vh
      JOIN ads a ON vh.ad_id = a.id
      JOIN users u ON a.user_id = u.id
      WHERE vh.user_id = $1
      ORDER BY vh.ad_id, vh.viewed_at DESC
      LIMIT 50
    `, [req.user.id]);
    
    res.json({ history: result.rows });
  } catch (err) {
    console.error('Error fetching view history:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Clear view history
app.delete('/api/view-history', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM view_history WHERE user_id = $1',
      [req.user.id]
    );
    
    res.json({ message: 'View history cleared successfully' });
  } catch (err) {
    console.error('Error clearing view history:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============ REPORTS ROUTES ============

// Create a report
app.post('/api/reports', authenticateToken, async (req, res) => {
  try {
    const { reported_ad_id, reported_user_id, report_type, reason } = req.body;
    
    if (!report_type || !reason) {
      return res.status(400).json({ error: 'Report type and reason are required' });
    }
    
    if (!reported_ad_id && !reported_user_id) {
      return res.status(400).json({ error: 'Either reported_ad_id or reported_user_id is required' });
    }
    
    // Validate report type
    const validTypes = ['spam', 'inappropriate', 'scam', 'duplicate', 'harassment', 'fake', 'other'];
    if (!validTypes.includes(report_type)) {
      return res.status(400).json({ error: 'Invalid report type' });
    }
    
    const result = await pool.query(
      'INSERT INTO reports (reporter_id, reported_ad_id, reported_user_id, report_type, reason) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.id, reported_ad_id || null, reported_user_id || null, report_type, reason]
    );
    
    res.status(201).json({ report: result.rows[0], message: 'Report submitted successfully' });
  } catch (err) {
    console.error('Error creating report:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all reports (admin only - for now, all authenticated users can see)
app.get('/api/reports', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = `
      SELECT r.*, 
             u1.username as reporter_name,
             u2.username as reported_user_name,
             a.title as reported_ad_title
      FROM reports r
      LEFT JOIN users u1 ON r.reporter_id = u1.id
      LEFT JOIN users u2 ON r.reported_user_id = u2.id
      LEFT JOIN ads a ON r.reported_ad_id = a.id
    `;
    
    const params = [];
    if (status) {
      query += ' WHERE r.status = $1';
      params.push(status);
    }
    
    query += ' ORDER BY r.created_at DESC';
    
    const result = await pool.query(query, params);
    res.json({ reports: result.rows });
  } catch (err) {
    console.error('Error fetching reports:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update report status (resolve/reject)
app.put('/api/reports/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }
    
    const validStatuses = ['pending', 'resolved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    // Get the report first to check if it has a reported_ad_id
    const reportCheck = await pool.query('SELECT * FROM reports WHERE id = $1', [id]);
    
    if (reportCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    const report = reportCheck.rows[0];
    
    // Update the report status
    const result = await pool.query(
      'UPDATE reports SET status = $1, resolved_at = CURRENT_TIMESTAMP, resolved_by = $2 WHERE id = $3 RETURNING *',
      [status, req.user.id, id]
    );
    
    // If status is 'resolved' and there's a reported ad, delete the ad
    if (status === 'resolved' && report.reported_ad_id) {
      // First delete all associated messages
      await pool.query('DELETE FROM messages WHERE ad_id = $1', [report.reported_ad_id]);
      // Then delete the ad
      await pool.query('DELETE FROM ads WHERE id = $1', [report.reported_ad_id]);
      console.log(`Ad ${report.reported_ad_id} and associated messages deleted due to resolved report ${id}`);
    }
    
    res.json({ 
      report: result.rows[0], 
      message: status === 'resolved' && report.reported_ad_id 
        ? 'Report resolved and ad deleted successfully' 
        : 'Report updated successfully',
      adDeleted: status === 'resolved' && report.reported_ad_id ? true : false
    });
  } catch (err) {
    console.error('Error updating report:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get reports count by status
app.get('/api/reports/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'resolved') as resolved,
        COUNT(*) FILTER (WHERE status = 'rejected') as rejected,
        COUNT(*) as total
      FROM reports
    `);
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching report stats:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all users (admin only)
app.get('/api/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.id, 
        u.username, 
        u.email, 
        u.role, 
        u.created_at,
        COUNT(DISTINCT a.id) as ads_count,
        COUNT(DISTINCT r.id) as reports_count
      FROM users u
      LEFT JOIN ads a ON u.id = a.user_id
      LEFT JOIN reports r ON u.id = r.reported_user_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);
    
    res.json({ users: result.rows });
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user role (admin only)
app.put('/api/users/:id/role', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    
    if (!role || !['user', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Valid role is required (user or admin)' });
    }
    
    // Prevent self-demotion
    if (parseInt(id) === req.user.id && role === 'user') {
      return res.status(400).json({ error: 'You cannot remove your own admin role' });
    }
    
    const result = await pool.query(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, username, email, role',
      [role, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user: result.rows[0], message: 'User role updated successfully' });
  } catch (err) {
    console.error('Error updating user role:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Backend is running' });
});

// Initialize database and start server
initDatabase().then(() => {
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`WebSocket server is ready`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
});