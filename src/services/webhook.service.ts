import logger from '../utils/logger';

export default class WebhookService {
  async sendSlackNotification(
    webhookUrl: string,
    emailSubject: string,
    emailFrom: string,
    emailCategory: string
  ): Promise<void> {
    try {
      const payload = {
        text: `🎯 New Interested Lead Detected`,
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🎯 New Interested Lead',
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*From:*\n${emailFrom}`,
              },
              {
                type: 'mrkdwn',
                text: `*Category:*\n${emailCategory}`,
              },
            ],
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*Subject:*\n${emailSubject}`,
            },
          },
          {
            type: 'divider',
          },
        ],
      };

      const response = await (globalThis as any).fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Slack webhook returned status ${response.status}`);
      }

      logger.info(`Slack notification sent for email from ${emailFrom}`);
    } catch (error) {
      logger.error('Error sending Slack notification:', error);
      // Don't throw - Slack failure shouldn't break email processing
    }
  }

  async triggerGenericWebhook(webhookUrl: string, emailData: Record<string, any>): Promise<void> {
    try {
      const payload = {
        event: 'InterestedLead',
        timestamp: new Date().toISOString(),
        email: emailData,
      };

      const response = await (globalThis as any).fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Webhook returned status ${response.status}`);
      }

      logger.info(`Webhook triggered for email: ${emailData.subject}`);
    } catch (error) {
      logger.error('Error triggering generic webhook:', error);
      // Don't throw - webhook failure shouldn't break email processing
    }
  }
}
