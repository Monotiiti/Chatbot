const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');

// Load environment variables from .env file if it exists
try {
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
  }
} catch (error) {
  console.error('Error loading .env file:', error);
}

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'cravneiva.com',
  user: process.env.DB_USER || 'cravneiva_bot',
  password: process.env.DB_PASSWORD || 'Crav2589+Neiva2332};',
  database: process.env.DB_NAME || 'cravneiva_bot',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create a connection pool
const pool = mysql.createPool(dbConfig);

// Test the connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Database connection established successfully');
    connection.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Execute a query with parameters
async function query(sql, params) {
  try {
    // For transaction control statements, use query() instead of execute()
    if (sql.trim().toUpperCase().startsWith('START TRANSACTION') ||
        sql.trim().toUpperCase() === 'COMMIT' ||
        sql.trim().toUpperCase() === 'ROLLBACK') {
      const [results] = await pool.query(sql);
      return results;
    } else {
      // For regular queries, use execute() with parameters
      const [results] = await pool.execute(sql, params || []);
      return results;
    }
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
}

// Close all connections in the pool
async function closePool() {
  try {
    await pool.end();
    console.log('Connection pool closed');
  } catch (error) {
    console.error('Error closing connection pool:', error);
  }
}

module.exports = {
  query,
  testConnection,
  closePool
};
