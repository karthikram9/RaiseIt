import pool from '../config/db.js';
import { decrypt } from '../utils/encryption.js';
import { dispatchNotification } from '../services/notificationService.js';

export const getBranchComplaints = async (req, res) => {
    try {
        const branch = req.user.branch;
        const { page = 1 } = req.query;
        const limit = 20;
        const offset = (page - 1) * limit;

        const query = `
            SELECT 
                complaint_id, category, sub_category, description, section, 
                proof_urls, status, filed_at, escalated, final_result
            FROM complaints
            WHERE branch = $1 
              AND status NOT IN ('Resolved', 'Rejected')
              AND escalated = false
            LIMIT $2 OFFSET $3
        `;
        const result = await pool.query(query, [branch, limit, offset]);
        
        const complaints = result.rows.map(c => {
            const timeElapsedMs = new Date() - new Date(c.filed_at);
            const hoursElapsed = timeElapsedMs / (1000 * 60 * 60);
            
            const limit = c.category === 'Ragging/Harassment' ? 24 : 72;
            const hoursRemaining = limit - hoursElapsed;
            
            return {
                ...c,
                hoursRemaining: Math.floor(hoursRemaining),
                verifiedTrue: c.final_result === 'Verified True'
            };
        });

        complaints.sort((a, b) => {
            if (a.hoursRemaining !== b.hoursRemaining) return a.hoursRemaining - b.hoursRemaining;
            if (a.verifiedTrue !== b.verifiedTrue) return (a.verifiedTrue ? -1 : 1);
            return new Date(b.filed_at) - new Date(a.filed_at);
        });

        res.json({ complaints });
    } catch (error) {
        console.error('getBranchComplaints error:', error);
        res.status(500).json({ error: 'Server error fetching branch complaints.' });
    }
};

export const getEscalatedComplaints = async (req, res) => {
    try {
        const branch = req.user.branch;

        const query = `
            SELECT 
                complaint_id, category, sub_category, description, section, 
                proof_urls, status, filed_at, escalated, final_result
            FROM complaints
            WHERE branch = $1 AND escalated = true
            ORDER BY filed_at DESC
        `;
        const result = await pool.query(query, [branch]);
        res.json({ complaints: result.rows });
    } catch (error) {
        console.error('getEscalatedComplaints error:', error);
        res.status(500).json({ error: 'Server error fetching escalated complaints.' });
    }
};

export const takeAction = async (req, res) => {
    const { complaintId } = req.params;
    const { action_taken, internal_note, resolution_note } = req.body;
    const hodId = req.user.userId;

    const validActions = ['Resolved', 'Rejected', 'Under Review - Note Added'];
    if (!validActions.includes(action_taken)) {
        return res.status(400).json({ error: 'Invalid action logic.' });
    }

    if (req.user.role !== 'HOD') {
        return res.status(403).json({ error: 'Unauthorized.' });
    }

    try {
        await pool.query('BEGIN');

        const checkRes = await pool.query(
            "SELECT branch, escalated FROM complaints WHERE complaint_id = $1", 
            [complaintId]
        );
        
        if (checkRes.rows.length === 0) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ error: 'Complaint not found.' });
        }
        if (checkRes.rows[0].branch !== req.user.branch || checkRes.rows[0].escalated) {
            await pool.query('ROLLBACK');
            return res.status(403).json({ error: 'You do not have permission to act on this escalated or external complaint.' });
        }

        await pool.query(
            "INSERT INTO hod_actions (complaint_id, hod_id, action_taken, internal_note, resolution_note) VALUES ($1, $2, $3, $4, $5)",
            [complaintId, hodId, action_taken, internal_note || null, resolution_note || null]
        );

        if (action_taken === 'Resolved' || action_taken === 'Rejected') {
            await pool.query(
                "UPDATE complaints SET status = $1 WHERE complaint_id = $2",
                [action_taken, complaintId]
            );

            try {
                const cRes = await pool.query("SELECT filed_by, is_anonymous, tracking_token FROM complaints WHERE complaint_id = $1", [complaintId]);
                const comp = cRes.rows[0];
                let stdId = comp.filed_by;
                if (comp.is_anonymous) { stdId = decrypt(stdId); }
                const sRes = await pool.query("SELECT user_id, email, phone FROM users WHERE user_id = $1", [stdId]);
                if (sRes.rows.length > 0) {
                    const std = sRes.rows[0];
                    await dispatchNotification(complaintId, 'Student', std.user_id, std.email, std.phone, `Complaint ${action_taken}`, `Your complaint (Token: ${comp.tracking_token}) has been marked as ${action_taken}.\nResolution Note: ${resolution_note || 'None provided.'}\nCheck dashboard for details.`);
                }
            } catch (e) { console.error('Silent trigger fail:', e); }
        }

        await pool.query('COMMIT');
        res.json({ message: 'Action successfully applied.' });
    } catch (error) {
        await pool.query('ROLLBACK');
        console.error('takeAction error:', error);
        res.status(500).json({ error: 'Failed to process HOD action.' });
    }
};
