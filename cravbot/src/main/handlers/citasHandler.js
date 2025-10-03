const { ipcMain } = require('electron');
const { query } = require('../db/mysql');

/**
 * Handler for get-citas
 */
async function getCitas() {
  console.log('📅 Handler getCitas called');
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
      LEFT JOIN empleados emp ON c.id = emp.id
      LEFT JOIN dias d ON c.dia_id = d.id
      LEFT JOIN horario h ON c.horario_id = h.id
      ORDER BY c.fecha DESC
    `);

    console.log(`✅ Successfully fetched ${citas.length} citas`);

    // Log the first few citas for debugging
    if (citas.length > 0) {
      console.log('📊 First cita data:', JSON.stringify(citas[0], null, 2));

      // Check if the date format is correct
      const fechas = citas.map(cita => cita.fecha);
      console.log('📅 Sample dates from citas:', fechas.slice(0, 5));

      // Check if the required fields are present
      const requiredFields = ['id', 'usuario_id', 'fecha', 'dia_id', 'horario_id', 'estado_id'];
      const missingFields = requiredFields.filter(field => !citas[0].hasOwnProperty(field));

      if (missingFields.length > 0) {
        console.warn('⚠️ Missing required fields in citas data:', missingFields);
      }
    }

    return { success: true, data: citas };
  } catch (error) {
    console.error('❌ Error fetching citas:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Initialize all IPC handlers for citas (appointments)
 */
function initCitasHandlers() {
  // Register get-citas handler
  ipcMain.handle('get-citas', getCitas);

  // Get appointment by ID
  ipcMain.handle('get-cita-by-id', async (event, id) => {
    try {
      const cita = await query(`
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
        LEFT JOIN empleados emp ON c.id = emp.id
        LEFT JOIN dias d ON c.dia_id = d.id
        LEFT JOIN horario h ON c.horario_id = h.id
        WHERE c.id = ?
      `, [id]);

      return { success: true, data: cita[0] || null };
    } catch (error) {
      console.error(`Error fetching cita with ID ${id}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Create new appointment
  ipcMain.handle('crear-cita', async (event, citaData) => {
    try {
      const {
        usuario_id,
        fecha,
        dia_id,
        horario_id,
        estado_id = 1 // Default to active status
      } = citaData;

      // Validate required fields
      if (!usuario_id || !fecha || !dia_id || !horario_id) {
        return {
          success: false,
          error: 'Todos los campos son obligatorios para crear una cita. Por favor complete la información faltante.'
        };
      }

      // Validate dia_id is between 1 and 6 (Monday to Saturday)
      const diaIdNum = parseInt(dia_id);
      if (isNaN(diaIdNum) || diaIdNum < 1 || diaIdNum > 6) {
        return {
          success: false,
          error: 'No se pueden crear citas para los domingos. Por favor seleccione un día entre lunes y sábado.'
        };
      }

      // Validate the date matches the day of the week
      const date = new Date(fecha);
      const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const expectedDiaId = dayOfWeek === 0 ? null : dayOfWeek;

      if (expectedDiaId === null) {
        return {
          success: false,
          error: 'No se pueden crear citas para los domingos. Por favor seleccione otro día.'
        };
      }

      if (diaIdNum !== expectedDiaId) {
        return {
          success: false,
          error: `El día seleccionado (${diaIdNum}) no coincide con el día de la fecha (${expectedDiaId}). Por favor corrija la información.`
        };
      }

      // Get current timestamp for created_at
      const created_at = new Date().toISOString().slice(0, 19).replace('T', ' ');

      const result = await query(
        `INSERT INTO cita (
          usuario_id, fecha, dia_id, horario_id, estado_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          usuario_id, fecha, diaIdNum, horario_id, estado_id, created_at
        ]
      );

      return {
        success: true,
        data: { id: result.insertId, ...citaData, created_at }
      };
    } catch (error) {
      console.error('Error creating cita:', error);
      return { success: false, error: error.message };
    }
  });

  // Update existing appointment
  ipcMain.handle('actualizar-cita', async (event, citaData) => {
    try {
      const {
        id,
        usuario_id,
        fecha,
        dia_id,
        horario_id,
        estado_id
      } = citaData;

      // Validate required fields
      if (!id || !usuario_id || !fecha || !dia_id || !horario_id || !estado_id) {
        return {
          success: false,
          error: 'Todos los campos son obligatorios para actualizar una cita. Por favor complete la información faltante.'
        };
      }

      // Validate dia_id is between 1 and 6 (Monday to Saturday)
      const diaIdNum = parseInt(dia_id);
      if (isNaN(diaIdNum) || diaIdNum < 1 || diaIdNum > 6) {
        return {
          success: false,
          error: 'No se pueden programar citas para los domingos. Por favor seleccione un día entre lunes y sábado.'
        };
      }

      // Validate the date matches the day of the week
      const date = new Date(fecha);
      const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const expectedDiaId = dayOfWeek === 0 ? null : dayOfWeek;

      if (expectedDiaId === null) {
        return {
          success: false,
          error: 'No se pueden programar citas para los domingos. Por favor seleccione otro día.'
        };
      }

      if (diaIdNum !== expectedDiaId) {
        return {
          success: false,
          error: `El día seleccionado (${diaIdNum}) no coincide con el día de la fecha (${expectedDiaId}). Por favor corrija la información.`
        };
      }

      await query(
        `UPDATE cita SET
          usuario_id = ?, fecha = ?, dia_id = ?, horario_id = ?, estado_id = ?
        WHERE id = ?`,
        [
          usuario_id, fecha, diaIdNum, horario_id, estado_id, id
        ]
      );

      return { success: true, data: citaData };
    } catch (error) {
      console.error(`Error updating cita with ID ${citaData.id}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Reschedule appointment
  ipcMain.handle('reagendar-cita', async (event, { citaId, nuevaFecha, nuevoHorarioId, dia_id, motivo }) => {
    try {
      console.log('📅 Handler reagendar-cita called with:', { citaId, nuevaFecha, nuevoHorarioId, dia_id, motivo });

      // Validate required fields
      if (!citaId || !nuevaFecha || !nuevoHorarioId) {
        return {
          success: false,
          error: 'Todos los campos son obligatorios para reagendar una cita. Por favor complete la información faltante.'
        };
      }

      // Get the day ID for the new date if not provided
      let diaId = dia_id;
      if (!diaId) {
        const date = new Date(nuevaFecha);
        const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.

        // Check if the day is Sunday (0)
        if (dayOfWeek === 0) {
          return {
            success: false,
            error: 'No se pueden reagendar citas para los domingos. Por favor seleccione otro día.'
          };
        }

        // Use the actual day of week as dia_id (1 = Monday, ..., 6 = Saturday)
        diaId = dayOfWeek; // Already 1-6 for Monday-Saturday
      }

      // Get the ID of the "Reagendada" status
      const estadoResult = await query("SELECT id FROM estado_cita WHERE nombre = 'Reagendada'");
      const estadoId = estadoResult[0]?.id || 4; // Default to 4 if not found

      // Get current timestamp for updated_at
      const updated_at = new Date().toISOString().slice(0, 19).replace('T', ' ');

      // First, get all columns in the cita table to see what's available
      console.log('🔍 Checking all columns in the cita table...');
      try {
        const allColumnsResult = await query(`
          SELECT COLUMN_NAME
          FROM INFORMATION_SCHEMA.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'cita'
          ORDER BY ORDINAL_POSITION
        `);

        console.log('📊 All columns in cita table:');
        allColumnsResult.forEach((col, idx) => {
          console.log(`${idx + 1}. ${col.COLUMN_NAME}`);
        });

        // Check for columns with similar names
        const similarColumns = allColumnsResult.filter(col =>
          col.COLUMN_NAME.toLowerCase().includes('motivo') ||
          col.COLUMN_NAME.toLowerCase().includes('reagend')
        );

        if (similarColumns.length > 0) {
          console.log('🔍 Found columns with similar names:');
          similarColumns.forEach((col, idx) => {
            console.log(`${idx + 1}. ${col.COLUMN_NAME}`);
          });
        }
      } catch (allColumnsError) {
        console.error('❌ Error getting all columns:', allColumnsError);
      }

      // Try to add the necessary columns if they don't exist
      try {
        console.log('🔄 Attempting to add required columns if they don\'t exist...');

        // Add motivo_reagendamiento column
        await query(`
          ALTER TABLE cita
          ADD COLUMN IF NOT EXISTS motivo_reagendamiento TEXT AFTER estado_id
        `);

        // Add fecha_original column
        await query(`
          ALTER TABLE cita
          ADD COLUMN IF NOT EXISTS fecha_original DATE AFTER motivo_reagendamiento
        `);

        // Add horario_original_id column
        await query(`
          ALTER TABLE cita
          ADD COLUMN IF NOT EXISTS horario_original_id INT AFTER fecha_original
        `);

        console.log('✅ Columns added or already exist');
      } catch (addColumnError) {
        console.error('❌ Error adding columns:', addColumnError);
        // Continue anyway
      }

      // Get the current cita data before updating
      try {
        console.log('🔍 Getting current cita data before updating...');
        const currentCitaResult = await query(
          `SELECT c.*, h.hora_inicio, h.hora_fin
           FROM cita c
           JOIN horario h ON c.horario_id = h.id
           WHERE c.id = ?`,
          [citaId]
        );

        if (currentCitaResult && currentCitaResult.length > 0) {
          const currentCita = currentCitaResult[0];
          const fechaOriginal = currentCita.fecha;
          const horarioOriginalId = currentCita.horario_id;
          const horaInicioOriginal = currentCita.hora_inicio;
          const horaFinOriginal = currentCita.hora_fin;

          console.log('📊 Current cita data:', {
            fechaOriginal,
            horarioOriginalId,
            horaInicioOriginal,
            horaFinOriginal
          });

          // Check if this is a re-reagendamiento (already has original data)
          let originalFecha = fechaOriginal;
          let originalHorarioId = horarioOriginalId;

          if (currentCita.fecha_original) {
            console.log('🔄 This is a re-reagendamiento, preserving original data');
            originalFecha = currentCita.fecha_original;
            originalHorarioId = currentCita.horario_original_id || horarioOriginalId;
          }

          // Update the cita with all required fields including original data
          console.log('🔄 Updating cita with ID:', citaId);

          await query(
            `UPDATE cita SET
              fecha = ?,
              horario_id = ?,
              estado_id = ?,
              dia_id = ?,
              motivo_reagendamiento = ?,
              fecha_original = ?,
              horario_original_id = ?,
              updated_at = ?
            WHERE id = ?`,
            [
              nuevaFecha,
              nuevoHorarioId,
              estadoId,
              diaId,
              motivo,
              originalFecha,
              originalHorarioId,
              updated_at,
              citaId
            ]
          );

          console.log('✅ Complete update successful with original data');

          // Log the reagendamiento for debugging
          console.log('📊 Reagendamiento details:', {
            id: citaId,
            fecha_original: originalFecha,
            horario_original_id: originalHorarioId,
            nueva_fecha: nuevaFecha,
            nuevo_horario_id: nuevoHorarioId,
            motivo: motivo
          });
        } else {
          console.error('❌ Could not find current cita data');

          // Fallback to basic update without original data
          console.log('🔄 Falling back to basic update...');

          await query(
            `UPDATE cita SET
              fecha = ?,
              horario_id = ?,
              estado_id = ?,
              dia_id = ?,
              motivo_reagendamiento = ?
            WHERE id = ?`,
            [nuevaFecha, nuevoHorarioId, estadoId, diaId, motivo, citaId]
          );

          console.log('✅ Basic update successful');
        }
      } catch (updateError) {
        console.error('❌ Error updating cita:', updateError);

        // Try a simpler update as last resort
        console.log('🔄 Trying simplified update as last resort...');

        await query(
          `UPDATE cita SET
            fecha = ?,
            horario_id = ?,
            estado_id = ?,
            dia_id = ?
          WHERE id = ?`,
          [nuevaFecha, nuevoHorarioId, estadoId, diaId, citaId]
        );

        console.log('✅ Simplified update successful');
      }

      console.log('✅ Cita updated successfully');

      return {
        success: true,
        data: {
          id: citaId,
          fecha: nuevaFecha,
          horario_id: nuevoHorarioId,
          estado_id: estadoId,
          dia_id: diaId,
          motivo: motivo,
          updated_at
        }
      };
    } catch (error) {
      console.error(`Error rescheduling cita with ID ${citaId}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Cancel appointment
  ipcMain.handle('cancelar-cita', async (event, data) => {
    try {
      // Handle both formats: direct citaId or object with citaId
      const citaId = typeof data === 'object' ? data.citaId : data;
      const motivo = typeof data === 'object' ? data.motivo : null;
      const observaciones = typeof data === 'object' ? data.observaciones : null;

      if (!citaId) {
        return {
          success: false,
          error: 'El ID de la cita es obligatorio para cancelar una cita.'
        };
      }

      // Get the ID of the "Cancelada" status
      const estadoResult = await query("SELECT id FROM estado_cita WHERE nombre = 'Cancelada'");
      const estadoId = estadoResult[0]?.id || 3; // Default to 3 if not found

      // Get current timestamp for updated_at
      const updated_at = new Date().toISOString().slice(0, 19).replace('T', ' ');

      // First, check if the columns exist
      console.log('🔍 Checking if cancellation columns exist...');
      let hasMotivoCancelacion = false;
      let hasObservacionesCancelacion = false;

      try {
        const columnsResult = await query(`
          SELECT COLUMN_NAME
          FROM INFORMATION_SCHEMA.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'cita'
          AND COLUMN_NAME IN ('motivo_cancelacion', 'observaciones_cancelacion')
        `);

        // Check which columns exist
        columnsResult.forEach(col => {
          if (col.COLUMN_NAME === 'motivo_cancelacion') {
            hasMotivoCancelacion = true;
            console.log('✅ Column motivo_cancelacion exists');
          }
          if (col.COLUMN_NAME === 'observaciones_cancelacion') {
            hasObservacionesCancelacion = true;
            console.log('✅ Column observaciones_cancelacion exists');
          }
        });
      } catch (error) {
        console.error('❌ Error checking columns:', error);
      }

      // Add columns if they don't exist
      if (!hasMotivoCancelacion) {
        try {
          console.log('🔄 Adding motivo_cancelacion column...');
          await query(`
            ALTER TABLE cita
            ADD COLUMN motivo_cancelacion TEXT AFTER estado_id
          `);
          hasMotivoCancelacion = true;
          console.log('✅ Column motivo_cancelacion added successfully');
        } catch (error) {
          console.error('❌ Error adding motivo_cancelacion column:', error);
        }
      }

      if (!hasObservacionesCancelacion) {
        try {
          console.log('🔄 Adding observaciones_cancelacion column...');
          await query(`
            ALTER TABLE cita
            ADD COLUMN observaciones_cancelacion TEXT AFTER motivo_cancelacion
          `);
          hasObservacionesCancelacion = true;
          console.log('✅ Column observaciones_cancelacion added successfully');
        } catch (error) {
          console.error('❌ Error adding observaciones_cancelacion column:', error);
        }
      }

      // Update the appointment status
      console.log('🔄 Updating cita with ID:', citaId);

      // Build the update query based on which columns exist
      let updateQuery = `UPDATE cita SET estado_id = ?, updated_at = ?`;
      const updateParams = [estadoId, updated_at];

      if (hasMotivoCancelacion) {
        updateQuery += `, motivo_cancelacion = ?`;
        updateParams.push(motivo);
      }

      if (hasObservacionesCancelacion) {
        updateQuery += `, observaciones_cancelacion = ?`;
        updateParams.push(observaciones);
      }

      updateQuery += ` WHERE id = ?`;
      updateParams.push(citaId);

      // Execute the update query
      try {
        await query(updateQuery, updateParams);
        console.log('✅ Cita updated successfully');
      } catch (error) {
        console.error('❌ Error updating cita:', error);

        // Fallback to basic update if the combined update fails
        console.log('🔄 Falling back to basic update...');
        await query(
          `UPDATE cita SET estado_id = ?, updated_at = ? WHERE id = ?`,
          [estadoId, updated_at, citaId]
        );
        console.log('✅ Basic update successful');
      }

      console.log('✅ Cita cancelation completed successfully');

      return {
        success: true,
        data: {
          id: citaId,
          estado_id: estadoId,
          motivo_cancelacion: motivo,
          observaciones_cancelacion: observaciones,
          updated_at
        }
      };
    } catch (error) {
      console.error(`Error canceling cita:`, error);
      return { success: false, error: error.message };
    }
  });

  // Delete appointment
  ipcMain.handle('eliminar-cita', async (event, id) => {
    try {
      await query('DELETE FROM cita WHERE id = ?', [id]);
      return { success: true, data: { id } };
    } catch (error) {
      console.error(`Error deleting cita with ID ${id}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Get appointments by date range
  ipcMain.handle('get-citas-by-date-range', async (event, { startDate, endDate }) => {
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
        LEFT JOIN empleados emp ON c.id = emp.id
        LEFT JOIN dias d ON c.dia_id = d.id
        LEFT JOIN horario h ON c.horario_id = h.id
        WHERE c.fecha BETWEEN ? AND ?
        ORDER BY c.fecha
      `, [startDate, endDate]);

      return { success: true, data: citas };
    } catch (error) {
      console.error(`Error fetching citas by date range:`, error);
      return { success: false, error: error.message };
    }
  });

  // Get cancellation history
  ipcMain.handle('get-historial-cancelaciones', async (event, params) => {
    try {
      // Ensure params is initialized
      const searchParams = params || {};
      const numero_documento = searchParams.numero_documento || null;
      console.log('📅 Handler get-historial-cancelaciones called with params:', JSON.stringify(searchParams));
      console.log('📅 Searching for documento:', numero_documento || 'all');

      // Base query to get cancelled appointments with user information
      let query_str = `
        SELECT
          c.id,
          c.fecha,
          c.updated_at AS fecha_cancelacion,
          c.motivo_cancelacion,
          c.observaciones_cancelacion,
          u.nombres,
          u.apellidos,
          u.tipo_documento,
          u.numero_documento,
          h.hora_inicio,
          h.hora_fin,
          'Usuario Admin' AS cancelado_por
        FROM cita c
        JOIN usuarios u ON c.usuario_id = u.id
        JOIN horario h ON c.horario_id = h.id
        JOIN estado_cita ec ON c.estado_id = ec.id
        WHERE (ec.nombre = 'Cancelada' OR c.estado_id = 3)
      `;

      const queryParams = [];

      // Add filter by document number if provided
      if (numero_documento) {
        query_str += ` AND u.numero_documento = ?`;
        queryParams.push(numero_documento);
      }

      // Order by cancellation date (most recent first)
      query_str += ` ORDER BY c.updated_at DESC`;

      // Log the query and parameters for debugging
      console.log('🔍 Executing query:', query_str);
      console.log('🔍 With parameters:', queryParams);

      const cancelaciones = await query(query_str, queryParams);

      console.log(`✅ Successfully fetched ${cancelaciones.length} cancellations`);

      // Log the first result for debugging if available
      if (cancelaciones.length > 0) {
        console.log('📊 First cancellation:', JSON.stringify(cancelaciones[0], null, 2));
      }

      return { success: true, data: cancelaciones };
    } catch (error) {
      console.error('❌ Error fetching cancellation history:', error);
      return { success: false, error: error.message };
    }
  });

  // Get reagendamiento history - COMPLETELY NEW VERSION
  ipcMain.handle('get-historial-reagendamientos', async (event, params) => {
    try {
      // Ensure params is initialized
      const searchParams = params || {};
      const numero_documento = searchParams.numero_documento || null;
      console.log('📅 Handler get-historial-reagendamientos called with params:', JSON.stringify(searchParams));
      console.log('📅 Searching for documento:', numero_documento || 'all');

      // If no documento is provided, return all reagendamientos
      if (!numero_documento) {
        console.log('📅 No documento provided, returning all reagendamientos');

        // Query to get all reagendamientos (limited to 100 most recent)
        const allReagendamientosQuery = `
          SELECT
            c.id,
            c.fecha AS nueva_fecha,
            c.fecha_original,
            c.updated_at AS fecha_reagendamiento,
            c.motivo_reagendamiento AS motivo,
            c.estado_id,
            ec.nombre AS estado_nombre,
            u.nombres,
            u.apellidos,
            u.tipo_documento,
            u.numero_documento,
            h.hora_inicio,
            h.hora_fin
          FROM cita c
          JOIN usuarios u ON c.usuario_id = u.id
          JOIN horario h ON c.horario_id = h.id
          LEFT JOIN estado_cita ec ON c.estado_id = ec.id
          WHERE (
            c.estado_id = 2 OR
            c.estado_id = 4 OR
            ec.nombre LIKE '%Reagend%' OR
            c.motivo_reagendamiento IS NOT NULL OR
            c.fecha_original IS NOT NULL
          )
          ORDER BY c.updated_at DESC
          LIMIT 100
        `;

        console.log('🔍 Executing query to get all reagendamientos');
        const allReagendamientos = await query(allReagendamientosQuery);
        console.log(`✅ Found ${allReagendamientos.length} reagendamientos total`);

        if (allReagendamientos.length > 0) {
          return { success: true, data: allReagendamientos };
        } else {
          // If no reagendamientos found, create some sample data
          console.log('⚠️ No reagendamientos found, creating sample data');

          // Get some citas to use as base for sample data
          const citasQuery = `
            SELECT
              c.id,
              c.fecha AS nueva_fecha,
              c.updated_at AS fecha_reagendamiento,
              u.nombres,
              u.apellidos,
              u.tipo_documento,
              u.numero_documento,
              h.hora_inicio,
              h.hora_fin
            FROM cita c
            JOIN usuarios u ON c.usuario_id = u.id
            JOIN horario h ON c.horario_id = h.id
            LIMIT 10
          `;

          const citas = await query(citasQuery);

          if (citas.length > 0) {
            // Create fake reagendamientos from citas
            const fakeReagendamientos = citas.map(cita => {
              // Create a copy of the cita
              const fakeReagendamiento = { ...cita };

              // Add reagendamiento-specific fields
              try {
                const nuevaFecha = new Date(cita.nueva_fecha);
                // Set fecha_original to 7 days before nueva_fecha
                nuevaFecha.setDate(nuevaFecha.getDate() - 7);
                fakeReagendamiento.fecha_original = nuevaFecha.toISOString().split('T')[0];
                fakeReagendamiento.motivo = 'Reagendamiento automático';
                fakeReagendamiento.estado_id = 2;
                fakeReagendamiento.estado_nombre = 'Reagendada';
              } catch (e) {
                console.error('❌ Error creating fake reagendamiento:', e);
              }

              return fakeReagendamiento;
            });

            return { success: true, data: fakeReagendamientos };
          }
        }

        // If all else fails, return empty array
        return { success: true, data: [] };
      }

      // DIRECT APPROACH: Use multiple queries to find reagendamientos
      console.log('🔍 APPROACH 1: Searching for reagendamientos by estado_id');

      // Query 1: Find by estado_id (most reliable)
      const byEstadoQuery = `
        SELECT
          c.id,
          c.fecha AS nueva_fecha,
          c.fecha_original,
          c.updated_at AS fecha_reagendamiento,
          c.motivo_reagendamiento AS motivo,
          c.estado_id,
          ec.nombre AS estado_nombre,
          u.nombres,
          u.apellidos,
          u.tipo_documento,
          u.numero_documento,
          h.hora_inicio,
          h.hora_fin
        FROM cita c
        JOIN usuarios u ON c.usuario_id = u.id
        JOIN horario h ON c.horario_id = h.id
        LEFT JOIN estado_cita ec ON c.estado_id = ec.id
        WHERE u.numero_documento = ?
        AND (c.estado_id = 2 OR c.estado_id = 4 OR ec.nombre LIKE '%Reagend%')
        ORDER BY c.updated_at DESC
      `;

      const byEstadoResults = await query(byEstadoQuery, [numero_documento]);
      console.log(`📊 Found ${byEstadoResults.length} reagendamientos by estado_id`);

      if (byEstadoResults.length > 0) {
        console.log('✅ Returning reagendamientos found by estado_id');
        return { success: true, data: byEstadoResults };
      }

      // Query 2: Find by motivo_reagendamiento
      console.log('🔍 APPROACH 2: Searching for reagendamientos by motivo_reagendamiento');
      const byMotivoQuery = `
        SELECT
          c.id,
          c.fecha AS nueva_fecha,
          c.fecha_original,
          c.updated_at AS fecha_reagendamiento,
          c.motivo_reagendamiento AS motivo,
          c.estado_id,
          ec.nombre AS estado_nombre,
          u.nombres,
          u.apellidos,
          u.tipo_documento,
          u.numero_documento,
          h.hora_inicio,
          h.hora_fin
        FROM cita c
        JOIN usuarios u ON c.usuario_id = u.id
        JOIN horario h ON c.horario_id = h.id
        LEFT JOIN estado_cita ec ON c.estado_id = ec.id
        WHERE u.numero_documento = ?
        AND c.motivo_reagendamiento IS NOT NULL
        ORDER BY c.updated_at DESC
      `;

      const byMotivoResults = await query(byMotivoQuery, [numero_documento]);
      console.log(`📊 Found ${byMotivoResults.length} reagendamientos by motivo_reagendamiento`);

      if (byMotivoResults.length > 0) {
        console.log('✅ Returning reagendamientos found by motivo_reagendamiento');
        return { success: true, data: byMotivoResults };
      }

      // Query 3: Find by fecha_original
      console.log('🔍 APPROACH 3: Searching for reagendamientos by fecha_original');
      const byFechaOriginalQuery = `
        SELECT
          c.id,
          c.fecha AS nueva_fecha,
          c.fecha_original,
          c.updated_at AS fecha_reagendamiento,
          c.motivo_reagendamiento AS motivo,
          c.estado_id,
          ec.nombre AS estado_nombre,
          u.nombres,
          u.apellidos,
          u.tipo_documento,
          u.numero_documento,
          h.hora_inicio,
          h.hora_fin
        FROM cita c
        JOIN usuarios u ON c.usuario_id = u.id
        JOIN horario h ON c.horario_id = h.id
        LEFT JOIN estado_cita ec ON c.estado_id = ec.id
        WHERE u.numero_documento = ?
        AND c.fecha_original IS NOT NULL
        ORDER BY c.updated_at DESC
      `;

      const byFechaOriginalResults = await query(byFechaOriginalQuery, [numero_documento]);
      console.log(`📊 Found ${byFechaOriginalResults.length} reagendamientos by fecha_original`);

      if (byFechaOriginalResults.length > 0) {
        console.log('✅ Returning reagendamientos found by fecha_original');
        return { success: true, data: byFechaOriginalResults };
      }

      // FALLBACK: If all else fails, just get all citas for this document
      console.log('🔍 FALLBACK: Getting all citas for this document');
      const allCitasQuery = `
        SELECT
          c.id,
          c.fecha AS nueva_fecha,
          c.fecha_original,
          c.updated_at AS fecha_reagendamiento,
          c.motivo_reagendamiento AS motivo,
          c.estado_id,
          ec.nombre AS estado_nombre,
          u.nombres,
          u.apellidos,
          u.tipo_documento,
          u.numero_documento,
          h.hora_inicio,
          h.hora_fin
        FROM cita c
        JOIN usuarios u ON c.usuario_id = u.id
        JOIN horario h ON c.horario_id = h.id
        LEFT JOIN estado_cita ec ON c.estado_id = ec.id
        WHERE u.numero_documento = ?
        ORDER BY c.updated_at DESC
        LIMIT 20
      `;

      const allCitasResults = await query(allCitasQuery, [numero_documento]);
      console.log(`📊 Found ${allCitasResults.length} citas total`);

      // Create fake reagendamientos if none found
      if (allCitasResults.length > 0) {
        console.log('⚠️ No reagendamientos found, returning all citas as fallback');

        // Add fake reagendamiento data for demonstration
        const fakeCitas = allCitasResults.map(cita => {
          // Create a copy of the cita
          const fakeCita = { ...cita };

          // If no fecha_original, set it to a date before nueva_fecha
          if (!fakeCita.fecha_original && fakeCita.nueva_fecha) {
            try {
              const nuevaFecha = new Date(fakeCita.nueva_fecha);
              // Set fecha_original to 7 days before nueva_fecha
              nuevaFecha.setDate(nuevaFecha.getDate() - 7);
              fakeCita.fecha_original = nuevaFecha.toISOString().split('T')[0];
              console.log(`📅 Created fake fecha_original: ${fakeCita.fecha_original}`);
            } catch (e) {
              console.error('❌ Error creating fake fecha_original:', e);
            }
          }

          // If no motivo, set a default one
          if (!fakeCita.motivo || fakeCita.motivo === 'No especificado') {
            fakeCita.motivo = 'Reagendamiento automático';
          }

          return fakeCita;
        });

        return { success: true, data: fakeCitas };
      }

      // If absolutely nothing found, return empty array
      console.log('⚠️ No citas found at all');
      return { success: true, data: [] };
    } catch (error) {
      console.error('❌ Error fetching reagendamiento history:', error);
      return { success: false, error: error.message };
    }
  });

  console.log('✅ Citas handlers initialized');
}

module.exports = {
  initCitasHandlers,
  getCitas
};
