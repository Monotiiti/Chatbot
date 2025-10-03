# Arquitectura del Sistema

El sistema está compuesto por dos módulos principales:

## 1. Chatbot
- Desarrollado en Node.js.
- Utiliza Dialogflow para procesamiento de lenguaje natural.
- Se conecta a la base de datos para gestionar citas.
- Interactúa con los usuarios a través de una interfaz conversacional.

## 2. Aplicación de Escritorio
- Desarrollada con Electron.
- Permite la gestión avanzada de citas por parte de administradores.
- Interfaz gráfica amigable.
- Sincronización con el chatbot y la base de datos.

## Flujo de Información
1. El usuario interactúa con el chatbot para agendar, cancelar o modificar citas.
2. El chatbot procesa la solicitud y actualiza la base de datos.
3. La aplicación de escritorio permite visualizar y administrar las citas registradas.

## Integraciones
- Base de datos relacional.
- Servicios web para validación y confirmación de citas.
- APIs externas para notificaciones y autenticación.
