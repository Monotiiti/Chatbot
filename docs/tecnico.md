# Documentación Técnica

## Requisitos
- Node.js >= 14
- Electron >= 13
- Dialogflow
- Base de datos relacional (MySQL, PostgreSQL, etc.)

## Instalación y configuración
1. Instala Node.js y Electron.
2. Clona el repositorio y ejecuta `npm install` en ambas carpetas.
3. Configura las credenciales de Dialogflow y la base de datos en los archivos de configuración.

## Estructura de carpetas
- `chatbot/`: Chatbot y utilidades.
- `cravbot/`: Aplicación de escritorio y vistas.
- `docs/`: Documentación.

## Ejecución
- Para iniciar el chatbot:
  ```bash
  node app.js
  ```
- Para iniciar la aplicación de escritorio:
  Ejecuta el archivo `.exe` en la carpeta correspondiente.

## Pruebas
- Ejecuta los scripts de prueba incluidos en cada carpeta para validar la funcionalidad.
