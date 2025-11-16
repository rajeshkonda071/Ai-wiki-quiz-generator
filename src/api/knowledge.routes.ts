import { Router, Request, Response } from 'express';
import logger from '../utils/logger';
import VectorService from '../services/vector.service';

export default function knowledgeRoutes(vectorService: VectorService): Router {
  const router = Router();

  // POST /api/knowledge/add - Add product knowledge to vector DB
  router.post('/add', async (req: Request, res: Response) => {
    try {
      const { id, content, metadata } = req.body;

      if (!id || !content) {
        res.status(400).json({
          success: false,
          error: 'ID and content are required',
        });
        return;
      }

      await vectorService.storeProductData(id, content, metadata);

      res.json({
        success: true,
        message: 'Product knowledge stored successfully',
        data: { id },
      });
    } catch (error) {
      logger.error('Error storing product knowledge:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to store product knowledge',
        details: (error as Error).message,
      });
    }
  });

  // POST /api/knowledge/retrieve - Retrieve relevant knowledge
  router.post('/retrieve', async (req: Request, res: Response) => {
    try {
      const { query, limit } = req.body;

      if (!query) {
        res.status(400).json({
          success: false,
          error: 'Query is required',
        });
        return;
      }

      const results = await vectorService.retrieveRelevantContext(query, limit || 3);

      res.json({
        success: true,
        data: results,
        count: results.length,
      });
    } catch (error) {
      logger.error('Error retrieving knowledge:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve knowledge',
        details: (error as Error).message,
      });
    }
  });

  return router;
}
