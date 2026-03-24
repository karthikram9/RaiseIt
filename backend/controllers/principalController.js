import pool from '../config/db.js';
import { decrypt } from '../utils/encryption.js';
import { dispatchNotification } from '../services/notificationService.js';

export const getAllComplaints = async (req, res) => {
    try {
        const { branch, category, status, escalated, page = 1 } = req.query;
        const limit = 20;
        const offset = (page - 1) * limit;

        let queryParams = [];
        let queryConditions = [];
        
        let query = `
            SELECT 
                complaint_id, category, sub_category, description, branch, section,
                proof_urls, status, filed_at, escalated, final_result, is_anonymous
            FROM complaints
            WHERE 1=1
        `;

        if (branch) {
            queryParams.push(branch);
            queryConditions.push(`branch = $${queryParams.length}`);
        }
        if (category) {
            queryParams.push(category);
            queryConditions.push(`category = $${queryParams.length}`);
        }
        if (status) {
            queryParams.push(status);
            queryConditions.push(`status = $${queryParams.length}`);
        }
        if (escalated === 'true') {
            queryParams.push(true);
            queryConditions.push(`escalated = $${queryParams.length}`);
        }

        if (queryConditions.length > 0) {
            query += " AND " + queryConditions.join(" AND ");
        }

        query += " ORDER BY escalated DESC, filed_at DESC";
        
        queryParams.push(limit);
        query += ` LIMIT $${queryParams.length}`;
        
        queryParams.push(offset);
        query += ` OFFSET $${queryParams.length}`;

        const complaintsRes = await pool.query(query, queryParams);

        const statsRes = await pool.query(`
            SELECT 
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE status = 'Resolved') as resolved,
                COUNT(*) FILTER (WHERE status = 'Under Review' AND escalated = false) as pending,
                COUNT(*) FILTER (WHERE escalated = true) as escalated_count
            FROM complaints
        `);

        res.json({
            stats: statsRes.rows[0],
            complaints: complaintsRes.rows
        });
    } catch (error) {
        console.error('getAllComplaints error:', error);
        res.status(500).json({ error: 'Server error fetching global complaints.' });
    }
};

export const takeAction = async (req, res) => {
    const { complaintId } = req.params;
    const { action_taken, resolution_note } = req.body;
    const principalId = req.user.userId;

    const validActions = ['Resolved', 'Rejected', 'Reassigned'];
    if (!validActions.includes(action_taken)) {
        return res.status(400).json({ error: 'Invalid action format.' });
    }

    try {
        await pool.query('BEGIN');

        await pool.query(
            "INSERT INTO principal_actions (complaint_id, principal_id, action_type, resolution_note) VALUES ($1, $2, $3, $4)",
            [complaintId, principalId, action_taken, resolution_note || null]
        );

        if (action_taken === 'Resolved' || action_taken === 'Rejected') {
            await pool.query(
                "UPDATE complaints SET status = $1, escalated = false WHERE complaint_id = $2",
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
                    await dispatchNotification(complaintId, 'Student', std.user_id, std.email, std.phone, `Complaint Action: ${action_taken}`, `Your complaint (Token: ${comp.tracking_token}) has been enforced as ${action_taken} by the Principal.\nResolution Note: ${resolution_note || 'None provided.'}\nCheck dashboard for details.`);
                }
            } catch (e) { console.error('Silent trigger fail:', e); }

        } else if (action_taken === 'Reassigned') {
            await pool.query(
                "UPDATE complaints SET status = 'Under Review', escalated = false WHERE complaint_id = $1",
                [complaintId]
            );
        }

        await pool.query('COMMIT');
        res.json({ message: `System Action ${action_taken} enforced globally.` });
    } catch (error) {
        await pool.query('ROLLBACK');
        console.error('takeAction Principal error:', error);
        res.status(500).json({ error: 'Failed to process Principal action override.' });
    }
};

export const unlockIdentity = async (req, res) => {
    const { complaintId } = req.params;
    const { unlock_reason } = req.body;
    const principalId = req.user.userId;

    if (!unlock_reason || unlock_reason.length < 10) {
        return res.status(400).json({ error: 'A valid reason (minimum 10 characters) must be formally provided to unlock a secure identity.' });
    }

    try {
        await pool.query('BEGIN');

        const compRes = await pool.query("SELECT filed_by, is_anonymous FROM complaints WHERE complaint_id = $1", [complaintId]);
        
        if (compRes.rows.length === 0) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ error: 'Complaint sequence not found.' });
        }

        const complaint = compRes.rows[0];
        
        if (!complaint.is_anonymous) {
             await pool.query('ROLLBACK');
             return res.status(400).json({ error: 'Student filed actively natively; identity is not AES encrypted.' });
        }

        let studentId;
        try {
             studentId = decrypt(complaint.filed_by);
        } catch (e) {
             await pool.query('ROLLBACK');
             return res.status(500).json({ error: 'Failed to decrypt AES-256 payload due to invalid cipher structure.' });
        }

        const userRes = await pool.query("SELECT name, email, phone, branch, section FROM users WHERE user_id = $1", [studentId]);
        
        if (userRes.rows.length === 0) {
             await pool.query('ROLLBACK');
             return res.status(404).json({ error: 'Student decryption succeeded but directory match failed.' });
        }

        await pool.query(
            "INSERT INTO principal_actions (complaint_id, principal_id, action_type, unlock_reason) VALUES ($1, $2, $3, $4)",
            [complaintId, principalId, 'Unlocked', unlock_reason]
        );

        await pool.query('COMMIT');
        
        res.json({ 
            student: userRes.rows[0], 
            message: 'Identity breached successfully under Principal authority. Audit event created.' 
        });
    } catch (error) {
        await pool.query('ROLLBACK');
        console.error('Unlock identity error:', error);
        res.status(500).json({ error: 'Server error decrypting identity.' });
    }
};
