const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// Usar método nativo de Electron en lugar de electron-is-dev
const isDev = !app.isPackaged;

// Database handlers
const { testConnection } = require('./db/mysql');
const { initUsuariosHandlers } = require('./handlers/usuariosHandler');
const { initCitasHandlers, getCitas } = require('./handlers/citasHandler');
const { initEmpleadosHandlers } = require('./handlers/empleadosHandler');
const { initAuxiliaresHandlers, getEntidades } = require('./handlers/auxiliaresHandler');
const { initHorariosHandlers, getHorarios } = require('./handlers/horariosHandler');
const { initExportHandlers, exportData } = require('./handlers/exportHandler');

let mainWindow;

// Función para obtener la ruta correcta de los archivos HTML
function getViewPath(viewFile) {
  console.log('🔍 getViewPath - isDev:', isDev, 'isPackaged:', app.isPackaged);

  if (isDev) {
    // En desarrollo, usar archivos desde la raíz del proyecto
    const devPath = path.join(__dirname, '../../', viewFile);
    console.log('🔍 Ruta desarrollo:', devPath);
    return devPath;
  } else {
    // En producción (empaquetado o build local)
    if (app.isPackaged) {
      // Cuando está empaquetado, buscar en resources/dist
      const resourcesPath = process.resourcesPath;
      const viewPath = path.join(resourcesPath, 'dist', viewFile);
      console.log('🔍 Ruta empaquetada:', viewPath);
      return viewPath;
    } else {
      // En build local (no empaquetado), usar dist
      const buildPath = path.join(__dirname, '../../dist', viewFile);
      console.log('🔍 Ruta build local:', buildPath);
      return buildPath;
    }
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    icon: path.join(__dirname, '../../assets/logo_alcaldia_neiva.png'),
    webPreferences: {
      nodeIntegration: false,          // Cambiado a false
      contextIsolation: true,          // Cambiado a true
      preload: path.join(__dirname, 'preload.js')  // Correcto
    }
  });

  const testHtmlPath = getViewPath('test.html');
  console.log('🔍 Cargando archivo principal:', testHtmlPath);
  mainWindow.loadFile(testHtmlPath);

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Initialize database connection and handlers
async function initializeDatabase() {
  try {
    // Test database connection
    const connected = await testConnection();

    if (connected) {
      try {
        // Initialize all handlers
        console.log('Initializing all handlers...');
        initUsuariosHandlers();
        initCitasHandlers();
        initEmpleadosHandlers();
        initAuxiliaresHandlers();
        initHorariosHandlers();
        initExportHandlers();

        // Manually register critical handlers to ensure they're available
        console.log('Manually registering critical handlers...');

        // Remove any existing handlers first
        ipcMain.removeHandler('get-entidades');
        ipcMain.removeHandler('get-horarios');
        ipcMain.removeHandler('get-citas');
        ipcMain.removeHandler('export-data');

        // Register handlers directly
        ipcMain.handle('get-entidades', getEntidades);
        ipcMain.handle('get-horarios', getHorarios);
        ipcMain.handle('get-citas', getCitas);
        ipcMain.handle('export-data', exportData);

        console.log('✅ Critical handlers registered manually');
        console.log('✅ All database handlers initialized successfully');

        return true;
      } catch (handlerError) {
        console.error('❌ Error initializing handlers:', handlerError);
        return false;
      }
    } else {
      console.error('❌ Failed to initialize database handlers due to connection issues');
      return false;
    }
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    return false;
  }
}

/**
 * Initialize the application
 */
async function initializeApp() {
  try {
    console.log('🚀 Initializing application...');

    // Initialize database first
    console.log('📊 Initializing database...');
    const dbSuccess = await initializeDatabase();
    console.log(`Database initialization ${dbSuccess ? '✅ successful' : '❌ failed'}`);

    // Create the main window
    console.log('🖥️ Creating main window...');
    createWindow();

    console.log('✅ Application initialization complete');
  } catch (error) {
    console.error('❌ Error during application initialization:', error);

    // Create window anyway to show error
    createWindow();
  }
}

// Wait for app to be ready, then initialize
app.whenReady().then(initializeApp);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// IPC handler for navigation
ipcMain.handle('navigate-to', async (_, view) => {
  console.log('🧭 Navegando a vista:', view);
  try {
    let viewFile;
    switch (view) {
      case 'citas':
        viewFile = 'test.html';
        break;
      case 'planeacion':
        viewFile = 'planning-view.html';
        break;
      case 'agendar-cita':
        viewFile = 'agendar-cita-view.html';
        break;
      case 'reagendar':
        viewFile = 'reagendamiento-view.html';
        break;
      case 'cancelar':
        viewFile = 'cancelar-cita-view.html';
        break;
      default:
        console.log('❌ Vista no reconocida:', view);
        viewFile = 'test.html';
    }

    const viewPath = getViewPath(viewFile);
    console.log('🔍 Cargando vista:', viewPath);
    mainWindow.loadFile(viewPath);
    return { success: true };
  } catch (error) {
    console.error('❌ Navigation error:', error);
    return { success: false, error: error.message };
  }
});

// Exportar funciones para pruebas
if (process.env.NODE_ENV === 'test') {
  module.exports = {
    createWindowForTest: createWindow,
    initializeDatabaseForTest: initializeDatabase,
    initializeAppForTest: initializeApp,
    setMainWindowForTest: (window) => {
      mainWindow = window;
    }
  };
}
