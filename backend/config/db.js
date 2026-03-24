import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

const pool = new pg.Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: isProduction ? { rejectUnauthorized: false } : false,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      }
    : {
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        database: process.env.DB_NAME || 'raiseit',
        password: process.env.DB_PASSWORD || 'password',
        port: parseInt(process.env.DB_PORT) || 5432,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      }
);

pool.on('connect', () => console.log('✅ PostgreSQL connected'));
pool.on('error', (err) => {
  console.error('❌ Unexpected DB error:', err.message);
  process.exit(-1);
});

// Test connection on startup
pool.query('SELECT NOW()').then(() =>
  console.log('✅ Database connection verified')
).catch(err => {
  console.error('❌ DB connection failed:', err.message);
  process.exit(1);
});

export default pool;
