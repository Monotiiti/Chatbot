// Script para ejecutar pruebas simples
console.log('Ejecutando pruebas simples...');

const { execSync } = require('child_process');

try {
  // Limpiar la caché de Jest
  console.log('\n=== LIMPIANDO CACHÉ DE JEST ===\n');
  execSync('npx jest --clearCache', { encoding: 'utf8' });
  
  // Ejecutar prueba simple
  console.log('\n=== EJECUTANDO PRUEBA SIMPLE ===\n');
  const outputSimple = execSync(
    'npx jest src/__tests__/simple.test.js --no-cache --verbose',
    { encoding: 'utf8' }
  );
  console.log(outputSimple);
  
  // Ejecutar prueba de base de datos
  console.log('\n=== EJECUTANDO PRUEBA DE BASE DE DATOS ===\n');
  const outputDB = execSync(
    'npx jest src/__tests__/main/db/mysql.test.js --no-cache --verbose',
    { encoding: 'utf8' }
  );
  console.log(outputDB);
  
  console.log('\n=== TODAS LAS PRUEBAS COMPLETADAS EXITOSAMENTE ===\n');
  console.log('Para ejecutar pruebas más complejas, sigue las instrucciones en PRUEBAS.md');
} catch (error) {
  console.error('Error al ejecutar las pruebas:', error.message);
  if (error.stdout) {
    console.error(error.stdout);
  }
}
