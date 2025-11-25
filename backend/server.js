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

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'leboncoin_secret_key';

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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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
          }
        });
      }
    } catch (err) {
      console.error('WebSocket message error:', err);
    }
  });
  
  ws.on('close', () => {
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
    
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
    
    res.json({ 
      user: { id: user.id, username: user.username, email: user.email },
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
      'SELECT id, username, email FROM users WHERE id = $1',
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

    const result = await pool.query(
      'INSERT INTO ads (user_id, title, description, price, category, subcategory, location, department, postal_code, city, image_url, images) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *',
      [req.user.id, title, description, price, category, subcategory, location, department, postal_code, city, image_url, images || []]
    );
    
    const ad = result.rows[0];
    res.status(201).json({ ad });
  } catch (err) {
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
    
    // Check if the ad belongs to the user
    const checkResult = await pool.query('SELECT user_id FROM ads WHERE id = $1', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    if (checkResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own ads' });
    }

    await pool.query('DELETE FROM ads WHERE id = $1', [id]);
    res.json({ message: 'Ad deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all ads
app.get('/api/ads', async (req, res) => {
  try {
    const { category, location, search } = req.query;
    
    let query = `
      SELECT ads.*, users.username as seller_name 
      FROM ads 
      JOIN users ON ads.user_id = users.id
    `;
    
    const params = [];
    const conditions = [];
    
    if (category) {
      conditions.push(`category = $${params.length + 1}`);
      params.push(category);
    }
    
    if (location) {
      conditions.push(`location ILIKE $${params.length + 1}`);
      params.push(`%${location}%`);
    }
    
    if (search) {
      conditions.push(`(title ILIKE $${params.length + 1} OR description ILIKE $${params.length + 2})`);
      params.push(`%${search}%`);
      params.push(`%${search}%`);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY created_at DESC';
    
    const result = await pool.query(query, params);
    const ads = result.rows;
    
    res.json({ ads });
  } catch (err) {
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
    
    // Broadcast new message via WebSocket
    broadcastMessageUpdate('message_created', { 
      messageId: message.id, 
      adId: ad_id,
      senderId: req.user.id,
      receiverId: receiver_id
    });
    
    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get messages for a user
app.get('/api/messages', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT messages.*, 
             u1.username as sender_name, 
             u2.username as receiver_name,
             ads.title as ad_title
      FROM messages 
      JOIN users u1 ON messages.sender_id = u1.id
      JOIN users u2 ON messages.receiver_id = u2.id
      JOIN ads ON messages.ad_id = ads.id
      WHERE messages.sender_id = $1 OR messages.receiver_id = $1
      ORDER BY messages.created_at DESC
    `, [req.user.id]);
    
    const messages = result.rows;
    res.json({ messages });
  } catch (err) {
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