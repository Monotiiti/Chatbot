// Script para ejecutar pruebas con Jest directamente
const jest = require('jest');

// Configuración de Jest
const config = {
  verbose: true,
  testMatch: ['**/src/__tests__/main/handlers/citasHandler.simple.test.js']
};

// Ejecutar Jest
jest.run(['--config', JSON.stringify(config)]);
