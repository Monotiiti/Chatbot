const fs = require('fs');
const path = require('path');

// Función para crear directorios si no existen
function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✅ Directorio creado: ${dirPath}`);
  }
}

// Función para copiar archivos
function copyFile(source, destination) {
  try {
    // Asegurar que el directorio de destino existe
    const destDir = path.dirname(destination);
    ensureDirectoryExists(destDir);
    
    // Copiar el archivo
    fs.copyFileSync(source, destination);
    console.log(`✅ Copiado: ${source} -> ${destination}`);
  } catch (error) {
    console.error(`❌ Error copiando ${source}:`, error.message);
  }
}

// Función para copiar directorios recursivamente
function copyDirectory(source, destination) {
  try {
    ensureDirectoryExists(destination);
    
    const items = fs.readdirSync(source);
    
    for (const item of items) {
      const sourcePath = path.join(source, item);
      const destPath = path.join(destination, item);
      
      const stat = fs.statSync(sourcePath);
      
      if (stat.isDirectory()) {
        copyDirectory(sourcePath, destPath);
      } else {
        copyFile(sourcePath, destPath);
      }
    }
  } catch (error) {
    console.error(`❌ Error copiando directorio ${source}:`, error.message);
  }
}

console.log('🚀 Iniciando copia de archivos estáticos...');

// Crear directorio dist si no existe
const distDir = path.join(__dirname, 'dist');
ensureDirectoryExists(distDir);

// Lista de archivos HTML a copiar
const htmlFiles = [
  'test.html',
  'agendar-cita-view.html',
  'cancelar-cita-view.html',
  'planning-view.html',
  'reagendamiento-view.html'
];

// Copiar archivos HTML
console.log('📄 Copiando archivos HTML...');
for (const htmlFile of htmlFiles) {
  const sourcePath = path.join(__dirname, htmlFile);
  const destPath = path.join(distDir, htmlFile);
  
  if (fs.existsSync(sourcePath)) {
    copyFile(sourcePath, destPath);
  } else {
    console.warn(`⚠️ Archivo no encontrado: ${sourcePath}`);
  }
}

// Copiar directorio src/renderer (CSS y otros assets)
console.log('🎨 Copiando archivos CSS y assets...');
const rendererSourceDir = path.join(__dirname, 'src', 'renderer');
const rendererDestDir = path.join(distDir, 'src', 'renderer');

if (fs.existsSync(rendererSourceDir)) {
  copyDirectory(rendererSourceDir, rendererDestDir);
} else {
  console.warn(`⚠️ Directorio no encontrado: ${rendererSourceDir}`);
}

// Copiar directorio assets si existe
console.log('🖼️ Copiando directorio assets...');
const assetsSourceDir = path.join(__dirname, 'assets');
const assetsDestDir = path.join(distDir, 'assets');

if (fs.existsSync(assetsSourceDir)) {
  copyDirectory(assetsSourceDir, assetsDestDir);
} else {
  console.warn(`⚠️ Directorio assets no encontrado: ${assetsSourceDir}`);
}

console.log('✅ Copia de archivos estáticos completada!');
