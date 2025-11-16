import { Client } from '@elastic/elasticsearch';
import logger from '../utils/logger';
import { EmailDocument, SearchParams } from '../utils/types';

export default class ElasticsearchService {
  private client: Client;
  private readonly indexName = 'emails';

  constructor(elasticsearchUrl: string) {
    this.client = new Client({
      node: elasticsearchUrl,
      requestTimeout: 30000,
    });
  }

  async initialize(): Promise<void> {
    try {
      // Check connection
      const health = await this.client.cluster.health();
      logger.info('Elasticsearch connected:', health);

      // Create index if not exists
      const indexExists = await this.client.indices.exists({ index: this.indexName });

      if (!indexExists) {
        await this.client.indices.create({
          index: this.indexName,
          settings: {
            number_of_shards: 1,
            number_of_replicas: 0,
          },
          mappings: {
            properties: {
              id: { type: 'keyword' },
              messageId: { type: 'keyword' },
              accountId: { type: 'keyword' },
              folder: { type: 'keyword' },
              subject: {
                type: 'text',
                analyzer: 'standard',
                fields: { keyword: { type: 'keyword' } },
              },
              body: {
                type: 'text',
                analyzer: 'standard',
              },
              htmlBody: { type: 'text' },
              from: { type: 'keyword' },
              to: { type: 'keyword' },
              cc: { type: 'keyword' },
              bcc: { type: 'keyword' },
              date: { type: 'date' },
              aiCategory: { type: 'keyword' },
              attachments: { type: 'keyword' },
              indexedAt: { type: 'date' },
              updatedAt: { type: 'date' },
            },
          },
        });

        logger.info(`Created index: ${this.indexName}`);
      }
    } catch (error) {
      logger.error('Error initializing Elasticsearch:', error);
      throw error;
    }
  }

  async indexEmail(email: EmailDocument): Promise<void> {
    try {
      await this.client.index({
        index: this.indexName,
        id: email.id,
        document: email,
      });
      logger.debug(`Indexed email: ${email.id}`);
    } catch (error) {
      logger.error(`Error indexing email ${email.id}:`, error);
      throw error;
    }
  }

  async updateEmail(emailId: string, updates: Partial<EmailDocument>): Promise<void> {
    try {
      await this.client.update({
        index: this.indexName,
        id: emailId,
        doc: updates,
      });
      logger.debug(`Updated email: ${emailId}`);
    } catch (error) {
      logger.error(`Error updating email ${emailId}:`, error);
      throw error;
    }
  }

  async searchEmails(params: SearchParams): Promise<{ emails: EmailDocument[]; total: number }> {
    try {
      const must = [];
      const filter = [];

      if (params.query) {
        must.push({
          multi_match: {
            query: params.query,
            fields: ['subject^2', 'body'],
            fuzziness: 'AUTO',
          },
        });
      }

      if (params.accountId) {
        filter.push({ term: { accountId: params.accountId } });
      }

      if (params.folder) {
        filter.push({ term: { folder: params.folder } });
      }

      if (params.category) {
        filter.push({ term: { aiCategory: params.category } });
      }

      if (params.startDate || params.endDate) {
        const dateRange: any = {};
        if (params.startDate) dateRange.gte = params.startDate;
        if (params.endDate) dateRange.lte = params.endDate;
        filter.push({ range: { date: dateRange } });
      }

      const query: any = {
        bool: {},
      };

      if (must.length > 0) query.bool.must = must;
      if (filter.length > 0) query.bool.filter = filter;

      const result = await this.client.search({
        index: this.indexName,
        query: must.length === 0 && filter.length === 0 ? { match_all: {} } : query,
        sort: [{ date: { order: 'desc' } }],
        size: params.limit || 20,
        from: params.offset || 0,
      });

      const emails: EmailDocument[] = result.hits.hits.map((hit: any) => ({
        ...hit._source,
        id: hit._id,
      }));

      return {
        emails,
        total: typeof result.hits.total === 'number' ? result.hits.total : result.hits.total?.value || 0,
      };
    } catch (error) {
      logger.error('Error searching emails:', error);
      throw error;
    }
  }

  async getEmail(emailId: string): Promise<EmailDocument | null> {
    try {
      const result = await this.client.get({
        index: this.indexName,
        id: emailId,
      });

      return {
        ...result._source as EmailDocument,
        id: result._id,
      };
    } catch (error) {
      if ((error as any).statusCode === 404) {
        return null;
      }
      logger.error(`Error getting email ${emailId}:`, error);
      throw error;
    }
  }

  async deleteEmail(emailId: string): Promise<void> {
    try {
      await this.client.delete({
        index: this.indexName,
        id: emailId,
      });
      logger.debug(`Deleted email: ${emailId}`);
    } catch (error) {
      logger.error(`Error deleting email ${emailId}:`, error);
      throw error;
    }
  }

  async close(): Promise<void> {
    await this.client.close();
    logger.info('Elasticsearch client closed');
  }
}
