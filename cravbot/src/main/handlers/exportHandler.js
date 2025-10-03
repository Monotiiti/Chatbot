const { ipcMain, dialog, app } = require('electron');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const { query } = require('../db/mysql');

// Path to the templates directory
const TEMPLATES_DIR = path.join(__dirname, '..', 'templates');

// Path to the Excel directory with the official template
const EXCEL_DIR = app.isPackaged
  ? path.join(process.resourcesPath, 'excel')
  : path.join(process.cwd(), 'excel');

/**
 * Handler for export-data
 * Exports data to Excel file
 */
async function exportData(event, data) {
  console.log('📤 Handler exportData called with:', data);

  try {
    // Determine what to export based on the type
    const type = data?.type || 'citas';

    // Check if we should use the official template for citas
    if (type === 'citas') {
      // Check if we have the official template file
      const officialTemplatePath = path.join(EXCEL_DIR, 'FOR-GPDH-18 REGISTRO EN DIGITAL DE ATENCION Y ORIENTACION A USUARIOS.xlsx');
      const useOfficialTemplate = fs.existsSync(officialTemplatePath);

      if (useOfficialTemplate) {
        console.log('📄 Using official Excel template for citas');
        return await exportCitasToOfficialTemplate(null, data, officialTemplatePath);
      }
    }

    // If not using official template, proceed with standard export
    // Create a new Excel workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sistema de Citas - Alcaldía de Neiva';
    workbook.lastModifiedBy = 'Sistema de Citas';
    workbook.created = new Date();
    workbook.modified = new Date();

    if (type === 'citas') {
      await exportCitas(workbook, data);
    } else if (type === 'empleados') {
      await exportEmpleados(workbook, data);
    } else if (type === 'usuarios') {
      await exportUsuarios(workbook, data);
    } else {
      // Default to citas if type is not recognized
      await exportCitas(workbook, data);
    }

    // Show save dialog to get file path
    const { filePath, canceled } = await dialog.showSaveDialog({
      title: 'Guardar archivo Excel',
      defaultPath: path.join(process.env.USERPROFILE || process.env.HOME, 'Downloads', `${type}_${new Date().toISOString().split('T')[0]}.xlsx`),
      filters: [
        { name: 'Excel Files', extensions: ['xlsx'] }
      ]
    });

    if (canceled || !filePath) {
      console.log('❌ Export cancelled by user');
      return { success: false, error: 'Exportación cancelada por el usuario' };
    }

    // Save the workbook
    await workbook.xlsx.writeFile(filePath);
    console.log(`✅ File saved to: ${filePath}`);

    // Get the date from filters if available
    let dateInfo = '';
    if (data?.filters?.date) {
      dateInfo = `para la fecha ${data.filters.date}`;
    } else if (data?.filters?.day) {
      dateInfo = `para el día ${data.filters.day.toUpperCase()}`;
    }

    return {
      success: true,
      filePath,
      message: `El archivo Excel con las citas ${dateInfo} ha sido generado exitosamente.\n\nEl archivo incluye campos adicionales para completar manualmente.\n\nLas citas están coloreadas según su estado:\n- Verde: Citas Activas\n- Azul: Citas Reagendadas\n- Rojo: Citas Canceladas`
    };
  } catch (error) {
    console.error('❌ Error exporting data:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Export citas to Excel using a template
 */
async function exportCitas(workbook, data) {
  console.log('📊 Exporting citas to Excel');

  // Check if we have the official template file
  const officialTemplatePath = path.join(EXCEL_DIR, 'FOR-GPDH-18 REGISTRO EN DIGITAL DE ATENCION Y ORIENTACION A USUARIOS.xlsx');
  const useOfficialTemplate = fs.existsSync(officialTemplatePath);

  // Fallback to our generated template if official template is not found
  const templatePath = path.join(TEMPLATES_DIR, 'citas_template.xlsx');
  const useTemplate = !useOfficialTemplate && fs.existsSync(templatePath);

  console.log('📄 Official template exists:', useOfficialTemplate);
  console.log('📄 Fallback template exists:', useTemplate);

  // Variables for template handling
  let templateSheet;
  let dataStartRow = 3; // Default for non-template

  if (useOfficialTemplate) {
    console.log('📄 Using official Excel template from:', officialTemplatePath);
    return { useOfficialTemplate: true };
  }
  else if (useTemplate) {
    console.log('📄 Using Excel template from:', templatePath);
    // Load the template workbook
    const templateWorkbook = new ExcelJS.Workbook();
    await templateWorkbook.xlsx.readFile(templatePath);

    // Copy the first worksheet from the template
    templateSheet = templateWorkbook.getWorksheet(1);
    const worksheet = workbook.addWorksheet('Citas', {
      properties: templateSheet.properties,
      views: templateSheet.views,
      headerFooter: templateSheet.headerFooter
    });

    // Copy columns from template
    worksheet.columns = templateSheet.columns;

    // Copy rows from template (headers, formatting, etc.)
    templateSheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
      const newRow = worksheet.getRow(rowNumber);
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const newCell = newRow.getCell(colNumber);
        newCell.value = cell.value;
        newCell.style = cell.style;
        newCell.font = cell.font;
        newCell.alignment = cell.alignment;
        newCell.border = cell.border;
        newCell.fill = cell.fill;
      });
      newRow.commit();
    });

    dataStartRow = templateSheet.rowCount + 1;
    console.log(`📊 Template has ${templateSheet.rowCount} rows, data will start at row ${dataStartRow}`);
  } else {
    console.log('⚠️ Template file not found, creating a new worksheet');
    // Create a new worksheet
    const worksheet = workbook.addWorksheet('Citas');

    // Define columns - including additional columns for manual entry
    worksheet.columns = [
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

    // Style the header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD3D3D3' }
    };

    // Add instructions row
    worksheet.insertRow(2, ['', 'Complete los campos adicionales manualmente (Edad, Dirección, etc.)']);
    worksheet.mergeCells('B2:S2');
    worksheet.getCell('B2').font = { italic: true, color: { argb: 'FF0000FF' } };
    worksheet.getCell('B2').alignment = { horizontal: 'center' };
  }

  // If we're using the official template, we've already set up everything
  if (useOfficialTemplate) {
    const result = await exportCitasToOfficialTemplate(workbook, data, officialTemplatePath);
    return result;
  }

  // Get the worksheet reference and data start row
  let worksheet;

  // For our custom template or no template
  if (useTemplate) {
    worksheet = workbook.getWorksheet('Citas');
    dataStartRow = templateSheet.rowCount + 1;
  } else {
    worksheet = workbook.getWorksheet(1);

    // Define columns - including additional columns for manual entry
    worksheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Nombres', key: 'nombres', width: 20 },
      { header: 'Apellidos', key: 'apellidos', width: 20 },
      { header: 'Tipo Documento', key: 'tipo_documento', width: 15 },
      { header: 'Número Documento', key: 'numero_documento', width: 20 },
      { header: 'Contacto', key: 'contacto', width: 15 },
      { header: 'Tipo de Consulta', key: 'tipo_consulta_nombre', width: 25 },
      { header: 'Entidad', key: 'entidad_nombre', width: 20 },
      { header: 'Fecha', key: 'fecha', width: 15 },
      { header: 'Hora Inicio', key: 'hora_inicio', width: 15 },
      { header: 'Hora Fin', key: 'hora_fin', width: 15 },
      { header: 'Estado', key: 'estado_nombre', width: 15 },
      { header: 'Funcionario', key: 'funcionario', width: 20 },
      { header: 'Edad', key: 'edad', width: 10 },
      { header: 'Dirección', key: 'direccion', width: 25 },
      { header: 'Barrio', key: 'barrio', width: 20 },
      { header: 'Municipio', key: 'municipio', width: 20 },
      { header: 'Comuna', key: 'comuna', width: 15 },
      { header: 'Firma', key: 'firma', width: 15 },
      { header: 'Observaciones', key: 'observaciones', width: 30 }
    ];

    // Style the header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD3D3D3' }
    };

    // Add instructions for manual fields
    worksheet.insertRow(2, [null, null, null, null, null, null, null, null, null, null, null, null,
      '← Campos para completar manualmente →', null, null, null, null, null, null, null]);
    const instructionRow = worksheet.getRow(2);
    instructionRow.font = { italic: true, color: { argb: 'FF0000FF' } };
    instructionRow.alignment = { horizontal: 'center' };
    worksheet.mergeCells('M2:T2'); // Merge cells for the instruction text
  }

  // If data is provided, use it
  if (data && data.data && Array.isArray(data.data)) {
    console.log(`📊 Using provided data: ${data.data.length} records`);

    // Check if we have filters for specific day/date
    let filteredData = [...data.data];

    if (data.filters) {
      console.log('🔍 Applying filters:', data.filters);

      // If we have a specific date filter
      if (data.filters.date) {
        console.log(`📅 Filtering by date: ${data.filters.date}`);

        // Format the filter date to YYYY-MM-DD for comparison
        const filterDate = data.filters.date;

        filteredData = filteredData.filter(cita => {
          if (!cita.fecha) return false;

          // Handle different date formats
          let citaDate = cita.fecha;

          // If it's a Date object, format it to YYYY-MM-DD
          if (citaDate instanceof Date) {
            const year = citaDate.getFullYear();
            const month = String(citaDate.getMonth() + 1).padStart(2, '0');
            const day = String(citaDate.getDate()).padStart(2, '0');
            citaDate = `${year}-${month}-${day}`;
          }

          // If it's a string that includes time (YYYY-MM-DD HH:MM:SS), extract just the date part
          if (typeof citaDate === 'string' && citaDate.includes(' ')) {
            citaDate = citaDate.split(' ')[0];
          }

          return citaDate === filterDate;
        });

        console.log(`📊 After date filtering: ${filteredData.length} records`);
      }

      // If we have a specific day filter (lunes, martes, etc.)
      else if (data.filters.day) {
        console.log(`📅 Filtering by day of week: ${data.filters.day}`);
        // This is handled by the frontend, so we trust the data is already filtered
      }
    }

    // Process the data to add empty columns for manual fields
    const processedData = filteredData.map(cita => {
      // Create a new object with all the original data
      const newCita = { ...cita };

      // Add funcionario field if employee data is available
      if (cita.empleado_nombres || cita.empleado_apellidos) {
        newCita.funcionario = `${cita.empleado_nombres || ''} ${cita.empleado_apellidos || ''}`.trim();
      } else {
        newCita.funcionario = '';
      }

      // Add empty fields for manual entry
      newCita.edad = '';
      newCita.direccion = '';
      newCita.barrio = '';
      newCita.municipio = '';
      newCita.comuna = '';
      newCita.firma = '';
      newCita.observaciones = cita.observaciones_cancelacion || '';

      return newCita;
    });

    // Add the processed data starting from the appropriate row
    const startRow = useTemplate ? dataStartRow : 3; // Row 3 if no template (after header and instructions)
    console.log(`📊 Adding ${processedData.length} records starting at row ${startRow}`);

    // Add the data rows
    if (processedData.length > 0) {
      worksheet.addRows(processedData);
    } else {
      // Add a message if no data found
      const noDataRow = worksheet.getRow(startRow);
      noDataRow.getCell(1).value = 'No se encontraron citas para la fecha seleccionada';
      noDataRow.getCell(1).font = { italic: true, color: { argb: 'FF888888' } };
      worksheet.mergeCells(`A${startRow}:S${startRow}`);
    }
  } else {
    // Otherwise, fetch from database
    console.log('📊 Fetching citas from database');
    try {
      const citas = await query(`
        SELECT c.*,
               u.nombres, u.apellidos, u.tipo_documento, u.numero_documento, u.contacto,
               e.nombre AS entidad_nombre,
               tc.nombre AS tipo_consulta_nombre,
               ec.nombre AS estado_nombre,
               emp.nombres AS empleado_nombres, emp.apellidos AS empleado_apellidos,
               d.nombre AS dia_nombre,
               h.hora_inicio, h.hora_fin
        FROM cita c
        LEFT JOIN usuarios u ON c.usuario_id = u.id
        LEFT JOIN entidad e ON u.entidad_id = e.id
        LEFT JOIN tipo_consulta tc ON u.tipo_consulta_id = tc.id
        LEFT JOIN estado_cita ec ON c.estado_id = ec.id
        LEFT JOIN empleados emp ON c.empleado_id = emp.id
        LEFT JOIN dias d ON c.dia_id = d.id
        LEFT JOIN horario h ON c.horario_id = h.id
        ORDER BY c.fecha, h.hora_inicio
      `);

      console.log(`📊 Fetched ${citas.length} citas from database`);

      // Process the data to format dates and times and add empty columns for manual fields
      const processedCitas = citas.map(cita => {
        // Format dates
        if (cita.fecha && cita.fecha instanceof Date) {
          cita.fecha = cita.fecha.toISOString().split('T')[0];
        }

        // Format times
        if (cita.hora_inicio) {
          cita.hora_inicio = cita.hora_inicio.substring(0, 5);
        }

        if (cita.hora_fin) {
          cita.hora_fin = cita.hora_fin.substring(0, 5);
        }

        // Add funcionario field if employee data is available
        if (cita.empleado_nombres || cita.empleado_apellidos) {
          cita.funcionario = `${cita.empleado_nombres || ''} ${cita.empleado_apellidos || ''}`.trim();
        } else {
          cita.funcionario = '';
        }

        // Add empty fields for manual entry
        cita.edad = '';
        cita.direccion = '';
        cita.barrio = '';
        cita.municipio = '';
        cita.comuna = '';
        cita.firma = '';
        cita.observaciones = cita.observaciones_cancelacion || '';

        return cita;
      });

      // Add the processed data starting from row 3 (after header and instructions)
      worksheet.addRows(processedCitas);
    } catch (error) {
      console.error('❌ Error fetching citas:', error);
      // Add a row indicating the error
      worksheet.addRow(['Error al cargar datos: ' + error.message]);
    }
  }

  // Define pastel colors for different states
  const stateColors = {
    'Activa': 'FFE6FFEA',    // Light green pastel for active appointments
    'Reagendada': 'FFE6F0FF', // Light blue pastel for rescheduled appointments
    'Cancelada': 'FFFFE6E6',  // Light red pastel for cancelled appointments
    'default': 'FFF5F5F5'     // Light gray for other states
  };

  // Add formatting to make the template more user-friendly
  // Color rows based on appointment status
  const dataRows = worksheet.getRows(3, worksheet.rowCount - 2); // Skip header and instruction rows
  if (dataRows && dataRows.length > 0) {
    dataRows.forEach((row, index) => {
      // Get the estado_nombre value from the row
      const estado = row.getCell(12).value; // Column L (12) is 'Estado'

      // Determine the color based on the state
      let colorArgb = stateColors.default;

      if (estado) {
        // Check for each state type
        if (estado.includes('Activa')) {
          colorArgb = stateColors['Activa'];
          console.log(`🟢 Row ${index + 3} is Activa, using green color`);
        } else if (estado.includes('Reagendada')) {
          colorArgb = stateColors['Reagendada'];
          console.log(`🔵 Row ${index + 3} is Reagendada, using blue color`);
        } else if (estado.includes('Cancelada')) {
          colorArgb = stateColors['Cancelada'];
          console.log(`🔴 Row ${index + 3} is Cancelada, using red color`);
        } else {
          console.log(`⚪ Row ${index + 3} has state "${estado}", using default color`);
        }
      }

      // Apply the color to all cells in the row
      row.eachCell({ includeEmpty: true }, cell => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: colorArgb }
        };
      });
    });
  }

  // Add borders to all cells
  worksheet.eachRow({ includeEmpty: true }, row => {
    row.eachCell({ includeEmpty: true }, cell => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });
  });

  // Make the header row stand out more
  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true, size: 12 };
  headerRow.height = 20;
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
}

