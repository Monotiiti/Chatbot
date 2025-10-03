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

  describe('get-cita-by-id handler', () => {
    it('debería obtener una cita por su ID', async () => {
      // Configurar el mock para simular la llamada al manejador
      const mockCita = [{
        id: 1,
        usuario_id: 1,
        fecha: '2023-05-15',
        dia_id: 1,
        horario_id: 1,
        estado_id: 1,
        nombres: 'Juan',
        apellidos: 'Pérez'
      }];

      mockQuery.mockResolvedValue(mockCita);

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'get-cita-by-id')[1];

      // Llamar al manejador directamente
      const result = await handler({}, 1);

      expect(mockQuery).toHaveBeenCalledWith(expect.any(String), [1]);
      expect(result).toEqual({
        success: true,
        data: mockCita[0]
      });
    });

    it('debería manejar el caso de cita no encontrada', async () => {
      query.mockImplementation(() => Promise.resolve([]));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'get-cita-by-id')[1];

      // Llamar al manejador directamente
      const result = await handler({}, 999);

      expect(query).toHaveBeenCalledWith(expect.any(String), [999]);
      expect(result).toEqual({
        success: true,
        data: null
      });
    });
  });

  describe('crear-cita handler', () => {
    it('debería crear una nueva cita con datos válidos', async () => {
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
      query.mockImplementation(() => Promise.resolve({ insertId: 5 }));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'crear-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, citaData);

      // Restaurar el método original
      Date.prototype.getDay = originalGetDay;

      expect(query).toHaveBeenCalledWith(expect.any(String), expect.any(Array));
      expect(result.success).toBe(true);
      expect(result.data.id).toBe(5);
    });

    it('debería validar campos obligatorios', async () => {
      const citaData = {
        // Falta usuario_id
        fecha: '2023-05-15',
        dia_id: 1,
        horario_id: 1
      };

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'crear-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, citaData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Todos los campos son obligatorios');
    });

    it('debería validar que el día coincida con la fecha', async () => {
      const citaData = {
        usuario_id: 1,
        fecha: '2023-05-15', // Lunes
        dia_id: 2, // Martes - no coincide
        horario_id: 1,
        estado_id: 1
      };

      // Mock para Date.prototype.getDay
      const originalGetDay = Date.prototype.getDay;
      Date.prototype.getDay = jest.fn().mockReturnValue(1); // 1 = Lunes

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'crear-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, citaData);

      // Restaurar el método original
      Date.prototype.getDay = originalGetDay;

      expect(result.success).toBe(false);
      expect(result.error).toContain('no coincide con el día de la fecha');
    });

    it('debería rechazar citas para los domingos', async () => {
      const citaData = {
        usuario_id: 1,
        fecha: '2023-05-14', // Domingo
        dia_id: 0, // Domingo (valor inválido, debería ser 1-6)
        horario_id: 1,
        estado_id: 1
      };

      // Mock para Date.prototype.getDay
      const originalGetDay = Date.prototype.getDay;
      Date.prototype.getDay = jest.fn().mockReturnValue(0); // 0 = Domingo

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'crear-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, citaData);

      // Restaurar el método original
      Date.prototype.getDay = originalGetDay;

      expect(result.success).toBe(false);
      // El error puede ser por día inválido (0) o por ser domingo
      expect(result.error).toMatch(/No se pueden (crear|programar) citas para los domingos|seleccione un día entre lunes y sábado/);
    });
  });

  describe('reagendar-cita handler', () => {
    it('debería reagendar una cita existente', async () => {
      const reagendamientoData = {
        citaId: 1,
        nuevaFecha: '2023-05-22', // Lunes
        nuevoHorarioId: 2,
        dia_id: 1, // Lunes
        motivo: 'Cambio de horario'
      };

      // Mock para Date.prototype.getDay
      const originalGetDay = Date.prototype.getDay;
      Date.prototype.getDay = jest.fn().mockReturnValue(1); // 1 = Lunes

      // Mock para simular la consulta de estado
      query.mockImplementationOnce(() => Promise.resolve([{ id: 4 }])); // Estado "Reagendada"

      // Mock para simular la consulta de columnas
      query.mockImplementationOnce(() => Promise.resolve([
        { COLUMN_NAME: 'id' },
        { COLUMN_NAME: 'usuario_id' },
        { COLUMN_NAME: 'fecha' },
        { COLUMN_NAME: 'dia_id' },
        { COLUMN_NAME: 'horario_id' },
        { COLUMN_NAME: 'estado_id' },
        { COLUMN_NAME: 'motivo_reagendamiento' }
      ]));

      // Mock para simular la actualización exitosa
      query.mockImplementationOnce(() => Promise.resolve({ affectedRows: 1 }));

      // Mock para simular la actualización del motivo
      query.mockImplementationOnce(() => Promise.resolve({ affectedRows: 1 }));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'reagendar-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, reagendamientoData);

      // Restaurar el método original
      Date.prototype.getDay = originalGetDay;

      expect(query).toHaveBeenCalledTimes(4);
      expect(result.success).toBe(true);
      expect(result.data.id).toBe(1);
      expect(result.data.fecha).toBe('2023-05-22');
      expect(result.data.horario_id).toBe(2);
      expect(result.data.estado_id).toBe(4);
      expect(result.data.motivo).toBe('Cambio de horario');
    });

    it('debería validar campos obligatorios', async () => {
      const reagendamientoData = {
        // Falta citaId
        nuevaFecha: '2023-05-22',
        nuevoHorarioId: 2
      };

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'reagendar-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, reagendamientoData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Todos los campos son obligatorios');
    });

    it('debería rechazar reagendamientos para los domingos', async () => {
      const reagendamientoData = {
        citaId: 1,
        nuevaFecha: '2023-05-21', // Domingo
        nuevoHorarioId: 2,
        dia_id: 0 // Domingo
      };

      // Mock para Date.prototype.getDay
      const originalGetDay = Date.prototype.getDay;
      Date.prototype.getDay = jest.fn().mockReturnValue(0); // 0 = Domingo

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'reagendar-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, reagendamientoData);

      // Restaurar el método original
      Date.prototype.getDay = originalGetDay;

      expect(result.success).toBe(false);
      expect(result.error).toContain('No se pueden reagendar citas para los domingos');
    });
  });

  describe('cancelar-cita handler', () => {
    it('debería cancelar una cita existente', async () => {
      const cancelacionData = {
        citaId: 1,
        motivo: 'No disponible',
        observaciones: 'El cliente solicitó la cancelación'
      };

      // Mock para simular la consulta de estado
      query.mockImplementationOnce(() => Promise.resolve([{ id: 3 }])); // Estado "Cancelada"

      // Mock para simular la consulta de columnas
      query.mockImplementationOnce(() => Promise.resolve([
        { COLUMN_NAME: 'motivo_cancelacion' },
        { COLUMN_NAME: 'observaciones_cancelacion' }
      ]));

      // Mock para simular la actualización exitosa
      query.mockImplementationOnce(() => Promise.resolve({ affectedRows: 1 }));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'cancelar-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, cancelacionData);

      expect(query).toHaveBeenCalledTimes(3);
      expect(result.success).toBe(true);
      expect(result.data.id).toBe(1);
      expect(result.data.estado_id).toBe(3);
      expect(result.data.motivo_cancelacion).toBe('No disponible');
      expect(result.data.observaciones_cancelacion).toBe('El cliente solicitó la cancelación');
    });

    it('debería validar el ID de la cita', async () => {
      const cancelacionData = {
        // Falta citaId
        motivo: 'No disponible'
      };

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'cancelar-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, cancelacionData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('El ID de la cita es obligatorio');
    });

    it('debería manejar el caso de columnas faltantes', async () => {
      const cancelacionData = {
        citaId: 1,
        motivo: 'No disponible',
        observaciones: 'El cliente solicitó la cancelación'
      };

      // Mock para simular la consulta de estado
      query.mockImplementationOnce(() => Promise.resolve([{ id: 3 }])); // Estado "Cancelada"

      // Mock para simular la consulta de columnas (columnas no existen)
      query.mockImplementationOnce(() => Promise.resolve([]));

      // Mock para simular la creación de columnas
      query.mockImplementationOnce(() => Promise.resolve({ affectedRows: 1 }));
      query.mockImplementationOnce(() => Promise.resolve({ affectedRows: 1 }));

      // Mock para simular la actualización exitosa
      query.mockImplementationOnce(() => Promise.resolve({ affectedRows: 1 }));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'cancelar-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, cancelacionData);

      expect(query).toHaveBeenCalledTimes(5);
      expect(result.success).toBe(true);
    });
  });

  describe('eliminar-cita handler', () => {
    it('debería eliminar una cita existente', async () => {
      // Mock para simular la eliminación exitosa
      query.mockImplementation(() => Promise.resolve({ affectedRows: 1 }));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'eliminar-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, 1);

      expect(query).toHaveBeenCalledWith('DELETE FROM cita WHERE id = ?', [1]);
      expect(result.success).toBe(true);
      expect(result.data.id).toBe(1);
    });

    it('debería manejar errores en la eliminación', async () => {
      // Mock para simular un error
      const error = new Error('Error al eliminar');
      query.mockImplementation(() => Promise.reject(error));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'eliminar-cita')[1];

      // Llamar al manejador directamente
      const result = await handler({}, 1);

      expect(query).toHaveBeenCalledWith('DELETE FROM cita WHERE id = ?', [1]);
      expect(result.success).toBe(false);
      expect(result.error).toBe('Error al eliminar');
    });
  });

  describe('get-citas-by-date-range handler', () => {
    it('debería obtener citas en un rango de fechas', async () => {
      const dateRange = {
        startDate: '2023-05-01',
        endDate: '2023-05-31'
      };

      // Mock de datos de citas
      const mockCitas = [
        {
          id: 1,
          usuario_id: 1,
          fecha: '2023-05-15',
          dia_id: 1,
          horario_id: 1,
          estado_id: 1
        },
        {
          id: 2,
          usuario_id: 2,
          fecha: '2023-05-16',
          dia_id: 2,
          horario_id: 2,
          estado_id: 1
        }
      ];

      query.mockImplementation(() => Promise.resolve(mockCitas));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'get-citas-by-date-range')[1];

      // Llamar al manejador directamente
      const result = await handler({}, dateRange);

      expect(query).toHaveBeenCalledWith(expect.any(String), [dateRange.startDate, dateRange.endDate]);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockCitas);
    });

    it('debería manejar errores en la consulta', async () => {
      const dateRange = {
        startDate: '2023-05-01',
        endDate: '2023-05-31'
      };

      // Mock para simular un error
      const error = new Error('Error en la consulta');
      query.mockImplementation(() => Promise.reject(error));

      // Inicializar los manejadores
      initCitasHandlers();

      // Obtener el manejador registrado
      const handler = ipcMain.handle.mock.calls.find(call => call[0] === 'get-citas-by-date-range')[1];

      // Llamar al manejador directamente
      const result = await handler({}, dateRange);

      expect(query).toHaveBeenCalledWith(expect.any(String), [dateRange.startDate, dateRange.endDate]);
      expect(result.success).toBe(false);
      expect(result.error).toBe('Error en la consulta');
    });
  });
});
