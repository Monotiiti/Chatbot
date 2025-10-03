<?php
header("Content-Type: application/json");
require_once "conexion.php";

/**
 * Registra un mensaje de error en el archivo de log
 */
function logError($message) {
    $logFile = __DIR__ . '/webhook_log.txt';
    $timestamp = date('Y-m-d H:i:s');
    $logMessage = "[$timestamp] $message\n";

    // Asegurarse de que el directorio de logs exista
    $logDir = dirname($logFile);
    if (!is_dir($logDir)) {
        mkdir($logDir, 0755, true);
    }

    // Escribir en el archivo de log
    file_put_contents($logFile, $logMessage, FILE_APPEND);
}

/**
 * Quita acentos y caracteres especiales de un texto
 */
function removeAccents($string) {
    $unwanted_array = array(
        'á'=>'a', 'é'=>'e', 'í'=>'i', 'ó'=>'o', 'ú'=>'u', 'ü'=>'u',
        'Á'=>'A', 'É'=>'E', 'Í'=>'I', 'Ó'=>'O', 'Ú'=>'U', 'Ü'=>'U',
        'ñ'=>'n', 'Ñ'=>'N'
    );
    return strtr($string, $unwanted_array);
}

// Registrar la entrada completa para depuración
$rawInput = file_get_contents("php://input");
file_put_contents(__DIR__ . "/debug_input.txt", $rawInput);

// Capturar la entrada de Dialogflow
$input = json_decode($rawInput, true);
logError("Input recibido: " . json_encode($input));

if (!$input) {
    logError("No se recibió input válido");
    echo json_encode([
        "fulfillmentText" => "❌ Error: No se recibió ninguna entrada válida.",
        "fulfillmentMessages" => [
            ["text" => ["text" => ["Error: No se recibió ninguna entrada válida."]]]
        ]
    ]);
    exit;
}

// Extraer información básica
$intent = $input['queryResult']['intent']['displayName'] ?? '';
$contexts = $input['queryResult']['outputContexts'] ?? [];
$fulfillmentText = $input['queryResult']['fulfillmentText'] ?? '';
$fulfillmentMessages = $input['queryResult']['fulfillmentMessages'] ?? [];
$userInput = $input['queryResult']['queryText'] ?? '';

logError("Intent detectado: " . $intent);
logError("Texto del usuario: " . $userInput);
logError("Contextos: " . json_encode($contexts));

// Función para procesar respuestas numéricas
function procesarRespuestaNumericaEntidad($userInput) {
    // Limpiar la entrada del usuario
    $input = trim(strtolower($userInput));

    // Verificar si es un número
    if ($input === '1' || $input === '1.') {
        return 'alcaldia';
    } elseif ($input === '2' || $input === '2.') {
        return 'unidadvictimas';
    }

    return null;
}

// Función para procesar respuestas numéricas para tipos de consulta de Alcaldía
function procesarRespuestaNumericaAlcaldia($userInput) {
    // Limpiar la entrada del usuario
    $input = trim(strtolower($userInput));

    // Verificar si es un número
    switch ($input) {
        case '1':
        case '1.':
            return 'iniciarproceso';
        case '2':
        case '2.':
            return 'ayudahumanitaria';
        case '3':
        case '3.':
            return 'consultajuridica';
        case '4':
        case '4.':
            return 'consultavivanto';
        case '5':
        case '5.':
            return 'caracterizacion';
        case '6':
        case '6.':
            return 'libretamilitar';
        case '7':
        case '7.':
            return 'consultapsicosocial';
        case '8':
        case '8.':
            return 'otro';
        default:
            return null;
    }
}

// Función para procesar respuestas numéricas para tipos de consulta de Unidad de Víctimas
function procesarRespuestaNumericaUnidad($userInput) {
    // Limpiar la entrada del usuario
    $input = trim(strtolower($userInput));

    // Verificar si es un número
    switch ($input) {
        case '1':
        case '1.':
            return 'actualizardatos';
        case '2':
        case '2.':
            return 'ayudahumanitaria';
        case '3':
        case '3.':
            return 'certificado';
        case '4':
        case '4.':
            return 'consultainformacion';
        case '5':
        case '5.':
            return 'indemnizacion';
        case '6':
        case '6.':
            return 'caracterizacion';
        case '7':
        case '7.':
            return 'radicardocumentos';
        case '8':
        case '8.':
            return 'otro';
        default:
            return null;
    }
}

// Función para procesar respuestas numéricas para opciones de navegación
function procesarRespuestaNumericaNavegacion($userInput) {
    // Limpiar la entrada del usuario
    $input = trim(strtolower($userInput));

    // Verificar si es un número
    switch ($input) {
        case '1':
        case '1.':
            return 'agendar';
        case '2':
        case '2.':
            return 'volveratras';
        case '3':
        case '3.':
            return 'menuprincipal';
        default:
            return null;
    }
}

// Función para procesar respuestas numéricas para selección de días
function procesarRespuestaNumericaDia($userInput, $fechasDisponibles) {
    // Limpiar la entrada del usuario
    $input = trim(strtolower($userInput));

    // Eliminar cualquier punto al final (por si el usuario escribe "1.")
    $input = rtrim($input, '.');

    // Registrar en el log para depuración
    logError("procesarRespuestaNumericaDia - Input recibido: '$input', Fechas disponibles: " . json_encode($fechasDisponibles));

    // Verificar si es un número entre 1 y el número de fechas disponibles
    if (is_numeric($input) && $input > 0 && $input <= count($fechasDisponibles)) {
        // Restar 1 porque los índices de array empiezan en 0
        $indice = (int)$input - 1;
        $fechaSeleccionada = $fechasDisponibles[$indice];
        logError("procesarRespuestaNumericaDia - Fecha seleccionada por número: $fechaSeleccionada (índice: $indice)");
        return $fechaSeleccionada;
    }

    logError("procesarRespuestaNumericaDia - No se pudo procesar la entrada como número válido");
    return null;
}

// Función para procesar respuestas numéricas para selección de horarios
function procesarRespuestaNumericaHorario($userInput, $horariosDisponibles) {
    // Limpiar la entrada del usuario
    $input = trim(strtolower($userInput));

    // Eliminar cualquier punto al final (por si el usuario escribe "1.")
    $input = rtrim($input, '.');

    // Registrar en el log para depuración
    logError("procesarRespuestaNumericaHorario - Input recibido: '$input', Horarios disponibles: " . json_encode($horariosDisponibles));

    // Verificar si es un número entre 1 y el número de horarios disponibles
    if (is_numeric($input) && $input > 0 && $input <= count($horariosDisponibles)) {
        // Restar 1 porque los índices de array empiezan en 0
        $indice = (int)$input - 1;
        $horarioSeleccionado = $horariosDisponibles[$indice];
        logError("procesarRespuestaNumericaHorario - Horario seleccionado por número: $horarioSeleccionado (índice: $indice)");
        return $horarioSeleccionado;
    }

    logError("procesarRespuestaNumericaHorario - No se pudo procesar la entrada como número válido");
    return null;
}

/**
 * Busca un contexto por su nombre
 */
function findContext($contexts, $contextName) {
    if (empty($contexts)) {
        return null;
    }

    foreach ($contexts as $context) {
        $name = $context['name'];
        // Extraer el nombre del contexto de la ruta completa
        $parts = explode('/', $name);
        $shortName = end($parts);

        if ($shortName === $contextName) {
            return $context;
        }
    }

    return null;
}

// Función mejorada para extraer el nombre completo del array de person
function extractPersonName($personArray) {
    // Si no es un array o está vacío, retornar cadena vacía
    if (!is_array($personArray) || empty($personArray)) {
        return '';
    }

    // Si es un string directo (a veces Dialogflow lo envía así)
    if (isset($personArray['name'])) {
        return $personArray['name'];
    }

    // Si es un array de objetos person
    $names = [];
    foreach ($personArray as $person) {
        // Verificar si es un objeto con propiedad 'name'
        if (is_array($person) && isset($person['name'])) {
            $names[] = $person['name'];
        }
        // Si es un string directo
        elseif (is_string($person)) {
            $names[] = $person;
        }
    }

    // Si no se encontraron nombres en el formato esperado, intentar otras estructuras comunes
    if (empty($names) && isset($personArray[0])) {
        // A veces Dialogflow envía el nombre como primer elemento del array
        if (is_string($personArray[0])) {
            $names[] = $personArray[0];
        }
        // O como un objeto en el primer elemento
        elseif (is_array($personArray[0]) && isset($personArray[0]['name'])) {
            $names[] = $personArray[0]['name'];
        }
    }
    // Normalizar caracteres especiales antes de devolver el nombre
    $nombreCompleto = implode(" ", $names);
    return html_entity_decode($nombreCompleto, ENT_QUOTES, 'UTF-8');

}

/**
 * Formatea una fecha en formato Y-m-d
 */
function formatDate($dateString) {
    if (empty($dateString)) {
        return null;
    }

    // Si ya está en formato Y-m-d, devolverlo tal cual
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateString)) {
        return $dateString;
    }

    // Si la fecha tiene formato ISO 8601 con hora (YYYY-MM-DDThh:mm:ss...)
    if (preg_match('/^(\d{4}-\d{2}-\d{2})T/', $dateString, $matches)) {
        return $matches[1]; // Extraer solo la parte de la fecha
    }

    // Intentar convertir la fecha
    $timestamp = strtotime($dateString);
    if ($timestamp === false) {
        return null;
    }

    return date('Y-m-d', $timestamp);
}
// Función para formatear hora
function formatTime($dateTimeString) {
    if (empty($dateTimeString)) return '';

    try {
        $dateTime = new DateTime($dateTimeString);
        return $dateTime->format('H:i:s');
    } catch (Exception $e) {
        logError("Error al formatear hora: " . $e->getMessage());
        return '';
    }
}

// Función para obtener el ID del día de la semana
function getDayId($date) {
    try {
        $dateObj = new DateTime($date);
        $dayOfWeek = $dateObj->format('N'); // 1 (lunes) a 7 (domingo)

        // Ajustar para que coincida con los IDs de la tabla dias (1=Lunes, 2=Martes, etc.)
        return $dayOfWeek <= 6 ? $dayOfWeek : null; // No procesamos domingos (7)
    } catch (Exception $e) {
        logError("Error al obtener el día de la semana: " . $e->getMessage());
        return null;
    }
}

// Función para obtener el ID del horario más cercano
function getHorarioId($conn, $time) {
    try {
        $stmt = $conn->prepare("SELECT id FROM horario WHERE hora_inicio <= ? ORDER BY hora_inicio DESC LIMIT 1");
        $stmt->bind_param("s", $time);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows > 0) {
            $row = $result->fetch_assoc();
            return $row['id'];
        }

        // Si no encontramos un horario anterior, buscamos el siguiente
        $stmt = $conn->prepare("SELECT id FROM horario WHERE hora_inicio >= ? ORDER BY hora_inicio ASC LIMIT 1");
        $stmt->bind_param("s", $time);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows > 0) {
            $row = $result->fetch_assoc();
            return $row['id'];
        }

        return null;
    } catch (Exception $e) {
        logError("Error al obtener el ID del horario: " . $e->getMessage());
        return null;
    }
}

// Función para determinar la entidad y el tipo de consulta
function determinarEntidadYTipoConsulta($conn, $contexts) {
    $entidadId = null;
    $tipoConsultaId = null;
    $entidadNombre = '';
    $tipoConsultaNombre = '';

    // Buscar contextos específicos para la entidad
    $unidadVictimasContext = findContext($contexts, "unidadvictimas");
    $alcaldiaContext = findContext($contexts, "alcaldia");

    // Determinar la entidad
    if ($unidadVictimasContext) {
        $entidadNombre = 'Unidad de Víctimas';
        logError("Entidad detectada por contexto: Unidad de Víctimas");

        // Buscar el tipo específico de consulta para la Unidad de Víctimas
        $actualizarDatosContext = findContext($contexts, "actualizardatos");
        $ayudaHumanitariaContext = findContext($contexts, "ayudahumanitaria");
        $certificadoContext = findContext($contexts, "certificado");
        $consultaInfoContext = findContext($contexts, "consultainformacion");
        $indemnizacionContext = findContext($contexts, "indemnizacion");
        $caracterizacionContext = findContext($contexts, "caracterizacion");
        $radicarDocumentosContext = findContext($contexts, "radicardocumentos");
        $otroContext = findContext($contexts, "otro");

        if ($actualizarDatosContext) {
            $tipoConsultaNombre = 'Actualizar datos';
        } elseif ($ayudaHumanitariaContext) {
            $tipoConsultaNombre = 'Ayuda humanitaria';
        } elseif ($certificadoContext) {
            $tipoConsultaNombre = 'Certificado de víctima del conflicto';
        } elseif ($consultaInfoContext) {
            $tipoConsultaNombre = 'Consulta e información';
        } elseif ($indemnizacionContext) {
            $tipoConsultaNombre = 'Indemnización';
        } elseif ($caracterizacionContext) {
            $tipoConsultaNombre = 'Caracterización';
        } elseif ($radicarDocumentosContext) {
            $tipoConsultaNombre = 'Radicar documentos';
        } elseif ($otroContext) {
            $tipoConsultaNombre = 'Otro';
        }
    } elseif ($alcaldiaContext) {
        $entidadNombre = 'Alcaldía de Neiva';
        logError("Entidad detectada por contexto: Alcaldía de Neiva");

        // Buscar el tipo específico de consulta para la Alcaldía
        $iniciarProcesoContext = findContext($contexts, "iniciarproceso");
        $consultaJuridicaContext = findContext($contexts, "consultajuridica");
        $consultaVivantoContext = findContext($contexts, "consultavivanto");
        $caracterizacionContext = findContext($contexts, "caracterizacion");
        $libretaMilitarContext = findContext($contexts, "libretamilitar");
        $consultaPsicosocialContext = findContext($contexts, "consultapsicosocial");

        if ($iniciarProcesoContext) {
            $tipoConsultaNombre = 'Iniciar proceso de declaración';
        } elseif ($consultaJuridicaContext) {
            $tipoConsultaNombre = 'Consulta jurídica';
        } elseif ($consultaVivantoContext) {
            $tipoConsultaNombre = 'Consulta Vivanto e información general';
        } elseif ($caracterizacionContext) {
            $tipoConsultaNombre = 'Caracterización';
        } elseif ($libretaMilitarContext) {
            $tipoConsultaNombre = 'Libreta militar';
        } elseif ($consultaPsicosocialContext) {
            $tipoConsultaNombre = 'Consulta psicosocial';
        }
    }

    // Si no se encontró un tipo de consulta específico, buscar en los parámetros
    if (empty($entidadNombre) || empty($tipoConsultaNombre)) {
        foreach ($contexts as $context) {
            if (isset($context['parameters'])) {
                $params = $context['parameters'];

                // Buscar parámetros que puedan indicar la entidad
                if (isset($params['unidaddevictimas']) && empty($entidadNombre)) {
                    $entidadNombre = 'Unidad de Víctimas';
                    logError("Entidad detectada por parámetro: Unidad de Víctimas");
                } elseif (isset($params['alcaldianeiva']) && empty($entidadNombre)) {
                    $entidadNombre = 'Alcaldía de Neiva';
                    logError("Entidad detectada por parámetro: Alcaldía de Neiva");
                }
            }
        }
    }

    if (!empty($tipoConsultaNombre)) {
        logError("Tipo de consulta detectado: $tipoConsultaNombre");
    } else {
        logError("No se detectó ningún tipo de consulta específico");
    }

    // Obtener IDs de la base de datos si tenemos nombres
    if (!empty($entidadNombre)) {
        try {
            // Primero intentamos una búsqueda exacta
            $stmt = $conn->prepare("SELECT id FROM entidad WHERE nombre = ?");
            $stmt->bind_param("s", $entidadNombre);
            $stmt->execute();
            $result = $stmt->get_result();

            if ($result->num_rows > 0) {
                $row = $result->fetch_assoc();
                $entidadId = $row['id'];
                logError("Entidad encontrada con búsqueda exacta. ID: $entidadId");
            } else {
                // Si no hay resultados, intentamos una búsqueda insensible a mayúsculas/minúsculas
                $stmt = $conn->prepare("SELECT id FROM entidad WHERE LOWER(nombre) = LOWER(?)");
                $stmt->bind_param("s", $entidadNombre);
                $stmt->execute();
                $result = $stmt->get_result();

                if ($result->num_rows > 0) {
                    $row = $result->fetch_assoc();
                    $entidadId = $row['id'];
                    logError("Entidad encontrada con búsqueda insensible a mayúsculas. ID: $entidadId");
                } else {
                    // Si aún no hay resultados, asignamos IDs fijos basados en el nombre
                    if ($entidadNombre == 'Alcaldía de Neiva' || strtolower($entidadNombre) == 'alcaldia de neiva') {
                        $entidadId = 1;
                        logError("Asignando ID fijo 1 para Alcaldía de Neiva");
                    } elseif ($entidadNombre == 'Unidad de Víctimas' || strtolower($entidadNombre) == 'unidad de victimas') {
                        $entidadId = 2;
                        logError("Asignando ID fijo 2 para Unidad de Víctimas");
                    } else {
                        logError("No se pudo encontrar ID para la entidad: $entidadNombre");
                    }
                }
            }

            // Si tenemos el tipo de consulta y el ID de entidad, obtener su ID
            if (!empty($tipoConsultaNombre) && $entidadId) {
                // Primero intentamos una búsqueda exacta
                $stmt = $conn->prepare("SELECT id FROM tipo_consulta WHERE entidad_id = ? AND nombre = ?");
                $stmt->bind_param("is", $entidadId, $tipoConsultaNombre);
                $stmt->execute();
                $result = $stmt->get_result();

                if ($result->num_rows > 0) {
                    $row = $result->fetch_assoc();
                    $tipoConsultaId = $row['id'];
                    logError("Tipo de consulta encontrado con búsqueda exacta. ID: $tipoConsultaId");
                } else {
                    // Si no hay resultados, intentamos una búsqueda insensible a mayúsculas/minúsculas
                    $stmt = $conn->prepare("SELECT id FROM tipo_consulta WHERE entidad_id = ? AND LOWER(nombre) = LOWER(?)");
                    $stmt->bind_param("is", $entidadId, $tipoConsultaNombre);
                    $stmt->execute();
                    $result = $stmt->get_result();

                    if ($result->num_rows > 0) {
                        $row = $result->fetch_assoc();
                        $tipoConsultaId = $row['id'];
                        logError("Tipo de consulta encontrado con búsqueda insensible a mayúsculas. ID: $tipoConsultaId");
                    } else {
                        // Si aún no hay resultados, buscamos cualquier tipo de consulta para esta entidad
                        $stmt = $conn->prepare("SELECT id FROM tipo_consulta WHERE entidad_id = ? LIMIT 1");
                        $stmt->bind_param("i", $entidadId);
                        $stmt->execute();
                        $result = $stmt->get_result();

                        if ($result->num_rows > 0) {
                            $row = $result->fetch_assoc();
                            $tipoConsultaId = $row['id'];
                            logError("Usando primer tipo de consulta disponible para la entidad. ID: $tipoConsultaId");
                        } else {
                            logError("No se encontró ningún tipo de consulta para la entidad ID: $entidadId");
                        }
                    }
                }
            }
        } catch (Exception $e) {
            logError("Error al obtener IDs de entidad y tipo de consulta: " . $e->getMessage());
            logError("Trace: " . $e->getTraceAsString());
        }
    }

    logError("Resultado final: entidadId=$entidadId, tipoConsultaId=$tipoConsultaId");
    return [
        'entidadId' => $entidadId,
        'tipoConsultaId' => $tipoConsultaId,
        'entidadNombre' => $entidadNombre,
        'tipoConsultaNombre' => $tipoConsultaNombre
    ];
}

