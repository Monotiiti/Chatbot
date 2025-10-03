const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise');
const path = require('path');

// Database configuration
const dbConfig = {
  host: 'localhost', // Replace with your cPanel MySQL host
  user: 'root',      // Replace with your MySQL username
  password: '',      // Replace with your MySQL password
  database: 'citas'  // Replace with your database name
};

// Create a pool of connections
let pool;

async function initializeDatabase() {
  try {
    pool = mysql.createPool(dbConfig);
    console.log('Database connection pool initialized');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}

// Start the Express server
function startBackendServer() {
  const app = express();
  const PORT = 3001;

  // Middleware
  app.use(cors());
  app.use(bodyParser.json());
  app.use(bodyParser.urlencoded({ extended: true }));

  // Initialize database connection
  initializeDatabase();

  // API Routes

  // Get appointments by day
  app.get('/api/appointments/:day', async (req, res) => {
    try {
      const { day } = req.params;
      const { weekOffset = 0 } = req.query;

      // Calculate the date based on day and weekOffset
      const dayMap = {
        'lunes': 1, 'martes': 2, 'miercoles': 3,
        'jueves': 4, 'viernes': 5, 'sabado': 6, 'domingo': 0
      };

      const dayNumber = dayMap[day.toLowerCase()];

      if (dayNumber === undefined) {
        return res.status(400).json({ error: 'Invalid day parameter' });
      }

      // In a real implementation, we would calculate the date and query the database
      // For now, return mock data
      const mockData = [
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

      res.json(mockData);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create a new appointment
  app.post('/api/appointments', async (req, res) => {
    try {
      const appointmentData = req.body;

      // In a real implementation, we would insert the appointment into the database
      // For now, just return success with the data
      res.json({
        success: true,
        appointment: {
          id: Date.now(), // Generate an ID
          ...appointmentData
        }
      });
    } catch (error) {
      console.error('Error creating appointment:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get victim by document number
  app.get('/api/victims/:document', async (req, res) => {
    try {
      const { document } = req.params;

      // In a real implementation, we would query the database
      // For now, return mock data
      const mockData = {
        id: 1,
        nombres: 'Juan',
        apellidos: 'Pérez',
        tipoDocumento: 'CC',
        documento: document,
        contacto: '3001234567',
        direccion: 'Calle 123 #45-67',
        ciudad: 'Neiva',
        observaciones: 'Víctima de violencia intrafamiliar'
      };

      res.json(mockData);
    } catch (error) {
      console.error('Error fetching victim:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update victim information
  app.put('/api/victims/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const victimData = req.body;

      // In a real implementation, we would update the victim in the database
      // For now, just return success with the data
      res.json({
        success: true,
        victim: {
          id,
          ...victimData
        }
      });
    } catch (error) {
      console.error('Error updating victim:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Export data
  app.post('/api/export', (req, res) => {
    try {
      const { data } = req.body;

      // In a real implementation, we would generate an Excel or PDF file
      // For now, just return success
      res.json({ success: true });
    } catch (error) {
      console.error('Error exporting data:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Start the server
  app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
  });

  return app;
}

module.exports = { startBackendServer };
