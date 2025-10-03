import React, { useState } from 'react';

const AgendarCitaModal = ({ onClose, onSave }) => {
  const [formData, setFormData] = useState({
    nombres: '',
    apellidos: '',
    tipoDocumento: '',
    documento: '',
    contacto: '',
    asunto: '',
    entidad: '',
    fecha: '',
    hora: ''
  });
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };
  
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Agendar Nueva Cita</h2>
          <button className="close-button" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="nombres">Nombres:</label>
              <input
                type="text"
                id="nombres"
                name="nombres"
                value={formData.nombres}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="apellidos">Apellidos:</label>
              <input
                type="text"
                id="apellidos"
                name="apellidos"
                value={formData.apellidos}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="tipoDocumento">Tipo de Documento:</label>
              <select
                id="tipoDocumento"
                name="tipoDocumento"
                value={formData.tipoDocumento}
                onChange={handleChange}
                required
              >
                <option value="">Seleccione</option>
                <option value="CC">Cédula de Ciudadanía</option>
                <option value="CE">Cédula de Extranjería</option>
                <option value="TI">Tarjeta de Identidad</option>
                <option value="PP">Pasaporte</option>
              </select>
            </div>
            
            <div className="form-group">
              <label htmlFor="documento">Número de Documento:</label>
              <input
                type="text"
                id="documento"
                name="documento"
                value={formData.documento}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="contacto">Contacto:</label>
              <input
                type="tel"
                id="contacto"
                name="contacto"
                value={formData.contacto}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="asunto">Consulta y/o Asunto:</label>
              <textarea
                id="asunto"
                name="asunto"
                value={formData.asunto}
                onChange={handleChange}
                required
              ></textarea>
            </div>
            
            <div className="form-group">
              <label htmlFor="entidad">Entidad:</label>
              <select
                id="entidad"
                name="entidad"
                value={formData.entidad}
                onChange={handleChange}
                required
              >
                <option value="">Seleccione</option>
                <option value="Secretaría de Hacienda">Secretaría de Hacienda</option>
                <option value="Planeación Municipal">Planeación Municipal</option>
                <option value="Secretaría de Gobierno">Secretaría de Gobierno</option>
                <option value="Secretaría de Educación">Secretaría de Educación</option>
                <option value="Secretaría de Salud">Secretaría de Salud</option>
              </select>
            </div>
            
            <div className="form-group">
              <label htmlFor="fecha">Fecha:</label>
              <input
                type="date"
                id="fecha"
                name="fecha"
                value={formData.fecha}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="hora">Hora:</label>
              <input
                type="time"
                id="hora"
                name="hora"
                value={formData.hora}
                onChange={handleChange}
                required
              />
            </div>
          </form>
        </div>
        <div className="modal-footer">
          <button className="modal-button" onClick={onClose}>Cancelar</button>
          <button 
            className="modal-button" 
            style={{ backgroundColor: '#4caf50' }} 
            onClick={handleSubmit}
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
};

export default AgendarCitaModal;
