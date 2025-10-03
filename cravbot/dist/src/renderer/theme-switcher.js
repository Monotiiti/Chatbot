/**
 * Theme Switcher - Maneja el cambio entre tema claro y oscuro
 */

// Función para inicializar el tema
function initTheme() {
  // Verificar si hay un tema guardado en localStorage
  const savedTheme = localStorage.getItem('theme');

  // Si hay un tema guardado, aplicarlo
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-theme');
  } else {
    document.body.classList.remove('dark-theme');
  }

  // Actualizar el estado del botón de tema
  updateThemeButton();
}

// Función para cambiar el tema
function toggleTheme() {
  if (document.body.classList.contains('dark-theme')) {
    // Cambiar a tema claro
    document.body.classList.remove('dark-theme');
    localStorage.setItem('theme', 'light');
  } else {
    // Cambiar a tema oscuro
    document.body.classList.add('dark-theme');
    localStorage.setItem('theme', 'dark');
  }

  // Actualizar el estado del botón de tema
  updateThemeButton();
}

// Función para actualizar el estado del botón de tema
function updateThemeButton() {
  const themeButton = document.getElementById('theme-toggle-button');
  if (!themeButton) return;

  if (document.body.classList.contains('dark-theme')) {
    themeButton.innerHTML = '☀️'; // Icono de sol para cambiar a modo claro
    themeButton.title = 'Cambiar a modo claro';
  } else {
    themeButton.innerHTML = '🌙'; // Icono de luna para cambiar a modo oscuro
    themeButton.title = 'Cambiar a modo oscuro';
  }
}

// Función para crear el botón de cambio de tema si no existe
function createThemeButton() {
  // Verificar si el botón ya existe
  if (document.getElementById('theme-toggle-button')) return;

  // Crear el botón
  const themeButton = document.createElement('button');
  themeButton.id = 'theme-toggle-button';
  themeButton.className = 'theme-toggle-button';
  themeButton.addEventListener('click', toggleTheme);

  // Estilos para el botón
  themeButton.style.position = 'fixed';
  themeButton.style.top = '20px';
  themeButton.style.right = '80px';
  themeButton.style.width = '40px';
  themeButton.style.height = '40px';
  themeButton.style.borderRadius = '50%';
  themeButton.style.backgroundColor = 'var(--background-paper, #f5f5f5)';
  themeButton.style.border = 'none';
  themeButton.style.fontSize = '20px';
  themeButton.style.display = 'flex';
  themeButton.style.alignItems = 'center';
  themeButton.style.justifyContent = 'center';
  themeButton.style.cursor = 'pointer';
  themeButton.style.zIndex = '1000';
  themeButton.style.boxShadow = 'var(--shadow-medium, 0 2px 5px rgba(0, 0, 0, 0.2))';
  themeButton.style.transition = 'all 0.3s ease';

  // Agregar efecto hover
  themeButton.addEventListener('mouseover', () => {
    themeButton.style.transform = 'translateY(-3px)';
    themeButton.style.boxShadow = 'var(--shadow-strong, 0 4px 8px rgba(0, 0, 0, 0.3))';
  });

  themeButton.addEventListener('mouseout', () => {
    themeButton.style.transform = 'translateY(0)';
    themeButton.style.boxShadow = 'var(--shadow-medium, 0 2px 5px rgba(0, 0, 0, 0.2))';
  });

  // Agregar el botón al body
  document.body.appendChild(themeButton);

  // Actualizar el estado del botón
  updateThemeButton();
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  // Cargar el tema guardado
  initTheme();

  // Crear el botón de cambio de tema
  createThemeButton();
});

// Exportar funciones para uso en otros archivos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initTheme,
    toggleTheme,
    createThemeButton
  };
}
