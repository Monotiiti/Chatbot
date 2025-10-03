const { ipcMain } = require('electron');
const { query } = require('../db/mysql');

/**
 * Handler for get-entidades
 */
async function getEntidades() {
  console.log('🏢 Handler getEntidades called');
  try {
    const entidades = await query('SELECT * FROM entidad ORDER BY nombre');
    console.log(`✅ Successfully fetched ${entidades.length} entidades`);
    return { success: true, data: entidades };
  } catch (error) {
    console.error('❌ Error fetching entidades:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Handler for get-tipos-consulta
 */
async function getTiposConsulta() {
  console.log('📋 Handler getTiposConsulta called');
  try {
    const tiposConsulta = await query('SELECT * FROM tipo_consulta ORDER BY nombre');
    console.log(`✅ Successfully fetched ${tiposConsulta.length} tipos de consulta`);
    return { success: true, data: tiposConsulta };
  } catch (error) {
    console.error('❌ Error fetching tipos de consulta:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get consultation type ID by name only (fallback)
 * @param {string} nombre - Consultation type name
 * @returns {Promise<number|null>} - Consultation type ID or null if not found
 */
async function getTipoConsultaIdByNombre(nombre) {
  console.log('📋 Getting tipo_consulta ID for:', nombre, '(without entidad)');
  try {
    const tiposConsulta = await query('SELECT id FROM tipo_consulta WHERE nombre = ? LIMIT 1', [nombre]);

    if (tiposConsulta && tiposConsulta.length > 0) {
      console.log(`✅ Found tipo_consulta ID ${tiposConsulta[0].id} for "${nombre}"`);
      return tiposConsulta[0].id;
    }

    console.log(`⚠️ No tipo_consulta found with name "${nombre}"`);
    return null;
  } catch (error) {
    console.error(`❌ Error getting tipo_consulta ID for "${nombre}":`, error);
    return null;
  }
}

/**
 * Handler for get-estados-cita
 */
async function getEstadosCita() {
  console.log('🔄 Handler getEstadosCita called');
  try {
    const estadosCita = await query('SELECT * FROM estado_cita ORDER BY nombre');
    console.log(`✅ Successfully fetched ${estadosCita.length} estados de cita`);
    return { success: true, data: estadosCita };
  } catch (error) {
    console.error('❌ Error fetching estados de cita:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Handler for get-dias
 */
async function getDias() {
  console.log('📆 Handler getDias called');
  try {
    const dias = await query('SELECT * FROM dias ORDER BY id');
    console.log(`✅ Successfully fetched ${dias.length} dias`);
    return { success: true, data: dias };
  } catch (error) {
    console.error('❌ Error fetching dias:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Initialize all IPC handlers for auxiliary tables
 */
function initAuxiliaresHandlers() {
  // Register all handlers
  ipcMain.handle('get-entidades', getEntidades);
  ipcMain.handle('get-tipos-consulta', getTiposConsulta);
  ipcMain.handle('get-estados-cita', getEstadosCita);
  ipcMain.handle('get-dias', getDias);

  console.log('✅ Auxiliares handlers initialized');
}

module.exports = {
  initAuxiliaresHandlers,
  getEntidades,
  getTiposConsulta,
  getEstadosCita,
  getDias
};
