import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import logger from './utils/logger';

// Import services
import ElasticsearchService from './services/elasticsearch.service';
import ImapSyncService from './services/imap.service';
import GeminiService from './services/gemini.service';
import VectorService from './services/vector.service';
import WebhookService from './services/webhook.service';

// Import routes
import accountRoutes from './api/accounts.routes';
import emailRoutes from './api/emails.routes';
import knowledgeRoutes from './api/knowledge.routes';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Validate required environment variables
const requiredEnvVars = ['ELASTICSEARCH_HOST', 'GEMINI_API_KEY', 'QDRANT_URL'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    logger.error(`Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

// Initialize services
const elasticsearchService = new ElasticsearchService(process.env.ELASTICSEARCH_HOST!);
const geminiService = new GeminiService(process.env.GEMINI_API_KEY!);
const vectorService = new VectorService(process.env.QDRANT_URL!, geminiService);
const imapService = new ImapSyncService(elasticsearchService, geminiService);
const webhookService = new WebhookService();

// Initialize Express app
const app: Express = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    environment: NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/accounts', accountRoutes(imapService));
app.use('/api/emails', emailRoutes(elasticsearchService, geminiService, vectorService, webhookService));
app.use('/api/knowledge', knowledgeRoutes(vectorService));

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.path,
  });
});

// Error handler
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Start server
async function startServer(): Promise<void> {
  try {
    // Initialize Elasticsearch
    await elasticsearchService.initialize();
    logger.info('Elasticsearch service initialized');

    // Initialize Vector Service
    await vectorService.initialize();
    logger.info('Vector database service initialized');

    // Initialize IMAP connections (from environment variables)
    const email1 = process.env.IMAP_EMAIL_1;
    const password1 = process.env.IMAP_PASSWORD_1;

    if (email1 && password1) {
      try {
        await imapService.initializeSync(email1, password1);
        logger.info(`IMAP sync initialized for ${email1}`);
      } catch (error) {
        logger.warn(`Failed to initialize IMAP sync for ${email1}:`, error);
      }
    }

    const email2 = process.env.IMAP_EMAIL_2;
    const password2 = process.env.IMAP_PASSWORD_2;

    if (email2 && password2) {
      try {
        await imapService.initializeSync(email2, password2);
        logger.info(`IMAP sync initialized for ${email2}`);
      } catch (error) {
        logger.warn(`Failed to initialize IMAP sync for ${email2}:`, error);
      }
    }

    // Start Express server
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT} in ${NODE_ENV} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Shutting down gracefully...');
  await imapService.closeAllConnections();
  await elasticsearchService.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Shutting down gracefully...');
  await imapService.closeAllConnections();
  await elasticsearchService.close();
  process.exit(0);
});

// Start the server
startServer();

export default app;
