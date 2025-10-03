const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('⚡ Prueba rápida de la aplicación...');

try {
  // 1. Verificar que no tengamos electron-is-dev en el código
  console.log('🔍 Verificando que electron-is-dev fue removido...');
  const mainIndexPath = path.join(__dirname, 'src', 'main', 'index.js');
  const mainIndexContent = fs.readFileSync(mainIndexPath, 'utf8');

  // Buscar específicamente el require de electron-is-dev
  const electronIsDevRequire = /require\(['"]electron-is-dev['"]\)/;
  if (electronIsDevRequire.test(mainIndexContent)) {
    console.error('❌ Todavía se encuentra require(\'electron-is-dev\') en el código');
    console.error('Contenido problemático encontrado en:', mainIndexPath);
    process.exit(1);
  }
  console.log('✅ electron-is-dev removido correctamente del archivo principal');

  // 1.1. Verificar jest.setup.js también
  console.log('🔍 Verificando jest.setup.js...');
  const jestSetupPath = path.join(__dirname, 'jest.setup.js');
  if (fs.existsSync(jestSetupPath)) {
    const jestSetupContent = fs.readFileSync(jestSetupPath, 'utf8');
    if (electronIsDevRequire.test(jestSetupContent)) {
      console.error('❌ Todavía se encuentra require(\'electron-is-dev\') en jest.setup.js');
      process.exit(1);
    }
    console.log('✅ jest.setup.js también está limpio');
  }

  // 2. Verificar que usamos app.isPackaged
  if (mainIndexContent.includes('!app.isPackaged')) {
    console.log('✅ Usando app.isPackaged correctamente');
  } else {
    console.error('❌ No se encuentra app.isPackaged en el código');
    process.exit(1);
  }

  // 3. Hacer build
  console.log('🔨 Haciendo build...');
  execSync('npm run build', { stdio: 'inherit' });

  // 4. Verificar archivos
  console.log('🧪 Verificando archivos...');
  execSync('npm run test-build', { stdio: 'inherit' });

  console.log('✅ ¡Prueba rápida completada exitosamente!');
  console.log('');
  console.log('🚀 Próximos pasos:');
  console.log('   1. Ejecuta "npm start" para probar en desarrollo');
  console.log('   2. Ejecuta "npm run package" para empaquetar');
  console.log('   3. Prueba la aplicación empaquetada');

} catch (error) {
  console.error('❌ Error durante la prueba:', error.message);
  process.exit(1);
}
