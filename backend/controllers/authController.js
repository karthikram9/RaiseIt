import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

// Register standard users
export const register = async (req, res) => {
  const { name, role, branch, section, email, phone, password } = req.body;
  
  try {
    const userRole = role || 'Student'; // Default role
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    const result = await pool.query(
      `INSERT INTO users (name, role, branch, section, email, phone, password_hash, is_anonymous_session) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, false) RETURNING user_id, name, email, role`,
      [name, userRole, branch, section, email, phone, password_hash]
    );

    res.status(201).json({ message: 'User registered successfully', user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
       return res.status(400).json({ error: 'Email already exists' });
    }
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
};

// Login user
export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.user_id, role: user.role, branch: user.branch, section: user.section },
      process.env.JWT_SECRET || 'raiseit_secret_key',
      { expiresIn: '24h' }
    );

    res.json({ message: 'Login successful', token, role: user.role });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
};

// Anonymous Session
export const createAnonymousSession = async (req, res) => {
  try {
    const result = await pool.query(
      `INSERT INTO users (role, is_anonymous_session) VALUES ('Student', true) RETURNING user_id, role`
    );
    const user = result.rows[0];
    
    // Create token specifically identifying as anonymous
    const token = jwt.sign(
      { userId: user.user_id, role: user.role, isAnonymous: true },
      process.env.JWT_SECRET || 'raiseit_secret_key',
      { expiresIn: '72h' }
    );

    res.json({ message: 'Anonymous session created', token });
  } catch (error) {
    console.error('Anonymous session error:', error);
    res.status(500).json({ error: 'Server error creating anonymous session' });
  }
};
