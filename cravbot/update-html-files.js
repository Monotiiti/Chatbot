/**
 * Script para actualizar todos los archivos HTML con el indicador de carga mejorado
 */

const fs = require('fs');
const path = require('path');

// Lista de archivos HTML a actualizar
const htmlFiles = [
  'test.html',
  'planning-view.html',
  'agendar-cita-view.html',
  'reagendamiento-view.html',
  'cancelar-cita-view.html'
];

// Verificar si los archivos existen
console.log('Verificando archivos HTML...');
htmlFiles.forEach(file => {
  const exists = fs.existsSync(file);
  console.log(`- ${file}: ${exists ? 'Existe' : 'No existe'}`);
});

// Función para actualizar un archivo HTML
function updateHtmlFile(filePath) {
  console.log(`Actualizando archivo: ${filePath}`);

  try {
    // Verificar si el archivo existe
    if (!fs.existsSync(filePath)) {
      console.log(`El archivo ${filePath} no existe. Omitiendo.`);
      return false;
    }

    // Leer el contenido del archivo
    let content = fs.readFileSync(filePath, 'utf8');

    // Verificar si ya tiene el div del indicador de carga
    const hasLoadingIndicator = content.includes('<div class="loading-indicator"></div>');

    // Verificar si ya tiene el script del indicador de carga
    const hasLoadingScript = content.includes('<script src="src/renderer/loading-indicator.js"></script>');

    // Realizar modificaciones
    let modified = false;

    // 1. Agregar el div del indicador de carga si no existe
    if (!hasLoadingIndicator) {
      // Buscar la etiqueta <body>
      const bodyTagIndex = content.indexOf('<body>');

      if (bodyTagIndex !== -1) {
        // Insertar el div después de la etiqueta <body>
        const newContent = content.slice(0, bodyTagIndex + 6) +
                          '\n  <div id="loading-indicator" class="loading-indicator"></div>' +
                          content.slice(bodyTagIndex + 6);

        content = newContent;
        modified = true;
        console.log(`- Agregado div del indicador de carga a ${filePath}`);
      }
    }

    // 2. Agregar el script del indicador de carga si no existe
    if (!hasLoadingScript) {
      // Buscar la etiqueta </body>
      const bodyEndTagIndex = content.lastIndexOf('</body>');

      if (bodyEndTagIndex !== -1) {
        // Insertar el script antes de la etiqueta </body>
        const newContent = content.slice(0, bodyEndTagIndex) +
                          '\n  <!-- Loading Indicator Script -->\n  <script src="src/renderer/loading-indicator.js"></script>\n  ' +
                          content.slice(bodyEndTagIndex);

        content = newContent;
        modified = true;
        console.log(`- Agregado script del indicador de carga a ${filePath}`);
      }
    }

    // Guardar el archivo si se realizaron modificaciones
    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ Archivo ${filePath} actualizado correctamente.`);
      return true;
    } else {
      console.log(`ℹ️ No se requirieron cambios en ${filePath}.`);
      return false;
    }

  } catch (error) {
    console.error(`❌ Error al actualizar ${filePath}:`, error);
    return false;
  }
}

// Actualizar todos los archivos HTML
console.log('Iniciando actualización de archivos HTML...');

let updatedCount = 0;
let errorCount = 0;

htmlFiles.forEach(htmlFile => {
  const filePath = path.join(__dirname, htmlFile);
  const success = updateHtmlFile(filePath);

  if (success) {
    updatedCount++;
  } else if (fs.existsSync(filePath)) {
    errorCount++;
  }
});

console.log('\nResumen de la actualización:');
console.log(`- Total de archivos: ${htmlFiles.length}`);
console.log(`- Archivos actualizados: ${updatedCount}`);
console.log(`- Archivos con errores: ${errorCount}`);
console.log(`- Archivos no encontrados: ${htmlFiles.length - updatedCount - errorCount}`);

console.log('\nProceso completado.');
