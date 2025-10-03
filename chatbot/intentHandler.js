/**
 * Intent handler for Dialogflow responses
 */
const { sendTextMessage, sendButtons, sendListMenu } = require('./utils/send');

/**
 * Handle Dialogflow intent responses and send appropriate messages via WhatsApp
 * @param {object} client - The Venom client instance
 * @param {object} message - The incoming WhatsApp message object
 * @param {object} dfResponse - The Dialogflow response object
 * @returns {Promise} - Promise object representing the result of the operation
 */
async function handleDialogflowIntent(client, message, dfResponse) {
  try {
    console.log(`Processing intent: ${dfResponse.intent.displayName}`);

    // Check if there are fulfillment messages
    if (dfResponse.fulfillmentMessages && dfResponse.fulfillmentMessages.length > 0) {
      // Process each fulfillment message
      for (const fulfillmentMessage of dfResponse.fulfillmentMessages) {
        // Handle text responses
        if (fulfillmentMessage.text && fulfillmentMessage.text.text && fulfillmentMessage.text.text.length > 0) {
          for (const textMessage of fulfillmentMessage.text.text) {
            if (textMessage && textMessage.trim() !== '') {
              await sendTextMessage(client, message.from, textMessage);
            }
          }
        }

        // Handle rich responses (if they exist in the fulfillmentMessages)

        // Handle button responses
        if (fulfillmentMessage.payload && fulfillmentMessage.payload.fields &&
            fulfillmentMessage.payload.fields.buttons &&
            fulfillmentMessage.payload.fields.buttons.listValue &&
            fulfillmentMessage.payload.fields.buttons.listValue.values) {

          const buttonValues = fulfillmentMessage.payload.fields.buttons.listValue.values;
          const title = fulfillmentMessage.payload.fields.title ?
                        fulfillmentMessage.payload.fields.title.stringValue :
                        "Seleccione una opción";

          const buttons = buttonValues.map(button => {
            return {
              id: button.structValue.fields.id ? button.structValue.fields.id.stringValue : `btn_${Math.random().toString(36).substring(7)}`,
              text: button.structValue.fields.text.stringValue
            };
          });

          await sendButtons(client, message.from, title, buttons);
        }

        // Handle list menu responses
        if (fulfillmentMessage.payload && fulfillmentMessage.payload.fields &&
            fulfillmentMessage.payload.fields.listMenu &&
            fulfillmentMessage.payload.fields.listMenu.listValue &&
            fulfillmentMessage.payload.fields.listMenu.listValue.values) {

          const listValues = fulfillmentMessage.payload.fields.listMenu.listValue.values;
          const title = fulfillmentMessage.payload.fields.title ?
                        fulfillmentMessage.payload.fields.title.stringValue :
                        "Seleccione una opción";

          const sections = listValues.map(section => {
            return {
              title: section.structValue.fields.title.stringValue,
              rows: section.structValue.fields.rows.listValue.values.map(row => {
                return {
                  title: row.structValue.fields.title.stringValue,
                  description: row.structValue.fields.description ?
                              row.structValue.fields.description.stringValue :
                              ""
                };
              })
            };
          });

          await sendListMenu(client, message.from, title, sections);
        }
      }
    } else if (dfResponse.fulfillmentText) {
      // If no fulfillmentMessages but there is fulfillmentText, send that
      await sendTextMessage(client, message.from, dfResponse.fulfillmentText);
    } else {
      // Fallback if no response is available
      await sendTextMessage(client, message.from, "Lo siento, no pude entender eso.");
    }
  } catch (error) {
    console.error('Error in intent handler:', error);
    // Send a fallback message in case of error
    await sendTextMessage(client, message.from, "Lo siento, ha ocurrido un error. Por favor, intenta nuevamente más tarde.");
  }
}

module.exports = {
  handleDialogflowIntent
};
