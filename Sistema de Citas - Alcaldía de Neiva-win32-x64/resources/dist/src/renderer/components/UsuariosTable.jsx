import React, { useState, useEffect } from 'react';
import './UsuariosTable.css';

const UsuariosTable = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    nombres: '',
    apellidos: '',
    tipo_documento: 'CC',
    documento: '',
    contacto: '',
    email: '',
    direccion: ''
  });
  const [editingId, setEditingId] = useState(null);

  // Fetch usuarios on component mount
  useEffect(() => {
    fetchUsuarios();
  }, []);

  // Fetch all usuarios from the database
  const fetchUsuarios = async () => {
    try {
      setLoading(true);
      const result = await window.api.getUsuarios();
      
      if (result.success) {
        setUsuarios(result.data);
        setError(null);
      } else {
        setError(result.error || 'Error al obtener usuarios');
      }
    } catch (err) {
      setError(err.message || 'Error al obtener usuarios');
    } finally {
      setLoading(false);
    }
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // Reset form to default values
  const resetForm = () => {
    setFormData({
      nombres: '',
      apellidos: '',
      tipo_documento: 'CC',
      documento: '',
      contacto: '',
      email: '',
      direccion: ''
    });
    setEditingId(null);
  };

  // Open form for creating a new user
  const handleAddNew = () => {
    resetForm();
    setShowForm(true);
  };

  // Open form for editing an existing user
  const handleEdit = (usuario) => {
    setFormData({
      id: usuario.id,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      tipo_documento: usuario.tipo_documento,
      documento: usuario.documento,
      contacto: usuario.contacto,
      email: usuario.email || '',
      direccion: usuario.direccion || ''
    });
    setEditingId(usuario.id);
    setShowForm(true);
  };

  // Handle form submission (create or update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      
      let result;
      
      if (editingId) {
        // Update existing user
        result = await window.api.actualizarUsuario(formData);
      } else {
        // Create new user
        result = await window.api.crearUsuario(formData);
      }
      
      if (result.success) {
        // Refresh the usuarios list
        await fetchUsuarios();
        setShowForm(false);
        resetForm();
      } else {
        setError(result.error || 'Error al guardar usuario');
      }
    } catch (err) {
      setError(err.message || 'Error al guardar usuario');
    } finally {
      setLoading(false);
    }
  };

  // Handle user deletion
  const handleDelete = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar este usuario?')) {
      return;
    }
    
    try {
      setLoading(true);
      
      const result = await window.api.eliminarUsuario(id);
      
      if (result.success) {
        // Refresh the usuarios list
        await fetchUsuarios();
      } else {
        setError(result.error || 'Error al eliminar usuario');
      }
    } catch (err) {
      setError(err.message || 'Error al eliminar usuario');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="usuarios-container">
      <div className="usuarios-header">
        <h2>Usuarios</h2>
        <button 
          className="btn-add" 
          onClick={handleAddNew}
          disabled={loading}
        >
          Agregar Usuario
        </button>
      </div>
      
      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}
      
      {showForm && (
        <div className="form-container">
          <h3>{editingId ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="nombres">Nombres</label>
                <input
                  type="text"
                  id="nombres"
                  name="nombres"
                  value={formData.nombres}
                  onChange={handleInputChange}
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="apellidos">Apellidos</label>
                <input
                  type="text"
                  id="apellidos"
                  name="apellidos"
                  value={formData.apellidos}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="tipo_documento">Tipo de Documento</label>
                <select
                  id="tipo_documento"
                  name="tipo_documento"
                  value={formData.tipo_documento}
                  onChange={handleInputChange}
                  required
                >
                  <option value="CC">Cédula de Ciudadanía</option>
                  <option value="CE">Cédula de Extranjería</option>
                  <option value="TI">Tarjeta de Identidad</option>
                  <option value="PP">Pasaporte</option>
                </select>
              </div>
              
              <div className="form-group">
                <label htmlFor="documento">Número de Documento</label>
                <input
                  type="text"
                  id="documento"
                  name="documento"
                  value={formData.documento}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="contacto">Contacto</label>
                <input
                  type="text"
                  id="contacto"
                  name="contacto"
                  value={formData.contacto}
                  onChange={handleInputChange}
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            
            <div className="form-group">
              <label htmlFor="direccion">Dirección</label>
              <input
                type="text"
                id="direccion"
                name="direccion"
                value={formData.direccion}
                onChange={handleInputChange}
              />
            </div>
            
            <div className="form-buttons">
              <button 
                type="button" 
                className="btn-cancel" 
                onClick={() => setShowForm(false)}
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                className="btn-save"
                disabled={loading}
              >
                {loading ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}
      
      {loading && !showForm ? (
        <div className="loading">Cargando usuarios...</div>
      ) : (
        <div className="table-container">
          <table className="usuarios-table">
            <thead>
              <tr>
                <th>NOMBRES</th>
                <th>APELLIDOS</th>
                <th>TIPO DE DOCUMENTO</th>
                <th>No. DOCUMENTO</th>
                <th>CONTACTO</th>
                <th>EMAIL</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.length === 0 ? (
                <tr>
                  <td colSpan="7" className="no-data">No hay usuarios registrados</td>
                </tr>
              ) : (
                usuarios.map(usuario => (
                  <tr key={usuario.id}>
                    <td>{usuario.nombres}</td>
                    <td>{usuario.apellidos}</td>
                    <td>{usuario.tipo_documento}</td>
                    <td>{usuario.documento}</td>
                    <td>{usuario.contacto}</td>
                    <td>{usuario.email || '-'}</td>
                    <td className="actions">
                      <button 
                        className="btn-edit" 
                        onClick={() => handleEdit(usuario)}
                        title="Editar"
                      >
                        ✏️
                      </button>
                      <button 
                        className="btn-delete" 
                        onClick={() => handleDelete(usuario.id)}
                        title="Eliminar"
                      >
                        🗑️
                      </button>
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

export default UsuariosTable;
