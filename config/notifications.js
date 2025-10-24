const axios = require('axios');

/**
 * Sends a notification message to a configured Slack channel.
 */
async function sendSlackNotification(message) {
  if (!process.env.SLACK_WEBHOOK_URL) {
    console.log('Slack Webhook URL not configured, skipping notification.');
    return;
  }

  try {
    const payload = {
      text: message,
    };
    await axios.post(process.env.SLACK_WEBHOOK_URL, payload);
    console.log('Slack notification sent successfully.');
  } catch (error) {
    console.error('Error sending Slack notification:', error.message);
  }
}

module.exports = {
  sendSlackNotification,
};