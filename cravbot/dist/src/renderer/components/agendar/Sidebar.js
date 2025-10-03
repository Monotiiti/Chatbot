import React from 'react';

const Sidebar = ({ activeButton, onButtonClick }) => {
  const sidebarButtons = [
    { id: 'citas', label: 'CITAS' },
    { id: 'agendar', label: 'AGENDAR CITA' },
    { id: 'editar-victima', label: 'EDITAR VICTIMA' }
  ];
  
  return (
    <div className="sidebar">
      {sidebarButtons.map(button => (
        <button
          key={button.id}
          className={`sidebar-button ${activeButton === button.id ? 'active' : ''}`}
          onClick={() => onButtonClick(button.id)}
        >
          {button.label}
        </button>
      ))}
    </div>
  );
};

export default Sidebar;