/**
 * Export empleados to Excel
 */
async function exportEmpleados(workbook, data) {
  console.log('📊 Exporting empleados to Excel');

  // Create a new worksheet
  const worksheet = workbook.addWorksheet('Empleados');

  // Define columns
  worksheet.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: 'Nombres', key: 'nombres', width: 20 },
    { header: 'Apellidos', key: 'apellidos', width: 20 },
    { header: 'Cargo', key: 'cargo', width: 20 },
    { header: 'Día', key: 'dia_nombre', width: 15 },
    { header: 'Hora Entrada', key: 'hora_entrada', width: 15 },
    { header: 'Hora Salida', key: 'hora_salida', width: 15 }
  ];

  // Style the header row
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFD3D3D3' }
  };

  // If data is provided, use it
  if (data && data.data && Array.isArray(data.data)) {
    console.log(`📊 Using provided data: ${data.data.length} records`);
    worksheet.addRows(data.data);
  } else {
    // Otherwise, fetch from database
    console.log('📊 Fetching empleados from database');
    try {
      const empleados = await query(`
        SELECT e.*, d.nombre AS dia_nombre
        FROM empleados e
        LEFT JOIN dias d ON e.dia_id = d.id
        ORDER BY e.id
      `);

      console.log(`📊 Fetched ${empleados.length} empleados from database`);

      // Format times
      empleados.forEach(empleado => {
        if (empleado.hora_entrada) {
          empleado.hora_entrada = empleado.hora_entrada.substring(0, 5);
        }

        if (empleado.hora_salida) {
          empleado.hora_salida = empleado.hora_salida.substring(0, 5);
        }
      });

      worksheet.addRows(empleados);
    } catch (error) {
      console.error('❌ Error fetching empleados:', error);
      // Add a row indicating the error
      worksheet.addRow(['Error al cargar datos: ' + error.message]);
    }
  }
}