// Manejar el intent Si (selección de entidad)
if ($intent === "Si") {
    try {
        // Verificar si el usuario ya tiene una cita activa antes de continuar
        $confirmacionContext = findContext($contexts, "confirmacion");

        if ($confirmacionContext && isset($confirmacionContext['parameters']['number'])) {
            $numeroDocumento = $confirmacionContext['parameters']['number'];
            logError("Verificando cita existente para documento: $numeroDocumento");

            // Buscar si el usuario ya existe y tiene una cita activa
            $stmtCheck = $conn->prepare("SELECT id FROM usuarios WHERE numero_documento = ?");
            $stmtCheck->bind_param("s", $numeroDocumento);
            $stmtCheck->execute();
            $result = $stmtCheck->get_result();

            if ($result->num_rows > 0) {
                $row = $result->fetch_assoc();
                $usuarioId = $row['id'];

                // Verificar si el usuario ya tiene una cita activa y futura
                $stmtCitaExistente = $conn->prepare("
                    SELECT c.id, c.fecha, h.hora_inicio, d.nombre as dia_nombre
                    FROM cita c
                    JOIN horario h ON c.horario_id = h.id
                    JOIN dias d ON c.dia_id = d.id
                    WHERE c.usuario_id = ? AND c.estado_id = 1 AND c.fecha >= CURDATE()
                ");
                $stmtCitaExistente->bind_param("i", $usuarioId);
                $stmtCitaExistente->execute();
                $resultCitaExistente = $stmtCitaExistente->get_result();

                if ($resultCitaExistente->num_rows > 0) {
                    // El usuario ya tiene una cita activa
                    $rowCita = $resultCitaExistente->fetch_assoc();
                    $fechaCitaExistente = $rowCita['fecha'];
                    $horaCitaExistente = substr($rowCita['hora_inicio'], 0, 5); // Solo HH:MM
                    $diaNombreCitaExistente = $rowCita['dia_nombre'];

                    // Formatear fecha para mostrar
                    $fechaFormateadaExistente = date("d/m/Y", strtotime($fechaCitaExistente));

                    // Formatear hora para mostrar (convertir a formato 12 horas)
                    $hora24 = explode(':', $horaCitaExistente);
                    $hora = (int)$hora24[0];
                    $minutos = $hora24[1];
                    $ampm = ($hora >= 12) ? 'PM' : 'AM';
                    $hora12 = ($hora > 12) ? $hora - 12 : $hora;
                    $hora12 = ($hora12 == 0) ? 12 : $hora12;
                    $horaFormateada = "$hora12:$minutos $ampm";

                    logError("Usuario con documento $numeroDocumento ya tiene una cita activa para el día $fechaFormateadaExistente a las $horaFormateada");

                    $respuesta = "❌ El usuario con número de identificación $numeroDocumento ya tiene una cita agendada para el día $diaNombreCitaExistente $fechaFormateadaExistente a las $horaFormateada.\n\n¿Desea cancelar o reagendar su cita existente?\n\nEscriba:\n• 'Cancelar' para cancelar la cita actual\n• 'Reagendar' para cambiar la fecha y hora\n• 'Menú principal' para volver al inicio";

                    echo json_encode([
                        "fulfillmentText" => $respuesta,
                        "fulfillmentMessages" => [
                            [
                                "text" => [
                                    "text" => [$respuesta]
                                ]
                            ]
                        ],
                        "outputContexts" => [
                            [
                                "name" => $input['session'] . "/contexts/confirmacion",
                                "lifespanCount" => 5
                            ]
                        ]
                    ]);
                    exit;
                }
            }
        }

        // Si no hay cita existente, continuar con el flujo normal
        $respuesta = "Si los datos son correctos. Escriba el número o el nombre de la entidad de acuerdo a su necesidad para agendar una cita:\n\n1. Alcaldía de Neiva\n2. Unidad de Víctimas (UARIV)";

        echo json_encode([
            "fulfillmentText" => $respuesta,
            "fulfillmentMessages" => [
                [
                    "text" => [
                        "text" => [$respuesta]
                    ]
                ]
            ],
            "outputContexts" => [
                [
                    "name" => $input['session'] . "/contexts/Agendar",
                    "lifespanCount" => 5
                ],
                [
                    "name" => $input['session'] . "/contexts/confirmacion",
                    "lifespanCount" => 5
                ]
            ]
        ]);
        exit;

    } catch (Exception $e) {
        logError("Error al verificar cita existente: " . $e->getMessage());

        // En caso de error, continuar con el flujo normal
        $respuesta = "Si los datos son correctos. Escriba el número o el nombre de la entidad de acuerdo a su necesidad para agendar una cita:\n\n1. Alcaldía de Neiva\n2. Unidad de Víctimas (UARIV)";

        echo json_encode([
            "fulfillmentText" => $respuesta,
            "fulfillmentMessages" => [
                [
                    "text" => [
                        "text" => [$respuesta]
                    ]
                ]
            ],
            "outputContexts" => [
                [
                    "name" => $input['session'] . "/contexts/Agendar",
                    "lifespanCount" => 5
                ],
                [
                    "name" => $input['session'] . "/contexts/confirmacion",
                    "lifespanCount" => 5
                ]
            ]
        ]);
        exit;
    }
}

// Procesar respuesta numérica para entidad (después de Si)
$confirmacionContext = findContext($contexts, "confirmacion");
if ($confirmacionContext && !findContext($contexts, "alcaldia") && !findContext($contexts, "unidadvictimas")) {
    // Verificar si es una respuesta numérica para entidad
    $entidadSeleccionada = procesarRespuestaNumericaEntidad($userInput);

    if ($entidadSeleccionada) {
        logError("Respuesta numérica detectada para entidad: $entidadSeleccionada");

        if ($entidadSeleccionada === 'alcaldia') {
            // Respuesta para Alcaldía de Neiva con opciones numeradas
            $respuesta = "ALCALDIA DE NEIVA\nEscriba el número o el nombre de la opción que necesita:\n\n1. Iniciar proceso de declaración\n2. Ayuda Humanitaria\n3. Consulta Jurídica\n4. Consulta Vivanto e información general\n5. Caracterización\n6. Libreta militar\n7. Consulta Psicosocial\n8. Otro";

            echo json_encode([
                "fulfillmentText" => $respuesta,
                "fulfillmentMessages" => [
                    [
                        "text" => [
                            "text" => [$respuesta]
                        ]
                    ]
                ],
                "outputContexts" => [
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ],
                    [
                        "name" => $input['session'] . "/contexts/alcaldia",
                        "lifespanCount" => 5
                    ],
                    [
                        "name" => $input['session'] . "/contexts/confirmacion",
                        "lifespanCount" => 5
                    ]
                ]
            ]);
            exit;
        } elseif ($entidadSeleccionada === 'unidadvictimas') {
            // Respuesta para Unidad de Víctimas con opciones numeradas
            $respuesta = "UNIDAD DE VÍCTIMAS (UARIV)\nEscriba el número o el nombre de la opción que necesita:\n\n1. Actualizar datos\n2. Ayuda Humanitaria\n3. Certificado de Víctima del Conflicto\n4. Consulta e Información\n5. Indemnización\n6. Caracterización\n7. Radicar Documentos\n8. Otro";

            echo json_encode([
                "fulfillmentText" => $respuesta,
                "fulfillmentMessages" => [
                    [
                        "text" => [
                            "text" => [$respuesta]
                        ]
                    ]
                ],
                "outputContexts" => [
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ],
                    [
                        "name" => $input['session'] . "/contexts/Unidadvictimas",
                        "lifespanCount" => 5
                    ],
                    [
                        "name" => $input['session'] . "/contexts/confirmacion",
                        "lifespanCount" => 5
                    ]
                ]
            ]);
            exit;
        }
    }
}

// Procesar respuesta numérica para tipo de consulta de Alcaldía
$alcaldiaContext = findContext($contexts, "alcaldia");
if ($alcaldiaContext && !findContext($contexts, "iniciarproceso") && !findContext($contexts, "consultajuridica") &&
    !findContext($contexts, "consultavivanto") && !findContext($contexts, "caracterizacion") &&
    !findContext($contexts, "libretamilitar") && !findContext($contexts, "consultapsicosocial") &&
    !findContext($contexts, "otro")) {

    $tipoConsultaSeleccionado = procesarRespuestaNumericaAlcaldia($userInput);

    if ($tipoConsultaSeleccionado) {
        logError("Respuesta numérica detectada para tipo de consulta Alcaldía: $tipoConsultaSeleccionado");

        // Respuesta con opciones de navegación numeradas
        $respuesta = "Alcaldía De Neiva - " . ucfirst($tipoConsultaSeleccionado) . "\n\nEscriba el número o el nombre de la opción:\n\n1. Agendar Cita\n2. Volver atrás\n3. Regresar al Menú Principal";

        echo json_encode([
            "fulfillmentText" => $respuesta,
            "fulfillmentMessages" => [
                [
                    "text" => [
                        "text" => [$respuesta]
                    ]
                ]
            ],
            "outputContexts" => [
                [
                    "name" => $input['session'] . "/contexts/Agendar",
                    "lifespanCount" => 5
                ],
                [
                    "name" => $input['session'] . "/contexts/alcaldia",
                    "lifespanCount" => 5
                ],
                [
                    "name" => $input['session'] . "/contexts/confirmacion",
                    "lifespanCount" => 5
                ],
                [
                    "name" => $input['session'] . "/contexts/" . $tipoConsultaSeleccionado,
                    "lifespanCount" => 5
                ]
            ]
        ]);
        exit;
    }
}

// Procesar respuesta numérica para tipo de consulta de Unidad de Víctimas
$unidadVictimasContext = findContext($contexts, "unidadvictimas");
if ($unidadVictimasContext && !findContext($contexts, "actualizardatos") && !findContext($contexts, "ayudahumanitaria") &&
    !findContext($contexts, "certificado") && !findContext($contexts, "consultainformacion") &&
    !findContext($contexts, "indemnizacion") && !findContext($contexts, "caracterizacion") &&
    !findContext($contexts, "radicardocumentos") && !findContext($contexts, "otro")) {

    $tipoConsultaSeleccionado = procesarRespuestaNumericaUnidad($userInput);

    if ($tipoConsultaSeleccionado) {
        logError("Respuesta numérica detectada para tipo de consulta Unidad: $tipoConsultaSeleccionado");

        // Respuesta con opciones de navegación numeradas
        $respuesta = "Unidad De Víctimas - " . ucfirst($tipoConsultaSeleccionado) . "\n\nEscriba el número o el nombre de la opción:\n\n1. Agendar Cita\n2. Volver atrás\n3. Regresar al Menú Principal";

        echo json_encode([
            "fulfillmentText" => $respuesta,
            "fulfillmentMessages" => [
                [
                    "text" => [
                        "text" => [$respuesta]
                    ]
                ]
            ],
            "outputContexts" => [
                [
                    "name" => $input['session'] . "/contexts/Agendar",
                    "lifespanCount" => 5
                ],
                [
                    "name" => $input['session'] . "/contexts/Unidadvictimas",
                    "lifespanCount" => 5
                ],
                [
                    "name" => $input['session'] . "/contexts/confirmacion",
                    "lifespanCount" => 5
                ],
                [
                    "name" => $input['session'] . "/contexts/" . $tipoConsultaSeleccionado,
                    "lifespanCount" => 5
                ]
            ]
        ]);
        exit;
    }
}

// Procesar respuesta numérica para opciones de navegación
if (($alcaldiaContext || $unidadVictimasContext) &&
    (findContext($contexts, "iniciarproceso") || findContext($contexts, "consultajuridica") ||
     findContext($contexts, "consultavivanto") || findContext($contexts, "caracterizacion") ||
     findContext($contexts, "libretamilitar") || findContext($contexts, "consultapsicosocial") ||
     findContext($contexts, "actualizardatos") || findContext($contexts, "ayudahumanitaria") ||
     findContext($contexts, "certificado") || findContext($contexts, "consultainformacion") ||
     findContext($contexts, "indemnizacion") || findContext($contexts, "radicardocumentos") ||
     findContext($contexts, "otro"))) {

    $opcionSeleccionada = procesarRespuestaNumericaNavegacion($userInput);

    if ($opcionSeleccionada) {
        logError("Respuesta numérica detectada para navegación: $opcionSeleccionada");

        if ($opcionSeleccionada === 'agendar') {
            // Redirigir al intent de agendamiento
            $intent = "agendamiento";
            logError("Redirigiendo a intent agendamiento por selección numérica");
        } elseif ($opcionSeleccionada === 'volveratras') {
            // Respuesta para volver atrás (a la selección de entidad)
            $respuesta = "Si los datos son correctos. Escriba el número o el nombre de la entidad de acuerdo a su necesidad para agendar una cita:\n\n1. Alcaldía de Neiva\n2. Unidad de Víctimas (UARIV)";

            echo json_encode([
                "fulfillmentText" => $respuesta,
                "fulfillmentMessages" => [
                    [
                        "text" => [
                            "text" => [$respuesta]
                        ]
                    ]
                ],
                "outputContexts" => [
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ],
                    [
                        "name" => $input['session'] . "/contexts/confirmacion",
                        "lifespanCount" => 5
                    ]
                ]
            ]);
            exit;
        } elseif ($opcionSeleccionada === 'menuprincipal') {
            // Respuesta para volver al menú principal
            $respuesta = "Bienvenido(a) al Centro Regional de Atención y Reparación a Víctimas (CRAV). Estamos aquí para ayudarle. Por favor, comparta sus datos para proceder con el registro.";

            echo json_encode([
                "fulfillmentText" => $respuesta,
                "fulfillmentMessages" => [
                    [
                        "text" => [
                            "text" => [$respuesta]
                        ]
                    ]
                ],
                "outputContexts" => []
            ]);
            exit;
        }
    }
}

