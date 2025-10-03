import React from 'react';

const DaySelector = ({ activeDay, onDayChange, onPrevWeek, onNextWeek }) => {
  const days = [
    'LUNES',
    'MARTES',
    'MIERCOLES',
    'JUEVES',
    'VIERNES',
    'SABADO',
    'DOMINGO'
  ];

  return (
    <div className="day-selector">
      <button className="arrow-button" onClick={onPrevWeek}>
        &#8592;
      </button>
      
      {days.map(day => (
        <button
          key={day}
          className={`day-button ${activeDay === day ? 'active' : ''}`}
          onClick={() => onDayChange(day)}
        >
          {day}
        </button>
      ))}
      
      <button className="arrow-button" onClick={onNextWeek}>
        &#8594;
      </button>
    </div>
  );
};

export default DaySelector;