/**
 * Export usuarios to Excel
 */
async function exportUsuarios(workbook, data) {
  console.log('📊 Exporting usuarios to Excel');

  // Create a new worksheet
  const worksheet = workbook.addWorksheet('Usuarios');

  // Define columns
  worksheet.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: 'Nombres', key: 'nombres', width: 20 },
    { header: 'Apellidos', key: 'apellidos', width: 20 },
    { header: 'Tipo Documento', key: 'tipo_documento', width: 15 },
    { header: 'Número Documento', key: 'numero_documento', width: 20 },
    { header: 'Contacto', key: 'contacto', width: 15 },
    { header: 'Entidad', key: 'entidad_nombre', width: 20 },
    { header: 'Tipo de Consulta', key: 'tipo_consulta_nombre', width: 25 }
  ];

  // Style the header row
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFD3D3D3' }
  };

  // If data is provided, use it
  if (data && data.data && Array.isArray(data.data)) {
    console.log(`📊 Using provided data: ${data.data.length} records`);
    worksheet.addRows(data.data);
  } else {
    // Otherwise, fetch from database
    console.log('📊 Fetching usuarios from database');
    try {
      const usuarios = await query(`
        SELECT u.*,
               e.nombre AS entidad_nombre,
               tc.nombre AS tipo_consulta_nombre
        FROM usuarios u
        LEFT JOIN entidad e ON u.entidad_id = e.id
        LEFT JOIN tipo_consulta tc ON u.tipo_consulta_id = tc.id
        ORDER BY u.id
      `);

      console.log(`📊 Fetched ${usuarios.length} usuarios from database`);
      worksheet.addRows(usuarios);
    } catch (error) {
      console.error('❌ Error fetching usuarios:', error);
      // Add a row indicating the error
      worksheet.addRow(['Error al cargar datos: ' + error.message]);
    }
  }
}

