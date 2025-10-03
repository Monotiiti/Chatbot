/**
 * Script para crear una plantilla de Excel para exportar citas
 * Ejecutar con: node src/main/create-template.js
 */
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Crear directorio de plantillas si no existe
const templatesDir = path.join(__dirname, 'templates');
if (!fs.existsSync(templatesDir)) {
  fs.mkdirSync(templatesDir, { recursive: true });
  console.log(`✅ Directorio de plantillas creado: ${templatesDir}`);
}

// Ruta de la plantilla
const templatePath = path.join(templatesDir, 'citas_template.xlsx');

// Crear un nuevo libro de Excel
async function createTemplate() {
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sistema de Citas - Alcaldía de Neiva';
    workbook.lastModifiedBy = 'Sistema de Citas';
    workbook.created = new Date();
    workbook.modified = new Date();

    // Crear una hoja de trabajo
    const worksheet = workbook.addWorksheet('Citas');

    // Configurar el estilo de la hoja
    worksheet.properties.defaultRowHeight = 20;
    worksheet.properties.defaultColWidth = 15;

    // Agregar un título
    worksheet.mergeCells('A1:S1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'SISTEMA DE CITAS - ALCALDÍA DE NEIVA';
    titleCell.font = {
      name: 'Arial',
      size: 16,
      bold: true,
      color: { argb: 'FF000000' }
    };
    titleCell.alignment = {
      horizontal: 'center',
      vertical: 'middle'
    };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFCCCCCC' }
    };
    worksheet.getRow(1).height = 30;

    // Agregar subtítulo con fecha
    worksheet.mergeCells('A2:S2');
    const subtitleCell = worksheet.getCell('A2');
    subtitleCell.value = 'REPORTE DE CITAS';
    subtitleCell.font = {
      name: 'Arial',
      size: 14,
      bold: true,
      color: { argb: 'FF000000' }
    };
    subtitleCell.alignment = {
      horizontal: 'center',
      vertical: 'middle'
    };
    subtitleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFDDDDDD' }
    };
    worksheet.getRow(2).height = 25;

    // Agregar instrucciones
    worksheet.mergeCells('A3:S3');
    const instructionsCell = worksheet.getCell('A3');
    instructionsCell.value = 'Complete los campos adicionales manualmente (Edad, Dirección, etc.)';
    instructionsCell.font = {
      name: 'Arial',
      size: 12,
      italic: true,
      color: { argb: 'FF0000FF' }
    };
    instructionsCell.alignment = {
      horizontal: 'center',
      vertical: 'middle'
    };
    worksheet.getRow(3).height = 20;

    // Definir encabezados de columna
    const headers = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Fecha', key: 'fecha', width: 15 },
      { header: 'Hora', key: 'hora_inicio', width: 10 },
      { header: 'Nombres', key: 'nombres', width: 20 },
      { header: 'Apellidos', key: 'apellidos', width: 20 },
      { header: 'Tipo Doc.', key: 'tipo_documento', width: 15 },
      { header: 'Número Doc.', key: 'numero_documento', width: 20 },
      { header: 'Contacto', key: 'contacto', width: 15 },
      { header: 'Entidad', key: 'entidad_nombre', width: 20 },
      { header: 'Tipo Consulta', key: 'tipo_consulta_nombre', width: 20 },
      { header: 'Estado', key: 'estado_nombre', width: 15 },
      { header: 'Funcionario', key: 'funcionario', width: 20 },
      { header: 'Edad', key: 'edad', width: 10 },
      { header: 'Dirección', key: 'direccion', width: 25 },
      { header: 'Barrio', key: 'barrio', width: 15 },
      { header: 'Municipio', key: 'municipio', width: 15 },
      { header: 'Comuna', key: 'comuna', width: 15 },
      { header: 'Firma', key: 'firma', width: 15 },
      { header: 'Observaciones', key: 'observaciones', width: 30 }
    ];

    // Agregar encabezados
    worksheet.columns = headers;

    // Estilizar la fila de encabezados
    const headerRow = worksheet.getRow(4);
    headerRow.height = 25;
    headerRow.font = {
      name: 'Arial',
      size: 12,
      bold: true,
      color: { argb: 'FFFFFFFF' }
    };
    headerRow.alignment = {
      horizontal: 'center',
      vertical: 'middle'
    };
    
    // Aplicar estilo a cada celda de encabezado
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
      };
    });

    // Guardar el archivo
    await workbook.xlsx.writeFile(templatePath);
    console.log(`✅ Plantilla creada exitosamente: ${templatePath}`);
  } catch (error) {
    console.error('❌ Error al crear la plantilla:', error);
  }
}

// Ejecutar la función
createTemplate();
