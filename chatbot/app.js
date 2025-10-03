// Supports ES6
// import { create, Whatsapp } from 'venom-bot';
require('dotenv').config();
const uuid = require("uuid");
const venom = require("venom-bot");
const dialogflow = require("./dialogflow");
const { handleDialogflowIntent } = require("./intentHandler");

const sessionIds = new Map();

venom
  .create({
    session: 'my-session', // Nombre de la sesión
    multidevice: true, // Activa el soporte para múltiples dispositivos
    folderNameToken: 'tokens', // Guarda la sesión en la carpeta 'tokens'
    headless: false, // Permite ver el navegador abierto
    logQR: true, // Muestra el código QR en la terminal
    useChrome: true, // Usa Google Chrome si está instalado
  })
  .then((client) => start(client))
  .catch((erro) => {
    console.error('Error al iniciar Venom:', erro);
  });

function start(client) {
  client.onMessage(async (message) => {
    try {
      // Set session ID for the user (only stores a UUID, no user data)
      setSessionAndUser(message.from);
      let session = sessionIds.get(message.from);

      console.log(`Processing message from ${message.from.replace(/\d{5,}/, '*****')}`); // Log with redacted number for privacy

      // Send message to Dialogflow and get response
      let payload = await dialogflow.sendToDialogFlow(message.body, session);

      // Handle the intent response using our intent handler
      // This only forwards Dialogflow's responses to the user
      await handleDialogflowIntent(client, message, payload);
    } catch (error) {
      console.error("Error in message handling:", error);
      // Send a fallback message in case of error
      client.sendText(message.from, "Lo siento, ha ocurrido un error. Por favor, intenta nuevamente más tarde.");
    }
  });
}

async function setSessionAndUser(senderId) {
  try {
    if (!sessionIds.has(senderId)) {
      sessionIds.set(senderId, uuid.v1());
    }
  } catch (error) {
    throw error;
  }
}
