# Initialize Backend
mkdir backend
cd backend
npm init -y
npm install express dotenv cors pg jsonwebtoken bcrypt cloudinary multer nodemailer twilio node-cron
cd ..

# Initialize Frontend
npx -y create-vite@latest frontend --template react
cd frontend
npm install
npm install -D tailwindcss postcss autoprefixer
npx -y tailwindcss init -p
npm install react-router-dom axios lucide-react
cd ..
