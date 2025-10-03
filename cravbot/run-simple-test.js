// Script para ejecutar una prueba simple
console.log('Ejecutando prueba simple...');

const { execSync } = require('child_process');

try {
  // Ejecutar prueba simple
  console.log('\n=== EJECUTANDO PRUEBA SIMPLE ===\n');
  const output = execSync(
    'npx jest src/__tests__/simple.test.js --no-cache --verbose',
    { encoding: 'utf8' }
  );
  console.log(output);
  
  console.log('\n=== PRUEBA SIMPLE COMPLETADA EXITOSAMENTE ===\n');
} catch (error) {
  console.error('Error al ejecutar la prueba simple:', error.message);
  console.error(error.stdout);
}
