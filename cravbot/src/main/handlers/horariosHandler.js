const { ipcMain } = require('electron');
const { query } = require('../db/mysql');

/**
 * Handler for get-horarios
 */
async function getHorarios() {
  console.log('🕒 Handler getHorarios called');
  try {
    const horarios = await query('SELECT * FROM horario ORDER BY id');
    console.log(`✅ Successfully fetched ${horarios.length} horarios`);
    return { success: true, data: horarios };
  } catch (error) {
    console.error('❌ Error fetching horarios:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Handler for get-horario-by-id
 */
async function getHorarioById(_, id) {
  console.log('🕒 Handler getHorarioById called with ID:', id);
  try {
    const horario = await query('SELECT * FROM horario WHERE id = ?', [id]);
    console.log(`✅ Successfully fetched horario with ID ${id}`);
    return { success: true, data: horario[0] || null };
  } catch (error) {
    console.error(`❌ Error fetching horario with ID ${id}:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Handler for get-horarios-by-dia
 */
async function getHorariosByDia(_, diaId) {
  console.log('🕒 Handler getHorariosByDia called with day ID:', diaId);
  try {
    const horarios = await query('SELECT * FROM horario WHERE id_dia = ? ORDER BY hora_inicio', [diaId]);
    console.log(`✅ Successfully fetched ${horarios.length} horarios for day ID ${diaId}`);
    return { success: true, data: horarios };
  } catch (error) {
    console.error(`❌ Error fetching horarios for day ID ${diaId}:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Handler for get-horarios-disponibles
 */
async function getHorariosDisponibles(_, { fecha, diaId }) {
  console.log('🕒 Handler getHorariosDisponibles called with date:', fecha);
  try {
    // First get all schedules for the day
    const allHorarios = await query('SELECT * FROM horario ORDER BY hora_inicio');

    // Then get all appointments for the date
    const citasOcupadas = await query(`
      SELECT c.horario_id
      FROM cita c
      WHERE c.fecha = ? AND c.estado_id != 3
    `, [fecha]);

    // Filter out occupied schedules
    const horariosOcupados = citasOcupadas.map(cita => cita.horario_id);
    const horariosDisponibles = allHorarios.filter(horario => !horariosOcupados.includes(horario.id));

    console.log(`✅ Successfully fetched ${horariosDisponibles.length} available horarios for date ${fecha}`);
    return { success: true, data: horariosDisponibles };
  } catch (error) {
    console.error(`❌ Error fetching available schedules for date ${fecha}:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Initialize all IPC handlers for horarios (schedules)
 */
function initHorariosHandlers() {
  // Register all handlers
  ipcMain.handle('get-horarios', getHorarios);
  ipcMain.handle('get-horario-by-id', getHorarioById);
  ipcMain.handle('get-horarios-by-dia', getHorariosByDia);
  ipcMain.handle('get-horarios-disponibles', getHorariosDisponibles);

  console.log('✅ Horarios handlers initialized');
}

module.exports = {
  initHorariosHandlers,
  getHorarios,
  getHorarioById,
  getHorariosByDia,
  getHorariosDisponibles
};
