import React, { useState } from 'react';

const EditarVictimaModal = ({ onClose, onSave }) => {
  const [searchDocument, setSearchDocument] = useState('');
  const [formData, setFormData] = useState({
    nombres: '',
    apellidos: '',
    tipoDocumento: '',
    documento: '',
    contacto: '',
    direccion: '',
    ciudad: '',
    observaciones: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isFound, setIsFound] = useState(false);
  
  const handleSearchChange = (e) => {
    setSearchDocument(e.target.value);
  };
  
  const handleSearch = async () => {
    if (!searchDocument) {
      alert('Por favor ingrese un número de documento');
      return;
    }
    
    setIsLoading(true);
    
    try {
      // In a real app, this would call the backend API to search for the victim
      // For now, we'll simulate a delay and return mock data
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock data
      setFormData({
        nombres: 'Juan',
        apellidos: 'Pérez',
        tipoDocumento: 'CC',
        documento: searchDocument,
        contacto: '3001234567',
        direccion: 'Calle 123 #45-67',
        ciudad: 'Neiva',
        observaciones: 'Víctima de violencia intrafamiliar'
      });
      
      setIsFound(true);
    } catch (error) {
      console.error('Error searching for victim:', error);
      alert('Error al buscar la víctima');
    } finally {
      setIsLoading(false);
    }
  };
  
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
          <h2>Editar Información de Víctima</h2>
          <button className="close-button" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label htmlFor="searchDocument">Buscar por Documento:</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="text"
                id="searchDocument"
                value={searchDocument}
                onChange={handleSearchChange}
                placeholder="Ingrese número de documento"
                style={{ flex: 1 }}
              />
              <button
                type="button"
                onClick={handleSearch}
                disabled={isLoading}
                style={{
                  padding: '8px 15px',
                  backgroundColor: '#2196f3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                {isLoading ? 'Buscando...' : 'Buscar'}
              </button>
            </div>
          </div>
          
          {isFound && (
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
                <label htmlFor="direccion">Dirección:</label>
                <input
                  type="text"
                  id="direccion"
                  name="direccion"
                  value={formData.direccion}
                  onChange={handleChange}
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="ciudad">Ciudad:</label>
                <input
                  type="text"
                  id="ciudad"
                  name="ciudad"
                  value={formData.ciudad}
                  onChange={handleChange}
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="observaciones">Observaciones:</label>
                <textarea
                  id="observaciones"
                  name="observaciones"
                  value={formData.observaciones}
                  onChange={handleChange}
                ></textarea>
              </div>
            </form>
          )}
        </div>
        <div className="modal-footer">
          <button className="modal-button" onClick={onClose}>Cancelar</button>
          <button 
            className="modal-button" 
            style={{ backgroundColor: '#4caf50' }} 
            onClick={handleSubmit}
            disabled={!isFound}
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditarVictimaModal;
