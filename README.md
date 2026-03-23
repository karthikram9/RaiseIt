# RaiseIt - College Complaint Management System

RaiseIt is a comprehensive full-stack web application designed for structural, anonymous, and peer-validated complaint handling strictly inside a university ecosystem. It leverages cutting-edge Node Cron automated escalation engines, multi-tier Dashboards, and AES-256 ID payload encryption to guarantee absolute anonymity to students unless breached strictly by Root Administration using verified audit algorithms.

## 🚀 Tech Stack
* **Frontend:** React.js (Vite), Tailwind CSS, Recharts, Lucide-React
* **Backend:** Node.js, Express.js
* **Database:** PostgreSQL (`pg`), stored on direct cloud/locals.
* **Storage:** Cloudinary (Dynamic Multi-File proof mapping)
* **Automation:** Node-Cron (`node-cron` for 24h/60h/72h SLA tracking limits).
* **Integrations:** Nodemailer (SMTP), Twilio (WhatsApp logic).

## 📁 Folder Structure
```text
RaiseIt/
├── backend/
│   ├── config/ (db.js)
│   ├── controllers/ (auth, complaint, hod, principal, admin, analytics, vote)
│   ├── jobs/ (escalationCron, reminderCron, votingCron)
│   ├── middleware/ (authMiddleware.js)
│   ├── models/ (database.sql)
│   ├── routes/ (Express routers)
│   ├── services/ (notificationService using Twilio+SMTP)
│   ├── utils/ (encryption.js AES-256)
│   ├── server.js (Express mount)
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── context/ (AuthContext.jsx)
│   │   ├── pages/
│   │   │   ├── Dashboards/ (Student, HOD, Principal, Admin, Analytics)
│   │   │   ├── Login, Register, FileComplaint, TrackComplaint
│   │   ├── App.jsx (React Router Privates)
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── .env.example
└── .gitignore
```

## ⚙️ Step-by-Step Setup Instructions

### 1. Database Configuration
Ensure PostgreSQL is installed locally.
1. Create a database named `raiseit`.
2. Connect to the database and manually execute all the raw SQL inside `backend/models/database.sql` to generate `users`, `complaints`, `votes`, `hod_actions`, `principal_actions`, `escalations`, and `notifications`.

### 2. Backend Initialization
1. Navigate directly to `cd backend`.
2. Execute `npm install`.
3. Create a raw `.env` file copying directly from `.env.example`.
4. Ensure `ENCRYPTION_KEY` is precisely 32 characters long.
5. Provide your Cloudinary credentials for image uploading.
6. Run the server using `npm run dev`. It launches reliably on `http://localhost:5000`.

### 3. Frontend Initialization
1. In a new split terminal, navigate directly to `cd frontend`.
2. Execute `npm install`.
3. Create `.env` mirroring `.env.example` mapping exactly to `VITE_API_URL=http://localhost:5000/api`.
4. Start Vite natively via `npm run dev`. Navigate optimally to `http://localhost:5173`.

### 🔐 Test Credentials Sandbox
You must dynamically initialize the Root Admin role to provision the initial hierarchy properly. Execute this SQL payload manually in your `users` table because Admins do NOT self-register:
```sql
INSERT INTO users (name, role, branch, email, password_hash) 
VALUES ('Super Admin', 'Admin', 'SYSTEM', 'admin@raiseit.edu', '$2b$10$YourHashedPasswordHere');
```
*Note: Use a bcrypt generator to create the hash for `password123`.*

1. **Student**: Register easily via the live Frontend UI `http://localhost:5173/register`.
2. **HOD**: Log in as `Admin`, navigate to the Admin Dashboard mappings, and securely "Provision User" designating `HOD` with a fixed Branch.
3. **Principal**: Log in as `Admin`, Provision User designating `Principal`.
4. **Anonymous Tracking**: Log absolutely Out. Navigate immediately into `http://localhost:5173/student/track`.

Enjoy governing with zero anonymity leaks!
