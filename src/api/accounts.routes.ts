import { Router, Request, Response } from 'express';
import logger from '../utils/logger';
import { Account } from '../utils/types';
import ImapSyncService from '../services/imap.service';

export default function accountRoutes(imapService: ImapSyncService): Router {
  const router = Router();

  // GET /api/accounts - List all configured accounts
  router.get('/', (_req: Request, res: Response) => {
    try {
      const connectedAccounts = imapService.getConnections();

      const accounts: Account[] = connectedAccounts.map((email) => ({
        email,
        status: 'active',
        connectionStatus: 'connected',
      }));

      res.json({
        success: true,
        data: accounts,
        total: accounts.length,
      });
    } catch (error) {
      logger.error('Error fetching accounts:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch accounts',
      });
    }
  });

  // POST /api/accounts/connect - Add new account
  router.post('/connect', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({
          success: false,
          error: 'Email and password are required',
        });
        return;
      }

      await imapService.initializeSync(email, password);

      res.json({
        success: true,
        message: `Successfully connected to ${email}`,
        data: { email, status: 'active' },
      });
    } catch (error) {
      logger.error('Error connecting account:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to connect account',
        details: (error as Error).message,
      });
    }
  });

  // DELETE /api/accounts/:email - Disconnect account
  router.delete('/:email', async (req: Request, res: Response) => {
    try {
      const { email } = req.params;

      await imapService.closeConnection(email);

      res.json({
        success: true,
        message: `Successfully disconnected from ${email}`,
      });
    } catch (error) {
      logger.error('Error disconnecting account:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to disconnect account',
      });
    }
  });

  return router;
}
