const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
  host: 'localhost', // Replace with your cPanel MySQL host
  user: 'root',      // Replace with your MySQL username
  password: '',      // Replace with your MySQL password
  database: 'citas'  // Replace with your database name
};

// Create a connection pool
const pool = mysql.createPool(dbConfig);

// Test database connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Database connection successful');
    connection.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Query helper function
async function query(sql, params) {
  try {
    const [results] = await pool.execute(sql, params);
    return results;
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
}

// Get appointments by day
async function getAppointmentsByDay(day, weekOffset = 0) {
  // In a real implementation, we would calculate the date based on day and weekOffset
  // and query the database accordingly
  
  // For now, return mock data
  return [
    { 
      id: 1, 
      nombres: 'Juan', 
      apellidos: 'Pérez', 
      tipoDocumento: 'CC', 
      documento: '12345678', 
      contacto: '3001234567', 
      asunto: 'Consulta de impuestos', 
      entidad: 'Secretaría de Hacienda' 
    },
    { 
      id: 2, 
      nombres: 'María', 
      apellidos: 'González', 
      tipoDocumento: 'CC', 
      documento: '87654321', 
      contacto: '3109876543', 
      asunto: 'Licencia de construcción', 
      entidad: 'Planeación Municipal' 
    },
    // Add more mock data as needed
  ];
}

module.exports = {
  testConnection,
  query,
  getAppointmentsByDay
};
