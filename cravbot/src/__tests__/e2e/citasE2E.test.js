/**
 * Pruebas de extremo a extremo para el flujo de citas
 * 
 * Estas pruebas simulan el flujo completo de un usuario desde la interfaz de usuario
 * hasta la base de datos, verificando que todo el sistema funciona correctamente.
 */

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { initCitasHandlers } = require('../../main/handlers/citasHandler');
const { initUsuariosHandlers } = require('../../main/handlers/usuariosHandler');
const { initHorariosHandlers } = require('../../main/handlers/horariosHandler');
const { initAuxiliaresHandlers } = require('../../main/handlers/auxiliaresHandler');
const mysql = require('../../main/db/mysql');

// Mock de las dependencias
jest.mock('electron', () => ({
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
      send: jest.fn(),
      on: jest.fn(),
      openDevTools: jest.fn()
    }
  })),
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn(),
    removeHandler: jest.fn()
  }
}));

// Mock de mysql
jest.mock('../../main/db/mysql', () => ({
  query: jest.fn(),
  testConnection: jest.fn().mockResolvedValue(true)
}));

describe('E2E: Flujo completo de citas', () => {
  let mainWindow;
  
  beforeEach(() => {
    // Limpiar mocks antes de cada prueba
    jest.clearAllMocks();
    
    // Crear una ventana principal simulada
    mainWindow = new BrowserWindow();
    
    // Inicializar todos los manejadores
    initCitasHandlers();
    initUsuariosHandlers();
    initHorariosHandlers();
    initAuxiliaresHandlers();
  });
  
  describe('Flujo: Agendar una cita', () => {
    it('debería completar el flujo de agendar una cita', async () => {
      // 1. Simular la carga de la vista de agendar cita
      mainWindow.loadFile('agendar-cita-view.html');
      expect(mainWindow.loadFile).toHaveBeenCalledWith('agendar-cita-view.html');
      
      // 2. Simular la búsqueda de un usuario por documento
      // Mock para simular que el usuario no existe
      mysql.query.mockResolvedValueOnce([]);
      
      // Obtener el manejador de buscar usuario por documento
      const getUsuarioByDocumentoHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-usuario-by-documento'
      )[1];
      
      // Llamar al manejador directamente
      const resultBusqueda = await getUsuarioByDocumentoHandler({}, {
        tipo_documento: 'CC',
        numero_documento: '12345678'
      });
      
      // Verificar que el usuario no se encontró
      expect(resultBusqueda.success).toBe(true);
      expect(resultBusqueda.data).toBeNull();
      
      // 3. Simular la obtención de entidades para el formulario
      // Mock para simular la consulta de entidades
      mysql.query.mockResolvedValueOnce([
        { id: 1, nombre: 'Entidad 1' },
        { id: 2, nombre: 'Entidad 2' }
      ]);
      
      // Obtener el manejador de obtener entidades
      const getEntidadesHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-entidades'
      )[1];
      
      // Llamar al manejador directamente
      const resultEntidades = await getEntidadesHandler();
      
      // Verificar que se obtuvieron las entidades
      expect(resultEntidades.success).toBe(true);
      expect(resultEntidades.data.length).toBe(2);
      
      // 4. Simular la obtención de tipos de consulta para el formulario
      // Mock para simular la consulta de tipos de consulta
      mysql.query.mockResolvedValueOnce([
        { id: 1, nombre: 'Consulta 1' },
        { id: 2, nombre: 'Consulta 2' }
      ]);
      
      // Obtener el manejador de obtener tipos de consulta
      const getTiposConsultaHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-tipos-consulta'
      )[1];
      
      // Llamar al manejador directamente
      const resultTiposConsulta = await getTiposConsultaHandler();
      
      // Verificar que se obtuvieron los tipos de consulta
      expect(resultTiposConsulta.success).toBe(true);
      expect(resultTiposConsulta.data.length).toBe(2);
      
      // 5. Simular la creación de un nuevo usuario
      // Mock para simular la inserción exitosa
      mysql.query.mockResolvedValueOnce({ insertId: 10 });
      
      // Obtener el manejador de crear usuario
      const crearUsuarioHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'crear-usuario'
      )[1];
      
      // Llamar al manejador directamente
      const usuarioData = {
        nombres: 'Juan',
        apellidos: 'Pérez',
        tipo_documento: 'CC',
        numero_documento: '12345678',
        contacto: '3001234567',
        entidad_id: 1,
        tipo_consulta_id: 1
      };
      
      const resultCrearUsuario = await crearUsuarioHandler({}, usuarioData);
      
      // Verificar que el usuario se creó correctamente
      expect(resultCrearUsuario.success).toBe(true);
      expect(resultCrearUsuario.data.id).toBe(10);
      
      // 6. Simular la obtención de días disponibles
      // Mock para simular la consulta de días
      mysql.query.mockResolvedValueOnce([
        { id: 1, nombre: 'Lunes' },
        { id: 2, nombre: 'Martes' },
        { id: 3, nombre: 'Miércoles' },
        { id: 4, nombre: 'Jueves' },
        { id: 5, nombre: 'Viernes' }
      ]);
      
      // Obtener el manejador de obtener días
      const getDiasHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-dias'
      )[1];
      
      // Llamar al manejador directamente
      const resultDias = await getDiasHandler();
      
      // Verificar que se obtuvieron los días
      expect(resultDias.success).toBe(true);
      expect(resultDias.data.length).toBe(5);
      
      // 7. Simular la obtención de horarios disponibles para una fecha
      // Mock para simular la consulta de todos los horarios
      mysql.query.mockResolvedValueOnce([
        { id: 1, hora_inicio: '08:00:00', hora_fin: '09:00:00' },
        { id: 2, hora_inicio: '09:00:00', hora_fin: '10:00:00' },
        { id: 3, hora_inicio: '10:00:00', hora_fin: '11:00:00' }
      ]);
      
      // Mock para simular la consulta de horarios ocupados
      mysql.query.mockResolvedValueOnce([
        { horario_id: 1 } // El horario 1 está ocupado
      ]);
      
      // Obtener el manejador de obtener horarios disponibles
      const getHorariosDisponiblesHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-horarios-disponibles'
      )[1];
      
      // Llamar al manejador directamente
      const resultHorariosDisponibles = await getHorariosDisponiblesHandler({}, {
        fecha: '2023-05-15',
        dia_id: 1
      });
      
      // Verificar que se obtuvieron los horarios disponibles
      expect(resultHorariosDisponibles.success).toBe(true);
      expect(resultHorariosDisponibles.data.length).toBe(2); // Solo 2 horarios disponibles (el 1 está ocupado)
      
      // 8. Simular la creación de una cita
      // Mock para Date.prototype.getDay
      const originalGetDay = Date.prototype.getDay;
      Date.prototype.getDay = jest.fn().mockReturnValue(1); // 1 = Lunes
      
      // Mock para simular la inserción exitosa
      mysql.query.mockResolvedValueOnce({ insertId: 5 });
      
      // Obtener el manejador de crear cita
      const crearCitaHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'crear-cita'
      )[1];
      
      // Llamar al manejador directamente
      const citaData = {
        usuario_id: 10,
        fecha: '2023-05-15', // Lunes
        dia_id: 1, // Lunes
        horario_id: 2, // 09:00 - 10:00
        estado_id: 1 // Activa
      };
      
      const resultCrearCita = await crearCitaHandler({}, citaData);
      
      // Verificar que la cita se creó correctamente
      expect(resultCrearCita.success).toBe(true);
      expect(resultCrearCita.data.id).toBe(5);
      
      // 9. Simular la navegación de vuelta a la vista principal
      // Obtener el manejador de navegación
      const navigateToHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'navigate-to'
      )[1];
      
      // Llamar al manejador directamente
      const resultNavegacion = await navigateToHandler({}, 'citas');
      
      // Verificar que se navegó correctamente
      expect(resultNavegacion.success).toBe(true);
      
      // Restaurar el método original
      Date.prototype.getDay = originalGetDay;
    });
  });
  
  describe('Flujo: Reagendar una cita', () => {
    it('debería completar el flujo de reagendar una cita', async () => {
      // 1. Simular la carga de la vista principal
      mainWindow.loadFile('test.html');
      expect(mainWindow.loadFile).toHaveBeenCalledWith('test.html');
      
      // 2. Simular la obtención de todas las citas
      // Mock para simular la consulta de citas
      mysql.query.mockResolvedValueOnce([
        {
          id: 5,
          usuario_id: 10,
          fecha: '2023-05-15',
          dia_id: 1,
          horario_id: 2,
          estado_id: 1,
          nombres: 'Juan',
          apellidos: 'Pérez',
          tipo_documento: 'CC',
          numero_documento: '12345678',
          contacto: '3001234567',
          entidad_nombre: 'Entidad 1',
          tipo_consulta_nombre: 'Consulta 1',
          estado_nombre: 'Activa',
          dia_nombre: 'Lunes',
          hora_inicio: '09:00:00',
          hora_fin: '10:00:00'
        }
      ]);
      
      // Obtener el manejador de obtener citas
      const getCitasHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-citas'
      )[1];
      
      // Llamar al manejador directamente
      const resultCitas = await getCitasHandler();
      
      // Verificar que se obtuvieron las citas
      expect(resultCitas.success).toBe(true);
      expect(resultCitas.data.length).toBe(1);
      
      // 3. Simular la navegación a la vista de reagendamiento
      // Obtener el manejador de navegación
      const navigateToHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'navigate-to'
      )[1];
      
      // Llamar al manejador directamente
      const resultNavegacion = await navigateToHandler({}, 'reagendar');
      
      // Verificar que se navegó correctamente
      expect(resultNavegacion.success).toBe(true);
      expect(mainWindow.loadFile).toHaveBeenCalledWith('reagendamiento-view.html');
      
      // 4. Simular la obtención de la cita a reagendar
      // Mock para simular la consulta de la cita
      mysql.query.mockResolvedValueOnce([
        {
          id: 5,
          usuario_id: 10,
          fecha: '2023-05-15',
          dia_id: 1,
          horario_id: 2,
          estado_id: 1,
          nombres: 'Juan',
          apellidos: 'Pérez'
        }
      ]);
      
      // Obtener el manejador de obtener cita por ID
      const getCitaByIdHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-cita-by-id'
      )[1];
      
      // Llamar al manejador directamente
      const resultCita = await getCitaByIdHandler({}, 5);
      
      // Verificar que se obtuvo la cita
      expect(resultCita.success).toBe(true);
      expect(resultCita.data.id).toBe(5);
      
      // 5. Simular la obtención de horarios disponibles para la nueva fecha
      // Mock para simular la consulta de todos los horarios
      mysql.query.mockResolvedValueOnce([
        { id: 1, hora_inicio: '08:00:00', hora_fin: '09:00:00' },
        { id: 2, hora_inicio: '09:00:00', hora_fin: '10:00:00' },
        { id: 3, hora_inicio: '10:00:00', hora_fin: '11:00:00' }
      ]);
      
      // Mock para simular la consulta de horarios ocupados
      mysql.query.mockResolvedValueOnce([
        { horario_id: 2 } // El horario 2 está ocupado
      ]);
      
      // Obtener el manejador de obtener horarios disponibles
      const getHorariosDisponiblesHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-horarios-disponibles'
      )[1];
      
      // Llamar al manejador directamente
      const resultHorariosDisponibles = await getHorariosDisponiblesHandler({}, {
        fecha: '2023-05-22',
        dia_id: 1
      });
      
      // Verificar que se obtuvieron los horarios disponibles
      expect(resultHorariosDisponibles.success).toBe(true);
      expect(resultHorariosDisponibles.data.length).toBe(2); // Solo 2 horarios disponibles (el 2 está ocupado)
      
      // 6. Simular el reagendamiento de la cita
      // Mock para Date.prototype.getDay
      const originalGetDay = Date.prototype.getDay;
      Date.prototype.getDay = jest.fn().mockReturnValue(1); // 1 = Lunes
      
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
      const reagendarCitaHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'reagendar-cita'
      )[1];
      
      // Llamar al manejador directamente
      const reagendamientoData = {
        citaId: 5,
        nuevaFecha: '2023-05-22', // Lunes
        nuevoHorarioId: 3, // 10:00 - 11:00
        dia_id: 1, // Lunes
        motivo: 'Cambio de horario'
      };
      
      const resultReagendamiento = await reagendarCitaHandler({}, reagendamientoData);
      
      // Verificar que la cita se reagendó correctamente
      expect(resultReagendamiento.success).toBe(true);
      expect(resultReagendamiento.data.id).toBe(5);
      expect(resultReagendamiento.data.fecha).toBe('2023-05-22');
      expect(resultReagendamiento.data.horario_id).toBe(3);
      expect(resultReagendamiento.data.estado_id).toBe(4);
      
      // 7. Simular la navegación de vuelta a la vista principal
      // Llamar al manejador directamente
      const resultNavegacionFinal = await navigateToHandler({}, 'citas');
      
      // Verificar que se navegó correctamente
      expect(resultNavegacionFinal.success).toBe(true);
      expect(mainWindow.loadFile).toHaveBeenCalledWith('test.html');
      
      // Restaurar el método original
      Date.prototype.getDay = originalGetDay;
    });
  });
  
  describe('Flujo: Cancelar una cita', () => {
    it('debería completar el flujo de cancelar una cita', async () => {
      // 1. Simular la carga de la vista principal
      mainWindow.loadFile('test.html');
      expect(mainWindow.loadFile).toHaveBeenCalledWith('test.html');
      
      // 2. Simular la obtención de todas las citas
      // Mock para simular la consulta de citas
      mysql.query.mockResolvedValueOnce([
        {
          id: 5,
          usuario_id: 10,
          fecha: '2023-05-22',
          dia_id: 1,
          horario_id: 3,
          estado_id: 4, // Reagendada
          nombres: 'Juan',
          apellidos: 'Pérez',
          tipo_documento: 'CC',
          numero_documento: '12345678',
          contacto: '3001234567',
          entidad_nombre: 'Entidad 1',
          tipo_consulta_nombre: 'Consulta 1',
          estado_nombre: 'Reagendada',
          dia_nombre: 'Lunes',
          hora_inicio: '10:00:00',
          hora_fin: '11:00:00',
          motivo_reagendamiento: 'Cambio de horario'
        }
      ]);
      
      // Obtener el manejador de obtener citas
      const getCitasHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-citas'
      )[1];
      
      // Llamar al manejador directamente
      const resultCitas = await getCitasHandler();
      
      // Verificar que se obtuvieron las citas
      expect(resultCitas.success).toBe(true);
      expect(resultCitas.data.length).toBe(1);
      
      // 3. Simular la navegación a la vista de cancelación
      // Obtener el manejador de navegación
      const navigateToHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'navigate-to'
      )[1];
      
      // Llamar al manejador directamente
      const resultNavegacion = await navigateToHandler({}, 'cancelar');
      
      // Verificar que se navegó correctamente
      expect(resultNavegacion.success).toBe(true);
      expect(mainWindow.loadFile).toHaveBeenCalledWith('cancelar-cita-view.html');
      
      // 4. Simular la obtención de la cita a cancelar
      // Mock para simular la consulta de la cita
      mysql.query.mockResolvedValueOnce([
        {
          id: 5,
          usuario_id: 10,
          fecha: '2023-05-22',
          dia_id: 1,
          horario_id: 3,
          estado_id: 4,
          nombres: 'Juan',
          apellidos: 'Pérez',
          motivo_reagendamiento: 'Cambio de horario'
        }
      ]);
      
      // Obtener el manejador de obtener cita por ID
      const getCitaByIdHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'get-cita-by-id'
      )[1];
      
      // Llamar al manejador directamente
      const resultCita = await getCitaByIdHandler({}, 5);
      
      // Verificar que se obtuvo la cita
      expect(resultCita.success).toBe(true);
      expect(resultCita.data.id).toBe(5);
      
      // 5. Simular la cancelación de la cita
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
      const cancelarCitaHandler = ipcMain.handle.mock.calls.find(
        call => call[0] === 'cancelar-cita'
      )[1];
      
      // Llamar al manejador directamente
      const cancelacionData = {
        citaId: 5,
        motivo: 'No disponible',
        observaciones: 'El cliente solicitó la cancelación'
      };
      
      const resultCancelacion = await cancelarCitaHandler({}, cancelacionData);
      
      // Verificar que la cita se canceló correctamente
      expect(resultCancelacion.success).toBe(true);
      expect(resultCancelacion.data.id).toBe(5);
      expect(resultCancelacion.data.estado_id).toBe(3);
      expect(resultCancelacion.data.motivo_cancelacion).toBe('No disponible');
      expect(resultCancelacion.data.observaciones_cancelacion).toBe('El cliente solicitó la cancelación');
      
      // 6. Simular la navegación de vuelta a la vista principal
      // Llamar al manejador directamente
      const resultNavegacionFinal = await navigateToHandler({}, 'citas');
      
      // Verificar que se navegó correctamente
      expect(resultNavegacionFinal.success).toBe(true);
      expect(mainWindow.loadFile).toHaveBeenCalledWith('test.html');
    });
  });
});
