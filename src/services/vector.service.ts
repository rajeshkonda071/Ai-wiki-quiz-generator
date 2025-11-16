import { QdrantClient } from '@qdrant/js-client';
import logger from '../utils/logger';
import GeminiService from './gemini.service';

export default class VectorService {
  private client: QdrantClient;
  private geminiService: GeminiService;
  private readonly collectionName = 'product_knowledge';
  private readonly vectorSize = 768; // Gemini embedding size

  constructor(qdrantUrl: string, geminiService: GeminiService) {
    this.client = new QdrantClient({ url: qdrantUrl });
    this.geminiService = geminiService;
  }

  async initialize(): Promise<void> {
    try {
      // Check if collection exists
      const collections = await this.client.getCollections();
      const exists = collections.collections?.some((c: any) => c.name === this.collectionName);

      if (!exists) {
        await this.client.createCollection(this.collectionName, {
          vectors: {
            size: this.vectorSize,
            distance: 'Cosine',
          },
        });
        logger.info(`Created Qdrant collection: ${this.collectionName}`);
      }
    } catch (error) {
      logger.error('Error initializing Vector database:', error);
      throw error;
    }
  }

  async storeProductData(id: string, content: string, metadata?: Record<string, any>): Promise<void> {
    try {
      const vector = await this.geminiService.generateEmbedding(content);

      await this.client.upsert(this.collectionName, {
        points: [
          {
            id: this.hashId(id),
            vector: vector,
            payload: {
              text: content,
              metadata: metadata || {},
            },
          },
        ],
      });

      logger.debug(`Stored product data: ${id}`);
    } catch (error) {
      logger.error(`Error storing product data ${id}:`, error);
      throw error;
    }
  }

  async retrieveRelevantContext(
    emailContent: string,
    limit: number = 3
  ): Promise<{ text: string; similarity: number }[]> {
    try {
      const queryVector = await this.geminiService.generateEmbedding(emailContent);

      const results = await this.client.search(this.collectionName, {
        vector: queryVector,
        limit: limit,
        with_payload: true,
      });

      return results.map((result: any) => ({
        text: (result.payload as any)?.text || '',
        similarity: result.score || 0,
      }));
    } catch (error) {
      logger.error('Error retrieving context from vector database:', error);
      return [];
    }
  }

  private hashId(id: string): number {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      const char = id.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash) % 1000000; // Keep it under a reasonable number
  }
}
