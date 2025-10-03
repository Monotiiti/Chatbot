/**
 * Loading Indicator - Muestra un indicador visual cuando la aplicación está cargando datos
 */

// Función para inicializar el indicador de carga
function initLoadingIndicator() {
  // Verificar si el indicador ya existe
  if (document.getElementById('loading-indicator')) return;

  // Crear el indicador
  const loadingIndicator = document.createElement('div');
  loadingIndicator.id = 'loading-indicator';
  loadingIndicator.className = 'loading-indicator';

  // Estilos para el indicador
  loadingIndicator.style.position = 'fixed';
  loadingIndicator.style.top = '0';
  loadingIndicator.style.left = '0';
  loadingIndicator.style.width = '100%';
  loadingIndicator.style.height = '100%';
  loadingIndicator.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
  loadingIndicator.style.display = 'none';
  loadingIndicator.style.justifyContent = 'center';
  loadingIndicator.style.alignItems = 'center';
  loadingIndicator.style.zIndex = '2000';

  // Crear el spinner
  const spinner = document.createElement('div');
  spinner.className = 'spinner';
  spinner.style.width = '50px';
  spinner.style.height = '50px';
  spinner.style.border = '5px solid #f3f3f3';
  spinner.style.borderTop = '5px solid #2196f3';
  spinner.style.borderRadius = '50%';
  spinner.style.animation = 'spin 1s linear infinite';

  // Agregar botón para cerrar manualmente (por si se queda bloqueado)
  const closeButton = document.createElement('button');
  closeButton.textContent = 'X';
  closeButton.style.position = 'absolute';
  closeButton.style.top = '20px';
  closeButton.style.right = '20px';
  closeButton.style.backgroundColor = '#f44336';
  closeButton.style.color = 'white';
  closeButton.style.border = 'none';
  closeButton.style.borderRadius = '50%';
  closeButton.style.width = '30px';
  closeButton.style.height = '30px';
  closeButton.style.fontSize = '16px';
  closeButton.style.cursor = 'pointer';
  closeButton.style.display = 'flex';
  closeButton.style.justifyContent = 'center';
  closeButton.style.alignItems = 'center';
  closeButton.title = 'Cerrar indicador de carga';

  closeButton.addEventListener('click', () => {
    loadingIndicator.style.display = 'none';
    console.log('Indicador de carga cerrado manualmente');
  });

  // Agregar el spinner al indicador
  loadingIndicator.appendChild(spinner);
  loadingIndicator.appendChild(closeButton);

  // Agregar el indicador al body
  document.body.appendChild(loadingIndicator);

  // Agregar estilos de animación si no existen
  if (!document.getElementById('loading-styles')) {
    const style = document.createElement('style');
    style.id = 'loading-styles';
    style.textContent = `
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }

      /* Estilos para el modo oscuro */
      body.dark-theme .spinner {
        border-color: #333;
        border-top-color: #2196f3;
      }
    `;
    document.head.appendChild(style);
  }

  // Exponer métodos para mostrar/ocultar
  window.showLoading = function() {
    loadingIndicator.style.display = 'flex';
  };

  window.hideLoading = function() {
    loadingIndicator.style.display = 'none';
  };

  // Interceptar llamadas a la API para mostrar/ocultar automáticamente
  if (window.api) {
    // Guardar referencia a los métodos originales
    const originalApi = {};

    // Funciones que no deben mostrar el indicador de carga
    const excludedFunctions = ['navigateTo'];

    // Tiempo máximo de espera para el indicador de carga (en milisegundos)
    const MAX_LOADING_TIME = 10000; // 10 segundos

    // Envolver cada método de la API
    Object.keys(window.api).forEach(key => {
      if (typeof window.api[key] === 'function' && !excludedFunctions.includes(key)) {
        // Guardar referencia al método original
        originalApi[key] = window.api[key];

        // Reemplazar con versión que muestra/oculta el indicador
        window.api[key] = function(...args) {
          window.showLoading();

          // Configurar un temporizador de seguridad para ocultar el indicador
          const safetyTimer = setTimeout(() => {
            console.warn(`La operación ${key} ha excedido el tiempo máximo de espera (${MAX_LOADING_TIME}ms). Ocultando el indicador de carga.`);
            window.hideLoading();
          }, MAX_LOADING_TIME);

          try {
            const result = originalApi[key](...args);

            // Si es una promesa, ocultar cuando se resuelva
            if (result && typeof result.then === 'function') {
              return result.then(
                (value) => {
                  clearTimeout(safetyTimer);
                  window.hideLoading();
                  return value;
                },
                (error) => {
                  clearTimeout(safetyTimer);
                  window.hideLoading();
                  console.error(`Error en la llamada a la API (${key}):`, error);
                  throw error;
                }
              );
            } else {
              // Si no es una promesa, ocultar inmediatamente
              clearTimeout(safetyTimer);
              window.hideLoading();
              return result;
            }
          } catch (error) {
            // En caso de error, asegurarse de ocultar el indicador
            clearTimeout(safetyTimer);
            window.hideLoading();
            console.error(`Error en la llamada a la API (${key}):`, error);
            throw error;
          }
        };
      }
    });
  }

  // Agregar un método para mostrar mensajes de carga personalizados
  window.showLoadingWithMessage = function(message) {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (!loadingIndicator) return;

    // Verificar si ya existe un mensaje
    let messageElement = loadingIndicator.querySelector('.loading-message');

    if (!messageElement) {
      // Crear el elemento de mensaje
      messageElement = document.createElement('div');
      messageElement.className = 'loading-message';
      messageElement.style.color = 'white';
      messageElement.style.marginTop = '20px';
      messageElement.style.fontWeight = 'bold';
      messageElement.style.textAlign = 'center';
      messageElement.style.maxWidth = '80%';

      // Agregar después del spinner
      loadingIndicator.appendChild(messageElement);
    }

    // Actualizar el mensaje
    messageElement.textContent = message;

    // Mostrar el indicador
    loadingIndicator.style.display = 'flex';
  };
}

