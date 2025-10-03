# Sistema de Citas - Alcaldía de Neiva

Aplicación de escritorio para la gestión de citas de la Alcaldía de Neiva, desarrollada con Electron.js, React.js y Node.js.

## Características

- Visualización de citas por día
- Navegación entre semanas
- Exportación de datos
- Interfaz de usuario intuitiva

## Requisitos previos

- Node.js (v14 o superior)
- npm (v6 o superior)
- MySQL (para la base de datos)

## Instalación

1. Clonar el repositorio:
   ```
   git clone <url-del-repositorio>
   cd cravbot
   ```

2. Instalar dependencias:
   ```
   npm install
   ```

3. Configurar la conexión a la base de datos:
   - Editar el archivo `src/backend/server.js` y actualizar la configuración de la base de datos con los datos de su servidor MySQL en cPanel.

## Ejecución

Para iniciar la aplicación en modo desarrollo:

```
npm start
```

Este comando iniciará tanto el servidor de desarrollo de React como la aplicación Electron.

## Construcción

Para construir la aplicación para producción:

```
npm run build
npm run package
```

## Estructura del proyecto

- `src/main`: Código principal de Electron
- `src/renderer`: Código de la interfaz de usuario en React
- `src/backend`: Servidor Node.js y conexión a la base de datos

## Licencia

MIT
