const { ipcMain } = require('electron');
const { query } = require('../db/mysql');

/**
 * Initialize all IPC handlers for usuarios (users)
 */
function initUsuariosHandlers() {
  // Get all users
  ipcMain.handle('get-usuarios', async () => {
    try {
      const usuarios = await query('SELECT * FROM usuarios');
      return { success: true, data: usuarios };
    } catch (error) {
      console.error('Error fetching usuarios:', error);
      return { success: false, error: error.message };
    }
  });

  // Get user by ID
  ipcMain.handle('get-usuario-by-id', async (event, id) => {
    try {
      const usuario = await query('SELECT * FROM usuarios WHERE id = ?', [id]);
      return { success: true, data: usuario[0] || null };
    } catch (error) {
      console.error(`Error fetching usuario with ID ${id}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Search user by documento
  ipcMain.handle('search-usuario-by-documento', async (event, documento) => {
    try {
      const usuario = await query('SELECT * FROM usuarios WHERE numero_documento = ?', [documento]);
      return { success: true, data: usuario[0] || null };
    } catch (error) {
      console.error(`Error searching usuario with documento ${documento}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Create new user
  ipcMain.handle('crear-usuario', async (event, userData) => {
    try {
      // Validate userData exists
      if (!userData) {
        console.error('Error: userData is undefined or null');
        return { success: false, error: 'Datos de usuario no proporcionados' };
      }

      const { nombres, apellidos, tipo_documento, numero_documento, contacto, tipo_consulta_id, entidad_id } = userData;

      // Validate required fields
      if (!nombres || !apellidos || !tipo_documento || !numero_documento) {
        console.error('Error: Missing required fields', { nombres, apellidos, tipo_documento, numero_documento });
        return {
          success: false,
          error: 'Los campos nombres, apellidos, tipo_documento y numero_documento son obligatorios'
        };
      }

      // Log all parameters for debugging
      console.log('Creating user with parameters:', {
        nombres,
        apellidos,
        tipo_documento,
        numero_documento,
        contacto,
        tipo_consulta_id: tipo_consulta_id || null,
        entidad_id: entidad_id || null
      });

      // Insert user with numero_documento
      const result = await query(
        'INSERT INTO usuarios (nombres, apellidos, tipo_documento, numero_documento, contacto, tipo_consulta_id, entidad_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          nombres,
          apellidos,
          tipo_documento,
          numero_documento,
          contacto || '', // Empty string instead of undefined
          tipo_consulta_id !== undefined ? tipo_consulta_id : null,
          entidad_id !== undefined ? entidad_id : null
        ]
      );

      return {
        success: true,
        data: {
          id: result.insertId,
          nombres,
          apellidos,
          tipo_documento,
          numero_documento,
          contacto: contacto || '',
          tipo_consulta_id: tipo_consulta_id !== undefined ? tipo_consulta_id : null,
          entidad_id: entidad_id !== undefined ? entidad_id : null
        }
      };
    } catch (error) {
      console.error('Error creating usuario:', error);
      return { success: false, error: error.message };
    }
  });

  // Update existing user
  ipcMain.handle('actualizar-usuario', async (event, userData) => {
    try {
      // Validate userData exists
      if (!userData) {
        console.error('Error: userData is undefined or null');
        return { success: false, error: 'Datos de usuario no proporcionados' };
      }

      const { id, nombres, apellidos, tipo_documento, numero_documento, contacto, tipo_consulta_id, entidad_id } = userData;

      // Validate required fields
      if (!id || !nombres || !apellidos || !tipo_documento || !numero_documento) {
        console.error('Error: Missing required fields', { id, nombres, apellidos, tipo_documento, numero_documento });
        return {
          success: false,
          error: 'Los campos id, nombres, apellidos, tipo_documento y numero_documento son obligatorios'
        };
      }

      // Log all parameters for debugging
      console.log('Updating user with parameters:', {
        id,
        nombres,
        apellidos,
        tipo_documento,
        numero_documento,
        contacto,
        tipo_consulta_id: tipo_consulta_id !== undefined ? tipo_consulta_id : null,
        entidad_id: entidad_id !== undefined ? entidad_id : null
      });

      // Update user with numero_documento
      await query(
        'UPDATE usuarios SET nombres = ?, apellidos = ?, tipo_documento = ?, numero_documento = ?, contacto = ?, tipo_consulta_id = ?, entidad_id = ? WHERE id = ?',
        [
          nombres,
          apellidos,
          tipo_documento,
          numero_documento,
          contacto || '', // Empty string instead of undefined
          tipo_consulta_id !== undefined ? tipo_consulta_id : null,
          entidad_id !== undefined ? entidad_id : null,
          id
        ]
      );

      return {
        success: true,
        data: {
          id,
          nombres,
          apellidos,
          tipo_documento,
          numero_documento,
          contacto: contacto || '',
          tipo_consulta_id: tipo_consulta_id !== undefined ? tipo_consulta_id : null,
          entidad_id: entidad_id !== undefined ? entidad_id : null
        }
      };
    } catch (error) {
      console.error(`Error updating usuario with ID ${userData?.id || 'unknown'}:`, error);
      return { success: false, error: error.message };
    }
  });

  // Delete user
  ipcMain.handle('eliminar-usuario', async (event, id) => {
    try {
      await query('DELETE FROM usuarios WHERE id = ?', [id]);
      return { success: true, data: { id } };
    } catch (error) {
      console.error(`Error deleting usuario with ID ${id}:`, error);
      return { success: false, error: error.message };
    }
  });

  console.log('Usuarios handlers initialized');
}

module.exports = {
  initUsuariosHandlers
};
