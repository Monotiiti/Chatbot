import React, { useState, useEffect } from 'react';
import DaySelector from '../DaySelector';
import Sidebar from './Sidebar';
import AppointmentsTable from './AppointmentsTable';
import ExportButton from '../ExportButton';
import AgendarCitaModal from './modals/AgendarCitaModal';
import EditarVictimaModal from './modals/EditarVictimaModal';

const AgendarCitaView = ({ activeDay, onDayChange, onPrevWeek, onNextWeek }) => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  
  // Fetch appointments when activeDay changes
  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      try {
        // In a real app, this would call the backend API
        // For now, we'll use mock data
        const mockData = [
          {
            id: 1,
            nombres: 'Juan',
            apellidos: 'Pérez',
            tipoDocumento: 'CC',
            documento: '12345678',
            contacto: '3001234567',
            asunto: 'Consulta de impuestos',
            entidad: 'Secretaría de Hacienda'
          },
          {
            id: 2,
            nombres: 'María',
            apellidos: 'González',
            tipoDocumento: 'CC',
            documento: '87654321',
            contacto: '3109876543',
            asunto: 'Licencia de construcción',
            entidad: 'Planeación Municipal'
          },
          {
            id: 3,
            nombres: 'Carlos',
            apellidos: 'Rodríguez',
            tipoDocumento: 'CC',
            documento: '23456789',
            contacto: '3201234567',
            asunto: 'Permiso de eventos',
            entidad: 'Secretaría de Gobierno'
          }
        ];
        
        setAppointments(mockData);
      } catch (error) {
        console.error('Error fetching appointments:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchAppointments();
  }, [activeDay]);
  
  // Handle sidebar button clicks
  const handleSidebarButtonClick = (buttonId) => {
    if (buttonId === 'citas') {
      // Navigate to CITAS view
      // This would be handled by the parent component in a real app
      console.log('Navigate to CITAS view');
    } else {
      setActiveModal(buttonId);
    }
  };
  
  // Handle modal close
  const handleCloseModal = () => {
    setActiveModal(null);
  };
  
  // Handle save appointment
  const handleSaveAppointment = (appointmentData) => {
    // In a real app, this would call the backend API to save the appointment
    console.log('Saving appointment:', appointmentData);
    
    // Add the new appointment to the list
    setAppointments([...appointments, { id: Date.now(), ...appointmentData }]);
    
    // Close the modal
    setActiveModal(null);
  };
  
  // Handle save victim
  const handleSaveVictim = (victimData) => {
    // In a real app, this would call the backend API to save the victim information
    console.log('Saving victim information:', victimData);
    
    // Close the modal
    setActiveModal(null);
  };
  
  // Handle export
  const handleExport = async () => {
    try {
      // In a real app, this would call the backend API
      console.log('Exporting data:', appointments);
      alert('Datos exportados exitosamente');
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Error al exportar datos');
    }
  };
  
  return (
    <div className="agendar-view">
      <div className="agendar-content">
        <Sidebar 
          activeButton="agendar" 
          onButtonClick={handleSidebarButtonClick} 
        />
        
        <div className="main-content">
          <DaySelector
            activeDay={activeDay}
            onDayChange={onDayChange}
            onPrevWeek={onPrevWeek}
            onNextWeek={onNextWeek}
          />
          
          <AppointmentsTable appointments={appointments} loading={loading} />
        </div>
      </div>
      
      <ExportButton onClick={handleExport} />
      
      {/* Modals */}
      {activeModal === 'agendar' && (
        <AgendarCitaModal 
          onClose={handleCloseModal} 
          onSave={handleSaveAppointment} 
        />
      )}
      
      {activeModal === 'editar-victima' && (
        <EditarVictimaModal 
          onClose={handleCloseModal} 
          onSave={handleSaveVictim} 
        />
      )}
    </div>
  );
};

export default AgendarCitaView;