// Manejar el intent agendamiento (mostrar días disponibles)
if ($intent === "agendamiento" || $intent === "Agendamiento") {
    try {
        // Verificar si el usuario ya tiene una cita activa
        $confirmacionContext = findContext($contexts, "confirmacion");

        if ($confirmacionContext && isset($confirmacionContext['parameters']['number'])) {
            $numeroDocumento = $confirmacionContext['parameters']['number'];
            logError("Intent agendamiento - Verificando cita existente para documento: $numeroDocumento");

            // Buscar si el usuario ya existe y tiene una cita activa
            $stmtCheck = $conn->prepare("SELECT id FROM usuarios WHERE numero_documento = ?");
            $stmtCheck->bind_param("s", $numeroDocumento);
            $stmtCheck->execute();
            $result = $stmtCheck->get_result();

            if ($result->num_rows > 0) {
                $row = $result->fetch_assoc();
                $usuarioId = $row['id'];

                // Verificar si el usuario ya tiene una cita activa y futura
                $stmtCitaExistente = $conn->prepare("
                    SELECT c.id, c.fecha, h.hora_inicio, d.nombre as dia_nombre
                    FROM cita c
                    JOIN horario h ON c.horario_id = h.id
                    JOIN dias d ON c.dia_id = d.id
                    WHERE c.usuario_id = ? AND c.estado_id = 1 AND c.fecha >= CURDATE()
                ");
                $stmtCitaExistente->bind_param("i", $usuarioId);
                $stmtCitaExistente->execute();
                $resultCitaExistente = $stmtCitaExistente->get_result();

                if ($resultCitaExistente->num_rows > 0) {
                    // El usuario ya tiene una cita activa
                    $rowCita = $resultCitaExistente->fetch_assoc();
                    $fechaCitaExistente = $rowCita['fecha'];
                    $horaCitaExistente = substr($rowCita['hora_inicio'], 0, 5); // Solo HH:MM
                    $diaNombreCitaExistente = $rowCita['dia_nombre'];

                    // Formatear fecha para mostrar
                    $fechaFormateadaExistente = date("d/m/Y", strtotime($fechaCitaExistente));

                    // Formatear hora para mostrar (convertir a formato 12 horas)
                    $hora24 = explode(':', $horaCitaExistente);
                    $hora = (int)$hora24[0];
                    $minutos = $hora24[1];
                    $ampm = ($hora >= 12) ? 'PM' : 'AM';
                    $hora12 = ($hora > 12) ? $hora - 12 : $hora;
                    $hora12 = ($hora12 == 0) ? 12 : $hora12;
                    $horaFormateada = "$hora12:$minutos $ampm";

                    logError("Intent agendamiento - Usuario con documento $numeroDocumento ya tiene una cita activa para el día $fechaFormateadaExistente a las $horaFormateada");

                    $respuesta = "❌ El usuario con número de identificación $numeroDocumento ya tiene una cita agendada para el día $diaNombreCitaExistente $fechaFormateadaExistente a las $horaFormateada.\n\n¿Desea cancelar o reagendar su cita existente?\n\nEscriba:\n• 'Cancelar' para cancelar la cita actual\n• 'Reagendar' para cambiar la fecha y hora\n• 'Menú principal' para volver al inicio";

                    echo json_encode([
                        "fulfillmentText" => $respuesta,
                        "fulfillmentMessages" => [
                            [
                                "text" => [
                                    "text" => [$respuesta]
                                ]
                            ]
                        ],
                        "outputContexts" => [
                            [
                                "name" => $input['session'] . "/contexts/confirmacion",
                                "lifespanCount" => 5,
                                "parameters" => [
                                    "number" => $numeroDocumento
                                ]
                            ]
                        ]
                    ]);
                    exit;
                }
            }
        }

        // Verificar si el usuario está respondiendo con un número a la lista de días
        $userInput = $input['queryResult']['queryText'] ?? '';
        $disponibilidadContext = findContext($contexts, "disponibilidad");

        // Si hay un contexto de disponibilidad y el usuario ingresó un número, procesarlo como selección de día
        if ($disponibilidadContext && isset($disponibilidadContext['parameters']['fechas_disponibles'])) {
            $fechasDisponibles = $disponibilidadContext['parameters']['fechas_disponibles'];

            logError("agendamiento - Verificando si '$userInput' es una selección numérica de día");

            // Procesar respuesta numérica para día
            $fechaSeleccionadaNum = procesarRespuestaNumericaDia($userInput, $fechasDisponibles);
            if ($fechaSeleccionadaNum) {
                logError("agendamiento - Fecha seleccionada por número: $fechaSeleccionadaNum. Redirigiendo a diaagendado");

                // Redirigir al intent diaagendado con la fecha seleccionada
                $intent = "diaagendado";

                // Modificar los parámetros para incluir la fecha seleccionada
                $input['queryResult']['parameters']['date'] = $fechaSeleccionadaNum;

                // Continuar con el procesamiento del intent diaagendado
                logError("agendamiento - Redirigiendo a intent diaagendado");

                // Ejecutar el código del intent diaagendado
                if ($intent === "diaagendado" || $intent === "Diaagendado") {
                    try {
                        logError("Procesando intent diaagendado (redirigido desde agendamiento)");

                        // Usar la fecha seleccionada
                        $fechaSeleccionada = $fechaSeleccionadaNum;
                        logError("Fecha seleccionada desde agendamiento: $fechaSeleccionada");

                        // Consultar horarios disponibles para la fecha seleccionada
                        $query = "
                            SELECT
                                h.id,
                                h.hora_inicio,
                                h.hora_fin
                            FROM
                                disponibilidad d
                                JOIN horario h ON d.horario_id = h.id
                            WHERE
                                d.fecha = ?
                                AND d.disponible = 1
                            ORDER BY
                                h.hora_inicio ASC
                        ";

                        logError("Ejecutando consulta de horarios para fecha $fechaSeleccionada: $query");

                        $stmt = $conn->prepare($query);
                        $stmt->bind_param("s", $fechaSeleccionada);
                        $stmt->execute();
                        $result = $stmt->get_result();

                        logError("Número de horarios disponibles: " . $result->num_rows);

                        $horarios = [];

                        while ($row = $result->fetch_assoc()) {
                            $horaInicio = substr($row['hora_inicio'], 0, 5);
                            // Formatear la hora para que sea más legible (9:00 AM, 2:30 PM, etc.)
                            $hora24 = explode(':', $horaInicio);
                            $hora = (int)$hora24[0];
                            $minutos = $hora24[1];
                            $ampm = ($hora >= 12) ? 'PM' : 'AM';
                            $hora12 = ($hora > 12) ? $hora - 12 : $hora;
                            $hora12 = ($hora12 == 0) ? 12 : $hora12; // Convertir 0 a 12 para medianoche

                            $horaFormateada = "$hora12:$minutos $ampm";
                            $horarios[] = $horaFormateada;

                            logError("Horario disponible: $horaFormateada (ID: " . $row['id'] . ")");
                        }

                        // Si no hay horarios disponibles, usar mensaje específico
                        if (empty($horarios)) {
                            logError("No hay horarios disponibles para $fechaSeleccionada.");

                            // Crear horarios de prueba solo para mostrar el formato
                            $horarios = [
                                "9:00 AM",
                                "11:00 AM",
                                "2:30 PM",
                                "4:00 PM"
                            ];

                            logError("Usando horarios de ejemplo: " . implode(", ", $horarios));
                        }

                        // Preparar respuesta
                        $fechaFormateada = date("d/m/Y", strtotime($fechaSeleccionada));
                        $diaSemana = date("l", strtotime($fechaSeleccionada));
                        $diasEspanol = [
                            'Monday' => 'Lunes',
                            'Tuesday' => 'Martes',
                            'Wednesday' => 'Miércoles',
                            'Thursday' => 'Jueves',
                            'Friday' => 'Viernes',
                            'Saturday' => 'Sábado',
                            'Sunday' => 'Domingo'
                        ];
                        $diaNombre = $diasEspanol[$diaSemana] ?? $diaSemana;

                        // Construir la respuesta sin números
                        $horariosTexto = implode("\n", $horarios);

                        // Respuesta simple para Dialogflow
                        $respuesta = empty($horarios)
                            ? "Lo sentimos, no hay horarios disponibles para el día $diaNombre $fechaFormateada. Por favor, seleccione otro día."
                            : "Ha seleccionado el día $diaNombre $fechaFormateada para su cita.\n\nA continuación, le mostramos los horarios disponibles para ese día:\n\n$horariosTexto\n\nPor favor, responda con el número o el horario que prefiera.";

                        logError("Enviando respuesta: $respuesta");

                        // Devolver la respuesta en formato que Dialogflow pueda mostrar
                        echo json_encode([
                            "fulfillmentText" => $respuesta,
                            "outputContexts" => [
                                [
                                    "name" => $input['session'] . "/contexts/diaagendado",
                                    "lifespanCount" => 5,
                                    "parameters" => [
                                        "date" => $fechaSeleccionada,
                                        "fecha_formateada" => $fechaFormateada,
                                        "dia_nombre" => $diaNombre,
                                        "horarios_disponibles" => $horarios,
                                        "horarios_mostrados" => true
                                    ]
                                ],
                                // Mantener el contexto Agendar para asegurar el flujo completo
                                [
                                    "name" => $input['session'] . "/contexts/Agendar",
                                    "lifespanCount" => 5
                                ]
                            ]
                        ]);
                        exit;
                    } catch (Exception $e) {
                        logError("Error al procesar diaagendado (redirigido): " . $e->getMessage());
                        logError("Trace: " . $e->getTraceAsString());
                    }
                }
            } else {
                logError("agendamiento - No se pudo procesar '$userInput' como selección numérica válida, continuando con agendamiento normal");
            }
        }

        // Si no se procesó como selección numérica, continuar con el flujo normal de agendamiento
        // Obtener la fecha actual
        $fechaActual = date('Y-m-d');
        logError("Fecha actual: $fechaActual");

        // Consultar disponibilidad para los próximos 30 días
        $fechaLimite = date('Y-m-d', strtotime('+30 days'));
        logError("Fecha límite: $fechaLimite");

        // Consulta para obtener días disponibles (agrupados por fecha)
        $query = "
            SELECT
                d.fecha,
                dias.nombre AS dia_nombre,
                COUNT(d.id) as horarios_disponibles
            FROM
                disponibilidad d
                JOIN dias ON d.dia_id = dias.id
            WHERE
                d.fecha BETWEEN ? AND ?
                AND d.disponible = 1
            GROUP BY
                d.fecha, dias.nombre
            ORDER BY
                d.fecha ASC
            LIMIT 10
        ";

        logError("Ejecutando consulta: " . $query);

        $stmt = $conn->prepare($query);
        $stmt->bind_param("ss", $fechaActual, $fechaLimite);
        $stmt->execute();
        $result = $stmt->get_result();

        if (!$result) {
            throw new Exception("Error en la consulta: " . $stmt->error);
        }

        logError("Número de filas devueltas: " . $result->num_rows);

        $diasDisponibles = [];
        $fechasDisponibles = [];

        while ($row = $result->fetch_assoc()) {
            $fecha = $row['fecha'];
            $diaNombre = $row['dia_nombre'];
            $cantidadHorarios = $row['horarios_disponibles'];

            $fechaFormateada = date("d/m/Y", strtotime($fecha));
            $diasDisponibles[] = "$diaNombre ($fechaFormateada)";
            $fechasDisponibles[] = $fecha;

            logError("Día disponible encontrado: $diaNombre $fechaFormateada ($cantidadHorarios horarios)");
        }

        // Si no hay resultados, usar días de prueba
        if (empty($diasDisponibles)) {
            logError("No se encontraron días disponibles. Usando días de prueba.");

            // Crear días de prueba para los próximos 5 días laborables
            $hoy = new DateTime();
            $diasPrueba = [];
            $fechasPrueba = [];

            for ($i = 0; $i < 10; $i++) {
                $hoy->modify('+1 day');
                $diaSemana = $hoy->format('N'); // 1 (lunes) a 7 (domingo)

                // Solo incluir días laborables (1-5)
                if ($diaSemana <= 5) {
                    $nombreDia = '';
                    switch ($diaSemana) {
                        case 1: $nombreDia = 'Lunes'; break;
                        case 2: $nombreDia = 'Martes'; break;
                        case 3: $nombreDia = 'Miércoles'; break;
                        case 4: $nombreDia = 'Jueves'; break;
                        case 5: $nombreDia = 'Viernes'; break;
                    }

                    $fechaFormateada = $hoy->format('d/m/Y');
                    $fechaSQL = $hoy->format('Y-m-d');

                    $diasPrueba[] = "$nombreDia ($fechaFormateada)";
                    $fechasPrueba[] = $fechaSQL;

                    // Detener después de encontrar 5 días laborables
                    if (count($diasPrueba) >= 5) {
                        break;
                    }
                }
            }

            $diasDisponibles = $diasPrueba;
            $fechasDisponibles = $fechasPrueba;

            logError("Usando días de prueba: " . implode(", ", $diasDisponibles));
        }

        // Construir la respuesta con números
        $diasTextoNumerados = [];
        foreach ($diasDisponibles as $index => $dia) {
            $diasTextoNumerados[] = ($index + 1) . ". " . $dia;
        }
        $diasTexto = implode("\n", $diasTextoNumerados);

        // Respuesta directa que reemplaza la respuesta predeterminada de Dialogflow
        $respuesta = "Para continuar con el agendamiento de su cita, por favor, indíquenos el día que prefiere. Puede responder con el número o el día de la semana.\n\nDías disponibles:\n$diasTexto\n\nUna vez elija un día, le mostraremos los horarios disponibles para que pueda seleccionar el que más le convenga.";

        // Devolver la respuesta en formato que Dialogflow pueda mostrar
        echo json_encode([
            "fulfillmentText" => $respuesta,
            "fulfillmentMessages" => [
                [
                    "text" => [
                        "text" => [$respuesta]
                    ]
                ]
            ],
            "outputContexts" => [
                [
                    "name" => $input['session'] . "/contexts/disponibilidad",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "dias_disponibles" => $diasDisponibles,
                        "fechas_disponibles" => $fechasDisponibles
                    ]
                ]
            ]
        ]);
        exit;
    } catch (Exception $e) {
        logError("Error al consultar días disponibles: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        // Crear días de prueba para los próximos 5 días laborables
        $hoy = new DateTime();
        $diasPrueba = [];
        $fechasPrueba = [];

        for ($i = 0; $i < 10; $i++) {
            $hoy->modify('+1 day');
            $diaSemana = $hoy->format('N'); // 1 (lunes) a 7 (domingo)

            // Solo incluir días laborables (1-5)
            if ($diaSemana <= 5) {
                $nombreDia = '';
                switch ($diaSemana) {
                    case 1: $nombreDia = 'Lunes'; break;
                    case 2: $nombreDia = 'Martes'; break;
                    case 3: $nombreDia = 'Miércoles'; break;
                    case 4: $nombreDia = 'Jueves'; break;
                    case 5: $nombreDia = 'Viernes'; break;
                }

                $fechaFormateada = $hoy->format('d/m/Y');
                $fechaSQL = $hoy->format('Y-m-d');

                $diasPrueba[] = "$nombreDia ($fechaFormateada)";
                $fechasPrueba[] = $fechaSQL;

                // Detener después de encontrar 5 días laborables
                if (count($diasPrueba) >= 5) {
                    break;
                }
            }
        }

        // Construir la respuesta con números
        $diasTextoNumerados = [];
        foreach ($diasPrueba as $index => $dia) {
            $diasTextoNumerados[] = ($index + 1) . ". " . $dia;
        }
        $diasTexto = implode("\n", $diasTextoNumerados);

        // Respuesta directa que reemplaza la respuesta predeterminada de Dialogflow
        $respuesta = "Para continuar con el agendamiento de su cita, por favor, indíquenos el día que prefiere. Puede responder con el número o el día de la semana.\n\nDías disponibles:\n$diasTexto\n\nUna vez elija un día, le mostraremos los horarios disponibles para que pueda seleccionar el que más le convenga.";

        // Devolver la respuesta en formato que Dialogflow pueda mostrar
        echo json_encode([
            "fulfillmentText" => $respuesta,
            "fulfillmentMessages" => [
                [
                    "text" => [
                        "text" => [$respuesta]
                    ]
                ]
            ],
            "outputContexts" => [
                [
                    "name" => $input['session'] . "/contexts/disponibilidad",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "dias_disponibles" => $diasPrueba,
                        "fechas_disponibles" => $fechasPrueba
                    ]
                ],
                // Añadir el contexto Agendar para mantener el flujo de agendamiento
                [
                    "name" => $input['session'] . "/contexts/Agendar",
                    "lifespanCount" => 5
                ]
            ]
        ]);
        exit;
    }
}
// Manejar el intent diaagendado (mostrar horarios disponibles)
else if ($intent === "Diaagendado" || $intent === "diaagendado") {
    try {
        logError("Procesando intent diaagendado");

        // Verificar si el usuario ya tiene una cita activa
        $confirmacionContext = findContext($contexts, "confirmacion");

        if ($confirmacionContext && isset($confirmacionContext['parameters']['number'])) {
            $numeroDocumento = $confirmacionContext['parameters']['number'];
            logError("Intent diaagendado - Verificando cita existente para documento: $numeroDocumento");

            // Buscar si el usuario ya existe y tiene una cita activa
            $stmtCheck = $conn->prepare("SELECT id FROM usuarios WHERE numero_documento = ?");
            $stmtCheck->bind_param("s", $numeroDocumento);
            $stmtCheck->execute();
            $result = $stmtCheck->get_result();

            if ($result->num_rows > 0) {
                $row = $result->fetch_assoc();
                $usuarioId = $row['id'];

                // Verificar si el usuario ya tiene una cita activa y futura
                $stmtCitaExistente = $conn->prepare("
                    SELECT c.id, c.fecha, h.hora_inicio, d.nombre as dia_nombre
                    FROM cita c
                    JOIN horario h ON c.horario_id = h.id
                    JOIN dias d ON c.dia_id = d.id
                    WHERE c.usuario_id = ? AND c.estado_id = 1 AND c.fecha >= CURDATE()
                ");
                $stmtCitaExistente->bind_param("i", $usuarioId);
                $stmtCitaExistente->execute();
                $resultCitaExistente = $stmtCitaExistente->get_result();

                if ($resultCitaExistente->num_rows > 0) {
                    // El usuario ya tiene una cita activa
                    $rowCita = $resultCitaExistente->fetch_assoc();
                    $fechaCitaExistente = $rowCita['fecha'];
                    $horaCitaExistente = substr($rowCita['hora_inicio'], 0, 5); // Solo HH:MM
                    $diaNombreCitaExistente = $rowCita['dia_nombre'];

                    // Formatear fecha para mostrar
                    $fechaFormateadaExistente = date("d/m/Y", strtotime($fechaCitaExistente));

                    // Formatear hora para mostrar (convertir a formato 12 horas)
                    $hora24 = explode(':', $horaCitaExistente);
                    $hora = (int)$hora24[0];
                    $minutos = $hora24[1];
                    $ampm = ($hora >= 12) ? 'PM' : 'AM';
                    $hora12 = ($hora > 12) ? $hora - 12 : $hora;
                    $hora12 = ($hora12 == 0) ? 12 : $hora12;
                    $horaFormateada = "$hora12:$minutos $ampm";

                    logError("Intent diaagendado - Usuario con documento $numeroDocumento ya tiene una cita activa para el día $fechaFormateadaExistente a las $horaFormateada");

                    $respuesta = "❌ El usuario con número de identificación $numeroDocumento ya tiene una cita agendada para el día $diaNombreCitaExistente $fechaFormateadaExistente a las $horaFormateada.\n\n¿Desea cancelar o reagendar su cita existente?\n\nEscriba:\n• 'Cancelar' para cancelar la cita actual\n• 'Reagendar' para cambiar la fecha y hora\n• 'Menú principal' para volver al inicio";

                    echo json_encode([
                        "fulfillmentText" => $respuesta,
                        "fulfillmentMessages" => [
                            [
                                "text" => [
                                    "text" => [$respuesta]
                                ]
                            ]
                        ],
                        "outputContexts" => [
                            [
                                "name" => $input['session'] . "/contexts/confirmacion",
                                "lifespanCount" => 5,
                                "parameters" => [
                                    "number" => $numeroDocumento
                                ]
                            ]
                        ]
                    ]);
                    exit;
                }
            }
        }

        // Verificar si el usuario está respondiendo con un número a la lista de horarios
        $userInput = $input['queryResult']['queryText'] ?? '';
        $diaagendadoContext = findContext($contexts, "diaagendado");

        // Si hay un contexto de diaagendado y el usuario ingresó un número, procesarlo como selección de horario
        if ($diaagendadoContext && isset($diaagendadoContext['parameters']['horarios_disponibles']) &&
            isset($diaagendadoContext['parameters']['horarios_mostrados']) &&
            $diaagendadoContext['parameters']['horarios_mostrados'] === true) {

            $horariosDisponibles = $diaagendadoContext['parameters']['horarios_disponibles'];

            logError("diaagendado - Verificando si '$userInput' es una selección numérica de horario");

            // Procesar respuesta numérica para horario
            $horaSeleccionada = procesarRespuestaNumericaHorario($userInput, $horariosDisponibles);
            if ($horaSeleccionada) {
                logError("diaagendado - Hora seleccionada por número: $horaSeleccionada. Redirigiendo a horaagendada");

                // Redirigir al intent horaagendada con la hora seleccionada
                $intent = "horaagendada";

                // Modificar los parámetros para incluir la hora seleccionada
                $input['queryResult']['parameters']['date-time'] = $horaSeleccionada;
                $input['queryResult']['queryText'] = $horaSeleccionada;

                // Continuar con el procesamiento del intent horaagendada
                logError("diaagendado - Redirigiendo a intent horaagendada");

                // Ejecutar el código del intent horaagendada
                if ($intent === "horaagendada" || $intent === "Horaagendada") {
                    // Aquí iría el código para procesar horaagendada, pero como es complejo,
                    // simplemente cambiaremos el intent y dejaremos que el flujo normal lo maneje
                    logError("diaagendado - Cambiando intent a horaagendada para que sea procesado por el flujo normal");
                    $intent = "horaagendada";
                    // No hacemos exit aquí, dejamos que el flujo continúe y sea manejado por el bloque horaagendada
                }
            } else {
                logError("diaagendado - No se pudo procesar '$userInput' como selección numérica válida de horario");
            }
        }

        // Obtener la fecha seleccionada
        $fechaSeleccionada = null;

        // Intentar obtener la fecha de los parámetros
        if (isset($input['queryResult']['parameters']['date'])) {
            $fechaSeleccionada = formatDate($input['queryResult']['parameters']['date']);
            logError("Fecha seleccionada desde parámetros: $fechaSeleccionada");
        }

        if (empty($fechaSeleccionada)) {
            // Si no hay fecha en los parámetros, intentar extraerla del texto de entrada
            $userInput = $input['queryResult']['queryText'] ?? '';
            logError("Texto de entrada del usuario: $userInput");

            // Buscar en el contexto de disponibilidad
            $disponibilidadContext = findContext($contexts, "disponibilidad");
            if ($disponibilidadContext && isset($disponibilidadContext['parameters']['dias_disponibles']) && isset($disponibilidadContext['parameters']['fechas_disponibles'])) {
                $diasDisponibles = $disponibilidadContext['parameters']['dias_disponibles'];
                $fechasDisponibles = $disponibilidadContext['parameters']['fechas_disponibles'];

                logError("Días disponibles en contexto: " . json_encode($diasDisponibles));
                logError("Fechas disponibles en contexto: " . json_encode($fechasDisponibles));

                // Buscar coincidencia con el día ingresado por el usuario
                foreach ($diasDisponibles as $index => $diaDisponible) {
                    // Convertir a minúsculas y quitar acentos para comparación
                    $diaDisponibleNormalizado = strtolower(removeAccents($diaDisponible));
                    $userInputNormalizado = strtolower(removeAccents($userInput));

                    logError("Comparando: '$diaDisponibleNormalizado' con '$userInputNormalizado'");

                    if (strpos($diaDisponibleNormalizado, $userInputNormalizado) !== false) {
                        $fechaSeleccionada = $fechasDisponibles[$index];
                        logError("Coincidencia encontrada. Fecha seleccionada: $fechaSeleccionada");
                        break;
                    }
                }
            }
        }

        // Si aún no tenemos fecha, intentar extraerla del texto de entrada
        if (empty($fechaSeleccionada)) {
            logError("No se pudo determinar la fecha desde el contexto. Intentando extraer del texto...");

            $userInput = $input['queryResult']['queryText'] ?? '';

            // Verificar si es una respuesta numérica
            $disponibilidadContext = findContext($contexts, "disponibilidad");
            if ($disponibilidadContext && isset($disponibilidadContext['parameters']['fechas_disponibles'])) {
                $fechasDisponibles = $disponibilidadContext['parameters']['fechas_disponibles'];

                logError("Verificando si '$userInput' es una selección numérica de día");

                // Procesar respuesta numérica para día
                $fechaSeleccionadaNum = procesarRespuestaNumericaDia($userInput, $fechasDisponibles);
                if ($fechaSeleccionadaNum) {
                    $fechaSeleccionada = $fechaSeleccionadaNum;
                    logError("Fecha seleccionada por número: $fechaSeleccionada");
                } else {
                    logError("No se pudo procesar '$userInput' como selección numérica válida");
                }
            } else {
                logError("No se encontró contexto de disponibilidad o fechas disponibles para procesar selección numérica");
            }

            // Si no se encontró por número, intentar por nombre del día
            if (empty($fechaSeleccionada)) {
                $diasSemana = [
                    'lunes' => 1,
                    'martes' => 2,
                    'miércoles' => 3,
                    'miercoles' => 3,
                    'jueves' => 4,
                    'viernes' => 5
                ];

                $userInputLower = strtolower(removeAccents($userInput));

                foreach ($diasSemana as $dia => $numDia) {
                    if (strpos($userInputLower, $dia) !== false) {
                        // Encontrar la próxima fecha que corresponda a este día de la semana
                        $fechaActual = new DateTime();
                        $diaSemanaActual = (int)$fechaActual->format('N');

                        $diasAgregar = ($numDia >= $diaSemanaActual) ?
                            $numDia - $diaSemanaActual :
                            7 - $diaSemanaActual + $numDia;

                        if ($diasAgregar === 0) {
                            // Si es el mismo día, verificar si hay una fecha específica en el texto
                            if (preg_match('/(\d{1,2})\/(\d{1,2})/', $userInput, $matches)) {
                                $dia = $matches[1];
                                $mes = $matches[2];
                                $anio = date('Y');

                                $fechaPosible = "$anio-$mes-$dia";
                                if (strtotime($fechaPosible) !== false) {
                                    $fechaSeleccionada = $fechaPosible;
                                    logError("Fecha extraída del texto (formato dd/mm): $fechaSeleccionada");
                                    break;
                                }
                            } else {
                                // Si no hay fecha específica, usar la próxima semana
                                $diasAgregar = 7;
                            }
                        }

                        $fechaActual->modify("+$diasAgregar days");
                        $fechaSeleccionada = $fechaActual->format('Y-m-d');
                        logError("Fecha calculada para $dia: $fechaSeleccionada");
                        break;
                    }
                }
            }
        }

        if (empty($fechaSeleccionada)) {
            // Si aún no tenemos fecha, usar la primera fecha disponible
            $disponibilidadContext = findContext($contexts, "disponibilidad");
            if ($disponibilidadContext && isset($disponibilidadContext['parameters']['fechas_disponibles']) && !empty($disponibilidadContext['parameters']['fechas_disponibles'])) {
                $fechaSeleccionada = $disponibilidadContext['parameters']['fechas_disponibles'][0];
                logError("Usando primera fecha disponible del contexto: $fechaSeleccionada");
            } else {
                // Si no hay contexto, usar la fecha actual
                $fechaSeleccionada = date('Y-m-d');
                logError("Usando fecha actual como último recurso: $fechaSeleccionada");
            }
        }

        // Consultar horarios disponibles para la fecha seleccionada
        $query = "
            SELECT
                h.id,
                h.hora_inicio,
                h.hora_fin
            FROM
                disponibilidad d
                JOIN horario h ON d.horario_id = h.id
            WHERE
                d.fecha = ?
                AND d.disponible = 1
            ORDER BY
                h.hora_inicio ASC
        ";

        logError("Ejecutando consulta de horarios para fecha $fechaSeleccionada: $query");

        $stmt = $conn->prepare($query);
        $stmt->bind_param("s", $fechaSeleccionada);
        $stmt->execute();
        $result = $stmt->get_result();

        logError("Número de horarios disponibles: " . $result->num_rows);

        $horarios = [];

        while ($row = $result->fetch_assoc()) {
            $horaInicio = substr($row['hora_inicio'], 0, 5);
            // Formatear la hora para que sea más legible (9:00 AM, 2:30 PM, etc.)
            $hora24 = explode(':', $horaInicio);
            $hora = (int)$hora24[0];
            $minutos = $hora24[1];
            $ampm = ($hora >= 12) ? 'PM' : 'AM';
            $hora12 = ($hora > 12) ? $hora - 12 : $hora;
            $hora12 = ($hora12 == 0) ? 12 : $hora12; // Convertir 0 a 12 para medianoche

            $horaFormateada = "$hora12:$minutos $ampm";
            $horarios[] = $horaFormateada;

            logError("Horario disponible: $horaFormateada (ID: " . $row['id'] . ")");
        }

        // Si no hay horarios disponibles, usar mensaje específico
        if (empty($horarios)) {
            logError("No hay horarios disponibles para $fechaSeleccionada.");

            // Crear horarios de prueba solo para mostrar el formato
            $horarios = [
                "9:00 AM",
                "11:00 AM",
                "2:30 PM",
                "4:00 PM"
            ];

            logError("Usando horarios de ejemplo: " . implode(", ", $horarios));
        }

        // Preparar respuesta
        $fechaFormateada = date("d/m/Y", strtotime($fechaSeleccionada));
        $diaSemana = date("l", strtotime($fechaSeleccionada));
        $diasEspanol = [
            'Monday' => 'Lunes',
            'Tuesday' => 'Martes',
            'Wednesday' => 'Miércoles',
            'Thursday' => 'Jueves',
            'Friday' => 'Viernes',
            'Saturday' => 'Sábado',
            'Sunday' => 'Domingo'
        ];
        $diaNombre = $diasEspanol[$diaSemana] ?? $diaSemana;

        // Construir la respuesta sin números
        $horariosTexto = implode("\n", $horarios);

        // Respuesta simple para Dialogflow
        $respuesta = empty($horarios)
            ? "Lo sentimos, no hay horarios disponibles para el día $diaNombre $fechaFormateada. Por favor, seleccione otro día."
            : "Ha seleccionado el día $diaNombre $fechaFormateada para su cita.\n\nA continuación, le mostramos los horarios disponibles para ese día:\n\n$horariosTexto\n\nPor favor, responda con el número o el horario que prefiera.";

        logError("Enviando respuesta: $respuesta");

        // Devolver la respuesta en formato que Dialogflow pueda mostrar
        echo json_encode([
            "fulfillmentText" => $respuesta,
            "outputContexts" => [
                [
                    "name" => $input['session'] . "/contexts/diaagendado",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "date" => $fechaSeleccionada,
                        "fecha_formateada" => $fechaFormateada,
                        "dia_nombre" => $diaNombre,
                        "horarios_disponibles" => $horarios,
                        "horarios_mostrados" => true
                    ]
                ],
                // Mantener el contexto Agendar para asegurar el flujo completo
                [
                    "name" => $input['session'] . "/contexts/Agendar",
                    "lifespanCount" => 5
                ]
            ]
        ]);
        exit;
    } catch (Exception $e) {
        logError("Error al procesar diaagendado: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        // Respuesta de emergencia
        $respuesta = "Ha seleccionado un día para su cita. Estamos consultando los horarios disponibles, pero hubo un problema técnico. Por favor, intente seleccionar otro día o contacte con soporte si el problema persiste.";

        echo json_encode([
            "fulfillmentText" => $respuesta
        ]);
        exit;
    }
}
// Manejar el intent horaagendada (confirmar cita)
else if ($intent === "horaagendada" || $intent === "Horaagendada") {
    // Verificar si el usuario ya tiene una cita activa
    $confirmacionContext = findContext($contexts, "confirmacion");

    if ($confirmacionContext && isset($confirmacionContext['parameters']['number'])) {
        $numeroDocumento = $confirmacionContext['parameters']['number'];
        logError("Intent horaagendada - Verificando cita existente para documento: $numeroDocumento");

        // Buscar si el usuario ya existe y tiene una cita activa
        $stmtCheck = $conn->prepare("SELECT id FROM usuarios WHERE numero_documento = ?");
        $stmtCheck->bind_param("s", $numeroDocumento);
        $stmtCheck->execute();
        $result = $stmtCheck->get_result();

        if ($result->num_rows > 0) {
            $row = $result->fetch_assoc();
            $usuarioId = $row['id'];

            // Verificar si el usuario ya tiene una cita activa y futura
            $stmtCitaExistente = $conn->prepare("
                SELECT c.id, c.fecha, h.hora_inicio, d.nombre as dia_nombre
                FROM cita c
                JOIN horario h ON c.horario_id = h.id
                JOIN dias d ON c.dia_id = d.id
                WHERE c.usuario_id = ? AND c.estado_id = 1 AND c.fecha >= CURDATE()
            ");
            $stmtCitaExistente->bind_param("i", $usuarioId);
            $stmtCitaExistente->execute();
            $resultCitaExistente = $stmtCitaExistente->get_result();

            if ($resultCitaExistente->num_rows > 0) {
                // El usuario ya tiene una cita activa
                $rowCita = $resultCitaExistente->fetch_assoc();
                $fechaCitaExistente = $rowCita['fecha'];
                $horaCitaExistente = substr($rowCita['hora_inicio'], 0, 5); // Solo HH:MM
                $diaNombreCitaExistente = $rowCita['dia_nombre'];

                // Formatear fecha para mostrar
                $fechaFormateadaExistente = date("d/m/Y", strtotime($fechaCitaExistente));

                // Formatear hora para mostrar (convertir a formato 12 horas)
                $hora24 = explode(':', $horaCitaExistente);
                $hora = (int)$hora24[0];
                $minutos = $hora24[1];
                $ampm = ($hora >= 12) ? 'PM' : 'AM';
                $hora12 = ($hora > 12) ? $hora - 12 : $hora;
                $hora12 = ($hora12 == 0) ? 12 : $hora12;
                $horaFormateada = "$hora12:$minutos $ampm";

                logError("Intent horaagendada - Usuario con documento $numeroDocumento ya tiene una cita activa para el día $fechaFormateadaExistente a las $horaFormateada");

                $respuesta = "❌ El usuario con número de identificación $numeroDocumento ya tiene una cita agendada para el día $diaNombreCitaExistente $fechaFormateadaExistente a las $horaFormateada.\n\n¿Desea cancelar o reagendar su cita existente?\n\nEscriba:\n• 'Cancelar' para cancelar la cita actual\n• 'Reagendar' para cambiar la fecha y hora\n• 'Menú principal' para volver al inicio";

                echo json_encode([
                    "fulfillmentText" => $respuesta,
                    "fulfillmentMessages" => [
                        [
                            "text" => [
                                "text" => [$respuesta]
                            ]
                        ]
                    ],
                    "outputContexts" => [
                        [
                            "name" => $input['session'] . "/contexts/confirmacion",
                            "lifespanCount" => 5,
                            "parameters" => [
                                "number" => $numeroDocumento
                            ]
                        ]
                    ]
                ]);
                exit;
            }
        }
    }

    // Verificar si es una respuesta numérica para horario
    $diaagendadoContext = findContext($contexts, "diaagendado");
    if ($diaagendadoContext && isset($diaagendadoContext['parameters']['horarios_disponibles'])) {
        $horariosDisponibles = $diaagendadoContext['parameters']['horarios_disponibles'];

        logError("horaagendada - Verificando si '$userInput' es una selección numérica de horario");
        logError("horaagendada - Horarios disponibles: " . json_encode($horariosDisponibles));

        $horaSeleccionada = procesarRespuestaNumericaHorario($userInput, $horariosDisponibles);

        if ($horaSeleccionada) {
            logError("horaagendada - Hora seleccionada por número: $horaSeleccionada");
            // Reemplazar la entrada del usuario con la hora seleccionada
            $input['queryResult']['queryText'] = $horaSeleccionada;
            $userInput = $horaSeleccionada;
        } else {
            logError("horaagendada - No se pudo procesar '$userInput' como selección numérica válida de horario");
        }
    } else {
        logError("horaagendada - No se encontró contexto diaagendado o horarios disponibles para procesar selección numérica");
    }

    // Verificar si estamos en un flujo de reagendamiento y necesitamos mostrar horarios primero
    $disponibilidadContext = findContext($contexts, "disponibilidad");

    // Si estamos reagendando y el usuario acaba de seleccionar un día (sin horarios mostrados aún)
    if ($disponibilidadContext &&
        isset($disponibilidadContext['parameters']['reagendando']) &&
        $disponibilidadContext['parameters']['reagendando'] === true &&
        (!$diaagendadoContext || !isset($diaagendadoContext['parameters']['horarios_mostrados']))) {

        logError("Detectado flujo de reagendamiento sin horarios mostrados. Redirigiendo a diaagendado.");

        // Obtener la fecha seleccionada
        $fechaSeleccionada = null;
        $userInput = $input['queryResult']['queryText'] ?? '';

        // Verificar si el usuario ingresó un día de la semana
        $diasSemana = [
            'lunes' => 1, 'martes' => 2, 'miércoles' => 3, 'miercoles' => 3,
            'jueves' => 4, 'viernes' => 5, 'sábado' => 6, 'sabado' => 6, 'domingo' => 7
        ];

        $userInputLower = strtolower(removeAccents($userInput));
        $diaSeleccionado = null;

        foreach ($diasSemana as $dia => $valor) {
            if (strpos($userInputLower, $dia) !== false) {
                $diaSeleccionado = $valor;
                logError("Día de la semana detectado en la entrada del usuario: $dia (valor: $diaSeleccionado)");
                break;
            }
        }

        // Si se detectó un día de la semana, buscar la fecha correspondiente en los días disponibles
        if ($diaSeleccionado && isset($disponibilidadContext['parameters']['fechas_disponibles'])) {
            $fechasDisponibles = $disponibilidadContext['parameters']['fechas_disponibles'];

            foreach ($fechasDisponibles as $fecha) {
                $diaSemanaFecha = date('N', strtotime($fecha)); // 1 (lunes) a 7 (domingo)

                if ($diaSemanaFecha == $diaSeleccionado) {
                    $fechaSeleccionada = $fecha;
                    logError("Fecha seleccionada a partir del día de la semana: $fechaSeleccionada");
                    break;
                }
            }
        }

        // Si no se encontró por día de la semana, intentar con los parámetros normales
        if (!$fechaSeleccionada) {
            if (isset($input['queryResult']['parameters']['date-time'])) {
                $dateTimeRaw = $input['queryResult']['parameters']['date-time'];
                $fechaSeleccionada = formatDate($dateTimeRaw);
                logError("Fecha extraída del parámetro date-time: $fechaSeleccionada (raw: $dateTimeRaw)");
            } else if (isset($input['queryResult']['parameters']['date'])) {
                $fechaSeleccionada = formatDate($input['queryResult']['parameters']['date']);
                logError("Fecha extraída del parámetro date: $fechaSeleccionada");
            }
        }

        if ($fechaSeleccionada) {
            // Consultar horarios disponibles para la fecha seleccionada
            $query = "
                SELECT
                    h.id,
                    h.hora_inicio,
                    h.hora_fin
                FROM
                    disponibilidad d
                    JOIN horario h ON d.horario_id = h.id
                WHERE
                    d.fecha = ?
                    AND d.disponible = 1
                ORDER BY
                    h.hora_inicio ASC
            ";

            logError("Ejecutando consulta de horarios para fecha $fechaSeleccionada: $query");

            $stmt = $conn->prepare($query);
            $stmt->bind_param("s", $fechaSeleccionada);
            $stmt->execute();
            $result = $stmt->get_result();

            logError("Número de horarios disponibles: " . $result->num_rows);

            $horarios = [];

            while ($row = $result->fetch_assoc()) {
                $horaInicio = substr($row['hora_inicio'], 0, 5);
                // Formatear la hora para que sea más legible (9:00 AM, 2:30 PM, etc.)
                $hora24 = explode(':', $horaInicio);
                $hora = (int)$hora24[0];
                $minutos = $hora24[1];
                $ampm = ($hora >= 12) ? 'PM' : 'AM';
                $hora12 = ($hora > 12) ? $hora - 12 : $hora;
                $hora12 = ($hora12 == 0) ? 12 : $hora12; // Convertir 0 a 12 para medianoche

                $horaFormateada = "$hora12:$minutos $ampm";
                $horarios[] = $horaFormateada;

                logError("Horario disponible: $horaFormateada (ID: " . $row['id'] . ")");
            }

            // Si no hay horarios disponibles, usar mensaje específico
            if (empty($horarios)) {
                logError("No hay horarios disponibles para $fechaSeleccionada.");

                // Crear horarios de prueba solo para mostrar el formato
                $horarios = [
                    "9:00 AM",
                    "11:00 AM",
                    "2:30 PM",
                    "4:00 PM"
                ];

                logError("Usando horarios de ejemplo: " . implode(", ", $horarios));
            }

            // Preparar respuesta
            $fechaFormateada = date("d/m/Y", strtotime($fechaSeleccionada));
            $diaSemana = date("l", strtotime($fechaSeleccionada));
            $diasEspanol = [
                'Monday' => 'Lunes',
                'Tuesday' => 'Martes',
                'Wednesday' => 'Miércoles',
                'Thursday' => 'Jueves',
                'Friday' => 'Viernes',
                'Saturday' => 'Sábado',
                'Sunday' => 'Domingo'
            ];
            $diaNombre = $diasEspanol[$diaSemana] ?? $diaSemana;

            $horariosTexto = implode("\n", $horarios);

            // Respuesta simple para Dialogflow
            $respuesta = empty($horarios)
                ? "Lo sentimos, no hay horarios disponibles para el día $diaNombre $fechaFormateada. Por favor, seleccione otro día."
                : "Ha seleccionado el día $diaNombre $fechaFormateada para su cita.\n\nA continuación, le mostramos los horarios disponibles para ese día:\n\n$horariosTexto\n\nPor favor, responda con el horario que prefiera.";

            logError("Enviando respuesta: $respuesta");

            // Devolver la respuesta en formato que Dialogflow pueda mostrar
            echo json_encode([
                "fulfillmentText" => $respuesta,
                "outputContexts" => [
                    [
                        "name" => $input['session'] . "/contexts/diaagendado",
                        "lifespanCount" => 5,
                        "parameters" => [
                            "date" => $fechaSeleccionada,
                            "fecha_formateada" => $fechaFormateada,
                            "dia_nombre" => $diaNombre,
                            "horarios_disponibles" => $horarios,
                            "horarios_mostrados" => true
                        ]
                    ],
                    // Mantener el contexto Agendar para asegurar el flujo completo
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ],
                    // Mantener el contexto de disponibilidad con reagendando=true
                    [
                        "name" => $input['session'] . "/contexts/disponibilidad",
                        "lifespanCount" => 5,
                        "parameters" => [
                            "reagendando" => true
                        ]
                    ]
                ]
            ]);
            exit;
        }
    }

    // Continuar con el procesamiento normal si no estamos en el caso especial
    logError("Procesando intent horaagendada");
    logError("Contextos disponibles: " . json_encode(array_map(function($ctx) { return $ctx['name']; }, $contexts)));
    // Buscar los contextos relevantes
    $confirmacionContext = findContext($contexts, "confirmacion");
    $diaagendadoContext = findContext($contexts, "diaagendado");
    $agendarContext = findContext($contexts, "agendar");

    // Variables para almacenar los datos
    $nombreCompleto = '';
    $numeroDocumento = '';
    $telefono = '';
    $fecha = '';
    $hora = '';

    // Extraer datos del contexto confirmacion (nombre, identificación, teléfono)
    if ($confirmacionContext && isset($confirmacionContext['parameters'])) {
        $parameters = $confirmacionContext['parameters'];

        // Extraer nombre
        if (isset($parameters['person']) && !empty($parameters['person'])) {
            logError("Estructura del parámetro person: " . json_encode($parameters['person']));
            $nombreCompleto = extractPersonName($parameters['person']);
            logError("Nombre extraído: " . $nombreCompleto);
        }

        // Extraer número de documento
        if (isset($parameters['number']) && !empty($parameters['number'])) {
            $numeroDocumento = $parameters['number'];
        }

        // Extraer teléfono
        if (isset($parameters['phone-number']) && !empty($parameters['phone-number'])) {
            $telefono = $parameters['phone-number'];
        }
    }

    // Si no encontramos los datos en confirmacion, buscarlos en agendar
    if (empty($nombreCompleto) || empty($numeroDocumento) || empty($telefono)) {
        if ($agendarContext && isset($agendarContext['parameters'])) {
            $parameters = $agendarContext['parameters'];

            // Extraer nombre
            if (empty($nombreCompleto) && isset($parameters['person']) && !empty($parameters['person'])) {
                logError("Estructura del parámetro person (agendar): " . json_encode($parameters['person']));
                $nombreCompleto = extractPersonName($parameters['person']);
                logError("Nombre extraído (agendar): " . $nombreCompleto);
            }

            // Extraer número de documento
            if (empty($numeroDocumento) && isset($parameters['number']) && !empty($parameters['number'])) {
                $numeroDocumento = $parameters['number'];
            }

            // Extraer teléfono
            if (empty($telefono) && isset($parameters['phone-number']) && !empty($parameters['phone-number'])) {
                $telefono = $parameters['phone-number'];
            }
        }
    }

    // Extraer fecha y hora del intent actual (horaagendada)
    $userInput = $input['queryResult']['queryText'] ?? '';
    $userInputLower = strtolower(removeAccents($userInput));

    // Verificar si el usuario ingresó una hora específica
    if (preg_match('/(\d{1,2})[:\.]?(\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?/i', $userInputLower, $matches)) {
        $horaIngresada = $matches[1];
        $minutos = !empty($matches[2]) ? $matches[2] : '00';
        $ampm = !empty($matches[3]) ? strtolower($matches[3]) : '';

        // Convertir a formato 24 horas
        if (in_array($ampm, ['pm', 'p.m.']) && $horaIngresada < 12) {
            $horaIngresada += 12;
        } else if (in_array($ampm, ['am', 'a.m.']) && $horaIngresada == 12) {
            $horaIngresada = 0;
        }

        $hora = sprintf('%02d:%s:00', $horaIngresada, $minutos);
        logError("Hora extraída directamente del texto del usuario: $hora");
    }
    // Si no se pudo extraer del texto, usar el parámetro date-time
    else if (isset($input['queryResult']['parameters']['date-time'])) {
        $dateTimeRaw = $input['queryResult']['parameters']['date-time'];
        $hora = formatTime($dateTimeRaw);
        logError("Hora extraída del parámetro date-time: $hora (raw: $dateTimeRaw)");
    } else {
        logError("No se encontró parámetro date-time en el intent actual");
    }

    // Intentar extraer hora del contexto diaagendado si existe
    if (empty($hora) && $diaagendadoContext && isset($diaagendadoContext['parameters']['horarios_disponibles'])) {
        $horariosDisponibles = $diaagendadoContext['parameters']['horarios_disponibles'];
        $userInput = strtolower($input['queryResult']['queryText'] ?? '');
        logError("Buscando coincidencia de hora en texto de usuario: '$userInput'");

        foreach ($horariosDisponibles as $horarioDisponible) {
            $horarioLower = strtolower($horarioDisponible);
            if (strpos($userInput, $horarioLower) !== false ||
                strpos($horarioLower, $userInput) !== false) {
                // Convertir formato AM/PM a 24h
                $hora = preg_replace('/(\d+):(\d+)\s*(am|pm)/i', function($matches) {
                    $hour = (int)$matches[1];
                    $minute = $matches[2];
                    $ampm = strtolower($matches[3]);

                    if ($ampm == 'pm' && $hour < 12) {
                        $hour += 12;
                    } elseif ($ampm == 'am' && $hour == 12) {
                        $hour = 0;
                    }

                    return sprintf("%02d:%02d:00", $hour, $minute);
                }, $horarioDisponible);

                logError("Hora encontrada en horarios disponibles: $hora (original: $horarioDisponible)");
                break;
            }
        }
    }

    // Buscar la fecha en el contexto diaagendado
    if ($diaagendadoContext && isset($diaagendadoContext['parameters']['date'])) {
        $fechaRaw = $diaagendadoContext['parameters']['date'];
        $fecha = formatDate($fechaRaw);
        logError("Fecha extraída del contexto diaagendado: $fecha (raw: $fechaRaw)");
    } else {
        logError("No se encontró fecha en el contexto diaagendado o el contexto no existe");
        if ($diaagendadoContext) {
            logError("Contexto diaagendado encontrado, parámetros: " . json_encode($diaagendadoContext['parameters'] ?? []));
        }
    }

    // Si no encontramos la fecha en diaagendado, buscarla en agendar
    if (empty($fecha) && $agendarContext && isset($agendarContext['parameters']['date'])) {
        $fechaRaw = $agendarContext['parameters']['date'];
        $fecha = formatDate($fechaRaw);
    }

    // Determinar la entidad y el tipo de consulta
    $entidadYTipoConsulta = determinarEntidadYTipoConsulta($conn, $contexts);
    $entidadId = $entidadYTipoConsulta['entidadId'];
    $tipoConsultaId = $entidadYTipoConsulta['tipoConsultaId'];
    $entidadNombre = $entidadYTipoConsulta['entidadNombre'];
    $tipoConsultaNombre = $entidadYTipoConsulta['tipoConsultaNombre'];

    logError("Datos extraídos: nombre=$nombreCompleto, doc=$numeroDocumento, tel=$telefono, fecha=$fecha, hora=$hora");
    logError("Entidad: $entidadNombre (ID: $entidadId), Tipo de Consulta: $tipoConsultaNombre (ID: $tipoConsultaId)");

    // Verificar que todos los datos necesarios estén presentes
    if (!empty($nombreCompleto) && !empty($numeroDocumento) && !empty($telefono) && !empty($fecha) && !empty($hora)) {
        try {
            // Iniciar transacción
            $conn->begin_transaction();

            // Obtener el ID del día de la semana
            $diaId = getDayId($fecha);
            if (!$diaId) {
                throw new Exception("No se pudo determinar el día de la semana para la fecha $fecha");
            }

            // Obtener el ID del horario
            $horarioId = getHorarioId($conn, $hora);
            if (!$horarioId) {
                throw new Exception("No se pudo encontrar un horario cercano a $hora");
            }

            // Verificar disponibilidad
            $stmt = $conn->prepare("SELECT id, disponible FROM disponibilidad WHERE fecha = ? AND dia_id = ? AND horario_id = ?");
            $stmt->bind_param("sii", $fecha, $diaId, $horarioId);
            $stmt->execute();
            $result = $stmt->get_result();

            $disponible = true;
            $disponibilidadId = null;

            if ($result->num_rows > 0) {
                $row = $result->fetch_assoc();
                $disponible = (bool)$row['disponible'];
                $disponibilidadId = $row['id'];
                logError("Verificando disponibilidad para fecha=$fecha, dia_id=$diaId, horario_id=$horarioId: " . ($disponible ? "DISPONIBLE" : "NO DISPONIBLE") . " (ID: $disponibilidadId)");
            } else {
                // Si no hay registro de disponibilidad, lo creamos
                $stmt = $conn->prepare("INSERT INTO disponibilidad (fecha, dia_id, horario_id, disponible) VALUES (?, ?, ?, TRUE)");
                $stmt->bind_param("sii", $fecha, $diaId, $horarioId);
                $stmt->execute();
                $disponibilidadId = $conn->insert_id;
                logError("Creando nuevo registro de disponibilidad para fecha=$fecha, dia_id=$diaId, horario_id=$horarioId (ID: $disponibilidadId)");
            }

            if (!$disponible) {
                logError("ERROR: El horario seleccionado ya no está disponible. Fecha=$fecha, Hora=$hora");
                throw new Exception("El horario seleccionado ya no está disponible. Por favor, seleccione otro horario.");
            }

            // Verificar si el usuario ya existe
            $stmtCheck = $conn->prepare("SELECT id FROM usuarios WHERE numero_documento = ?");
            $stmtCheck->bind_param("s", $numeroDocumento);
            $stmtCheck->execute();
            $result = $stmtCheck->get_result();

            $usuarioId = null;
            if ($result->num_rows > 0) {
                // Usuario existente
                $row = $result->fetch_assoc();
                $usuarioId = $row['id'];
                logError("Usuario existente con ID: $usuarioId");

                // Verificar si el usuario ya tiene una cita activa y futura
                $stmtCitaExistente = $conn->prepare("
                    SELECT c.id, c.fecha, h.hora_inicio, d.nombre as dia_nombre
                    FROM cita c
                    JOIN horario h ON c.horario_id = h.id
                    JOIN dias d ON c.dia_id = d.id
                    WHERE c.usuario_id = ? AND c.estado_id = 1 AND c.fecha >= CURDATE()
                ");
                $stmtCitaExistente->bind_param("i", $usuarioId);
                $stmtCitaExistente->execute();
                $resultCitaExistente = $stmtCitaExistente->get_result();

                if ($resultCitaExistente->num_rows > 0) {
                    // El usuario ya tiene una cita activa
                    $rowCita = $resultCitaExistente->fetch_assoc();
                    $fechaCitaExistente = $rowCita['fecha'];
                    $horaCitaExistente = $rowCita['hora_inicio'];
                    $diaNombreCitaExistente = $rowCita['dia_nombre'];

                    // Formatear fecha para mostrar
                    $fechaFormateadaExistente = date("d/m/Y", strtotime($fechaCitaExistente));

                    logError("Usuario con documento $numeroDocumento ya tiene una cita activa para el día $fechaFormateadaExistente a las $horaCitaExistente");

                    throw new Exception("CITA_EXISTENTE:El usuario con número de identificación $numeroDocumento ya tiene una cita agendada para el día $diaNombreCitaExistente $fechaFormateadaExistente a las $horaCitaExistente.\n\n¿Desea cancelar o reagendar su cita existente?\n\nEscriba:\n• 'Cancelar' para cancelar la cita actual\n• 'Reagendar' para cambiar la fecha y hora\n• 'Menú principal' para volver al inicio");
                }

                // Actualizar datos de contacto
                $stmtUpdate = $conn->prepare("UPDATE usuarios SET contacto = ? WHERE id = ?");
                $stmtUpdate->bind_param("si", $telefono, $usuarioId);
                $stmtUpdate->execute();
            } else {
                // Crear nuevo usuario
                // Mejorar la separación de nombres y apellidos
                $nombrePartes = preg_split('/\s+/', $nombreCompleto, 2);
                $nombres = $nombrePartes[0] ?? "";
                $apellidos = $nombrePartes[1] ?? "";
                $tipo_documento = 'CC';

                logError("Creando nuevo usuario: nombres='$nombres', apellidos='$apellidos', tipo_documento='$tipo_documento', numero_documento='$numeroDocumento', contacto='$telefono'");

                // CORRECCIÓN: Insertar usuario sin requerir entidad_id y tipo_consulta_id
                $stmtUsuario = $conn->prepare("INSERT INTO usuarios (nombres, apellidos, tipo_documento, numero_documento, contacto) VALUES (?, ?, ?, ?, ?)");
                $stmtUsuario->bind_param("sssss", $nombres, $apellidos, $tipo_documento, $numeroDocumento, $telefono);

                if (!$stmtUsuario->execute()) {
                    throw new Exception("Error al crear usuario: " . $stmtUsuario->error);
                }

                $usuarioId = $conn->insert_id;
                logError("Nuevo usuario creado con ID: $usuarioId");
            }

            // Insertar la cita
            $estadoId = 1; // 1 = Activa

            $stmtCita = $conn->prepare("INSERT INTO cita (usuario_id, fecha, dia_id, horario_id, estado_id) VALUES (?, ?, ?, ?, ?)");
            $stmtCita->bind_param("isiii", $usuarioId, $fecha, $diaId, $horarioId, $estadoId);

            if (!$stmtCita->execute()) {
                throw new Exception("Error al crear cita: " . $stmtCita->error);
            }

            $citaId = $conn->insert_id;
            logError("Cita creada con ID: $citaId");

            // Marcar el horario como no disponible
            $stmtDisp = $conn->prepare("UPDATE disponibilidad SET disponible = FALSE WHERE fecha = ? AND dia_id = ? AND horario_id = ?");
            $stmtDisp->bind_param("sii", $fecha, $diaId, $horarioId);
            $stmtDisp->execute();

            // Obtener detalles del horario para mostrar al usuario
            $stmtHorario = $conn->prepare("SELECT hora_inicio, hora_fin FROM horario WHERE id = ?");
            $stmtHorario->bind_param("i", $horarioId);
            $stmtHorario->execute();
            $resultHorario = $stmtHorario->get_result();
            $horarioDetalle = $resultHorario->fetch_assoc();

            $horaInicio = $horarioDetalle['hora_inicio'] ?? $hora;
            $horaFin = $horarioDetalle['hora_fin'] ?? '';

            // Obtener nombre del día
            $stmtDia = $conn->prepare("SELECT nombre FROM dias WHERE id = ?");
            $stmtDia->bind_param("i", $diaId);
            $stmtDia->execute();
            $resultDia = $stmtDia->get_result();
            $diaDetalle = $resultDia->fetch_assoc();

            $nombreDia = $diaDetalle['nombre'] ?? '';

            // Confirmar la transacción
            $conn->commit();

            // Mensaje de éxito
            logError("=============================================");
            logError("INSERCIÓN EXITOSA EN LA BASE DE DATOS");
            logError("Usuario: $nombreCompleto (ID: $usuarioId)");
            logError("Cita: $fecha a las $horaInicio (ID: $citaId)");
            if (!empty($entidadNombre)) {
                logError("Entidad: $entidadNombre (ID: $entidadId)");
            }
            if (!empty($tipoConsultaNombre)) {
                logError("Tipo de Consulta: $tipoConsultaNombre (ID: $tipoConsultaId)");
            }
            logError("=============================================");

            // Formatear fecha para mostrar
            $fechaFormateada = date("d/m/Y", strtotime($fecha));

            // Preparar el mensaje de confirmación
            $detallesCita = "📝 Detalles de su cita:\n" .
                           "👤 Nombre: $nombreCompleto\n" .
                           "🆔 Documento: $numeroDocumento\n" .
                           "📱 Teléfono: $telefono\n" .
                           "📅 Fecha: $fechaFormateada ($nombreDia)\n" .
                           "🕒 Hora: $horaInicio" . ($horaFin ? " - $horaFin" : "");

            // Añadir entidad y tipo de consulta si están disponibles
            if (!empty($entidadNombre)) {
                $detallesCita .= "\n🏢 Entidad: $entidadNombre";
            }
            if (!empty($tipoConsultaNombre)) {
                $detallesCita .= "\n📋 Tipo de consulta: $tipoConsultaNombre";
            }

            // Modificamos la respuesta para confirmar la cita
            $fulfillmentText = "✅ ¡Su cita ha sido agendada con éxito!\n\n" .
                               $detallesCita . "\n\n" .
                               "Le recomendamos llegar 30 minutos antes para completar el proceso de registro.\n\n" .
                               "📄 Importante: No olvide llevar su cédula de ciudadanía para verificar su identidad.";

            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["✅ ¡Su cita ha sido agendada con éxito!"]
                    ]
                ],
                [
                    "text" => [
                        "text" => [$detallesCita]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Le recomendamos llegar 30 minutos antes para completar el proceso de registro.\n\n📄 Importante: No olvide llevar su cédula de ciudadanía para verificar su identidad."]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Recuerde que si desea cancelar o reagendar su cita lo puede hacer en cualquier momento escribiendo las palabras: \"Cancelar Cita\" o \"Reagendar Cita\"."]
                    ]
                ]
            ];

        } catch (Exception $e) {
            // Revertir la transacción en caso de error
            if ($conn->inTransaction()) {
                $conn->rollback();
            }

            logError("Error en transacción: " . $e->getMessage());
            logError("Trace: " . $e->getTraceAsString());

            // Verificar si el error es por cita existente
            if (strpos($e->getMessage(), "CITA_EXISTENTE:") === 0) {
                // Error específico para cita ya existente
                $mensajeError = substr($e->getMessage(), strlen("CITA_EXISTENTE:"));
                $fulfillmentText = "❌ " . $mensajeError;
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["❌ El usuario ya tiene una cita agendada"]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => [$mensajeError]
                        ]
                    ]
                ];

                // Añadir contexto para que el usuario pueda responder directamente con "Cancelar" o "Reagendar"
                $outputContexts = [
                    [
                        "name" => $input['session'] . "/contexts/confirmacion",
                        "lifespanCount" => 5,
                        "parameters" => [
                            "number" => $numeroDocumento
                        ]
                    ]
                ];
            } else {
                // Otros errores
                logError("Error al guardar cita: " . $e->getMessage());

                $fulfillmentText = "❌ Ocurrió un error al agendar su cita. No se pudo guardar la información en la base de datos.\n\nPor favor, intente nuevamente más tarde o comuníquese directamente con nuestro centro de atención.";
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["❌ Ocurrió un error al agendar su cita"]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["No se pudo guardar la información en la base de datos."]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["Por favor, intente nuevamente más tarde o comuníquese directamente con nuestro centro de atención."]
                        ]
                    ]
                ];

                // Añadir contexto para que el usuario pueda volver al menú principal
                $outputContexts = [
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ]
                ];
            }
        }
    } else {
        logError("Faltan datos para la cita: nombre=$nombreCompleto, doc=$numeroDocumento, tel=$telefono, fecha=$fecha, hora=$hora");

        // CORRECCIÓN: Mensajes más específicos sobre datos faltantes
        $fulfillmentText = "❌ Faltan datos para agendar la cita. Verifica que hayas enviado toda la información.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Faltan datos para la cita. Por favor verifica la siguiente información:"]
                ]
            ]
        ];

        // Agregar mensajes específicos sobre qué datos faltan
        $mensajesFaltantes = [];
        if (empty($nombreCompleto)) {
            $mensajesFaltantes[] = "- Nombre completo";
        }
        if (empty($numeroDocumento)) {
            $mensajesFaltantes[] = "- Número de documento";
        }
        if (empty($telefono)) {
            $mensajesFaltantes[] = "- Número de teléfono";
        }
        if (empty($fecha)) {
            $mensajesFaltantes[] = "- Fecha de la cita";
        }
        if (empty($hora)) {
            $mensajesFaltantes[] = "- Hora de la cita";
        }

        if (!empty($mensajesFaltantes)) {
            $fulfillmentMessages[] = [
                "text" => [
                    "text" => [implode("\n", $mensajesFaltantes)]
                ]
            ];
        }

        $fulfillmentMessages[] = [
            "text" => [
                "text" => ["Por favor, intenta nuevamente proporcionando toda la información requerida."]
            ]
        ];
    }
}
// Manejar el intent Cancelar o reagendar
else if ($intent === "Cancelar" || $intent === "reagendar") {
    try {
        // Buscar el contexto de confirmación para obtener el número de documento
        $confirmacionContext = findContext($contexts, "confirmacion");
        $agendarContext = findContext($contexts, "agendar");

        $numeroDocumento = null;

        // Extraer número de documento del contexto de confirmación
        if ($confirmacionContext && isset($confirmacionContext['parameters']['number'])) {
            $numeroDocumento = $confirmacionContext['parameters']['number'];
            logError("Número de documento extraído del contexto confirmacion: $numeroDocumento");
        }
        // Si no está en confirmación, intentar extraerlo del contexto agendar
        else if ($agendarContext && isset($agendarContext['parameters']['number'])) {
            $numeroDocumento = $agendarContext['parameters']['number'];
            logError("Número de documento extraído del contexto agendar: $numeroDocumento");
        }
        // Si no está en ningún contexto, intentar extraerlo del parámetro actual
        else if (isset($input['queryResult']['parameters']['number'])) {
            $numeroDocumento = $input['queryResult']['parameters']['number'];
            logError("Número de documento extraído del parámetro actual: $numeroDocumento");
        }

        // Determinar si es cancelación o reagendamiento
        $accion = ($intent === "reagendar") ? "reagendar" : "cancelar";
        logError("Acción detectada: $accion");

        // Si no tenemos número de documento, pedir al usuario que lo proporcione
        if (empty($numeroDocumento)) {
            $accionTexto = ($accion === "cancelar") ? "cancelar" : "reagendar";
            $fulfillmentText = "Para $accionTexto su cita, necesito su número de documento. Por favor, ingrese su número de documento.";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["Para $accionTexto su cita, necesito su número de documento. Por favor, ingrese su número de documento."]
                    ]
                ]
            ];

            // Crear un contexto para esperar el número de documento
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoDocumento",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "accion" => $accion
                    ]
                ]
            ];
        } else {
            // Buscar el usuario en la base de datos
            $stmt = $conn->prepare("SELECT id FROM usuarios WHERE numero_documento = ?");
            $stmt->bind_param("s", $numeroDocumento);
            $stmt->execute();
            $result = $stmt->get_result();

            if ($result->num_rows === 0) {
                // No se encontró el usuario
                $fulfillmentText = "No encontramos ningún usuario registrado con el número de documento $numeroDocumento. Por favor, verifique el número e intente nuevamente.";
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["No encontramos ningún usuario registrado con el número de documento $numeroDocumento. Por favor, verifique el número e intente nuevamente."]
                        ]
                    ]
                ];
            } else {
                $row = $result->fetch_assoc();
                $usuarioId = $row['id'];

                // Buscar citas activas para este usuario
                $stmt = $conn->prepare("
                    SELECT c.id, c.fecha, h.hora_inicio, d.nombre as dia_nombre
                    FROM cita c
                    JOIN horario h ON c.horario_id = h.id
                    JOIN dias d ON c.dia_id = d.id
                    WHERE c.usuario_id = ? AND c.estado_id = 1
                    ORDER BY c.fecha ASC
                ");
                $stmt->bind_param("i", $usuarioId);
                $stmt->execute();
                $result = $stmt->get_result();

                if ($result->num_rows === 0) {
                    // No se encontraron citas activas
                    $accionTexto = ($accion === "cancelar") ? "cancelar" : "reagendar";
                    $fulfillmentText = "⚠️ Respuesta incorrecta. No encontramos citas activas para el número de documento $numeroDocumento. Si desea agendar una nueva cita, puede escribir 'Agendar cita'.";
                    $fulfillmentMessages = [
                        [
                            "text" => [
                                "text" => ["⚠️ Respuesta incorrecta."]
                            ]
                        ],
                        [
                            "text" => [
                                "text" => ["No encontramos citas activas para el número de documento $numeroDocumento. No es posible $accionTexto una cita que no existe."]
                            ]
                        ],
                        [
                            "text" => [
                                "text" => ["Si desea agendar una nueva cita, puede escribir 'Agendar cita'."]
                            ]
                        ]
                    ];
                } else if ($result->num_rows === 1) {
                    // Solo hay una cita activa, la procesamos directamente
                    $row = $result->fetch_assoc();
                    $citaId = $row['id'];
                    $fecha = $row['fecha'];
                    $hora = $row['hora_inicio'];
                    $diaNombre = $row['dia_nombre'];

                    // Iniciar transacción
                    $conn->begin_transaction();

                    if ($accion === 'cancelar') {
                        try {
                            // Eliminar la cita de la base de datos
                            $stmt = $conn->prepare("DELETE FROM cita WHERE id = ?");
                            if (!$stmt) {
                                throw new Exception("Error al preparar la consulta de eliminación: " . $conn->error);
                            }
                            $stmt->bind_param("i", $citaId);
                            if (!$stmt->execute()) {
                                throw new Exception("Error al ejecutar la consulta de eliminación: " . $stmt->error);
                            }

                            logError("Cita eliminada de la base de datos: ID=$citaId");

                            // Liberar el horario en la tabla de disponibilidad
                            $stmt = $conn->prepare("
                                UPDATE disponibilidad
                                SET disponible = TRUE
                                WHERE fecha = ? AND
                                    dia_id = ? AND
                                    horario_id = ?
                            ");
                            if (!$stmt) {
                                throw new Exception("Error al preparar la consulta de disponibilidad: " . $conn->error);
                            }

                            // Obtener dia_id y horario_id
                            $diaId = getDayId($fecha);
                            $horarioId = getHorarioId($conn, $hora);

                            $stmt->bind_param("sii", $fecha, $diaId, $horarioId);
                            if (!$stmt->execute()) {
                                throw new Exception("Error al ejecutar la consulta de disponibilidad: " . $stmt->error);
                            }

                            logError("Horario liberado: fecha=$fecha, dia_id=$diaId, horario_id=$horarioId");

                            // Confirmar la transacción
                            $conn->commit();
                        } catch (Exception $e) {
                            // Revertir la transacción en caso de error
                            $conn->rollback();
                            throw new Exception("Error al cancelar la cita: " . $e->getMessage());
                        }

                        // Formatear fecha para mostrar
                        $fechaFormateada = date("d/m/Y", strtotime($fecha));

                        // Mensaje de éxito
                        logError("=============================================");
                        logError("CITA ELIMINADA EXITOSAMENTE");
                        logError("Cita ID: $citaId");
                        logError("Fecha: $fecha a las $hora");
                        logError("Usuario ID: $usuarioId");
                        logError("Número de documento: $numeroDocumento");
                        logError("=============================================");

                        $fulfillmentText = "✅ Su cita para el día $fechaFormateada ($diaNombre) a las $hora ha sido eliminada exitosamente. Si desea agendar una nueva cita, puede escribir 'Agendar cita'.";
                        $fulfillmentMessages = [
                            [
                                "text" => [
                                    "text" => ["✅ Su cita ha sido eliminada exitosamente."]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["Detalles de la cita eliminada:"]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["📅 Fecha: $fechaFormateada ($diaNombre)\n🕒 Hora: $hora"]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["Si desea agendar una nueva cita, puede escribir 'Agendar cita'."]
                                ]
                            ]
                        ];
                    } else if ($accion === 'reagendar') {
                        try {
                            // Implementación de reagendamiento
                            // Primero eliminamos la cita actual
                            $stmt = $conn->prepare("DELETE FROM cita WHERE id = ?");
                            if (!$stmt) {
                                throw new Exception("Error al preparar la consulta de eliminación: " . $conn->error);
                            }
                            $stmt->bind_param("i", $citaId);
                            if (!$stmt->execute()) {
                                throw new Exception("Error al ejecutar la consulta de eliminación: " . $stmt->error);
                            }

                            logError("Cita eliminada para reagendamiento: ID=$citaId");

                            // Liberar el horario en la tabla de disponibilidad
                            $stmt = $conn->prepare("
                                UPDATE disponibilidad
                                SET disponible = TRUE
                                WHERE fecha = ? AND
                                    dia_id = ? AND
                                    horario_id = ?
                            ");
                            if (!$stmt) {
                                throw new Exception("Error al preparar la consulta: " . $conn->error);
                            }
                            // Obtener dia_id y horario_id
                            $diaId = getDayId($fecha);
                            $horarioId = getHorarioId($conn, $hora);

                            $stmt->bind_param("sii", $fecha, $diaId, $horarioId);
                            if (!$stmt->execute()) {
                                throw new Exception("Error al ejecutar la consulta: " . $stmt->error);
                            }

                            // Confirmar la transacción
                            $conn->commit();
                        } catch (Exception $e) {
                            // Revertir la transacción en caso de error
                            $conn->rollback();
                            throw new Exception("Error al reagendar la cita: " . $e->getMessage());
                        }

                        // Formatear fecha para mostrar
                        $fechaFormateada = date("d/m/Y", strtotime($fecha));

                        // Mensaje de éxito
                        logError("=============================================");
                        logError("CITA ELIMINADA PARA REAGENDAMIENTO");
                        logError("Cita ID: $citaId");
                        logError("Fecha: $fecha a las $hora");
                        logError("Usuario ID: $usuarioId");
                        logError("Número de documento: $numeroDocumento");
                        logError("=============================================");

                        // Iniciar el proceso de agendamiento automáticamente
                        // Obtener la fecha actual
                        $fechaActual = date('Y-m-d');

                        // Consultar disponibilidad para los próximos 30 días
                        $fechaLimite = date('Y-m-d', strtotime('+30 days'));

                        // Consulta para obtener días disponibles (agrupados por fecha)
                        $query = "
                            SELECT
                                d.fecha,
                                dias.nombre AS dia_nombre,
                                COUNT(d.id) as horarios_disponibles
                            FROM
                                disponibilidad d
                                JOIN dias ON d.dia_id = dias.id
                            WHERE
                                d.fecha BETWEEN ? AND ?
                                AND d.disponible = 1
                            GROUP BY
                                d.fecha, dias.nombre
                            ORDER BY
                                d.fecha ASC
                            LIMIT 10
                        ";

                        logError("Ejecutando consulta de días disponibles para reagendamiento");

                        $stmt = $conn->prepare($query);
                        $stmt->bind_param("ss", $fechaActual, $fechaLimite);
                        $stmt->execute();
                        $result = $stmt->get_result();

                        $diasDisponibles = [];
                        $fechasDisponibles = [];

                        while ($row = $result->fetch_assoc()) {
                            $fecha = $row['fecha'];
                            $diaNombre = $row['dia_nombre'];
                            $cantidadHorarios = $row['horarios_disponibles'];

                            $fechaFormateada = date("d/m/Y", strtotime($fecha));
                            $diasDisponibles[] = "$diaNombre ($fechaFormateada)";
                            $fechasDisponibles[] = $fecha;

                            logError("Día disponible para reagendamiento: $diaNombre $fechaFormateada ($cantidadHorarios horarios)");
                        }

                        // Si no hay resultados, usar días de prueba
                        if (empty($diasDisponibles)) {
                            logError("No se encontraron días disponibles para reagendamiento. Usando días de prueba.");

                            // Crear días de prueba para los próximos 5 días laborables
                            $hoy = new DateTime();
                            $diasPrueba = [];
                            $fechasPrueba = [];

                            for ($i = 0; $i < 10; $i++) {
                                $hoy->modify('+1 day');
                                $diaSemana = $hoy->format('N'); // 1 (lunes) a 7 (domingo)

                                // Solo incluir días laborables (1-5)
                                if ($diaSemana <= 5) {
                                    $nombreDia = '';
                                    switch ($diaSemana) {
                                        case 1: $nombreDia = 'Lunes'; break;
                                        case 2: $nombreDia = 'Martes'; break;
                                        case 3: $nombreDia = 'Miércoles'; break;
                                        case 4: $nombreDia = 'Jueves'; break;
                                        case 5: $nombreDia = 'Viernes'; break;
                                    }

                                    $fechaFormateada = $hoy->format('d/m/Y');
                                    $fechaSQL = $hoy->format('Y-m-d');

                                    $diasPrueba[] = "$nombreDia ($fechaFormateada)";
                                    $fechasPrueba[] = $fechaSQL;

                                    // Detener después de encontrar 5 días laborables
                                    if (count($diasPrueba) >= 5) {
                                        break;
                                    }
                                }
                            }

                            $diasDisponibles = $diasPrueba;
                            $fechasDisponibles = $fechasPrueba;
                        }

                        // Construir la respuesta
                        $diasTexto = implode("\n", $diasDisponibles);

                        // Mensaje de éxito y mostrar días disponibles
                        $fulfillmentText = "Su cita anterior para el día $fechaFormateada ($diaNombre) a las $hora ha sido eliminada. Ahora procederemos a agendar una nueva cita.\n\nPor favor, indíquenos el día que prefiere para su nueva cita:\n\nDías disponibles:\n$diasTexto";
                        $fulfillmentMessages = [
                            [
                                "text" => [
                                    "text" => ["Su cita anterior para el día $fechaFormateada ($diaNombre) a las $hora ha sido eliminada."]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["Ahora procederemos a agendar una nueva cita. Por favor, indíquenos el día que prefiere:"]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["Días disponibles:\n$diasTexto"]
                                ]
                            ]
                        ];

                        // Crear un contexto con los días disponibles
                        $outputContexts = [
                            [
                                "name" => $input['session'] . "/contexts/disponibilidad",
                                "lifespanCount" => 5,
                                "parameters" => [
                                    "dias_disponibles" => $diasDisponibles,
                                    "fechas_disponibles" => $fechasDisponibles,
                                    "reagendando" => true
                                ]
                            ],
                            // Añadir el contexto Agendar para mantener el flujo de agendamiento
                            [
                                "name" => $input['session'] . "/contexts/Agendar",
                                "lifespanCount" => 5
                            ]
                        ];
                    } else {
                        // Este caso no debería ocurrir, pero por si acaso
                        $fulfillmentText = "Lo siento, no pude procesar su solicitud. Por favor, intente nuevamente indicando si desea cancelar o reagendar su cita.";
                        $fulfillmentMessages = [
                            [
                                "text" => [
                                    "text" => ["Lo siento, no pude procesar su solicitud. Por favor, intente nuevamente indicando si desea cancelar o reagendar su cita."]
                                ]
                            ]
                        ];
                    }
                } else {
                    // Hay múltiples citas activas, mostrar lista para que el usuario elija
                    $citas = [];
                    $citasTexto = [];
                    $contador = 1;

                    while ($row = $result->fetch_assoc()) {
                        $citaId = $row['id'];
                        $fecha = $row['fecha'];
                        $hora = $row['hora_inicio'];
                        $diaNombre = $row['dia_nombre'];

                        $fechaFormateada = date("d/m/Y", strtotime($fecha));
                        $citasTexto[] = "$contador. $diaNombre $fechaFormateada a las $hora";
                        $citas[] = [
                            'id' => $citaId,
                            'fecha' => $fecha,
                            'hora' => $hora,
                            'dia_nombre' => $diaNombre
                        ];

                        $contador++;
                    }

                    $fulfillmentText = "Encontramos varias citas activas. Por favor, indique el número de la cita que desea cancelar:\n\n" . implode("\n", $citasTexto);
                    $fulfillmentMessages = [
                        [
                            "text" => [
                                "text" => ["Encontramos varias citas activas. Por favor, indique el número de la cita que desea cancelar:"]
                            ]
                        ],
                        [
                            "text" => [
                                "text" => [implode("\n", $citasTexto)]
                            ]
                        ]
                    ];

                    // Crear un contexto con las citas para usarlo en la siguiente interacción
                    $outputContexts = [
                        [
                            "name" => $input['session'] . "/contexts/seleccionarCita",
                            "lifespanCount" => 5,
                            "parameters" => [
                                "citas" => $citas,
                                "accion" => "cancelar"
                            ]
                        ]
                    ];
                }
            }
        }
    } catch (Exception $e) {
        logError("Error al cancelar cita: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        $fulfillmentText = "❌ Lo siento, hubo un problema al procesar su solicitud: " . $e->getMessage() . "\n\nPor favor, intente nuevamente más tarde o comuníquese directamente con nuestro centro de atención.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Lo siento, hubo un problema al procesar su solicitud. Por favor, intente nuevamente más tarde o comuníquese directamente con nuestro centro de atención."]
                ]
            ]
        ];
    }
}
// Manejar el intent seleccionarCita
else if ($intent === "seleccionarCita") {
    try {
        // Buscar el contexto de selección de cita
        $seleccionarCitaContext = findContext($contexts, "seleccionarCita");

        if (!$seleccionarCitaContext || !isset($seleccionarCitaContext['parameters']['citas'])) {
            throw new Exception("No se encontró información de citas en el contexto.");
        }

        $citas = $seleccionarCitaContext['parameters']['citas'];
        $accion = $seleccionarCitaContext['parameters']['accion'] ?? 'cancelar';

        // Obtener el número seleccionado por el usuario
        $seleccion = $input['queryResult']['parameters']['number'] ?? null;

        if (empty($seleccion) || $seleccion < 1 || $seleccion > count($citas)) {
            $fulfillmentText = "⚠️ Respuesta incorrecta. Por favor, seleccione un número válido de la lista de citas.";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["⚠️ Respuesta incorrecta."]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Por favor, seleccione un número válido de la lista de citas."]
                    ]
                ]
            ];

            // Mantener el contexto para que el usuario pueda intentar nuevamente
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/seleccionarCita",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "citas" => $citas,
                        "accion" => $accion
                    ]
                ]
            ];
        } else {
            // Obtener la cita seleccionada (restamos 1 porque los arrays empiezan en 0)
            $citaSeleccionada = $citas[$seleccion - 1];
            $citaId = $citaSeleccionada['id'];
            $fecha = $citaSeleccionada['fecha'];
            $hora = $citaSeleccionada['hora'];
            $diaNombre = $citaSeleccionada['dia_nombre'];

            // Iniciar transacción
            $conn->begin_transaction();

            if ($accion === 'cancelar') {
                try {
                    // Eliminar la cita de la base de datos
                    $stmt = $conn->prepare("DELETE FROM cita WHERE id = ?");
                    if (!$stmt) {
                        throw new Exception("Error al preparar la consulta de eliminación: " . $conn->error);
                    }
                    $stmt->bind_param("i", $citaId);
                    if (!$stmt->execute()) {
                        throw new Exception("Error al ejecutar la consulta de eliminación: " . $stmt->error);
                    }

                    logError("Cita eliminada de la base de datos: ID=$citaId");

                    // Liberar el horario en la tabla de disponibilidad
                    $stmt = $conn->prepare("
                        UPDATE disponibilidad
                        SET disponible = TRUE
                        WHERE fecha = ? AND
                              dia_id = ? AND
                              horario_id = ?
                    ");
                    if (!$stmt) {
                        throw new Exception("Error al preparar la consulta de disponibilidad: " . $conn->error);
                    }

                    // Obtener dia_id y horario_id
                    $diaId = getDayId($fecha);
                    $horarioId = getHorarioId($conn, $hora);

                    $stmt->bind_param("sii", $fecha, $diaId, $horarioId);
                    if (!$stmt->execute()) {
                        throw new Exception("Error al ejecutar la consulta de disponibilidad: " . $stmt->error);
                    }

                    logError("Horario liberado: fecha=$fecha, dia_id=$diaId, horario_id=$horarioId");

                    // Confirmar la transacción
                    $conn->commit();
                } catch (Exception $e) {
                    // Revertir la transacción en caso de error
                    $conn->rollback();
                    throw new Exception("Error al cancelar la cita: " . $e->getMessage());
                }

                // Formatear fecha para mostrar
                $fechaFormateada = date("d/m/Y", strtotime($fecha));

                // Mensaje de éxito
                logError("=============================================");
                logError("CITA ELIMINADA EXITOSAMENTE");
                logError("Cita ID: $citaId");
                logError("Fecha: $fecha a las $hora");
                logError("=============================================");

                $fulfillmentText = "✅ Su cita para el día $fechaFormateada ($diaNombre) a las $hora ha sido eliminada exitosamente. Si desea agendar una nueva cita, puede escribir 'Agendar cita'.";
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["✅ Su cita ha sido eliminada exitosamente."]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["Detalles de la cita eliminada:"]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["📅 Fecha: $fechaFormateada ($diaNombre)\n🕒 Hora: $hora"]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["Si desea agendar una nueva cita, puede escribir 'Agendar cita'."]
                        ]
                    ]
                ];
            } else if ($accion === 'reagendar') {
                // Implementación de reagendamiento
                // Primero eliminamos la cita actual
                $stmt = $conn->prepare("DELETE FROM cita WHERE id = ?");
                $stmt->bind_param("i", $citaId);
                $stmt->execute();

                logError("Cita eliminada para reagendamiento: ID=$citaId");

                // Liberar el horario en la tabla de disponibilidad
                $stmt = $conn->prepare("
                    UPDATE disponibilidad
                    SET disponible = TRUE
                    WHERE fecha = ? AND
                          dia_id = ? AND
                          horario_id = ?
                ");

                // Obtener dia_id y horario_id
                $diaId = getDayId($fecha);
                $horarioId = getHorarioId($conn, $hora);

                $stmt->bind_param("sii", $fecha, $diaId, $horarioId);
                $stmt->execute();

                logError("Horario liberado para reagendamiento: fecha=$fecha, dia_id=$diaId, horario_id=$horarioId");

                // Confirmar la transacción
                $conn->commit();

                // Formatear fecha para mostrar
                $fechaFormateada = date("d/m/Y", strtotime($fecha));

                // Mensaje de éxito
                logError("=============================================");
                logError("CITA ELIMINADA PARA REAGENDAMIENTO");
                logError("Cita ID: $citaId");
                logError("Fecha: $fecha a las $hora");
                logError("=============================================");

                // Iniciar el proceso de agendamiento automáticamente
                // Obtener la fecha actual
                $fechaActual = date('Y-m-d');

                // Consultar disponibilidad para los próximos 30 días
                $fechaLimite = date('Y-m-d', strtotime('+30 days'));

                // Consulta para obtener días disponibles (agrupados por fecha)
                $query = "
                    SELECT
                        d.fecha,
                        dias.nombre AS dia_nombre,
                        COUNT(d.id) as horarios_disponibles
                    FROM
                        disponibilidad d
                        JOIN dias ON d.dia_id = dias.id
                    WHERE
                        d.fecha BETWEEN ? AND ?
                        AND d.disponible = 1
                    GROUP BY
                        d.fecha, dias.nombre
                    ORDER BY
                        d.fecha ASC
                    LIMIT 10
                ";

                logError("Ejecutando consulta de días disponibles para reagendamiento");

                $stmt = $conn->prepare($query);
                $stmt->bind_param("ss", $fechaActual, $fechaLimite);
                $stmt->execute();
                $result = $stmt->get_result();

                $diasDisponibles = [];
                $fechasDisponibles = [];

                while ($row = $result->fetch_assoc()) {
                    $fecha = $row['fecha'];
                    $diaNombre = $row['dia_nombre'];
                    $cantidadHorarios = $row['horarios_disponibles'];

                    $fechaFormateada = date("d/m/Y", strtotime($fecha));
                    $diasDisponibles[] = "$diaNombre ($fechaFormateada)";
                    $fechasDisponibles[] = $fecha;

                    logError("Día disponible para reagendamiento: $diaNombre $fechaFormateada ($cantidadHorarios horarios)");
                }

                // Si no hay resultados, usar días de prueba
                if (empty($diasDisponibles)) {
                    logError("No se encontraron días disponibles para reagendamiento. Usando días de prueba.");

                    // Crear días de prueba para los próximos 5 días laborables
                    $hoy = new DateTime();
                    $diasPrueba = [];
                    $fechasPrueba = [];

                    for ($i = 0; $i < 10; $i++) {
                        $hoy->modify('+1 day');
                        $diaSemana = $hoy->format('N'); // 1 (lunes) a 7 (domingo)

                        // Solo incluir días laborables (1-5)
                        if ($diaSemana <= 5) {
                            $nombreDia = '';
                            switch ($diaSemana) {
                                case 1: $nombreDia = 'Lunes'; break;
                                case 2: $nombreDia = 'Martes'; break;
                                case 3: $nombreDia = 'Miércoles'; break;
                                case 4: $nombreDia = 'Jueves'; break;
                                case 5: $nombreDia = 'Viernes'; break;
                            }

                            $fechaFormateada = $hoy->format('d/m/Y');
                            $fechaSQL = $hoy->format('Y-m-d');

                            $diasPrueba[] = "$nombreDia ($fechaFormateada)";
                            $fechasPrueba[] = $fechaSQL;

                            // Detener después de encontrar 5 días laborables
                            if (count($diasPrueba) >= 5) {
                                break;
                            }
                        }
                    }

                    $diasDisponibles = $diasPrueba;
                    $fechasDisponibles = $fechasPrueba;
                }

                // Construir la respuesta
                $diasTexto = implode("\n", $diasDisponibles);

                // Mensaje de éxito y mostrar días disponibles
                $fulfillmentText = "Su cita anterior para el día $fechaFormateada ($diaNombre) a las $hora ha sido eliminada. Ahora procederemos a agendar una nueva cita.\n\nPor favor, indíquenos el día que prefiere para su nueva cita:\n\nDías disponibles:\n$diasTexto";
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["Su cita anterior para el día $fechaFormateada ($diaNombre) a las $hora ha sido eliminada."]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["Ahora procederemos a agendar una nueva cita. Por favor, indíquenos el día que prefiere:"]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["Días disponibles:\n$diasTexto"]
                        ]
                    ]
                ];

                // Crear un contexto con los días disponibles
                $outputContexts = [
                    [
                        "name" => $input['session'] . "/contexts/disponibilidad",
                        "lifespanCount" => 5,
                        "parameters" => [
                            "dias_disponibles" => $diasDisponibles,
                            "fechas_disponibles" => $fechasDisponibles,
                            "reagendando" => true
                        ]
                    ],
                    // Añadir el contexto Agendar para mantener el flujo de agendamiento
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ]
                ];
            } else {
                // Este caso no debería ocurrir, pero por si acaso
                $fulfillmentText = "Lo siento, no pude procesar su solicitud. Por favor, intente nuevamente indicando si desea cancelar o reagendar su cita.";
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["Lo siento, no pude procesar su solicitud. Por favor, intente nuevamente indicando si desea cancelar o reagendar su cita."]
                        ]
                    ]
                ];
            }
        }
    } catch (Exception $e) {
        logError("Error al procesar selección de cita: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        $fulfillmentText = "❌ Lo siento, hubo un problema al procesar su solicitud: " . $e->getMessage() . "\n\nPor favor, intente nuevamente más tarde o comuníquese directamente con nuestro centro de atención.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Lo siento, hubo un problema al procesar su solicitud. Por favor, intente nuevamente más tarde o comuníquese directamente con nuestro centro de atención."]
                ]
            ]
        ];
    }
}
// Manejar el intent No (cuando el usuario indica que sus datos son incorrectos)
else if ($intent === "No") {
    try {
        // Buscar el contexto de confirmación
        $confirmacionContext = findContext($contexts, "confirmacion");

        if ($confirmacionContext) {
            // Extraer los datos actuales para mostrarlos al usuario
            $parameters = $confirmacionContext['parameters'];
            $nombreCompleto = extractPersonName($parameters['person'] ?? '');
            $numeroDocumento = $parameters['number'] ?? '';
            $telefono = $parameters['phone-number'] ?? '';

            // Crear un mensaje informando que se reiniciará el proceso
            $fulfillmentText = "Entendido. Vamos a corregir sus datos. Por favor, proporcione la siguiente información:";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["Entendido. Vamos a corregir sus datos."]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Por favor, indique su nombre completo:"]
                    ]
                ]
            ];

            // Crear un nuevo contexto para capturar el nombre
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoNombre",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "reiniciando" => true
                    ]
                ]
            ];
        } else {
            // Si no hay contexto de confirmación, simplemente pedir el nombre
            $fulfillmentText = "Por favor, indique su nombre completo:";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["Por favor, indique su nombre completo:"]
                    ]
                ]
            ];

            // Crear un contexto para capturar el nombre
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoNombre",
                    "lifespanCount" => 5
                ]
            ];
        }
    } catch (Exception $e) {
        logError("Error al procesar intent No: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        $fulfillmentText = "❌ Lo siento, hubo un problema al procesar su solicitud. Por favor, intente nuevamente más tarde.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Lo siento, hubo un problema al procesar su solicitud. Por favor, intente nuevamente más tarde."]
                ]
            ]
        ];
    }
}
// Manejar el intent esperandoNombre (capturar nombre después de "No")
else if ($intent === "esperandoNombre") {
    try {
        // Obtener el nombre proporcionado por el usuario
        $nombreCompleto = '';
        if (isset($input['queryResult']['parameters']['person'])) {
            $nombreCompleto = extractPersonName($input['queryResult']['parameters']['person']);
        }

        if (empty($nombreCompleto)) {
            $fulfillmentText = "⚠️ Respuesta incorrecta. No pude entender su nombre. Por favor, digite su nombre completo (nombres y apellidos).";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["⚠️ Respuesta incorrecta. No pude entender su nombre."]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Por favor, digite su nombre completo (nombres y apellidos)."]
                    ]
                ]
            ];

            // Mantener el contexto para que el usuario pueda intentar nuevamente
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoNombre",
                    "lifespanCount" => 5
                ]
            ];
        } else {
            // Solicitar el número de documento
            $fulfillmentText = "Gracias, $nombreCompleto. Ahora, por favor, indique su número de documento:";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["Gracias, $nombreCompleto. Ahora, por favor, indique su número de documento:"]
                    ]
                ]
            ];

            // Crear un contexto para capturar el número de documento
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoDocumentoNuevo",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "person" => [
                            "name" => $nombreCompleto
                        ]
                    ]
                ]
            ];
        }
    } catch (Exception $e) {
        logError("Error al procesar nombre: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        $fulfillmentText = "❌ Lo siento, hubo un problema al procesar su nombre. Por favor, intente nuevamente más tarde.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Lo siento, hubo un problema al procesar su nombre. Por favor, intente nuevamente más tarde."]
                ]
            ]
        ];
    }
}
// Manejar el intent esperandoDocumentoNuevo (capturar documento después de nombre)
else if ($intent === "esperandoDocumentoNuevo") {
    try {
        // Buscar el contexto con el nombre
        $esperandoDocumentoNuevoContext = findContext($contexts, "esperandoDocumentoNuevo");

        if (!$esperandoDocumentoNuevoContext) {
            throw new Exception("No se encontró el contexto esperandoDocumentoNuevo.");
        }

        // Obtener el nombre del contexto
        $nombreCompleto = extractPersonName($esperandoDocumentoNuevoContext['parameters']['person'] ?? '');

        // Obtener el número de documento proporcionado por el usuario
        $numeroDocumento = null;

        // Verificar si el parámetro number existe y no está vacío
        if (isset($input['queryResult']['parameters']['number']) && !empty($input['queryResult']['parameters']['number'])) {
            $numeroDocumento = $input['queryResult']['parameters']['number'];
            logError("Número de documento capturado: $numeroDocumento");
        }

        if (empty($numeroDocumento)) {
            $fulfillmentText = "⚠️ Respuesta incorrecta. No pude entender su número de documento. Por favor, digite SOLO su número de identificación (sin letras ni caracteres especiales).";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["⚠️ Respuesta incorrecta. No pude entender su número de documento."]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Por favor, digite SOLO su número de identificación (sin letras ni caracteres especiales)."]
                    ]
                ]
            ];

            // Mantener el contexto para que el usuario pueda intentar nuevamente
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoDocumentoNuevo",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "person" => [
                            "name" => $nombreCompleto
                        ]
                    ]
                ]
            ];
        } else {
            // Solicitar el número de teléfono
            $fulfillmentText = "Gracias. Ahora, por favor, indique su número de teléfono:";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["Gracias. Ahora, por favor, indique su número de teléfono:"]
                    ]
                ]
            ];

            // Crear un contexto para capturar el número de teléfono
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoTelefono",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "person" => [
                            "name" => $nombreCompleto
                        ],
                        "number" => $numeroDocumento // Usar 'number' para mantener consistencia
                    ]
                ]
            ];
        }
    } catch (Exception $e) {
        logError("Error al procesar documento nuevo: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        $fulfillmentText = "❌ Lo siento, hubo un problema al procesar su número de documento. Por favor, intente nuevamente más tarde.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Lo siento, hubo un problema al procesar su número de documento. Por favor, intente nuevamente más tarde."]
                ]
            ]
        ];
    }
}
// Manejar el intent esperandoTelefono (capturar teléfono después de documento)
else if ($intent === "esperandoTelefono") {
    try {
        // Buscar el contexto con el nombre y documento
        $esperandoTelefonoContext = findContext($contexts, "esperandoTelefono");

        if (!$esperandoTelefonoContext) {
            throw new Exception("No se encontró el contexto esperandoTelefono.");
        }

        // Obtener el nombre y documento del contexto
        $nombreCompleto = extractPersonName($esperandoTelefonoContext['parameters']['person'] ?? '');

        // Obtener el número de documento usando 'number'
        $numeroDocumento = $esperandoTelefonoContext['parameters']['number'] ?? '';

        logError("Nombre recuperado del contexto: $nombreCompleto");
        logError("Documento recuperado del contexto: $numeroDocumento");

        // Obtener el número de teléfono proporcionado por el usuario
        $telefono = null;
        if (isset($input['queryResult']['parameters']['phone-number']) && !empty($input['queryResult']['parameters']['phone-number'])) {
            $telefono = $input['queryResult']['parameters']['phone-number'];
            logError("Teléfono capturado: $telefono");
        }

        if (empty($telefono)) {
            $fulfillmentText = "⚠️ Respuesta incorrecta. No pude entender su número de teléfono. Por favor, digite SOLO su número telefónico (sin letras ni caracteres especiales).";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["⚠️ Respuesta incorrecta. No pude entender su número de teléfono."]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Por favor, digite SOLO su número telefónico (sin letras ni caracteres especiales)."]
                    ]
                ]
            ];

            // Mantener el contexto para que el usuario pueda intentar nuevamente
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoTelefono",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "person" => [
                            "name" => $nombreCompleto
                        ],
                        "number" => $numeroDocumento
                    ]
                ]
            ];
        } else {
            // Mostrar resumen de los datos para confirmación
            $fulfillmentText = "Gracias por proporcionar sus datos. Por favor, confirme si la siguiente información es correcta:\n\nNombre: $nombreCompleto\nNúmero de documento: $numeroDocumento\nTeléfono: $telefono\n\nSi la información es correcta, responda 'Sí'. Si necesita corregir algo, responda 'No'.";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["Gracias por proporcionar sus datos. Por favor, confirme si la siguiente información es correcta:"]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Nombre: $nombreCompleto\nNúmero de documento: $numeroDocumento\nTeléfono: $telefono"]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Si la información es correcta, responda 'Sí'. Si necesita corregir algo, responda 'No'."]
                    ]
                ]
            ];

            // Crear un contexto de confirmación con los datos
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/confirmacion",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "person" => [
                            "name" => $nombreCompleto
                        ],
                        "number" => $numeroDocumento, // Usamos 'number' aquí para mantener compatibilidad con el resto del código
                        "phone-number" => $telefono
                    ]
                ]
            ];
        }
    } catch (Exception $e) {
        logError("Error al procesar teléfono: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        $fulfillmentText = "❌ Lo siento, hubo un problema al procesar su número de teléfono. Por favor, intente nuevamente más tarde.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Lo siento, hubo un problema al procesar su número de teléfono. Por favor, intente nuevamente más tarde."]
                ]
            ]
        ];
    }
}
// Manejar el intent menuPrincipal o volverAtras
else if ($intent === "menuPrincipal" || $intent === "volverAtras") {
    try {
        // Determinar si es volver al menú principal o volver atrás
        $esMenuPrincipal = ($intent === "menuPrincipal");

        // Obtener todos los contextos activos para determinar en qué parte del flujo estamos
        $contextosActivos = [];
        foreach ($contexts as $context) {
            $name = $context['name'];
            $parts = explode('/', $name);
            $shortName = end($parts);
            $contextosActivos[] = $shortName;
        }

        logError("Contextos activos: " . implode(", ", $contextosActivos));

        // Si es volver al menú principal, siempre mostramos el menú principal
        if ($esMenuPrincipal) {
            $fulfillmentText = "¡Bienvenido al menú principal! ¿En qué puedo ayudarte hoy?\n\n" .
                               "1. Agendar cita\n" .
                               "2. Cancelar cita\n" .
                               "3. Reagendar cita\n" .
                               "4. Consultar cita\n" .
                               "5. Información general";

            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["¡Bienvenido al menú principal! ¿En qué puedo ayudarte hoy?"]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["1. Agendar cita\n2. Cancelar cita\n3. Reagendar cita\n4. Consultar cita\n5. Información general"]
                    ]
                ]
            ];

            // Limpiar todos los contextos y establecer el contexto Agendar
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/Agendar",
                    "lifespanCount" => 5
                ]
            ];
        }
        // Si es volver atrás, determinamos a qué paso anterior volver según el contexto actual
        else {
            // Verificar en qué parte del flujo estamos para determinar a dónde volver

            // Si estamos en el flujo de agendamiento
            if (in_array("diaagendado", $contextosActivos)) {
                // Volver a mostrar los días disponibles
                // Obtener la fecha actual
                $fechaActual = date('Y-m-d');

                // Consultar disponibilidad para los próximos 30 días
                $fechaLimite = date('Y-m-d', strtotime('+30 days'));

                // Consulta para obtener días disponibles (agrupados por fecha)
                $query = "
                    SELECT
                        d.fecha,
                        dias.nombre AS dia_nombre,
                        COUNT(d.id) as horarios_disponibles
                    FROM
                        disponibilidad d
                        JOIN dias ON d.dia_id = dias.id
                    WHERE
                        d.fecha BETWEEN ? AND ?
                        AND d.disponible = 1
                    GROUP BY
                        d.fecha, dias.nombre
                    ORDER BY
                        d.fecha ASC
                    LIMIT 10
                ";

                $stmt = $conn->prepare($query);
                $stmt->bind_param("ss", $fechaActual, $fechaLimite);
                $stmt->execute();
                $result = $stmt->get_result();

                $diasDisponibles = [];
                $fechasDisponibles = [];

                while ($row = $result->fetch_assoc()) {
                    $fecha = $row['fecha'];
                    $diaNombre = $row['dia_nombre'];
                    $cantidadHorarios = $row['horarios_disponibles'];

                    $fechaFormateada = date("d/m/Y", strtotime($fecha));
                    $diasDisponibles[] = "$diaNombre ($fechaFormateada)";
                    $fechasDisponibles[] = $fecha;
                }

                // Si no hay resultados, usar días de prueba
                if (empty($diasDisponibles)) {
                    // Crear días de prueba para los próximos 5 días laborables
                    $hoy = new DateTime();
                    $diasPrueba = [];
                    $fechasPrueba = [];

                    for ($i = 0; $i < 10; $i++) {
                        $hoy->modify('+1 day');
                        $diaSemana = $hoy->format('N'); // 1 (lunes) a 7 (domingo)

                        // Solo incluir días laborables (1-5)
                        if ($diaSemana <= 5) {
                            $nombreDia = '';
                            switch ($diaSemana) {
                                case 1: $nombreDia = 'Lunes'; break;
                                case 2: $nombreDia = 'Martes'; break;
                                case 3: $nombreDia = 'Miércoles'; break;
                                case 4: $nombreDia = 'Jueves'; break;
                                case 5: $nombreDia = 'Viernes'; break;
                            }

                            $fechaFormateada = $hoy->format('d/m/Y');
                            $fechaSQL = $hoy->format('Y-m-d');

                            $diasPrueba[] = "$nombreDia ($fechaFormateada)";
                            $fechasPrueba[] = $fechaSQL;

                            // Detener después de encontrar 5 días laborables
                            if (count($diasPrueba) >= 5) {
                                break;
                            }
                        }
                    }

                    $diasDisponibles = $diasPrueba;
                    $fechasDisponibles = $fechasPrueba;
                }

                // Construir la respuesta
                $diasTexto = implode("\n", $diasDisponibles);

                $fulfillmentText = "Volvamos a seleccionar el día para su cita. Por favor, indíquenos el día que prefiere:\n\nDías disponibles:\n$diasTexto";
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["Volvamos a seleccionar el día para su cita. Por favor, indíquenos el día que prefiere:"]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["Días disponibles:\n$diasTexto"]
                        ]
                    ]
                ];

                // Crear un contexto con los días disponibles
                $outputContexts = [
                    [
                        "name" => $input['session'] . "/contexts/disponibilidad",
                        "lifespanCount" => 5,
                        "parameters" => [
                            "dias_disponibles" => $diasDisponibles,
                            "fechas_disponibles" => $fechasDisponibles
                        ]
                    ],
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ]
                ];
            }
            // Si estamos en el flujo de confirmación de datos personales
            else if (in_array("confirmacion", $contextosActivos)) {
                // Obtener los datos actuales
                $confirmacionContext = findContext($contexts, "confirmacion");
                $nombreCompleto = extractPersonName($confirmacionContext['parameters']['person'] ?? '');
                $numeroDocumento = $confirmacionContext['parameters']['number'] ?? '';
                $telefono = $confirmacionContext['parameters']['phone-number'] ?? '';

                // Volver a pedir el nombre
                $fulfillmentText = "Volvamos a ingresar sus datos personales. Por favor, indique su nombre completo:";
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["Volvamos a ingresar sus datos personales. Por favor, indique su nombre completo:"]
                        ]
                    ]
                ];

                // Crear un contexto para capturar el nombre
                $outputContexts = [
                    [
                        "name" => $input['session'] . "/contexts/esperandoNombre",
                        "lifespanCount" => 5
                    ]
                ];
            }
            // Si estamos en el flujo de selección de cita para cancelar o reagendar
            else if (in_array("seleccionarCita", $contextosActivos)) {
                // Volver al menú principal
                $fulfillmentText = "Entendido, volvamos al menú principal. ¿En qué puedo ayudarte hoy?\n\n" .
                                   "1. Agendar cita\n" .
                                   "2. Cancelar cita\n" .
                                   "3. Reagendar cita\n" .
                                   "4. Consultar cita\n" .
                                   "5. Información general";

                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["Entendido, volvamos al menú principal. ¿En qué puedo ayudarte hoy?"]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["1. Agendar cita\n2. Cancelar cita\n3. Reagendar cita\n4. Consultar cita\n5. Información general"]
                        ]
                    ]
                ];

                // Limpiar todos los contextos y establecer el contexto Agendar
                $outputContexts = [
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ]
                ];
            }
            // Si no estamos en ninguno de los flujos anteriores o no podemos determinar el paso anterior
            else {
                // Volver al menú principal
                $fulfillmentText = "No puedo determinar el paso anterior. Volvamos al menú principal. ¿En qué puedo ayudarte hoy?\n\n" .
                                   "1. Agendar cita\n" .
                                   "2. Cancelar cita\n" .
                                   "3. Reagendar cita\n" .
                                   "4. Consultar cita\n" .
                                   "5. Información general";

                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["No puedo determinar el paso anterior. Volvamos al menú principal. ¿En qué puedo ayudarte hoy?"]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["1. Agendar cita\n2. Cancelar cita\n3. Reagendar cita\n4. Consultar cita\n5. Información general"]
                        ]
                    ]
                ];

                // Limpiar todos los contextos y establecer el contexto Agendar
                $outputContexts = [
                    [
                        "name" => $input['session'] . "/contexts/Agendar",
                        "lifespanCount" => 5
                    ]
                ];
            }
        }
    } catch (Exception $e) {
        logError("Error al procesar intent menuPrincipal/volverAtras: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        $fulfillmentText = "❌ Lo siento, hubo un problema al procesar su solicitud. Por favor, intente nuevamente más tarde.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Lo siento, hubo un problema al procesar su solicitud. Por favor, intente nuevamente más tarde."]
                ]
            ]
        ];
    }
}
// Manejar el intent esperandoDocumento
else if ($intent === "esperandoDocumento") {
    try {
        // Buscar el contexto de espera de documento
        $esperandoDocumentoContext = findContext($contexts, "esperandoDocumento");

        if (!$esperandoDocumentoContext) {
            throw new Exception("No se encontró el contexto esperandoDocumento.");
        }

        $accion = $esperandoDocumentoContext['parameters']['accion'] ?? 'cancelar';

        // Obtener el número de documento ingresado por el usuario
        $numeroDocumento = $input['queryResult']['parameters']['number'] ?? null;

        if (empty($numeroDocumento)) {
            $fulfillmentText = "⚠️ Respuesta incorrecta. Por favor, digite SOLO su número de identificación (sin letras ni caracteres especiales).";
            $fulfillmentMessages = [
                [
                    "text" => [
                        "text" => ["⚠️ Respuesta incorrecta."]
                    ]
                ],
                [
                    "text" => [
                        "text" => ["Por favor, digite SOLO su número de identificación (sin letras ni caracteres especiales)."]
                    ]
                ]
            ];

            // Mantener el contexto para que el usuario pueda intentar nuevamente
            $outputContexts = [
                [
                    "name" => $input['session'] . "/contexts/esperandoDocumento",
                    "lifespanCount" => 5,
                    "parameters" => [
                        "accion" => $accion
                    ]
                ]
            ];
        } else {
            // Buscar el usuario en la base de datos
            $stmt = $conn->prepare("SELECT id FROM usuarios WHERE numero_documento = ?");
            $stmt->bind_param("s", $numeroDocumento);
            $stmt->execute();
            $result = $stmt->get_result();

            if ($result->num_rows === 0) {
                // No se encontró el usuario
                $fulfillmentText = "⚠️ Respuesta incorrecta. No encontramos ningún usuario registrado con el número de documento $numeroDocumento. Por favor, verifique el número e intente nuevamente.";
                $fulfillmentMessages = [
                    [
                        "text" => [
                            "text" => ["⚠️ Respuesta incorrecta."]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["No encontramos ningún usuario registrado con el número de documento $numeroDocumento."]
                        ]
                    ],
                    [
                        "text" => [
                            "text" => ["Por favor, verifique el número e intente nuevamente."]
                        ]
                    ]
                ];

                // Mantener el contexto para que el usuario pueda intentar nuevamente
                $outputContexts = [
                    [
                        "name" => $input['session'] . "/contexts/esperandoDocumento",
                        "lifespanCount" => 5,
                        "parameters" => [
                            "accion" => $accion
                        ]
                    ]
                ];
            } else {
                $row = $result->fetch_assoc();
                $usuarioId = $row['id'];

                // Buscar citas activas para este usuario
                $stmt = $conn->prepare("
                    SELECT c.id, c.fecha, h.hora_inicio, d.nombre as dia_nombre
                    FROM cita c
                    JOIN horario h ON c.horario_id = h.id
                    JOIN dias d ON c.dia_id = d.id
                    WHERE c.usuario_id = ? AND c.estado_id = 1
                    ORDER BY c.fecha ASC
                ");
                $stmt->bind_param("i", $usuarioId);
                $stmt->execute();
                $result = $stmt->get_result();

                if ($result->num_rows === 0) {
                    // No se encontraron citas activas
                    $fulfillmentText = "No encontramos citas activas para el número de documento $numeroDocumento. Si desea agendar una nueva cita, puede escribir 'Agendar cita'.";
                    $fulfillmentMessages = [
                        [
                            "text" => [
                                "text" => ["No encontramos citas activas para el número de documento $numeroDocumento. Si desea agendar una nueva cita, puede escribir 'Agendar cita'."]
                            ]
                        ]
                    ];
                } else if ($result->num_rows === 1) {
                    // Solo hay una cita activa, la procesamos directamente
                    $row = $result->fetch_assoc();
                    $citaId = $row['id'];
                    $fecha = $row['fecha'];
                    $hora = $row['hora_inicio'];
                    $diaNombre = $row['dia_nombre'];

                    if ($accion === 'cancelar') {
                        // Iniciar transacción
                        $conn->begin_transaction();

                        // Actualizar el estado de la cita a cancelada (estado_id = 3)
                        $stmt = $conn->prepare("UPDATE cita SET estado_id = 3 WHERE id = ?");
                        $stmt->bind_param("i", $citaId);
                        $stmt->execute();

                        // Liberar el horario en la tabla de disponibilidad
                        $stmt = $conn->prepare("
                            UPDATE disponibilidad
                            SET disponible = TRUE
                            WHERE fecha = ? AND
                                  dia_id = (SELECT dia_id FROM cita WHERE id = ?) AND
                                  horario_id = (SELECT horario_id FROM cita WHERE id = ?)
                        ");
                        $stmt->bind_param("sii", $fecha, $citaId, $citaId);
                        $stmt->execute();

                        // Confirmar la transacción
                        $conn->commit();

                        // Formatear fecha para mostrar
                        $fechaFormateada = date("d/m/Y", strtotime($fecha));

                        // Mensaje de éxito
                        logError("=============================================");
                        logError("CITA CANCELADA EXITOSAMENTE");
                        logError("Cita ID: $citaId");
                        logError("Fecha: $fecha a las $hora");
                        logError("=============================================");

                        $fulfillmentText = "✅ Su cita para el día $fechaFormateada ($diaNombre) a las $hora ha sido cancelada exitosamente. Si desea agendar una nueva cita, puede escribir 'Agendar cita'.";
                        $fulfillmentMessages = [
                            [
                                "text" => [
                                    "text" => ["✅ Su cita ha sido cancelada exitosamente."]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["Detalles de la cita cancelada:"]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["📅 Fecha: $fechaFormateada ($diaNombre)\n🕒 Hora: $hora"]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["Si desea agendar una nueva cita, puede escribir 'Agendar cita'."]
                                ]
                            ]
                        ];
                    } else if ($accion === 'reagendar') {
                        // Implementación de reagendamiento
                        // Primero cancelamos la cita actual
                        $stmt = $conn->prepare("UPDATE cita SET estado_id = 3 WHERE id = ?");
                        $stmt->bind_param("i", $citaId);
                        $stmt->execute();

                        // Liberar el horario en la tabla de disponibilidad
                        $stmt = $conn->prepare("
                            UPDATE disponibilidad
                            SET disponible = TRUE
                            WHERE fecha = ? AND
                                  dia_id = (SELECT dia_id FROM cita WHERE id = ?) AND
                                  horario_id = (SELECT horario_id FROM cita WHERE id = ?)
                        ");
                        $stmt->bind_param("sii", $fecha, $citaId, $citaId);
                        $stmt->execute();

                        // Confirmar la transacción
                        $conn->commit();

                        // Formatear fecha para mostrar
                        $fechaFormateada = date("d/m/Y", strtotime($fecha));

                        // Mensaje de éxito
                        logError("=============================================");
                        logError("CITA CANCELADA PARA REAGENDAMIENTO");
                        logError("Cita ID: $citaId");
                        logError("Fecha: $fecha a las $hora");
                        logError("=============================================");

                        // Iniciar el proceso de agendamiento automáticamente
                        // Obtener la fecha actual
                        $fechaActual = date('Y-m-d');

                        // Consultar disponibilidad para los próximos 30 días
                        $fechaLimite = date('Y-m-d', strtotime('+30 days'));

                        // Consulta para obtener días disponibles (agrupados por fecha)
                        $query = "
                            SELECT
                                d.fecha,
                                dias.nombre AS dia_nombre,
                                COUNT(d.id) as horarios_disponibles
                            FROM
                                disponibilidad d
                                JOIN dias ON d.dia_id = dias.id
                            WHERE
                                d.fecha BETWEEN ? AND ?
                                AND d.disponible = 1
                            GROUP BY
                                d.fecha, dias.nombre
                            ORDER BY
                                d.fecha ASC
                            LIMIT 10
                        ";

                        logError("Ejecutando consulta de días disponibles para reagendamiento");

                        $stmt = $conn->prepare($query);
                        $stmt->bind_param("ss", $fechaActual, $fechaLimite);
                        $stmt->execute();
                        $result = $stmt->get_result();

                        $diasDisponibles = [];
                        $fechasDisponibles = [];

                        while ($row = $result->fetch_assoc()) {
                            $fecha = $row['fecha'];
                            $diaNombre = $row['dia_nombre'];
                            $cantidadHorarios = $row['horarios_disponibles'];

                            $fechaFormateada = date("d/m/Y", strtotime($fecha));
                            $diasDisponibles[] = "$diaNombre ($fechaFormateada)";
                            $fechasDisponibles[] = $fecha;

                            logError("Día disponible para reagendamiento: $diaNombre $fechaFormateada ($cantidadHorarios horarios)");
                        }

                        // Si no hay resultados, usar días de prueba
                        if (empty($diasDisponibles)) {
                            logError("No se encontraron días disponibles para reagendamiento. Usando días de prueba.");

                            // Crear días de prueba para los próximos 5 días laborables
                            $hoy = new DateTime();
                            $diasPrueba = [];
                            $fechasPrueba = [];

                            for ($i = 0; $i < 10; $i++) {
                                $hoy->modify('+1 day');
                                $diaSemana = $hoy->format('N'); // 1 (lunes) a 7 (domingo)

                                // Solo incluir días laborables (1-5)
                                if ($diaSemana <= 5) {
                                    $nombreDia = '';
                                    switch ($diaSemana) {
                                        case 1: $nombreDia = 'Lunes'; break;
                                        case 2: $nombreDia = 'Martes'; break;
                                        case 3: $nombreDia = 'Miércoles'; break;
                                        case 4: $nombreDia = 'Jueves'; break;
                                        case 5: $nombreDia = 'Viernes'; break;
                                    }

                                    $fechaFormateada = $hoy->format('d/m/Y');
                                    $fechaSQL = $hoy->format('Y-m-d');

                                    $diasPrueba[] = "$nombreDia ($fechaFormateada)";
                                    $fechasPrueba[] = $fechaSQL;

                                    // Detener después de encontrar 5 días laborables
                                    if (count($diasPrueba) >= 5) {
                                        break;
                                    }
                                }
                            }

                            $diasDisponibles = $diasPrueba;
                            $fechasDisponibles = $fechasPrueba;
                        }

                        // Construir la respuesta
                        $diasTexto = implode("\n", $diasDisponibles);

                        // Mensaje de éxito y mostrar días disponibles
                        $fulfillmentText = "Su cita anterior para el día $fechaFormateada ($diaNombre) a las $hora ha sido cancelada. Ahora procederemos a agendar una nueva cita.\n\nPor favor, indíquenos el día que prefiere para su nueva cita:\n\nDías disponibles:\n$diasTexto";
                        $fulfillmentMessages = [
                            [
                                "text" => [
                                    "text" => ["Su cita anterior para el día $fechaFormateada ($diaNombre) a las $hora ha sido cancelada."]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["Ahora procederemos a agendar una nueva cita. Por favor, indíquenos el día que prefiere:"]
                                ]
                            ],
                            [
                                "text" => [
                                    "text" => ["Días disponibles:\n$diasTexto"]
                                ]
                            ]
                        ];

                        // Crear un contexto con los días disponibles
                        $outputContexts = [
                            [
                                "name" => $input['session'] . "/contexts/disponibilidad",
                                "lifespanCount" => 5,
                                "parameters" => [
                                    "dias_disponibles" => $diasDisponibles,
                                    "fechas_disponibles" => $fechasDisponibles,
                                    "reagendando" => true
                                ]
                            ],
                            // Añadir el contexto Agendar para mantener el flujo de agendamiento
                            [
                                "name" => $input['session'] . "/contexts/Agendar",
                                "lifespanCount" => 5
                            ],
                            // Añadir el contexto diaagendado para asegurar que se muestren los horarios
                            [
                                "name" => $input['session'] . "/contexts/diaagendado",
                                "lifespanCount" => 1,
                                "parameters" => [
                                    "horarios_mostrados" => false
                                ]
                            ]
                        ];
                    } else {
                        // Este caso no debería ocurrir, pero por si acaso
                        $fulfillmentText = "Lo siento, no pude procesar su solicitud. Por favor, intente nuevamente indicando si desea cancelar o reagendar su cita.";
                        $fulfillmentMessages = [
                            [
                                "text" => [
                                    "text" => ["Lo siento, no pude procesar su solicitud. Por favor, intente nuevamente indicando si desea cancelar o reagendar su cita."]
                                ]
                            ]
                        ];
                    }
                } else {
                    // Hay múltiples citas activas, mostrar lista para que el usuario elija
                    $citas = [];
                    $citasTexto = [];
                    $contador = 1;

                    while ($row = $result->fetch_assoc()) {
                        $citaId = $row['id'];
                        $fecha = $row['fecha'];
                        $hora = $row['hora_inicio'];
                        $diaNombre = $row['dia_nombre'];

                        $fechaFormateada = date("d/m/Y", strtotime($fecha));
                        $citasTexto[] = "$contador. $diaNombre $fechaFormateada a las $hora";
                        $citas[] = [
                            'id' => $citaId,
                            'fecha' => $fecha,
                            'hora' => $hora,
                            'dia_nombre' => $diaNombre
                        ];

                        $contador++;
                    }

                    $fulfillmentText = "Encontramos varias citas activas. Por favor, indique el número de la cita que desea " . ($accion === 'cancelar' ? 'cancelar' : 'reagendar') . ":\n\n" . implode("\n", $citasTexto);
                    $fulfillmentMessages = [
                        [
                            "text" => [
                                "text" => ["Encontramos varias citas activas. Por favor, indique el número de la cita que desea " . ($accion === 'cancelar' ? 'cancelar' : 'reagendar') . ":"]
                            ]
                        ],
                        [
                            "text" => [
                                "text" => [implode("\n", $citasTexto)]
                            ]
                        ]
                    ];

                    // Crear un contexto con las citas para usarlo en la siguiente interacción
                    $outputContexts = [
                        [
                            "name" => $input['session'] . "/contexts/seleccionarCita",
                            "lifespanCount" => 5,
                            "parameters" => [
                                "citas" => $citas,
                                "accion" => $accion
                            ]
                        ]
                    ];
                }
            }
        }
    } catch (Exception $e) {
        logError("Error al procesar documento: " . $e->getMessage());
        logError("Trace: " . $e->getTraceAsString());

        $fulfillmentText = "❌ Lo siento, hubo un problema al procesar su solicitud: " . $e->getMessage() . "\n\nPor favor, intente nuevamente más tarde o comuníquese directamente con nuestro centro de atención.";
        $fulfillmentMessages = [
            [
                "text" => [
                    "text" => ["❌ Lo siento, hubo un problema al procesar su solicitud. Por favor, intente nuevamente más tarde o comuníquese directamente con nuestro centro de atención."]
                ]
            ]
        ];
    }
} else {
    // Si no es ninguno de los intents manejados, simplemente devolvemos la respuesta original de Dialogflow
    $fulfillmentText = $input['queryResult']['fulfillmentText'] ?? '';
    $fulfillmentMessages = $input['queryResult']['fulfillmentMessages'] ?? [];
}

// Devolvemos la respuesta de Dialogflow
echo json_encode([
    "fulfillmentText" => $fulfillmentText,
    "fulfillmentMessages" => $fulfillmentMessages,
    "outputContexts" => $outputContexts ?? []
]);
?>