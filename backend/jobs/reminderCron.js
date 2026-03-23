import cron from 'node-cron';
import pool from '../config/db.js';
import { dispatchNotification } from '../services/notificationService.js';

// Runs every 15 minutes checking 60-hour warnings
cron.schedule('*/15 * * * *', async () => {
    try {
        console.log('[Cron] Running 60-Hour Reminder Check...');

        const query = `
            SELECT 
                c.complaint_id, c.category, c.branch, c.section, c.filed_at,
                (SELECT email FROM users WHERE role = 'HOD' AND branch = c.branch LIMIT 1) as hod_email,
                (SELECT phone FROM users WHERE role = 'HOD' AND branch = c.branch LIMIT 1) as hod_phone,
                (SELECT user_id FROM users WHERE role = 'HOD' AND branch = c.branch LIMIT 1) as hod_id
            FROM complaints c
            WHERE c.status = 'Under Review' 
              AND c.escalated = false
              AND c.category != 'Ragging/Harassment' -- Ragging escalates at 24h, skipping 60h warning natively
        `;
        const result = await pool.query(query);

        for (let row of result.rows) {
            const timeElapsedMs = new Date() - new Date(row.filed_at);
            const hoursElapsed = timeElapsedMs / (1000 * 60 * 60);

            if (hoursElapsed >= 60 && hoursElapsed < 72) {
                const notifCheck = await pool.query(
                    "SELECT 1 FROM notifications WHERE complaint_id = $1 AND message_template LIKE '%60-Hour Warning%'",
                    [row.complaint_id]
                );
                
                if (notifCheck.rows.length === 0) {
                    console.log(`[Cron] Firing 60h warning for complaint ${row.complaint_id}...`);
                    
                    const msg = `Complaint ID: ${row.complaint_id}\nCategory: ${row.category}\n\nThis incident has been unresolved for >60 hours. You have less than 12 hours remaining before automatic escalation to the Principal.`;
                    
                    await dispatchNotification(row.complaint_id, 'HOD', row.hod_id, row.hod_email, row.hod_phone, "⚠️ 60-Hour Warning: Approaching Escalation", msg);
                }
            }
        }
    } catch (error) {
        console.error('[Cron] Reminder check error:', error);
    }
});

console.log('Reminder 60h Cron Initialized.');