// Función para detectar y resolver bloqueos en la inicialización
function detectInitializationBlocks() {
  // Verificar si la aplicación está bloqueada en la carga inicial
  const APP_INIT_TIMEOUT = 5000; // 5 segundos

  setTimeout(() => {
    // Si el indicador de carga está visible por más de 5 segundos al inicio
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator && loadingIndicator.style.display === 'flex') {
      console.warn('Posible bloqueo en la inicialización de la aplicación. Ocultando el indicador de carga.');
      loadingIndicator.style.display = 'none';

      // Mostrar mensaje al usuario
      const message = document.createElement('div');
      message.style.position = 'fixed';
      message.style.top = '10px';
      message.style.left = '50%';
      message.style.transform = 'translateX(-50%)';
      message.style.backgroundColor = '#ff9800';
      message.style.color = 'white';
      message.style.padding = '10px 20px';
      message.style.borderRadius = '4px';
      message.style.zIndex = '2001';
      message.style.boxShadow = '0 2px 5px rgba(0,0,0,0.3)';
      message.textContent = 'La aplicación se ha recuperado de un bloqueo en la carga. Si experimenta problemas, actualice la página.';

      document.body.appendChild(message);

      // Eliminar el mensaje después de 5 segundos
      setTimeout(() => {
        if (document.body.contains(message)) {
          document.body.removeChild(message);
        }
      }, 5000);
    }
  }, APP_INIT_TIMEOUT);
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  // Pequeño retraso para asegurar que otros scripts se hayan cargado
  setTimeout(() => {
    initLoadingIndicator();
    detectInitializationBlocks();
  }, 100);
});

// Exportar funciones para uso en otros archivos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initLoadingIndicator
  };
}
