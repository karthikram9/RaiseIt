import nodemailer from 'nodemailer';
import twilio from 'twilio';
import dotenv from 'dotenv';
import pool from '../config/db.js';

dotenv.config();

export const sendEmail = async (to, subject, htmlContent, metadata = {}) => {
    let success = true;
    try {
        if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
            console.log(`[MOCK EMAIL] To: ${to} | Subject: ${subject}`);
        } else {
            let transporter = nodemailer.createTransport({
                host: process.env.SMTP_HOST || 'smtp.gmail.com',
                port: process.env.SMTP_PORT || 587,
                secure: false,
                auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
            });
            await transporter.sendMail({
                from: '"RaiseIt Alerts" <no-reply@raiseit.edu>',
                to: to, subject: subject, html: htmlContent,
            });
            console.log(`Email successfully sent to ${to}`);
        }
    } catch (error) {
        console.error(`Error sending email to ${to}:`, error);
        success = false;
    }

    if (metadata.complaintId) {
        await logNotification(metadata.complaintId, metadata.role, metadata.userId, 'EMAIL', subject, success ? 'SENT' : 'FAILED');
    }
    return success;
};

export const sendWhatsApp = async (to, message, metadata = {}) => {
    let success = true;
    try {
        if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
            console.log(`[MOCK WHATSAPP] To: ${to} | Message: ${message}`);
        } else {
            const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
            await client.messages.create({
                body: message,
                from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER || '+14155238886'}`,
                to: `whatsapp:${to}`
            });
            console.log(`WhatsApp successfully sent to ${to}`);
        }
    } catch (error) {
        console.error(`Error sending WhatsApp to ${to}:`, error);
        success = false;
    }

    if (metadata.complaintId) {
        await logNotification(metadata.complaintId, metadata.role, metadata.userId, 'WHATSAPP', message, success ? 'SENT' : 'FAILED');
    }
    return success;
};

const logNotification = async (complaintId, role, userId, channel, template, status) => {
    try {
        await pool.query(
            "INSERT INTO notifications (complaint_id, recipient_role, recipient_id, channel, message_template, delivery_status) VALUES ($1, $2, $3, $4, $5, $6)",
            [complaintId, role, userId || null, channel, template.substring(0, 500), status]
        );
    } catch (err) {
        console.error('Failed to log notification to DB:', err);
    }
};

export const dispatchNotification = async (complaintId, role, userId, email, phone, subject, content) => {
    if (email) await sendEmail(email, subject, `<pre>${content}</pre>`, { complaintId, role, userId });
    if (phone) await sendWhatsApp(phone, `*${subject}*\n\n${content}`, { complaintId, role, userId });
};
