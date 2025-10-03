import React from 'react';

const AppointmentsTable = ({ appointments, loading }) => {
  if (loading) {
    return <div className="table-container">Cargando...</div>;
  }
  
  return (
    <div className="table-container">
      <table className="appointments-table">
        <thead>
          <tr>
            <th>NOMBRES</th>
            <th>APELLIDOS</th>
            <th>TIPO DE DOCUMENTO</th>
            <th>No.DOCUMENTO</th>
            <th>CONTACTO</th>
            <th>CONSULTA Y/O ASUNTO</th>
            <th>ENTIDAD</th>
          </tr>
        </thead>
        <tbody>
          {appointments.length > 0 ? (
            appointments.map((appointment) => (
              <tr key={appointment.id}>
                <td>{appointment.nombres}</td>
                <td>{appointment.apellidos}</td>
                <td>{appointment.tipoDocumento}</td>
                <td>{appointment.documento}</td>
                <td>{appointment.contacto}</td>
                <td>{appointment.asunto}</td>
                <td>{appointment.entidad}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="7" style={{ textAlign: 'center' }}>
                No hay citas para este día
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default AppointmentsTable;
