import pool from '../config/db.js';
import bcrypt from 'bcrypt';

export const getStaffUsers = async (req, res) => {
    try {
        const query = `
            SELECT user_id, name, role, branch, email, phone, created_at 
            FROM users 
            WHERE role IN ('HOD', 'Principal') 
            ORDER BY role DESC, branch ASC
        `;
        const result = await pool.query(query);
        res.json({ users: result.rows });
    } catch (error) {
        console.error('getStaffUsers error:', error);
        res.status(500).json({ error: 'Server error fetching staff users' });
    }
};

export const createStaffUser = async (req, res) => {
    try {
        const { name, role, branch, email, phone, password } = req.body;

        if (!['HOD', 'Principal'].includes(role)) {
            return res.status(400).json({ error: 'Role must be HOD or Principal' });
        }

        if (role === 'HOD' && (!branch || branch.trim() === '')) {
            return res.status(400).json({ error: 'HOD requires a designated branch.' });
        }

        // Default password assignment if not provided natively
        const plainPass = password || 'Welcome123';
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(plainPass, salt);

        const query = `
            INSERT INTO users (name, role, branch, email, phone, password_hash)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING user_id, name, role, branch, email
        `;
        
        const result = await pool.query(query, [name, role, role === 'HOD' ? branch : null, email, phone || null, passwordHash]);
        
        res.status(201).json({ 
            message: 'Staff account successfully created', 
            user: result.rows[0],
            defaultPassword: password ? null : plainPass
        });
    } catch (error) {
        if (error.code === '23505') { 
            return res.status(400).json({ error: 'Email already exists in the system.' });
        }
        res.status(500).json({ error: 'Server error creating staff.' });
    }
};

export const updateStaffUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, branch, phone } = req.body;

        const updateRes = await pool.query(
            "UPDATE users SET name = $1, branch = $2, phone = $3 WHERE user_id = $4 AND role IN ('HOD', 'Principal') RETURNING user_id",
            [name, branch || null, phone || null, id]
        );

        if (updateRes.rows.length === 0) {
            return res.status(404).json({ error: 'Staff user not found or illegal modification target.' });
        }

        res.json({ message: 'User updated successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update user payload.' });
    }
};

export const deleteStaffUser = async (req, res) => {
    try {
        const { id } = req.params;
        
        const delRes = await pool.query(
            "DELETE FROM users WHERE user_id = $1 AND role IN ('HOD', 'Principal') RETURNING user_id",
            [id]
        );

        if (delRes.rows.length === 0) {
            return res.status(404).json({ error: 'Staff user not found.' });
        }

        res.json({ message: 'User permanently wiped from system.' });
    } catch (error) {
        if (error.code === '23503') { 
            return res.status(400).json({ error: 'Cannot safely delete this user because they are actively assigned to historical case resolutions. Change their password instead or perform manual SQL cascade.' });
        }
        res.status(500).json({ error: 'Error terminating staff user sequence.' });
    }
};
