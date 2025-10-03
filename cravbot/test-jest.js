// Script para probar Jest
console.log('Ejecutando prueba de Jest...');

// Ejecutar Jest programáticamente
const { runCLI } = require('jest');

const options = {
  projects: [__dirname],
  silent: false,
  verbose: true,
  testMatch: ['**/src/__tests__/simple.test.js']
};

runCLI(options, [__dirname])
  .then(({ results }) => {
    console.log('Resultados de Jest:', results);
    if (results.success) {
      console.log('¡Prueba exitosa!');
    } else {
      console.log('Prueba fallida');
    }
  })
  .catch(error => {
    console.error('Error al ejecutar Jest:', error);
  });
