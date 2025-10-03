/**
 * Scroll To Top - Agrega un botón para volver al inicio de la página
 */

// Función para inicializar el botón de volver arriba
function initScrollToTop() {
  // Verificar si el botón ya existe
  if (document.getElementById('scroll-to-top')) return;
  
  // Crear el botón
  const scrollButton = document.createElement('button');
  scrollButton.id = 'scroll-to-top';
  scrollButton.innerHTML = '↑';
  scrollButton.title = 'Volver arriba';
  
  // Estilos para el botón
  scrollButton.style.position = 'fixed';
  scrollButton.style.bottom = '20px';
  scrollButton.style.right = '20px';
  scrollButton.style.width = '40px';
  scrollButton.style.height = '40px';
  scrollButton.style.borderRadius = '50%';
  scrollButton.style.backgroundColor = '#2196f3';
  scrollButton.style.color = 'white';
  scrollButton.style.border = 'none';
  scrollButton.style.fontSize = '20px';
  scrollButton.style.cursor = 'pointer';
  scrollButton.style.display = 'none'; // Oculto inicialmente
  scrollButton.style.zIndex = '1000';
  scrollButton.style.boxShadow = '0 2px 5px rgba(0, 0, 0, 0.2)';
  scrollButton.style.transition = 'background-color 0.3s, transform 0.3s';
  
  // Agregar el botón al body
  document.body.appendChild(scrollButton);
  
  // Mostrar/ocultar el botón según la posición de desplazamiento
  window.addEventListener('scroll', () => {
    // Mostrar el botón cuando se ha desplazado más de 300px
    if (document.body.scrollTop > 300 || document.documentElement.scrollTop > 300) {
      scrollButton.style.display = 'block';
    } else {
      scrollButton.style.display = 'none';
    }
  });
  
  // Acción de desplazamiento al hacer clic
  scrollButton.addEventListener('click', () => {
    // Animación suave de desplazamiento
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });
  
  // Efectos visuales al pasar el mouse
  scrollButton.addEventListener('mouseover', () => {
    scrollButton.style.backgroundColor = '#1976d2';
    scrollButton.style.transform = 'scale(1.1)';
  });
  
  scrollButton.addEventListener('mouseout', () => {
    scrollButton.style.backgroundColor = '#2196f3';
    scrollButton.style.transform = 'scale(1)';
  });
  
  // Agregar estilos para el modo oscuro
  if (!document.getElementById('scroll-to-top-styles')) {
    const style = document.createElement('style');
    style.id = 'scroll-to-top-styles';
    style.textContent = `
      body.dark-theme #scroll-to-top {
        background-color: #1976d2;
      }
      
      body.dark-theme #scroll-to-top:hover {
        background-color: #0d47a1;
      }
    `;
    document.head.appendChild(style);
  }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  // Pequeño retraso para asegurar que otros scripts se hayan cargado
  setTimeout(initScrollToTop, 100);
});

// Exportar funciones para uso en otros archivos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initScrollToTop
  };
}
