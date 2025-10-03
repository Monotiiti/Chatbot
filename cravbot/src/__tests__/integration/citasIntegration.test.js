/**
 * Pruebas de integración para el manejador de citas
 * 
 * Estas pruebas verifican la interacción entre el manejador de citas y la base de datos.
 * Utilizan mocks para simular la base de datos, pero prueban la integración entre los componentes.
 */

const { ipcMain } = require('electron');
const { initCitasHandlers, getCitas } = require('../../main/handlers/citasHandler');
const mysql = require('../../main/db/mysql');

// Mock de las dependencias
jest.mock('electron', () => ({
  ipcMain: {
    handle: jest.fn(),
    removeHandler: jest.fn()
  }
}));

// Mock parcial de mysql para permitir pruebas de integración
jest.mock('../../main/db/mysql', () => {
  const originalModule = jest.requireActual('../../main/db/mysql');
  
  return {
    ...originalModule,
    query: jest.fn(),
    testConnection: jest.fn().mockResolvedValue(true)
  };
});

describe('Integración: Citas Handler con Base de Datos', () => {
  beforeEach(() => {
    // Limpiar mocks antes de cada prueba
    jest.clearAllMocks();
  });
  
  describe('Flujo de trabajo: Crear, Consultar, Reagendar y Cancelar Cita', () => {
    it('debería completar el flujo completo de trabajo con citas', async () => {
      // 1. Inicializar los manejadores
      initCitasHandlers();
      
      // 2. Crear una cita
      const citaData = {
        usuario_id: 1,
        fecha: '2023-05-15', // Lunes
        dia_id: 1, // Lunes
        horario_id: 1,
        estado_id: 1
      };
      
      // Mock para Date.prototype.getDay
      const originalGetDay = Date.prototype.getDay;
      Date.prototype.getDay = jest.fn().mockReturnValue(1); // 1 = Lunes
      
      // Mock para simular la inserción exitosa
      mysql.query.mockResolvedValueOnce({ insertId: 5 });
      
      // Obtener el manejador de crear cita
      const crearCitaHandler = ipcMain.handle.mock.calls.find(call => call[0] === 'crear-cita')[1];
      
      // Llamar al manejador directamente
      const resultCreacion = await crearCitaHandler({}, citaData);
      
      // Verificar que la cita se creó correctamente
      expect(resultCreacion.success).toBe(true);
      expect(resultCreacion.data.id).toBe(5);
      
      // 3. Consultar la cita creada
      // Mock para simular la consulta exitosa
      const mockCita = [{
        id: 5,
        usuario_id: 1,
        fecha: '2023-05-15',
        dia_id: 1,
        horario_id: 1,
        estado_id: 1,
        nombres: 'Juan',
        apellidos: 'Pérez'
      }];
      
      mysql.query.mockResolvedValueOnce(mockCita);
      
      // Obtener el manejador de consultar cita
      const getCitaByIdHandler = ipcMain.handle.mock.calls.find(call => call[0] === 'get-cita-by-id')[1];
      
      // Llamar al manejador directamente
      const resultConsulta = await getCitaByIdHandler({}, 5);
      
      // Verificar que la cita se consultó correctamente
      expect(resultConsulta.success).toBe(true);
      expect(resultConsulta.data.id).toBe(5);
      
      // 4. Reagendar la cita
      const reagendamientoData = {
        citaId: 5,
        nuevaFecha: '2023-05-22', // Lunes
        nuevoHorarioId: 2,
        dia_id: 1, // Lunes
        motivo: 'Cambio de horario'
      };
      
      // Mock para simular la consulta de estado
      mysql.query.mockResolvedValueOnce([{ id: 4 }]); // Estado "Reagendada"
      
      // Mock para simular la consulta de columnas
      mysql.query.mockResolvedValueOnce([
        { COLUMN_NAME: 'id' },
        { COLUMN_NAME: 'usuario_id' },
        { COLUMN_NAME: 'fecha' },
        { COLUMN_NAME: 'dia_id' },
        { COLUMN_NAME: 'horario_id' },
        { COLUMN_NAME: 'estado_id' },
        { COLUMN_NAME: 'motivo_reagendamiento' }
      ]);
      
      // Mock para simular la actualización exitosa
      mysql.query.mockResolvedValueOnce({ affectedRows: 1 });
      
      // Mock para simular la actualización del motivo
      mysql.query.mockResolvedValueOnce({ affectedRows: 1 });
      
      // Obtener el manejador de reagendar cita
      const reagendarCitaHandler = ipcMain.handle.mock.calls.find(call => call[0] === 'reagendar-cita')[1];
      
      // Llamar al manejador directamente
      const resultReagendamiento = await reagendarCitaHandler({}, reagendamientoData);
      
      // Verificar que la cita se reagendó correctamente
      expect(resultReagendamiento.success).toBe(true);
      expect(resultReagendamiento.data.id).toBe(5);
      expect(resultReagendamiento.data.fecha).toBe('2023-05-22');
      expect(resultReagendamiento.data.horario_id).toBe(2);
      expect(resultReagendamiento.data.estado_id).toBe(4);
      
      // 5. Cancelar la cita
      const cancelacionData = {
        citaId: 5,
        motivo: 'No disponible',
        observaciones: 'El cliente solicitó la cancelación'
      };
      
      // Mock para simular la consulta de estado
      mysql.query.mockResolvedValueOnce([{ id: 3 }]); // Estado "Cancelada"
      
      // Mock para simular la consulta de columnas
      mysql.query.mockResolvedValueOnce([
        { COLUMN_NAME: 'motivo_cancelacion' },
        { COLUMN_NAME: 'observaciones_cancelacion' }
      ]);
      
      // Mock para simular la actualización exitosa
      mysql.query.mockResolvedValueOnce({ affectedRows: 1 });
      
      // Obtener el manejador de cancelar cita
      const cancelarCitaHandler = ipcMain.handle.mock.calls.find(call => call[0] === 'cancelar-cita')[1];
      
      // Llamar al manejador directamente
      const resultCancelacion = await cancelarCitaHandler({}, cancelacionData);
      
      // Verificar que la cita se canceló correctamente
      expect(resultCancelacion.success).toBe(true);
      expect(resultCancelacion.data.id).toBe(5);
      expect(resultCancelacion.data.estado_id).toBe(3);
      expect(resultCancelacion.data.motivo_cancelacion).toBe('No disponible');
      
      // Restaurar el método original
      Date.prototype.getDay = originalGetDay;
    });
  });
  
  describe('Integración con la base de datos', () => {
    it('debería manejar errores de conexión a la base de datos', async () => {
      // Simular un error de conexión
      const error = new Error('Error de conexión a la base de datos');
      mysql.query.mockRejectedValue(error);
      
      // Llamar a getCitas
      const result = await getCitas();
      
      // Verificar que se manejó el error correctamente
      expect(result.success).toBe(false);
      expect(result.error).toBe('Error de conexión a la base de datos');
    });
    
    it('debería manejar errores de consulta SQL', async () => {
      // Inicializar los manejadores
      initCitasHandlers();
      
      // Simular un error de consulta SQL
      const error = new Error('Error de sintaxis SQL');
      mysql.query.mockRejectedValue(error);
      
      // Obtener el manejador de consultar citas
      const getCitasHandler = ipcMain.handle.mock.calls.find(call => call[0] === 'get-citas')[1];
      
      // Llamar al manejador directamente
      const result = await getCitasHandler();
      
      // Verificar que se manejó el error correctamente
      expect(result.success).toBe(false);
      expect(result.error).toBe('Error de sintaxis SQL');
    });
  });
  
  describe('Integración con IPC', () => {
    it('debería registrar todos los manejadores IPC correctamente', () => {
      // Inicializar los manejadores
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
      
      // Verificar que cada manejador es una función
      ipcMain.handle.mock.calls.forEach(call => {
        expect(typeof call[1]).toBe('function');
      });
    });
  });
});
