import cron from 'node-cron';
import pool from '../config/db.js';
import { sendEmail, sendWhatsApp } from '../services/notificationService.js';

// Runs every 15 minutes
cron.schedule('*/15 * * * *', async () => {
    try {
        console.log('[Cron] Running Escalation Engine Check...');

        const query = `
            SELECT 
                c.complaint_id, c.category, c.branch, c.section, c.description, c.filed_at,
                (SELECT email FROM users WHERE role = 'Principal' LIMIT 1) as principal_email,
                (SELECT phone FROM users WHERE role = 'Principal' LIMIT 1) as principal_phone
            FROM complaints c
            WHERE c.status = 'Under Review' 
              AND c.escalated = false
        `;
        const result = await pool.query(query);
        
        if (result.rows.length === 0) {
             return;
        }

        for (let row of result.rows) {
            const timeElapsedMs = new Date() - new Date(row.filed_at);
            const hoursElapsed = timeElapsedMs / (1000 * 60 * 60);
            
            // Ragging is high severity: 24h limit, others 72h limit
            const timeLimit = row.category === 'Ragging/Harassment' ? 24 : 72;

            if (hoursElapsed > timeLimit) {
                console.log(`[Cron] Escalating complaint ${row.complaint_id}...`);
                
                // Fetch ALL HODs for the branch
                const hodsResult = await pool.query(
                    "SELECT * FROM users WHERE role = 'HOD' AND branch = $1",
                    [row.branch]
                );
                const hods = hodsResult.rows;
                const hodNames = hods.map(h => h.name).join(', ') || 'Unknown';

                await pool.query('BEGIN');

                await pool.query(
                    "UPDATE complaints SET escalated = true WHERE complaint_id = $1",
                    [row.complaint_id]
                );

                await pool.query(
                    "INSERT INTO escalations (complaint_id) VALUES ($1)",
                    [row.complaint_id]
                );

                await pool.query('COMMIT');

                const complaintContextText = `Complaint ID: ${row.complaint_id}\nCategory: ${row.category}\nBranch: ${row.branch}\nSection: ${row.section}\nTime Elapsed: ${hoursElapsed.toFixed(1)} hours`;
                
                if (row.principal_email) {
                    await sendEmail(row.principal_email, "🚨 URGENT: Complaint Escalated to Principal", `<h3>High Priority Escalation</h3><p>HOD(s) ${hodNames} failed to act within the SLA limit.</p><pre>${complaintContextText}</pre>`);
                }
                if (row.principal_phone) {
                    await sendWhatsApp(row.principal_phone, `🚨 ESCALATION ALERT 🚨\nA complaint in ${row.branch} has exceeded the ${timeLimit}h resolution limit. Please check the Principal Dashboard.\n\n${complaintContextText}`);
                }

                for (const hod of hods) {
                    if (hod.email) {
                        await sendEmail(hod.email, "⚠️ WARNING: Complaint Auto-Escalated", `<p>A complaint in your queue was unresolved for over ${timeLimit} hours and has been permanently escalated to the Principal.</p><pre>${complaintContextText}</pre>`);
                    }
                    if (hod.phone) {
                        await sendWhatsApp(hod.phone, `⚠️ WARNING ⚠️\nComplaint ${row.complaint_id} was unresolved for >${timeLimit}h and is now escalated to the Principal. It has been removed from your active queue.`);
                    }
                }
            }
        }

    } catch (error) {
        console.error('[Cron] Escalation check error:', error);
    }
});

console.log('Escalation Cron Engine Initialized.');
