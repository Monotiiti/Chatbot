import React from 'react';

const NavigationBar = ({ activeNav, onNavChange }) => {
  const navItems = [
    'CITAS',
    'PLANEACION',
    'AGENDAR CITA',
    'REAGENDAMIENTO',
    'CANCELAR CITA'
  ];

  return (
    <div className="nav-bar">
      {navItems.map(item => (
        <button
          key={item}
          className={`nav-button ${activeNav === item ? 'active' : ''}`}
          onClick={() => onNavChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
};

export default NavigationBar;
