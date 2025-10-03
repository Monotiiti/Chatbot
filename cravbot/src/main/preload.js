// Preload script
const { contextBridge, ipcRenderer } = require('electron');

// Confirmación de que preload.js está cargado
console.log('✅ Preload cargado correctamente');

// Exponer métodos protegidos al renderer process
contextBridge.exposeInMainWorld('api', {
  // Navegación entre vistas
  navigateTo: (view) => {
    console.log('🧭 Navegando a vista desde preload:', view);
    return ipcRenderer.invoke('navigate-to', view);
  },

  // ===== USUARIOS =====
  getUsuarios: () => {
    console.log('👥 Obteniendo usuarios');
    return ipcRenderer.invoke('get-usuarios');
  },
  getUsuarioById: (id) => {
    console.log('👤 Obteniendo usuario por ID:', id);
    return ipcRenderer.invoke('get-usuario-by-id', id);
  },
  searchUsuarioByDocumento: (documento) => {
    console.log('🔍 Buscando usuario por documento:', documento);
    return ipcRenderer.invoke('search-usuario-by-documento', documento);
  },
  crearUsuario: (userData) => {
    console.log('➕ Creando usuario:', userData);
    return ipcRenderer.invoke('crear-usuario', userData);
  },
  actualizarUsuario: (userData) => {
    console.log('✏️ Actualizando usuario:', userData);
    return ipcRenderer.invoke('actualizar-usuario', userData);
  },
  eliminarUsuario: (id) => {
    console.log('🗑️ Eliminando usuario:', id);
    return ipcRenderer.invoke('eliminar-usuario', id);
  },

  // ===== CITAS =====
  getCitas: () => {
    console.log('📅 Obteniendo citas');
    return ipcRenderer.invoke('get-citas');
  },
  getCitaById: (id) => {
    console.log('🔍 Obteniendo cita por ID:', id);
    return ipcRenderer.invoke('get-cita-by-id', id);
  },
  crearCita: (citaData) => {
    console.log('➕ Creando cita:', citaData);
    return ipcRenderer.invoke('crear-cita', citaData);
  },
  createAppointment: (appointmentData) => {
    console.log('➕ Creando cita (alias):', appointmentData);
    return ipcRenderer.invoke('crear-cita', appointmentData);
  },
  actualizarCita: (citaData) => {
    console.log('✏️ Actualizando cita:', citaData);
    return ipcRenderer.invoke('actualizar-cita', citaData);
  },
  eliminarCita: (id) => {
    console.log('🗑️ Eliminando cita:', id);
    return ipcRenderer.invoke('eliminar-cita', id);
  },
  reagendarCita: (data) => {
    console.log('🔄 Reagendando cita:', data);
    return ipcRenderer.invoke('reagendar-cita', data);
  },
  cancelarCita: (id) => {
    console.log('❌ Cancelando cita:', id);
    return ipcRenderer.invoke('cancelar-cita', id);
  },
  getCitasByDateRange: (dateRange) => {
    console.log('📆 Obteniendo citas por rango de fechas:', dateRange);
    return ipcRenderer.invoke('get-citas-by-date-range', dateRange);
  },
  getHistorialCancelaciones: (params = {}) => {
    console.log('📋 Obteniendo historial de cancelaciones', params.numero_documento ? `para documento: ${params.numero_documento}` : '');
    return ipcRenderer.invoke('get-historial-cancelaciones', params);
  },
  getHistorialReagendamientos: (params = {}) => {
    console.log('📋 Obteniendo historial de reagendamientos', params.numero_documento ? `para documento: ${params.numero_documento}` : '');
    return ipcRenderer.invoke('get-historial-reagendamientos', params);
  },

  // ===== EMPLEADOS =====
  getEmpleados: () => {
    console.log('👨‍💼 Obteniendo empleados');
    return ipcRenderer.invoke('get-empleados');
  },
  getEmpleadoById: (id) => {
    console.log('👨‍💼 Obteniendo empleado por ID:', id);
    return ipcRenderer.invoke('get-empleado-by-id', id);
  },
  crearEmpleado: (empleadoData) => {
    console.log('➕ Creando empleado:', empleadoData);
    return ipcRenderer.invoke('crear-empleado', empleadoData);
  },
  actualizarEmpleado: (empleadoData) => {
    console.log('✏️ Actualizando empleado:', empleadoData);
    return ipcRenderer.invoke('actualizar-empleado', empleadoData);
  },
  eliminarEmpleado: (id) => {
    console.log('🗑️ Eliminando empleado:', id);
    return ipcRenderer.invoke('eliminar-empleado', id);
  },
  getHorarioEmpleado: (empleadoId) => {
    console.log('🕒 Obteniendo horario de empleado:', empleadoId);
    return ipcRenderer.invoke('get-horario-empleado', empleadoId);
  },
  actualizarHorarioEmpleado: (data) => {
    console.log('✏️ Actualizando horario de empleado:', data);
    return ipcRenderer.invoke('actualizar-horario-empleado', data);
  },

  // ===== TABLAS AUXILIARES =====
  getEntidades: () => {
    console.log('🏢 Obteniendo entidades');
    return ipcRenderer.invoke('get-entidades');
  },
  getTiposConsulta: () => {
    console.log('📋 Obteniendo tipos de consulta');
    return ipcRenderer.invoke('get-tipos-consulta');
  },
  getEstadosCita: () => {
    console.log('🔄 Obteniendo estados de cita');
    return ipcRenderer.invoke('get-estados-cita');
  },
  getDias: () => {
    console.log('📆 Obteniendo días');
    return ipcRenderer.invoke('get-dias');
  },
  getHorarios: () => {
    console.log('🕒 Obteniendo horarios');
    return ipcRenderer.invoke('get-horarios');
  },
  getHorarioById: (id) => {
    console.log('🕒 Obteniendo horario por ID:', id);
    return ipcRenderer.invoke('get-horario-by-id', id);
  },
  getHorariosByDia: (diaId) => {
    console.log('🕒 Obteniendo horarios por día:', diaId);
    return ipcRenderer.invoke('get-horarios-by-dia', diaId);
  },
  getHorariosDisponibles: (data) => {
    console.log('🕒 Obteniendo horarios disponibles:', data);
    return ipcRenderer.invoke('get-horarios-disponibles', data);
  },

  // Exportación de datos (mantener compatibilidad)
  exportData: (data) => {
    console.log('📤 Exportando datos:', data);
    return ipcRenderer.invoke('export-data', data);
  }
});
