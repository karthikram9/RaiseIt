import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import pool from '../config/db.js';
import crypto from 'crypto';
import { encrypt } from '../utils/encryption.js';
import dotenv from 'dotenv';
import { dispatchNotification } from '../services/notificationService.js';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'raiseit_proofs',
    allowed_formats: ['jpg', 'png', 'jpeg'],
  },
});

export const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }
});

export const createComplaint = async (req, res) => {
    try {
        const { category, subCategory, description, branch, section, isAnonymous } = req.body;
        
        if (!description || description.length < 50 || description.length > 1000) {
            return res.status(400).json({ error: 'Description must be between 50 and 1000 characters' });
        }

        const proofUrls = req.files ? req.files.map(file => file.path) : [];
        let filedBy = req.user.userId;

        if (isAnonymous === 'true' || isAnonymous === true) {
            filedBy = encrypt(filedBy.toString());
        }

        const complaintId = crypto.randomUUID();
        const trackingToken = crypto.randomUUID();
        const filedAt = new Date();
        
        // Add 48 hours for voting_closed_at if anonymous
        const votingClosedAt = (isAnonymous === 'true' || isAnonymous === true) 
            ? new Date(filedAt.getTime() + 48 * 60 * 60 * 1000) 
            : null;

        const exactQuery = `
            INSERT INTO complaints 
            (complaint_id, category, sub_category, description, branch, section, filed_by, is_anonymous, proof_urls, status, tracking_token, filed_at, voting_closed_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING complaint_id, tracking_token
        `;

        const values = [
            complaintId,
            category,
            subCategory,
            description,
            branch,
            section,
            filedBy,
            isAnonymous === 'true' || isAnonymous === true,
            JSON.stringify(proofUrls),
            'Under Review',
            trackingToken,
            filedAt,
            votingClosedAt
        ];

        const result = await pool.query(exactQuery, values);

        res.status(201).json({ 
            message: 'Complaint submitted successfully',
            complaint_id: result.rows[0].complaint_id,
            tracking_token: result.rows[0].tracking_token 
        });

        try {
            const hodRes = await pool.query("SELECT user_id, email, phone FROM users WHERE role = 'HOD' AND branch = $1 LIMIT 1", [branch]);
            if (hodRes.rows.length > 0) {
                const hod = hodRes.rows[0];
                await dispatchNotification(result.rows[0].complaint_id, 'HOD', hod.user_id, hod.email, hod.phone, "New Student Complaint Filed", `A new complaint has been filed in ${branch} - ${section}.\nCategory: ${category}\nTracking ID: ${result.rows[0].tracking_token}`);
            }
        } catch (e) {
            console.error('Silent Notification Error:', e);
        }

    } catch (error) {
        console.error('Create complaint error:', error);
        res.status(500).json({ error: 'Server error while filing complaint' });
    }
};

export const trackComplaint = async (req, res) => {
    try {
        const { token } = req.params;

        const query = `
            SELECT 
                c.complaint_id, c.category, c.sub_category, c.description, c.branch, c.section,
                c.status, c.filed_at, c.escalated, c.voting_closed_at, c.final_result,
                COALESCE(pa.resolution_note, ha.resolution_note) as resolution_note
            FROM complaints c
            LEFT JOIN (
                SELECT complaint_id, resolution_note FROM principal_actions 
                WHERE action_type IN ('Resolved', 'Rejected') 
                ORDER BY action_at DESC LIMIT 1
            ) pa ON pa.complaint_id = c.complaint_id
            LEFT JOIN (
                SELECT complaint_id, resolution_note FROM hod_actions 
                WHERE action_taken IN ('Resolved', 'Rejected') 
                ORDER BY action_at DESC LIMIT 1
            ) ha ON ha.complaint_id = c.complaint_id
            WHERE c.tracking_token = $1
        `;

        const result = await pool.query(query, [token]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Invalid Tracking Token. No matching records found.' });
        }

        res.json({ complaint: result.rows[0] });

    } catch (error) {
        console.error('Track complaint error:', error);
        res.status(500).json({ error: 'Server error while executing tracking subquery' });
    }
};
