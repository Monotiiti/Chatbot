// Script de diagnóstico para el historial de reagendamientos
// Copiar y pegar este código en la consola del navegador cuando estés en la vista de reagendamiento

// Función para verificar la API
async function verificarAPI() {
  console.log('🔍 Verificando API disponible...');
  
  if (!window.api) {
    console.error('❌ ERROR: window.api no está disponible');
    return false;
  }
  
  console.log('✅ API disponible');
  console.log('📊 Métodos disponibles:', Object.keys(window.api));
  
  if (!window.api.getHistorialReagendamientos) {
    console.error('❌ ERROR: getHistorialReagendamientos no está disponible');
    return false;
  }
  
  console.log('✅ getHistorialReagendamientos disponible');
  return true;
}

// Función para obtener todos los reagendamientos
async function obtenerTodosReagendamientos() {
  try {
    console.log('🔍 Obteniendo todas las citas...');
    
    // Obtener todas las citas (sin filtrar)
    const resultado = await window.api.getCitas();
    
    if (!resultado || !resultado.success) {
      console.error('❌ ERROR: No se pudieron obtener las citas', resultado?.error);
      return [];
    }
    
    console.log(`✅ Se obtuvieron ${resultado.data.length} citas`);
    
    // Filtrar solo los reagendamientos
    const reagendamientos = resultado.data.filter(cita => 
      cita.estado_id === 2 || 
      cita.estado_id === 4 || 
      (cita.estado_nombre && cita.estado_nombre.toLowerCase().includes('reagend')) ||
      cita.motivo_reagendamiento || 
      cita.fecha_original
    );
    
    console.log(`✅ Se encontraron ${reagendamientos.length} reagendamientos`);
    
    // Mostrar algunos ejemplos
    if (reagendamientos.length > 0) {
      console.log('📊 Ejemplos de reagendamientos:');
      reagendamientos.slice(0, 3).forEach((r, i) => {
        console.log(`Reagendamiento ${i+1}:`, r);
      });
    }
    
    return reagendamientos;
  } catch (error) {
    console.error('❌ ERROR al obtener citas:', error);
    return [];
  }
}

// Función para probar el historial por documento
async function probarHistorialPorDocumento(documento) {
  try {
    console.log(`🔍 Probando historial para documento: ${documento}`);
    
    const resultado = await window.api.getHistorialReagendamientos({ numero_documento: documento });
    
    if (!resultado || !resultado.success) {
      console.error('❌ ERROR: No se pudo obtener el historial', resultado?.error);
      return [];
    }
    
    console.log(`✅ Se obtuvieron ${resultado.data.length} registros de historial`);
    
    // Mostrar los datos completos
    console.log('📊 Datos completos:', resultado.data);
    
    return resultado.data;
  } catch (error) {
    console.error('❌ ERROR al obtener historial:', error);
    return [];
  }
}

// Función para mostrar el historial en la tabla
function mostrarHistorialEnTabla(datos) {
  try {
    console.log('🔍 Mostrando historial en la tabla...');
    
    const historialTable = document.querySelector('#modal-historial .appointments-table tbody');
    
    if (!historialTable) {
      console.error('❌ ERROR: No se encontró la tabla de historial');
      return;
    }
    
    // Limpiar la tabla
    historialTable.innerHTML = '';
    
    if (datos.length === 0) {
      historialTable.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;">No se encontraron registros de reagendamientos.</td></tr>';
      return;
    }
    
    // Mostrar los datos en la tabla
    datos.forEach(item => {
      const row = document.createElement('tr');
      
      // Datos básicos
      const paciente = item.nombres && item.apellidos ? `${item.nombres} ${item.apellidos}` : 'No disponible';
      const documento = item.tipo_documento && item.numero_documento ? `${item.tipo_documento} ${item.numero_documento}` : 'No disponible';
      
      // Fechas
      const formatearFecha = (fecha) => {
        if (!fecha) return 'No disponible';
        try {
          const date = new Date(fecha);
          return date.toLocaleDateString('es-ES');
        } catch (e) {
          console.error('Error al formatear fecha:', e);
          return 'Error de formato';
        }
      };
      
      const fechaOriginal = formatearFecha(item.fecha_original);
      const nuevaFecha = formatearFecha(item.nueva_fecha || item.fecha);
      const fechaReagendamiento = formatearFecha(item.fecha_reagendamiento || item.updated_at);
      
      // Crear la fila
      row.innerHTML = `
        <td>${paciente}</td>
        <td>${documento}</td>
        <td>${fechaOriginal}</td>
        <td>${nuevaFecha}</td>
        <td>${item.motivo || 'No especificado'}</td>
        <td>${fechaReagendamiento}</td>
      `;
      
      historialTable.appendChild(row);
    });
    
    console.log('✅ Historial mostrado correctamente');
  } catch (error) {
    console.error('❌ ERROR al mostrar historial:', error);
  }
}

// Función principal de diagnóstico
async function diagnosticoCompleto() {
  console.log('🔧 INICIANDO DIAGNÓSTICO COMPLETO 🔧');
  
  // Verificar API
  const apiDisponible = await verificarAPI();
  if (!apiDisponible) {
    console.error('❌ No se puede continuar sin API');
    return;
  }
  
  // Obtener todos los reagendamientos
  const todosReagendamientos = await obtenerTodosReagendamientos();
  
  // Si hay reagendamientos, probar con el primer documento
  if (todosReagendamientos.length > 0) {
    const primerDocumento = todosReagendamientos[0].numero_documento;
    
    if (primerDocumento) {
      console.log(`🔍 Usando primer documento encontrado: ${primerDocumento}`);
      
      // Probar el historial con este documento
      const historial = await probarHistorialPorDocumento(primerDocumento);
      
      // Mostrar en la tabla
      mostrarHistorialEnTabla(historial.length > 0 ? historial : todosReagendamientos.filter(r => r.numero_documento === primerDocumento));
      
      // Abrir el modal si no está abierto
      const modal = document.getElementById('modal-historial');
      if (modal && !modal.classList.contains('active')) {
        modal.classList.add('active');
      }
    }
  }
  
  console.log('🔧 DIAGNÓSTICO COMPLETO FINALIZADO 🔧');
}

// Ejecutar diagnóstico
diagnosticoCompleto();
