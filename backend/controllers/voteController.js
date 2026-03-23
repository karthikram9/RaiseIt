import pool from '../config/db.js';
import { decrypt } from '../utils/encryption.js';
import { dispatchNotification } from '../services/notificationService.js';

export const getPendingVotes = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const studentBranch = req.user.branch;
        const studentSection = req.user.section;

        const query = `
            SELECT c.complaint_id, c.filed_at, c.voting_closed_at, c.filed_by
            FROM complaints c
            WHERE c.is_anonymous = true
              AND c.branch = $1 
              AND c.section = $2
              AND c.final_result IS NULL
              AND c.voting_closed_at > NOW()
              AND NOT EXISTS (
                  SELECT 1 FROM votes v WHERE v.complaint_id = c.complaint_id AND v.voter_student_id = $3
              )
        `;
        const result = await pool.query(query, [studentBranch, studentSection, studentId]);

        const validComplaints = result.rows.filter(complaint => {
            if (!complaint.filed_by) return true;
            try {
                const decryptedFiledBy = decrypt(complaint.filed_by);
                return decryptedFiledBy !== studentId.toString();
            } catch(e) {
                return true;
            }
        });

        const genericCards = validComplaints.map(c => ({
            complaint_id: c.complaint_id,
            message: "A complaint has been raised in your section. Do you agree this is a genuine issue?",
            expires_at: c.voting_closed_at
        }));

        res.json({ pendingVotes: genericCards });
    } catch (error) {
        console.error('Error fetching pending votes:', error);
        res.status(500).json({ error: 'Server error fetching pending votes.' });
    }
};

export const castVote = async (req, res) => {
    const { complaintId } = req.params;
    const { vote } = req.body;
    const studentId = req.user.userId;

    try {
        const complaintRes = await pool.query(
            "SELECT * FROM complaints WHERE complaint_id = $1 AND final_result IS NULL AND voting_closed_at > NOW()",
            [complaintId]
        );
        
        if (complaintRes.rows.length === 0) {
            return res.status(400).json({ error: 'Voting is closed or complaint does not exist.' });
        }
        
        const complaint = complaintRes.rows[0];

        if (complaint.branch !== req.user.branch || complaint.section !== req.user.section) {
            return res.status(403).json({ error: 'You are not in the same section as this complaint.' });
        }

        try {
            const decryptedFiledBy = decrypt(complaint.filed_by);
            if (decryptedFiledBy === studentId.toString()) {
                return res.status(403).json({ error: 'You cannot vote on your own complaint.' });
            }
        } catch(e) { }

        try {
            await pool.query(
                "INSERT INTO votes (complaint_id, voter_student_id, vote) VALUES ($1, $2, $3)",
                [complaintId, studentId, vote === true || vote === 'true']
            );
        } catch (error) {
            if (error.code === '23505') {
                return res.status(400).json({ error: 'You have already voted on this complaint.' });
            }
            throw error;
        }

        const thresholdRes = await pool.query(
            `WITH stats AS (
                SELECT 
                    (SELECT COUNT(*) FROM users WHERE branch = $1 AND section = $2 AND role = 'Student') as total_students,
                    (SELECT COUNT(*) FROM votes WHERE complaint_id = $3 AND vote = true) as yes_votes
            )
            SELECT total_students, yes_votes FROM stats`,
            [complaint.branch, complaint.section, complaintId]
        );

        const { total_students, yes_votes } = thresholdRes.rows[0];

        if (total_students > 0) {
            const majority = Math.ceil(total_students / 2);
            if (yes_votes >= majority) {
                await pool.query(
                    "UPDATE complaints SET final_result = 'Verified True', voting_closed_at = NOW() WHERE complaint_id = $1",
                    [complaintId]
                );

                try {
                    const hodRes = await pool.query("SELECT user_id, email, phone FROM users WHERE role = 'HOD' AND branch = $1 LIMIT 1", [complaint.branch]);
                    if (hodRes.rows.length > 0) {
                        const hod = hodRes.rows[0];
                        await dispatchNotification(complaintId, 'HOD', hod.user_id, hod.email, hod.phone, "Priority Alert: Complaint Verified", `A complaint has acquired 50% majority class validation and is marked VERIFIED TRUE. Please take immediate action.\nComplaint ID: ${complaintId}`);
                    }
                } catch (e) { console.error('Silent trigger fail:', e); }
            }
        }

        res.json({ message: 'Vote recorded successfully.' });

    } catch (error) {
        console.error('Cast vote error:', error);
        res.status(500).json({ error: 'Failed to record vote' });
    }
};
