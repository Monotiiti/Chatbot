/**
 * Utility functions for sending different types of messages via WhatsApp
 * These functions only handle the forwarding of messages from Dialogflow to WhatsApp
 * No business logic or intent-specific handling is done here
 */

/**
 * Send a text message to a WhatsApp number
 * @param {object} client - The Venom client instance
 * @param {string} to - The recipient's phone number with country code
 * @param {string} message - The text message to send
 * @returns {Promise} - Promise object representing the result of the operation
 */
const sendTextMessage = (client, to, message) => {
  return new Promise((resolve, reject) => {
    client
      .sendText(to, message)
      .then((result) => {
        console.log(`Text message sent to ${to.replace(/\d{5,}/, '*****')}`);
        resolve(result);
      })
      .catch((error) => {
        console.error('Error sending text message:', error);
        reject(error);
      });
  });
};

/**
 * Send a message with buttons to a WhatsApp number
 * @param {object} client - The Venom client instance
 * @param {string} to - The recipient's phone number with country code
 * @param {string} title - The title/header of the message
 * @param {Array} buttonsArray - Array of button objects [{id: 'btn1', text: 'Button 1'}]
 * @returns {Promise} - Promise object representing the result of the operation
 */
const sendButtons = (client, to, title, buttonsArray) => {
  return new Promise((resolve, reject) => {
    client
      .sendButtons(to, title, buttonsArray, 'Select an option')
      .then((result) => {
        console.log(`Button message sent to ${to.replace(/\d{5,}/, '*****')}`);
        resolve(result);
      })
      .catch((error) => {
        console.error('Error sending buttons:', error);
        reject(error);
      });
  });
};

/**
 * Send a list menu to a WhatsApp number
 * @param {object} client - The Venom client instance
 * @param {string} to - The recipient's phone number with country code
 * @param {string} title - The title/header of the message
 * @param {Array} sectionsArray - Array of section objects for the list menu
 * @returns {Promise} - Promise object representing the result of the operation
 */
const sendListMenu = (client, to, title, sectionsArray) => {
  return new Promise((resolve, reject) => {
    client
      .sendListMenu(to, title, 'Menu', 'Select an option', sectionsArray)
      .then((result) => {
        console.log(`List menu sent to ${to.replace(/\d{5,}/, '*****')}`);
        resolve(result);
      })
      .catch((error) => {
        console.error('Error sending list menu:', error);
        reject(error);
      });
  });
};

module.exports = {
  sendTextMessage,
  sendButtons,
  sendListMenu
};
