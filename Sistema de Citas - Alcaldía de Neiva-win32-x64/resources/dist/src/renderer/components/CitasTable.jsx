import React, { useState, useEffect } from 'react';
import './CitasTable.css';

const CitasTable = () => {
  const [citas, setCitas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [entidades, setEntidades] = useState([]);
  const [tiposConsulta, setTiposConsulta] = useState([]);
  const [empleados, setEmpleados] = useState([]);
  const [estadosCita, setEstadosCita] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [dateRange, setDateRange] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  // Fetch data on component mount
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Fetch citas when date range changes
  useEffect(() => {
    fetchCitasByDateRange();
  }, [dateRange]);

  // Fetch all necessary data
  const fetchInitialData = async () => {
    try {
      setLoading(true);
      
      // Fetch auxiliary data in parallel
      const [
        entidadesResult,
        tiposConsultaResult,
        empleadosResult,
        estadosCitaResult,
        usuariosResult
      ] = await Promise.all([
        window.api.getEntidades(),
        window.api.getTiposConsulta(),
        window.api.getEmpleados(),
        window.api.getEstadosCita(),
        window.api.getUsuarios()
      ]);
      
      if (entidadesResult.success) setEntidades(entidadesResult.data);
      if (tiposConsultaResult.success) setTiposConsulta(tiposConsultaResult.data);
      if (empleadosResult.success) setEmpleados(empleadosResult.data);
      if (estadosCitaResult.success) setEstadosCita(estadosCitaResult.data);
      if (usuariosResult.success) setUsuarios(usuariosResult.data);
      
      // Fetch citas for today
      await fetchCitasByDateRange();
      
    } catch (err) {
      setError(err.message || 'Error al cargar datos iniciales');
    } finally {
      setLoading(false);
    }
  };

  // Fetch citas by date range
  const fetchCitasByDateRange = async () => {
    try {
      setLoading(true);
      
      const result = await window.api.getCitasByDateRange(dateRange);
      
      if (result.success) {
        setCitas(result.data);
        setError(null);
      } else {
        setError(result.error || 'Error al obtener citas');
      }
    } catch (err) {
      setError(err.message || 'Error al obtener citas');
    } finally {
      setLoading(false);
    }
  };

  // Handle date range changes
  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES');
  };

  // Format time for display
  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return timeString.substring(0, 5); // HH:MM format
  };

  // Get entity name by ID
  const getEntidadNombre = (id) => {
    const entidad = entidades.find(e => e.id === id);
    return entidad ? entidad.nombre : '-';
  };

  // Get consultation type name by ID
  const getTipoConsultaNombre = (id) => {
    const tipo = tiposConsulta.find(t => t.id === id);
    return tipo ? tipo.nombre : '-';
  };

  // Get employee full name by ID
  const getEmpleadoNombre = (id) => {
    const empleado = empleados.find(e => e.id === id);
    return empleado ? `${empleado.nombres} ${empleado.apellidos}` : '-';
  };

  // Get appointment status name by ID
  const getEstadoNombre = (id) => {
    const estado = estadosCita.find(e => e.id === id);
    return estado ? estado.nombre : '-';
  };

  // Get status class for styling
  const getEstadoClass = (id) => {
    if (!id) return '';
    
    // Map status IDs to CSS classes
    const statusClasses = {
      1: 'status-active',    // Active
      2: 'status-completed', // Completed
      3: 'status-cancelled', // Cancelled
      4: 'status-rescheduled' // Rescheduled
    };
    
    return statusClasses[id] || '';
  };

  return (
    <div className="citas-container">
      <div className="citas-header">
        <h2>Citas</h2>
        <div className="date-filter">
          <div className="date-input">
            <label htmlFor="startDate">Desde:</label>
            <input
              type="date"
              id="startDate"
              name="startDate"
              value={dateRange.startDate}
              onChange={handleDateChange}
            />
          </div>
          <div className="date-input">
            <label htmlFor="endDate">Hasta:</label>
            <input
              type="date"
              id="endDate"
              name="endDate"
              value={dateRange.endDate}
              onChange={handleDateChange}
            />
          </div>
        </div>
      </div>
      
      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}
      
      {loading ? (
        <div className="loading">Cargando citas...</div>
      ) : (
        <div className="table-container">
          <table className="citas-table">
            <thead>
              <tr>
                <th>NOMBRES</th>
                <th>APELLIDOS</th>
                <th>TIPO DE DOCUMENTO</th>
                <th>No. DOCUMENTO</th>
                <th>CONTACTO</th>
                <th>CONSULTA Y/O ASUNTO</th>
                <th>ENTIDAD</th>
                <th>FECHA</th>
                <th>HORA</th>
                <th>ESTADO</th>
              </tr>
            </thead>
            <tbody>
              {citas.length === 0 ? (
                <tr>
                  <td colSpan="10" className="no-data">No hay citas para el rango de fechas seleccionado</td>
                </tr>
              ) : (
                citas.map(cita => (
                  <tr key={cita.id}>
                    <td>{cita.nombres}</td>
                    <td>{cita.apellidos}</td>
                    <td>{cita.tipo_documento}</td>
                    <td>{cita.documento}</td>
                    <td>{cita.contacto}</td>
                    <td>{cita.asunto}</td>
                    <td>{cita.entidad_nombre || getEntidadNombre(cita.id_entidad)}</td>
                    <td>{formatDate(cita.fecha)}</td>
                    <td>{formatTime(cita.hora)}</td>
                    <td>
                      <span className={`status-badge ${getEstadoClass(cita.id_estado)}`}>
                        {cita.estado_nombre || getEstadoNombre(cita.id_estado)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default CitasTable;
