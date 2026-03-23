import cron from 'node-cron';
import pool from '../config/db.js';

cron.schedule('*/15 * * * *', async () => {
    try {
        console.log('[Cron] Running Voting Window Expiration Check...');

        const query = `
            SELECT complaint_id 
            FROM complaints 
            WHERE is_anonymous = true 
              AND final_result IS NULL 
              AND voting_closed_at <= NOW()
        `;
        const result = await pool.query(query);
        
        if (result.rows.length === 0) {
             return;
        }

        console.log(`[Cron] Found ${result.rows.length} expired voting sessions.`);

        for (let row of result.rows) {
            const complaintId = row.complaint_id;
            await pool.query(
                "UPDATE complaints SET final_result = 'Low Credibility' WHERE complaint_id = $1",
                [complaintId]
            );
            console.log(`[Cron] Complaint ${complaintId} marked as Low Credibility.`);
        }

    } catch (error) {
        console.error('[Cron] Voting check error:', error);
    }
});

console.log('Voting Cron Job Initialized.');
