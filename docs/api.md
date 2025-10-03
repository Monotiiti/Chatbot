# Documentación de la API

## Endpoints principales

### Agendar cita
- **Método:** POST
- **Ruta:** `/api/citas/agendar`
- **Descripción:** Permite agendar una nueva cita.
- **Parámetros:**
  - `nombre`: string
  - `fecha`: date
  - `servicio`: string

### Cancelar cita
- **Método:** POST
- **Ruta:** `/api/citas/cancelar`
- **Descripción:** Cancela una cita existente.
- **Parámetros:**
  - `id_cita`: string

### Reagendar cita
- **Método:** POST
- **Ruta:** `/api/citas/reagendar`
- **Descripción:** Permite modificar la fecha de una cita.
- **Parámetros:**
  - `id_cita`: string
  - `nueva_fecha`: date

### Consultar citas
- **Método:** GET
- **Ruta:** `/api/citas/consultar`
- **Descripción:** Devuelve la lista de citas agendadas.
- **Parámetros:**
  - `usuario`: string (opcional)

## Autenticación
- Token de sesión requerido para operaciones administrativas.

## Respuestas
- Todas las respuestas son en formato JSON.