/**
 * Initialize export handlers
 */
function initExportHandlers() {
  // Register the export-data handler
  ipcMain.handle('export-data', exportData);

  console.log('✅ Export handlers initialized');
}

/**
 * Export citas to the official template
 */
async function exportCitasToOfficialTemplate(workbook, data, templatePath) {
  console.log('📊 Exporting citas to official template');

  try {
    // Create a new workbook for the output
    const outputWorkbook = new ExcelJS.Workbook();

    // Prepare a default filename
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];

    // Get date info from filters if available
    let dateInfo = '';
    if (data?.filters?.date) {
      dateInfo = data.filters.date.replace(/-/g, '');
    } else if (data?.filters?.day) {
      dateInfo = data.filters.day.substring(0, 3).toUpperCase();
    }

    // Create a temporary file path for processing
    const tempPath = path.join(
      require('os').tmpdir(),
      `temp_${Math.random().toString(36).substring(2, 15)}.xlsx`
    );

    // Copy the template file to the temporary path
    fs.copyFileSync(templatePath, tempPath);

    // Prepare the default filename for the save dialog
    const defaultFilename = `Registro_Atencion_${dateInfo}_${dateStr}.xlsx`;

    // Now open the temporary file for editing
    await outputWorkbook.xlsx.readFile(tempPath);

    // Get the first worksheet
    const worksheet = outputWorkbook.getWorksheet(1);

    // NO MODIFICAR LA ESTRUCTURA DE LA PLANTILLA
    // La plantilla oficial ya tiene la estructura correcta
    console.log(`📊 Using official template - preserving original structure`);
    console.log(`📊 Worksheet has ${worksheet.rowCount} rows and ${worksheet.columnCount} columns`);

    // Basado en la plantilla oficial, los datos comienzan en la fila 8
    // NO buscar ni modificar encabezados - usar la estructura existente
    let dataStartRow = 8; // Fila fija donde comienzan los datos según la plantilla oficial

    console.log(`📊 Data will start at row ${dataStartRow} (fixed for official template)`);

    // Ahora, buscar la última fila con datos para no sobrescribir datos existentes
    let lastDataRow = dataStartRow - 1; // Comenzamos desde la fila anterior a donde deberían empezar los datos
    let foundExistingData = false;

    // Examinar hasta 1000 filas para encontrar la última con datos
    for (let i = dataStartRow; i < dataStartRow + 1000; i++) {
      const row = worksheet.getRow(i);
      let hasData = false;

      // Verificar si la fila tiene algún dato en las columnas de fecha (C, D, E)
      for (let col = 3; col <= 5; col++) {
        const cellValue = row.getCell(col).value;
        if (cellValue !== null && cellValue !== undefined && cellValue !== '') {
          hasData = true;
          break;
        }
      }

      if (hasData) {
        lastDataRow = i;
        foundExistingData = true;
        console.log(`📊 Found existing data at row ${i}`);
      } else if (foundExistingData) {
        // Si ya encontramos datos antes y ahora encontramos una fila vacía,
        // asumimos que es el final de los datos existentes
        console.log(`📊 End of existing data at row ${lastDataRow}`);
        break;
      }
    }

    // Si encontramos datos existentes, comenzamos a insertar después de la última fila con datos
    if (foundExistingData) {
      dataStartRow = lastDataRow + 1;
      console.log(`📊 Will insert new data starting at row ${dataStartRow} (after existing data)`);
    } else {
      console.log(`📊 No existing data found, will start at row ${dataStartRow} (default)`);
    }

    // Check if we have data to export
    if (data && data.data && Array.isArray(data.data)) {
      console.log(`📊 Using provided data: ${data.data.length} records`);

      // Check if we have filters for specific day/date
      let filteredData = [...data.data];

      if (data.filters) {
        console.log('🔍 Applying filters:', data.filters);

        // If we have a specific date filter
        if (data.filters.date) {
          console.log(`📅 Filtering by date: ${data.filters.date}`);

          // Format the filter date to YYYY-MM-DD for comparison
          const filterDate = data.filters.date;

          filteredData = filteredData.filter(cita => {
            if (!cita.fecha) return false;

            // Handle different date formats
            let citaDate = cita.fecha;

            // If it's a Date object, format it to YYYY-MM-DD
            if (citaDate instanceof Date) {
              const year = citaDate.getFullYear();
              const month = String(citaDate.getMonth() + 1).padStart(2, '0');
              const day = String(citaDate.getDate()).padStart(2, '0');
              citaDate = `${year}-${month}-${day}`;
            }

            // If it's a string that includes time (YYYY-MM-DD HH:MM:SS), extract just the date part
            if (typeof citaDate === 'string' && citaDate.includes(' ')) {
              citaDate = citaDate.split(' ')[0];
            }

            return citaDate === filterDate;
          });

          console.log(`📊 After date filtering: ${filteredData.length} records`);
        }

        // If we have a specific day filter (lunes, martes, etc.)
        else if (data.filters.day) {
          console.log(`📅 Filtering by day of week: ${data.filters.day}`);
          // This is handled by the frontend, so we trust the data is already filtered
        }
      }

      // Process the data to map to the official template format
      if (filteredData.length > 0) {
        console.log(`📊 Adding ${filteredData.length} records starting at row ${dataStartRow}`);

        // Add the data rows to the official template
        // We need to map our data fields to the template columns
        filteredData.forEach((cita, index) => {
          const rowNum = dataStartRow + index;
          const row = worksheet.getRow(rowNum);

          // Usar mapeo fijo basado en la plantilla oficial
          console.log(`Mapping data for row ${rowNum} using fixed column positions`);

          // Mapeo fijo basado en la estructura de la plantilla oficial
          // NO detectar encabezados - usar posiciones fijas
          const columnMap = {
            // Columnas de fecha (según la plantilla oficial)
            dia: 3,                // Columna C - DÍA
            mes: 4,                // Columna D - MES
            anio: 5,               // Columna E - AÑO

            // Datos personales (según la plantilla oficial)
            primerNombre: 7,       // Columna G
            segundoNombre: 8,      // Columna H
            primerApellido: 9,     // Columna I
            segundoApellido: 10,   // Columna J

            // Otros datos (según la plantilla oficial)
            tipoDocumento: 11,     // Columna K
            numeroDocumento: 12,   // Columna L
            contacto: 13,          // Columna M
            entidad: 14,           // Columna N
            tipoConsulta: 15,      // Columna O
            funcionario: 16,       // Columna P
            estado: 17             // Columna Q
          };

          console.log('Using fixed column mapping for official template:', columnMap);

          // Ahora mapeamos los datos usando el mapa de columnas

          // Procesar la fecha para separar en día, mes y año
          if (cita.fecha) {
            let day, month, year;

            // Extraer día, mes y año de la fecha
            try {
              // La fecha puede venir como objeto Date o como string
              if (cita.fecha instanceof Date) {
                // Si es un objeto Date, extraer los componentes
                day = cita.fecha.getDate();
                month = cita.fecha.getMonth() + 1; // JavaScript months are 0-based
                year = cita.fecha.getFullYear();
              } else if (typeof cita.fecha === 'string') {
                // Si es un string, puede tener varios formatos

                // Formato YYYY-MM-DD
                if (cita.fecha.includes('-')) {
                  const parts = cita.fecha.split('-');
                  if (parts.length === 3) {
                    year = parseInt(parts[0]);
                    month = parseInt(parts[1]);
                    day = parseInt(parts[2]);
                  }
                }
                // Formato DD/MM/YYYY
                else if (cita.fecha.includes('/')) {
                  const parts = cita.fecha.split('/');
                  if (parts.length === 3) {
                    day = parseInt(parts[0]);
                    month = parseInt(parts[1]);
                    year = parseInt(parts[2]);
                  }
                }
              }

              console.log(`📅 Extracted date components: day=${day}, month=${month}, year=${year}`);

              // Colocar día, mes y año en sus respectivas columnas usando posiciones fijas
              if (!isNaN(day)) {
                console.log(`Setting day ${day} in cell C${rowNum}`);
                row.getCell(columnMap.dia).value = day; // Columna C - DÍA
              }

              if (!isNaN(month)) {
                console.log(`Setting month ${month} in cell D${rowNum}`);
                row.getCell(columnMap.mes).value = month; // Columna D - MES
              }

              if (!isNaN(year)) {
                console.log(`Setting year ${year} in cell E${rowNum}`);
                row.getCell(columnMap.anio).value = year; // Columna E - AÑO
              }

              // Verificar que los valores se hayan establecido correctamente
              console.log(`After setting: C${rowNum}=${row.getCell(columnMap.dia).value}, D${rowNum}=${row.getCell(columnMap.mes).value}, E${rowNum}=${row.getCell(columnMap.anio).value}`);
            } catch (e) {
              console.error('Error processing date:', e);
            }
          }

          // Separar nombres en primer y segundo nombre
          if (cita.nombres) {
            // Dividir el campo nombres en partes
            const nombresParts = cita.nombres.trim().split(/\s+/);

            // Primer nombre (siempre debe existir si hay nombres)
            if (columnMap.primerNombre && nombresParts.length > 0) {
              row.getCell(columnMap.primerNombre).value = nombresParts[0];
            }

            // Segundo nombre (si existe)
            if (columnMap.segundoNombre && nombresParts.length > 1) {
              // Si hay más de dos palabras en nombres, unimos todas excepto la primera
              if (nombresParts.length > 2) {
                row.getCell(columnMap.segundoNombre).value = nombresParts.slice(1).join(' ');
              } else {
                row.getCell(columnMap.segundoNombre).value = nombresParts[1];
              }
            }
          }

          // Separar apellidos en primer y segundo apellido
          if (cita.apellidos) {
            // Dividir el campo apellidos en partes
            const apellidosParts = cita.apellidos.trim().split(/\s+/);

            // Primer apellido (siempre debe existir si hay apellidos)
            if (columnMap.primerApellido && apellidosParts.length > 0) {
              row.getCell(columnMap.primerApellido).value = apellidosParts[0];
            }

            // Segundo apellido (si existe)
            if (columnMap.segundoApellido && apellidosParts.length > 1) {
              // Si hay más de dos palabras en apellidos, unimos todas excepto la primera
              if (apellidosParts.length > 2) {
                row.getCell(columnMap.segundoApellido).value = apellidosParts.slice(1).join(' ');
              } else {
                row.getCell(columnMap.segundoApellido).value = apellidosParts[1];
              }
            }
          }

          // Tipo de documento
          if (cita.tipo_documento && columnMap.tipoDocumento) {
            row.getCell(columnMap.tipoDocumento).value = cita.tipo_documento;
          }

          // Número de documento
          if (cita.numero_documento && columnMap.numeroDocumento) {
            row.getCell(columnMap.numeroDocumento).value = cita.numero_documento;
          }

          // Contacto/Teléfono
          if (cita.contacto && columnMap.contacto) {
            row.getCell(columnMap.contacto).value = cita.contacto;
          }

          // Entidad
          if (cita.entidad_nombre && columnMap.entidad) {
            row.getCell(columnMap.entidad).value = cita.entidad_nombre;
          }

          // Tipo de consulta
          if (cita.tipo_consulta_nombre && columnMap.tipoConsulta) {
            row.getCell(columnMap.tipoConsulta).value = cita.tipo_consulta_nombre;
          }

          // Funcionario
          if ((cita.empleado_nombres || cita.empleado_apellidos) && columnMap.funcionario) {
            row.getCell(columnMap.funcionario).value = `${cita.empleado_nombres || ''} ${cita.empleado_apellidos || ''}`.trim();
          }

          // Estado de la cita
          if (cita.estado_nombre && columnMap.estado) {
            row.getCell(columnMap.estado).value = cita.estado_nombre;
          }

          // Commit the row
          row.commit();
        });
      } else {
        // Add a message if no data found
        const noDataRow = worksheet.getRow(dataStartRow);

        // Usar mapeo fijo para el mensaje
        const columnMap = {
          dia: 3,  // Columna C - DÍA
          mes: 4,  // Columna D - MES
          anio: 5  // Columna E - AÑO
        };

        // Colocar el mensaje en la columna del día
        const messageCell = noDataRow.getCell(columnMap.dia);
        messageCell.value = 'No se encontraron citas para la fecha seleccionada';
        messageCell.font = { italic: true, color: { argb: 'FF888888' } };

        // Fusionar celdas para el mensaje (día, mes, año)
        worksheet.mergeCells(dataStartRow, columnMap.dia, dataStartRow, columnMap.anio);
      }
    }

    // Save the workbook to the temporary file
    await outputWorkbook.xlsx.writeFile(tempPath);
    console.log(`✅ File saved to temporary location: ${tempPath}`);

    // Show save dialog to get file path from user
    const { filePath, canceled } = await dialog.showSaveDialog({
      title: 'Guardar archivo Excel',
      defaultPath: path.join(process.env.USERPROFILE || process.env.HOME, 'Downloads', defaultFilename),
      filters: [
        { name: 'Excel Files', extensions: ['xlsx'] }
      ]
    });

    // If user canceled the save dialog
    if (canceled || !filePath) {
      console.log('❌ Export cancelled by user');

      // Clean up the temporary file
      try {
        fs.unlinkSync(tempPath);
      } catch (e) {
        console.error('Error deleting temporary file:', e);
      }

      return { success: false, error: 'Exportación cancelada por el usuario' };
    }

    // Copy the temporary file to the user-selected location
    fs.copyFileSync(tempPath, filePath);

    // Clean up the temporary file
    try {
      fs.unlinkSync(tempPath);
    } catch (e) {
      console.error('Error deleting temporary file:', e);
    }

    console.log(`✅ File saved to: ${filePath}`);

    // Get the date from filters if available for the message
    let messageDate = '';
    if (data?.filters?.date) {
      messageDate = `para la fecha ${data.filters.date}`;
    } else if (data?.filters?.day) {
      messageDate = `para el día ${data.filters.day.toUpperCase()}`;
    }

    return {
      success: true,
      filePath: filePath,
      message: `El archivo Excel con las citas ${messageDate} ha sido guardado exitosamente en la ubicación seleccionada.`
    };
  } catch (error) {
    console.error('❌ Error exporting data to official template:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  initExportHandlers,
  exportData
};
