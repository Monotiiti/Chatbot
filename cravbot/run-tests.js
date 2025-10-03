// Script para ejecutar pruebas y generar informe de cobertura
console.log('Ejecutando pruebas...');

const { execSync } = require('child_process');

try {
  // Ejecutar pruebas unitarias
  console.log('\n=== EJECUTANDO PRUEBAS UNITARIAS ===\n');
  const outputUnitarias = execSync(
    'npx jest src/__tests__/main/db/mysql.test.js src/__tests__/main/handlers/citasHandler.test.js src/__tests__/main/handlers/auxiliaresHandler.test.js src/__tests__/main/handlers/horariosHandler.test.js src/__tests__/main/handlers/exportHandler.test.js src/__tests__/main/handlers/usuariosHandler.test.js src/__tests__/main/index.test.js --no-cache --verbose',
    { encoding: 'utf8' }
  );
  console.log(outputUnitarias);

  // Ejecutar pruebas de integración
  console.log('\n=== EJECUTANDO PRUEBAS DE INTEGRACIÓN ===\n');
  const outputIntegracion = execSync(
    'npx jest src/__tests__/integration/citasIntegration.test.js --no-cache --verbose',
    { encoding: 'utf8' }
  );
  console.log(outputIntegracion);

  // Ejecutar pruebas de extremo a extremo
  console.log('\n=== EJECUTANDO PRUEBAS DE EXTREMO A EXTREMO ===\n');
  const outputE2E = execSync(
    'npx jest src/__tests__/e2e/citasE2E.test.js --no-cache --verbose',
    { encoding: 'utf8' }
  );
  console.log(outputE2E);

  console.log('\n=== TODAS LAS PRUEBAS COMPLETADAS EXITOSAMENTE ===\n');
} catch (error) {
  console.error('Error al ejecutar las pruebas:', error.message);
  console.error(error.stdout);
}
