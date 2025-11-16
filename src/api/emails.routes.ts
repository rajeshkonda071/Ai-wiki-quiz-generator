import { Router, Request, Response } from 'express';
import logger from '../utils/logger';
import { SearchParams } from '../utils/types';
import ElasticsearchService from '../services/elasticsearch.service';
import GeminiService from '../services/gemini.service';
import VectorService from '../services/vector.service';
import WebhookService from '../services/webhook.service';

export default function emailRoutes(
  elasticsearchService: ElasticsearchService,
  geminiService: GeminiService,
  vectorService: VectorService,
  webhookService: WebhookService
): Router {
  const router = Router();

  // GET /api/emails - List all emails with pagination
  router.get('/', async (req: Request, res: Response) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const offset = parseInt(req.query.offset as string) || 0;

      const result = await elasticsearchService.searchEmails({
        limit,
        offset,
      });

      res.json({
        success: true,
        data: result.emails,
        pagination: {
          limit,
          offset,
          total: result.total,
        },
      });
    } catch (error) {
      logger.error('Error fetching emails:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch emails',
      });
    }
  });

  // GET /api/emails/search - Search emails
  router.get('/search', async (req: Request, res: Response) => {
    try {
      const searchParams: SearchParams = {
        query: req.query.q as string,
        accountId: req.query.account as string,
        folder: req.query.folder as string,
        category: req.query.category as string,
        limit: Math.min(parseInt(req.query.limit as string) || 20, 100),
        offset: parseInt(req.query.offset as string) || 0,
      };

      const result = await elasticsearchService.searchEmails(searchParams);

      res.json({
        success: true,
        data: result.emails,
        pagination: {
          limit: searchParams.limit,
          offset: searchParams.offset,
          total: result.total,
        },
      });
    } catch (error) {
      logger.error('Error searching emails:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search emails',
      });
    }
  });

  // GET /api/emails/:id - Get single email
  router.get('/:id', async (req: Request, res: Response) => {
    try {
      const email = await elasticsearchService.getEmail(req.params.id);

      if (!email) {
        res.status(404).json({
          success: false,
          error: 'Email not found',
        });
        return;
      }

      res.json({
        success: true,
        data: email,
      });
    } catch (error) {
      logger.error('Error fetching email:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch email',
      });
    }
  });

  // POST /api/emails/:id/suggest-reply - Generate suggested reply using RAG
  router.post('/:id/suggest-reply', async (req: Request, res: Response) => {
    try {
      const emailId = req.params.id;
      const { productContext } = req.body;

      // Get the email
      const email = await elasticsearchService.getEmail(emailId);

      if (!email) {
        res.status(404).json({
          success: false,
          error: 'Email not found',
        });
        return;
      }

      // Retrieve relevant context from vector database
      const relevantContext = await vectorService.retrieveRelevantContext(
        email.subject + ' ' + email.body,
        3
      );

      const contextText = relevantContext.map((ctx) => ctx.text).join('\n\n');
      const finalContext = productContext ? `${productContext}\n\n${contextText}` : contextText;

      // Generate suggested reply
      const suggestedReply = await geminiService.generateSuggestedReply(
        email.subject,
        email.body,
        finalContext || 'No additional context available.'
      );

      res.json({
        success: true,
        data: {
          emailId,
          suggestedReply,
          contextUsed: relevantContext.length > 0,
          retrievedContextCount: relevantContext.length,
        },
      });
    } catch (error) {
      logger.error('Error generating suggested reply:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate suggested reply',
        details: (error as Error).message,
      });
    }
  });

  // POST /api/emails/:id/trigger-webhook - Manually trigger webhook for interested emails
  router.post('/:id/trigger-webhook', async (req: Request, res: Response) => {
    try {
      const emailId = req.params.id;
      const { slackWebhookUrl, genericWebhookUrl } = req.body;

      const email = await elasticsearchService.getEmail(emailId);

      if (!email) {
        res.status(404).json({
          success: false,
          error: 'Email not found',
        });
        return;
      }

      if (email.aiCategory !== 'Interested') {
        res.status(400).json({
          success: false,
          error: 'Webhook can only be triggered for "Interested" category emails',
        });
        return;
      }

      if (slackWebhookUrl) {
        await webhookService.sendSlackNotification(
          slackWebhookUrl,
          email.subject,
          email.from,
          email.aiCategory
        );
      }

      if (genericWebhookUrl) {
        await webhookService.triggerGenericWebhook(genericWebhookUrl, email);
      }

      res.json({
        success: true,
        message: 'Webhooks triggered successfully',
      });
    } catch (error) {
      logger.error('Error triggering webhook:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to trigger webhook',
        details: (error as Error).message,
      });
    }
  });

  return router;
}
