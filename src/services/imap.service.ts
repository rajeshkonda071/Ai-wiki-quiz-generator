import Imap from 'imap';
import { simpleParser } from 'mailparser';
import logger from '../utils/logger';
import { EmailDocument } from '../utils/types';
import ElasticsearchService from './elasticsearch.service';
import GeminiService from './gemini.service';

interface ImapConnection {
  imap: Imap;
  account: string;
  isIdling: boolean;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
  idleTimeout?: NodeJS.Timeout;
}

export default class ImapSyncService {
  private connections: Map<string, ImapConnection> = new Map();
  private elasticsearchService: ElasticsearchService;
  private geminiService: GeminiService;
  private readonly IDLE_TIMEOUT_MS = 29 * 60 * 1000; // 29 minutes
  private readonly RECONNECT_DELAY_MS = 5000;

  constructor(elasticsearchService: ElasticsearchService, geminiService: GeminiService) {
    this.elasticsearchService = elasticsearchService;
    this.geminiService = geminiService;
  }

  async initializeSync(email: string, password: string): Promise<void> {
    try {
      const imapConfig = {
        user: email,
        password: password,
        host: 'imap.gmail.com',
        port: 993,
        tls: true,
      };

      const imap = new Imap(imapConfig);

      const connection: ImapConnection = {
        imap,
        account: email,
        isIdling: false,
        reconnectAttempts: 0,
        maxReconnectAttempts: 5,
      };

      this.setupEventHandlers(connection);
      this.connections.set(email, connection);

      await new Promise<void>((resolve, reject) => {
        imap.openBox('INBOX', false, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      logger.info(`Connected to IMAP for ${email}`);

      // Perform initial sync
      await this.performInitialSync(connection);

      // Start IDLE listener
      await this.startIdle(connection);
    } catch (error) {
      logger.error(`Failed to initialize sync for ${email}:`, error);
      throw error;
    }
  }

  private setupEventHandlers(connection: ImapConnection): void {
    const { imap, account } = connection;

    imap.on('mail', async () => {
      logger.info(`New mail event for ${account}`);
      try {
        await this.fetchNewEmails(connection);
      } catch (error) {
        logger.error(`Error fetching new emails for ${account}:`, error);
      }
    });

    imap.on('expunge', (seqno: number) => {
      logger.debug(`Email deleted at sequence ${seqno} for ${account}`);
    });

    imap.on('error', (error: Error) => {
      logger.error(`IMAP error for ${account}:`, error);
      this.handleConnectionError(connection);
    });

    imap.on('end', () => {
      logger.info(`IMAP connection ended for ${account}`);
      connection.isIdling = false;
      this.scheduleReconnect(connection);
    });

    imap.on('close', () => {
      logger.info(`IMAP connection closed for ${account}`);
      connection.isIdling = false;
    });
  }

  private async performInitialSync(connection: ImapConnection): Promise<void> {
    try {
      const { imap, account } = connection;

      await new Promise<void>((resolve, reject) => {
        // Search for emails from the last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        imap.search(['SINCE', thirtyDaysAgo], (err, results) => {
          if (err) {
            reject(err);
            return;
          }

          if (!results || results.length === 0) {
            logger.info(`No emails found for ${account} in the last 30 days`);
            resolve();
            return;
          }

          // Fetch first 50 emails initially
          const idsToFetch = results.slice(-50);
          this.fetchEmails(connection, idsToFetch, resolve, reject);
        });
      });

      logger.info(`Initial sync completed for ${account}`);
    } catch (error) {
      logger.error(`Error during initial sync for ${connection.account}:`, error);
    }
  }

  private async fetchNewEmails(connection: ImapConnection): Promise<void> {
    const { imap } = connection;

    return new Promise<void>((resolve, reject) => {
      imap.search(['ALL'], (err, results) => {
        if (err) {
          reject(err);
          return;
        }

        if (!results || results.length === 0) {
          resolve();
          return;
        }

        // Get only the latest email
        const latestId = results[results.length - 1];
        this.fetchEmails(connection, [latestId], resolve, reject);
      });
    });
  }

  private fetchEmails(
    connection: ImapConnection,
    ids: number[],
    onComplete: () => void,
    onError: (error: Error) => void
  ): void {
    const { imap, account } = connection;

    const f = imap.fetch(ids, { bodies: '' });

    f.on('message', async (msg) => {
      try {
        const parsed = await simpleParser(msg);

        const emailDoc: EmailDocument = {
          id: `${account}-${parsed.messageId || Date.now()}`,
          messageId: parsed.messageId || '',
          accountId: account,
          folder: 'INBOX',
          subject: parsed.subject || '(No Subject)',
          body: parsed.text || '',
          htmlBody: parsed.html || undefined,
          from: parsed.from?.text || '',
          to: parsed.to?.map((addr: any) => addr.address) || [],
          cc: parsed.cc?.map((addr: any) => addr.address) || [],
          date: parsed.date || new Date(),
          aiCategory: 'Uncategorized',
          indexedAt: new Date(),
        };

        // Index email in Elasticsearch
        await this.elasticsearchService.indexEmail(emailDoc);
        logger.info(`Indexed email: ${emailDoc.subject}`);

        // Categorize with AI
        const category = await this.geminiService.categorizeEmail(emailDoc.subject, emailDoc.body);
        emailDoc.aiCategory = category.category;
        emailDoc.updatedAt = new Date();

        // Update with category
        await this.elasticsearchService.updateEmail(emailDoc.id, { aiCategory: category.category });
        logger.info(`Categorized email as: ${category.category}`);
      } catch (error) {
        logger.error(`Error processing email:`, error);
      }
    });

    f.on('error', onError);
    f.on('end', onComplete);
  }

  private async startIdle(connection: ImapConnection): Promise<void> {
    const { imap, account } = connection;

    try {
      imap.idle((err) => {
        if (err) {
          logger.error(`IDLE failed for ${account}:`, err);
          this.handleConnectionError(connection);
        } else {
          connection.isIdling = true;
          logger.info(`IDLE started for ${account}`);
        }
      });

      // Set up watchdog to keep IDLE alive
      this.setupIdleWatchdog(connection);
    } catch (error) {
      logger.error(`Error starting IDLE for ${account}:`, error);
    }
  }

  private setupIdleWatchdog(connection: ImapConnection): void {
    if (connection.idleTimeout) {
      clearTimeout(connection.idleTimeout);
    }

    connection.idleTimeout = setTimeout(async () => {
      const { imap, account } = connection;

      try {
        logger.debug(`Renewing IDLE for ${account}`);
        imap.openBox('INBOX', false, (err) => {
          if (err) {
            logger.error(`Error reopening INBOX for ${account}:`, err);
            this.handleConnectionError(connection);
          } else {
            this.startIdle(connection);
          }
        });
      } catch (error) {
        logger.error(`Error renewing IDLE for ${account}:`, error);
      }
    }, this.IDLE_TIMEOUT_MS);
  }

  private handleConnectionError(connection: ImapConnection): void {
    connection.isIdling = false;

    if (connection.idleTimeout) {
      clearTimeout(connection.idleTimeout);
    }

    if (connection.reconnectAttempts < connection.maxReconnectAttempts) {
      this.scheduleReconnect(connection);
    } else {
      logger.error(`Max reconnection attempts reached for ${connection.account}`);
      this.connections.delete(connection.account);
    }
  }

  private scheduleReconnect(connection: ImapConnection): void {
    connection.reconnectAttempts++;
    const delay = this.RECONNECT_DELAY_MS * Math.pow(2, connection.reconnectAttempts - 1);

    logger.info(
      `Scheduling reconnect for ${connection.account} (attempt ${connection.reconnectAttempts}) in ${delay}ms`
    );

    setTimeout(() => {
      this.attemptReconnect(connection);
    }, delay);
  }

  private attemptReconnect(connection: ImapConnection): void {
    try {
      connection.imap.openBox('INBOX', false, (err) => {
        if (err) {
          logger.error(`Reconnection failed for ${connection.account}:`, err);
          this.handleConnectionError(connection);
        } else {
          logger.info(`Successfully reconnected to ${connection.account}`);
          connection.reconnectAttempts = 0;
          this.startIdle(connection);
        }
      });
    } catch (error) {
      logger.error(`Error attempting reconnect for ${connection.account}:`, error);
      this.handleConnectionError(connection);
    }
  }

  getConnections(): string[] {
    return Array.from(this.connections.keys());
  }

  async closeConnection(email: string): Promise<void> {
    const connection = this.connections.get(email);
    if (connection) {
      if (connection.idleTimeout) {
        clearTimeout(connection.idleTimeout);
      }
      connection.imap.closeBox(false, (err) => {
        if (err) logger.error(`Error closing box for ${email}:`, err);
      });
      connection.imap.end();
      this.connections.delete(email);
      logger.info(`Closed connection for ${email}`);
    }
  }

  async closeAllConnections(): Promise<void> {
    for (const email of this.connections.keys()) {
      await this.closeConnection(email);
    }
  }
}
