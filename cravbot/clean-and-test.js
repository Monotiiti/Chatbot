const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧹 Limpiando y probando la aplicación...');

try {
  // 1. Limpiar node_modules y reinstalar
  console.log('📦 Reinstalando dependencias...');
  if (fs.existsSync('node_modules')) {
    console.log('🗑️ Eliminando node_modules...');
    execSync('rmdir /s /q node_modules', { stdio: 'inherit', shell: true });
  }
  
  if (fs.existsSync('package-lock.json')) {
    console.log('🗑️ Eliminando package-lock.json...');
    fs.unlinkSync('package-lock.json');
  }
  
  console.log('📥 Instalando dependencias...');
  execSync('npm install', { stdio: 'inherit' });
  
  // 2. Hacer build
  console.log('🔨 Haciendo build...');
  execSync('npm run build', { stdio: 'inherit' });
  
  // 3. Verificar archivos
  console.log('🧪 Verificando archivos...');
  execSync('npm run test-build', { stdio: 'inherit' });
  
  // 4. Probar que la aplicación inicia
  console.log('🚀 Probando inicio de aplicación...');
  console.log('ℹ️ Ejecuta "npm start" para probar la aplicación en desarrollo');
  console.log('ℹ️ Ejecuta "npm run package" para empaquetar la aplicación');
  
  console.log('✅ ¡Limpieza y verificación completadas exitosamente!');
  
} catch (error) {
  console.error('❌ Error durante la limpieza y prueba:', error.message);
  process.exit(1);
}
