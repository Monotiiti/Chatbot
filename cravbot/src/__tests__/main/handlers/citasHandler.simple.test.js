const { ipcMain } = require('electron');
const { initCitasHandlers, getCitas } = require('../../../main/handlers/citasHandler');

// Mock de las dependencias
jest.mock('electron', () => ({
  ipcMain: {
    handle: jest.fn(),
    removeHandler: jest.fn()
  }
}));

// Mock de mysql
const mockQuery = jest.fn().mockResolvedValue([]);
jest.mock('../../../main/db/mysql', () => ({
  query: mockQuery
}));

describe('Citas Handler', () => {
  beforeEach(() => {
    // Limpiar mocks antes de cada prueba
    jest.clearAllMocks();
    
    // Restablecer el comportamiento predeterminado del mock
    mockQuery.mockResolvedValue([]);
  });
  
  it('debería existir', () => {
    const citasHandler = require('../../../main/handlers/citasHandler');
    expect(citasHandler).toBeDefined();
    expect(citasHandler.initCitasHandlers).toBeDefined();
    expect(citasHandler.getCitas).toBeDefined();
  });
  
  describe('initCitasHandlers', () => {
    it('debería registrar todos los manejadores IPC', () => {
      initCitasHandlers();
      
      // Verificar que se registraron todos los manejadores
      expect(ipcMain.handle).toHaveBeenCalledWith('get-citas', expect.any(Function));
      expect(ipcMain.handle).toHaveBeenCalledWith('get-cita-by-id', expect.any(Function));
      expect(ipcMain.handle).toHaveBeenCalledWith('crear-cita', expect.any(Function));
      expect(ipcMain.handle).toHaveBeenCalledWith('actualizar-cita', expect.any(Function));
      expect(ipcMain.handle).toHaveBeenCalledWith('reagendar-cita', expect.any(Function));
      expect(ipcMain.handle).toHaveBeenCalledWith('cancelar-cita', expect.any(Function));
      expect(ipcMain.handle).toHaveBeenCalledWith('eliminar-cita', expect.any(Function));
      expect(ipcMain.handle).toHaveBeenCalledWith('get-citas-by-date-range', expect.any(Function));
    });
  });
  
  describe('getCitas', () => {
    it('debería devolver todas las citas cuando la consulta es exitosa', async () => {
      // Mock de datos de citas
      const mockCitas = [
        {
          id: 1,
          usuario_id: 1,
          fecha: '2023-05-15',
          dia_id: 1,
          horario_id: 1,
          estado_id: 1,
          nombres: 'Juan',
          apellidos: 'Pérez',
          entidad_nombre: 'Entidad 1'
        },
        {
          id: 2,
          usuario_id: 2,
          fecha: '2023-05-16',
          dia_id: 2,
          horario_id: 2,
          estado_id: 1,
          nombres: 'María',
          apellidos: 'González',
          entidad_nombre: 'Entidad 2'
        }
      ];
      
      mockQuery.mockResolvedValue(mockCitas);
      
      const result = await getCitas();
      
      expect(mockQuery).toHaveBeenCalled();
      expect(result).toEqual({
        success: true,
        data: mockCitas
      });
    });
    
    it('debería manejar errores en la consulta', async () => {
      const error = new Error('Error en la consulta');
      mockQuery.mockRejectedValue(error);
      
      const result = await getCitas();
      
      expect(mockQuery).toHaveBeenCalled();
      expect(result).toEqual({
        success: false,
        error: 'Error en la consulta'
      });
    });
  });
});
