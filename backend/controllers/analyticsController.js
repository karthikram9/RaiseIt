import pool from '../config/db.js';

export const getOverview = async (req, res) => {
    try {
        const query = `
            SELECT 
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE status = 'Resolved') as total_resolved,
                COUNT(*) FILTER (WHERE status = 'Rejected') as total_rejected,
                COUNT(*) FILTER (WHERE escalated = true) as total_escalated,
                COUNT(*) FILTER (WHERE status = 'Under Review') as total_pending
            FROM complaints
        `;
        const result = await pool.query(query);
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch analytics overview.' });
    }
};

export const getMonthly = async (req, res) => {
    try {
        const query = `
            SELECT to_char(date_trunc('month', filed_at), 'Mon YYYY') AS month, COUNT(*) as count
            FROM complaints
            WHERE filed_at >= date_trunc('month', current_date - interval '11 months')
            GROUP BY date_trunc('month', filed_at)
            ORDER BY date_trunc('month', filed_at)
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch monthly analytics.' });
    }
};

export const getByCategory = async (req, res) => {
    try {
        const query = `
            SELECT category, COUNT(*) as count 
            FROM complaints 
            GROUP BY category 
            ORDER BY count DESC
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch analytics by category.' });
    }
};

export const getByHod = async (req, res) => {
    try {
        const query = `
            SELECT 
                u.name,
                COUNT(c.complaint_id) as total_received,
                COUNT(c.complaint_id) FILTER (WHERE c.status = 'Resolved') as total_resolved,
                COUNT(c.complaint_id) FILTER (WHERE c.escalated = true) as total_escalated,
                COALESCE(AVG(EXTRACT(EPOCH FROM (ha.action_at - c.filed_at))/3600), 0) as avg_resolution_hours
            FROM users u
            LEFT JOIN complaints c ON c.branch = u.branch
            LEFT JOIN hod_actions ha ON ha.complaint_id = c.complaint_id AND ha.hod_id = u.user_id AND ha.action_taken = 'Resolved'
            WHERE u.role = 'HOD'
            GROUP BY u.user_id, u.name
        `;
        const result = await pool.query(query);
        
        const formatted = result.rows.map(r => {
            const received = parseInt(r.total_received) || 0;
            const escalated = parseInt(r.total_escalated) || 0;
            return {
                ...r,
                escalation_rate: received > 0 ? ((escalated / received) * 100).toFixed(1) : '0.0'
            };
        });

        res.json(formatted);
    } catch (error) {
        console.error('getByHod error', error);
        res.status(500).json({ error: 'Failed to fetch HOD analytics.' });
    }
};

export const getEscalationRate = async (req, res) => {
    try {
        const query = `
            SELECT 
                branch,
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE escalated = true) as escalated_count
            FROM complaints
            GROUP BY branch
        `;
        const result = await pool.query(query);
        const formatted = result.rows.map(r => {
             const total = parseInt(r.total);
             return {
                 branch: r.branch,
                 rate: total > 0 ? parseFloat(((parseInt(r.escalated_count) / total) * 100).toFixed(1)) : 0
             };
        });
        res.json(formatted);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch escalation rates.' });
    }
};

export const exportCsv = async (req, res) => {
    try {
        const query = `
            SELECT complaint_id, category, branch, status, escalated, filed_at, final_result 
            FROM complaints
        `;
        const result = await pool.query(query);
        
        let csv = 'ID,Category,Branch,Status,Escalated,Filed_At,Verification_Status\n';
        result.rows.forEach(r => {
            csv += `"${r.complaint_id}","${r.category}","${r.branch}","${r.status}",${r.escalated},"${r.filed_at}","${r.final_result || 'Pending'}"\n`;
        });

        res.header('Content-Type', 'text/csv');
        res.attachment('raiseit_export.csv');
        return res.send(csv);
    } catch (error) {
        res.status(500).json({ error: 'Failed to export CSV.' });
    }
};
