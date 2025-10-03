const { ipcMain } = require('electron');
const { query } = require('../db/mysql');

/**
 * Initialize all IPC handlers for empleados (employees)
 */
function initEmpleadosHandlers() {
  // Get all employees
  ipcMain.handle('get-empleados', async () => {
    try {
      const empleados = await query('SELECT * FROM empleados');
      return { success: true, data: empleados };
    } catch (error) {
      console.error('Error fetching empleados:', error);
      return { success: false, error: error.message };
    }
  });

  // Get employee by ID
  ipcMain.handle('get-empleado-by-id', async (event, id) => {
    try {
      const empleado = await query('SELECT * FROM empleados WHERE id = ?', [id]);
      return { success: true, data: empleado[0] || null };
    } catch (error) {
      console.error(`Error fetching empleado with ID ${id}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Create new employee
  ipcMain.handle('crear-empleado', async (event, empleadoData) => {
    try {
      const {
        nombres,
        apellidos,
        tipo_documento,
        numero_documento,
        hora_entrada,
        hora_salida,
        dia_id
      } = empleadoData;

      // Validate required fields
      if (!nombres || !apellidos || !tipo_documento || !numero_documento || !hora_entrada || !hora_salida || !dia_id) {
        return {
          success: false,
          error: 'Todos los campos son obligatorios para crear un empleado. Por favor complete la información faltante.'
        };
      }

      // Validate dia_id is between 1 and 6
      const diaIdNum = parseInt(dia_id);
      if (isNaN(diaIdNum) || diaIdNum < 1 || diaIdNum > 6) {
        return {
          success: false,
          error: 'El día seleccionado no es válido. Debe ser un valor entre 1 (Lunes) y 6 (Sábado).'
        };
      }

      const result = await query(
        'INSERT INTO empleados (nombres, apellidos, tipo_documento, numero_documento, hora_entrada, hora_salida, dia_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [nombres, apellidos, tipo_documento, numero_documento, hora_entrada, hora_salida, diaIdNum]
      );

      return {
        success: true,
        data: { id: result.insertId, ...empleadoData }
      };
    } catch (error) {
      console.error('Error creating empleado:', error);
      return { success: false, error: error.message };
    }
  });

  // Update existing employee
  ipcMain.handle('actualizar-empleado', async (event, empleadoData) => {
    try {
      const {
        id,
        nombres,
        apellidos,
        tipo_documento,
        numero_documento,
        hora_entrada,
        hora_salida,
        dia_id
      } = empleadoData;

      // Validate required fields
      if (!id || !nombres || !apellidos || !tipo_documento || !numero_documento || !hora_entrada || !hora_salida || !dia_id) {
        return {
          success: false,
          error: 'Todos los campos son obligatorios para actualizar un empleado. Por favor complete la información faltante.'
        };
      }

      // Validate dia_id is between 1 and 6
      const diaIdNum = parseInt(dia_id);
      if (isNaN(diaIdNum) || diaIdNum < 1 || diaIdNum > 6) {
        return {
          success: false,
          error: 'El día seleccionado no es válido. Debe ser un valor entre 1 (Lunes) y 6 (Sábado).'
        };
      }

      await query(
        'UPDATE empleados SET nombres = ?, apellidos = ?, tipo_documento = ?, numero_documento = ?, hora_entrada = ?, hora_salida = ?, dia_id = ? WHERE id = ?',
        [nombres, apellidos, tipo_documento, numero_documento, hora_entrada, hora_salida, diaIdNum, id]
      );

      return { success: true, data: empleadoData };
    } catch (error) {
      console.error(`Error updating empleado with ID ${empleadoData.id}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Delete employee
  ipcMain.handle('eliminar-empleado', async (event, id) => {
    try {
      await query('DELETE FROM empleados WHERE id = ?', [id]);
      return { success: true, data: { id } };
    } catch (error) {
      console.error(`Error deleting empleado with ID ${id}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Get employee schedule based on dia_id
  ipcMain.handle('get-horario-empleado', async (event, empleadoId) => {
    try {
      // Get the employee first to get their dia_id
      const empleado = await query('SELECT * FROM empleados WHERE id = ?', [empleadoId]);

      if (!empleado || empleado.length === 0) {
        return { success: false, error: 'Empleado no encontrado' };
      }

      // Get the day information
      const dia = await query('SELECT * FROM dias WHERE id = ?', [empleado[0].dia_id]);

      // Get the horario information based on the employee's schedule
      const horario = await query(`
        SELECT h.*, d.nombre AS dia_nombre
        FROM horario h
        JOIN dias d ON h.id = d.id
        WHERE d.id = ?
        ORDER BY h.id
      `, [empleado[0].dia_id]);

      return { success: true, data: horario.length > 0 ? horario : [{
        id: empleado[0].dia_id,
        id_dia: empleado[0].dia_id,
        hora_inicio: empleado[0].hora_entrada,
        hora_fin: empleado[0].hora_salida,
        dia_nombre: dia.length > 0 ? dia[0].nombre : 'Desconocido'
      }] };
    } catch (error) {
      console.error(`Error fetching horario for empleado with ID ${empleadoId}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Update employee schedule (simplified to just update the employee record)
  ipcMain.handle('actualizar-horario-empleado', async (event, { empleadoId, horarios }) => {
    try {
      // Since horario table doesn't have a relation to empleados,
      // we'll just update the employee record with the new schedule
      if (!horarios || horarios.length === 0) {
        return {
          success: false,
          error: 'No se proporcionó información de horario válida'
        };
      }

      const horario = horarios[0]; // Take the first schedule entry
      const { id_dia, hora_inicio, hora_fin } = horario;

      // Validate required fields
      if (!id_dia || !hora_inicio || !hora_fin) {
        return {
          success: false,
          error: 'Todos los campos son obligatorios para actualizar el horario del empleado'
        };
      }

      // Validate dia_id is between 1 and 6
      const diaIdNum = parseInt(id_dia);
      if (isNaN(diaIdNum) || diaIdNum < 1 || diaIdNum > 6) {
        return {
          success: false,
          error: 'El día seleccionado no es válido. Debe ser un valor entre 1 (Lunes) y 6 (Sábado).'
        };
      }

      // Update the employee record with the new schedule
      await query(
        'UPDATE empleados SET dia_id = ?, hora_entrada = ?, hora_salida = ? WHERE id = ?',
        [diaIdNum, hora_inicio, hora_fin, empleadoId]
      );

      return { success: true, data: { empleadoId, horario } };
    } catch (error) {
      console.error(`Error updating horario for empleado with ID ${empleadoId}:`, error);
      return { success: false, error: error.message };
    }
  });

  console.log('Empleados handlers initialized');
}

module.exports = {
  initEmpleadosHandlers
};
