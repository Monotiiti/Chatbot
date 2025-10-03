// Este archivo se ejecutará antes de cada prueba
// Aquí podemos configurar mocks globales o configuraciones específicas para las pruebas

// Mock para electron
jest.mock('electron', () => {
  return {
    app: {
      getPath: jest.fn().mockReturnValue('/ruta/temporal'),
      on: jest.fn(),
      whenReady: jest.fn().mockResolvedValue({}),
      quit: jest.fn()
    },
    BrowserWindow: jest.fn().mockImplementation(() => ({
      loadFile: jest.fn(),
      on: jest.fn(),
      webContents: {
        openDevTools: jest.fn()
      }
    })),
    ipcMain: {
      handle: jest.fn(),
      on: jest.fn(),
      removeHandler: jest.fn()
    }
  };
});

// Mock para mysql2/promise
jest.mock('mysql2/promise', () => {
  const mockPool = {
    getConnection: jest.fn().mockResolvedValue({
      release: jest.fn()
    }),
    execute: jest.fn().mockResolvedValue([[], []]),
    query: jest.fn().mockResolvedValue([[], []]),
    end: jest.fn().mockResolvedValue({})
  };

  return {
    createPool: jest.fn().mockReturnValue(mockPool)
  };
});

// Mock para dotenv
jest.mock('dotenv', () => ({
  config: jest.fn()
}));

// Mock para electron-is-dev ya no es necesario - removido

// Configuración global para evitar errores de console.log en las pruebas
global.console = {
  ...console,
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn()
};
