# Pruebas Unitarias para CravBot

Este directorio contiene las pruebas unitarias para el proyecto CravBot. Las pruebas están organizadas siguiendo la misma estructura de directorios que el código fuente.

## Estructura de Directorios

```
__tests__/
├── main/
│   ├── db/
│   │   └── mysql.test.js         # Pruebas para la conexión a la base de datos
│   ├── handlers/
│   │   ├── auxiliaresHandler.test.js  # Pruebas para el manejador de entidades auxiliares
│   │   ├── citasHandler.test.js       # Pruebas para el manejador de citas
│   │   ├── empleadosHandler.test.js   # Pruebas para el manejador de empleados
│   │   ├── exportHandler.test.js      # Pruebas para el manejador de exportación
│   │   ├── horariosHandler.test.js    # Pruebas para el manejador de horarios
│   │   └── usuariosHandler.test.js    # Pruebas para el manejador de usuarios
│   └── index.test.js            # Pruebas para el archivo principal
└── backend/
    └── database.test.js         # Pruebas para el módulo de base de datos legacy
```

## Ejecución de Pruebas

Para ejecutar todas las pruebas:

```bash
npm test
```

Para ejecutar pruebas específicas:

```bash
npm test -- -t "nombre de la prueba"
```

Para ejecutar pruebas en un archivo específico:

```bash
npm test -- src/__tests__/main/handlers/citasHandler.test.js
```

Para ejecutar pruebas en modo watch (observación continua):

```bash
npm run test:watch
```

Para generar un informe de cobertura:

```bash
npm run test:coverage
```

## Mocks

Las pruebas utilizan mocks para simular dependencias externas como:

- Electron (app, BrowserWindow, ipcMain)
- MySQL (conexión a la base de datos)
- Sistema de archivos (fs)
- ExcelJS (para exportación)

Los mocks están configurados en `jest.setup.js` en la raíz del proyecto.

## Convenciones de Pruebas

1. **Organización**: Las pruebas siguen el patrón AAA (Arrange, Act, Assert):
   - Arrange: Configurar el entorno de prueba
   - Act: Ejecutar la función a probar
   - Assert: Verificar los resultados

2. **Nomenclatura**:
   - Los archivos de prueba tienen el sufijo `.test.js`
   - Las descripciones de pruebas son claras y descriptivas

3. **Cobertura**: Se busca una cobertura mínima del 70% para:
   - Líneas de código
   - Funciones
   - Ramas
   - Declaraciones

## Mantenimiento

Al agregar nuevas funcionalidades al proyecto, asegúrese de agregar también las pruebas correspondientes. Siga estas pautas:

1. Cree un nuevo archivo de prueba si es necesario, siguiendo la estructura de directorios existente
2. Agregue pruebas para casos de éxito y casos de error
3. Verifique que las pruebas existentes sigan pasando
4. Mantenga o mejore la cobertura de código

## Solución de Problemas

Si las pruebas fallan, verifique:

1. Que los mocks estén configurados correctamente
2. Que las dependencias estén instaladas
3. Que los cambios en el código no hayan roto la funcionalidad existente
4. Que las pruebas estén correctamente implementadas
