import React, { useState, useEffect } from 'react';
import Header from './Header';
import NavigationBar from './NavigationBar';
import DaySelector from './DaySelector';
import AppointmentsTable from './AppointmentsTable';
import ExportButton from './ExportButton';
import AgendarCitaView from './agendar';

const App = () => {
  const [activeNav, setActiveNav] = useState('CITAS');
  const [activeDay, setActiveDay] = useState('LUNES');
  const [weekOffset, setWeekOffset] = useState(0);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch appointments when activeDay or weekOffset changes
  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      try {
        // In a real app, this would call the backend API
        // For now, we'll use the window.api exposed by the preload script
        const data = await window.api.fetchAppointments({
          day: activeDay.toLowerCase(),
          weekOffset
        });
        setAppointments(data);
      } catch (error) {
        console.error('Error fetching appointments:', error);
        // In a real app, show an error message to the user
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [activeDay, weekOffset]);

  // Handle navigation change
  const handleNavChange = (nav) => {
    setActiveNav(nav);
  };

  // Handle day change
  const handleDayChange = (day) => {
    setActiveDay(day);
  };

  // Handle week navigation
  const handlePrevWeek = () => {
    setWeekOffset(weekOffset - 1);
  };

  const handleNextWeek = () => {
    setWeekOffset(weekOffset + 1);
  };

  // Handle export
  const handleExport = async () => {
    try {
      await window.api.exportData(appointments);
      // In a real app, show a success message
      alert('Datos exportados exitosamente');
    } catch (error) {
      console.error('Error exporting data:', error);
      // In a real app, show an error message
      alert('Error al exportar datos');
    }
  };

  // Render content based on active navigation
  const renderContent = () => {
    switch (activeNav) {
      case 'CITAS':
        return (
          <>
            <DaySelector
              activeDay={activeDay}
              onDayChange={handleDayChange}
              onPrevWeek={handlePrevWeek}
              onNextWeek={handleNextWeek}
            />
            <AppointmentsTable appointments={appointments} loading={loading} />
            <ExportButton onClick={handleExport} />
          </>
        );
      case 'AGENDAR CITA':
        return (
          <AgendarCitaView
            activeDay={activeDay}
            onDayChange={handleDayChange}
            onPrevWeek={handlePrevWeek}
            onNextWeek={handleNextWeek}
          />
        );
      default:
        return (
          <div className="coming-soon">
            <h2>Próximamente</h2>
            <p>Esta funcionalidad estará disponible pronto.</p>
          </div>
        );
    }
  };

  return (
    <div className="app-container">
      <Header />
      <NavigationBar activeNav={activeNav} onNavChange={handleNavChange} />
      {renderContent()}
    </div>
  );
};

export default App;
