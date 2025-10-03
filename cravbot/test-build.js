const fs = require('fs');
const path = require('path');

console.log('🧪 Verificando estructura de archivos después del build...');

const distDir = path.join(__dirname, 'dist');

// Verificar que el directorio dist existe
if (!fs.existsSync(distDir)) {
  console.error('❌ El directorio dist no existe');
  process.exit(1);
}

console.log('✅ Directorio dist existe');

// Lista de archivos que deben existir
const requiredFiles = [
  'test.html',
  'agendar-cita-view.html',
  'cancelar-cita-view.html',
  'planning-view.html',
  'reagendamiento-view.html',
  'src/renderer/dark-theme.css',
  'src/renderer/modern-theme.css',
  'renderer.js'
];

let allFilesExist = true;

for (const file of requiredFiles) {
  const filePath = path.join(distDir, file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file} existe`);
  } else {
    console.error(`❌ ${file} NO existe`);
    allFilesExist = false;
  }
}

// Verificar directorio assets si existe en el proyecto
const assetsSourceDir = path.join(__dirname, 'assets');
if (fs.existsSync(assetsSourceDir)) {
  const assetsDestDir = path.join(distDir, 'assets');
  if (fs.existsSync(assetsDestDir)) {
    console.log('✅ Directorio assets copiado correctamente');
  } else {
    console.error('❌ Directorio assets NO fue copiado');
    allFilesExist = false;
  }
}

if (allFilesExist) {
  console.log('🎉 ¡Todos los archivos necesarios están presentes!');
  console.log('✅ La aplicación debería empaquetarse correctamente ahora.');
} else {
  console.error('❌ Faltan algunos archivos. Revisa la configuración.');
  process.exit(1);
}
