export interface EmailDocument {
  id: string;
  messageId: string;
  accountId: string;
  folder: string;
  subject: string;
  body: string;
  htmlBody?: string;
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  date: Date;
  aiCategory: 'Interested' | 'Meeting Booked' | 'Not Interested' | 'Spam' | 'Out of Office' | 'Uncategorized';
  attachments?: string[];
  indexedAt: Date;
  updatedAt?: Date;
}

export interface Account {
  email: string;
  status: 'active' | 'inactive';
  lastSyncTime?: Date;
  connectionStatus: 'connected' | 'disconnected' | 'error';
}

export interface SearchParams {
  query?: string;
  accountId?: string;
  folder?: string;
  category?: string;
  limit?: number;
  offset?: number;
  startDate?: Date;
  endDate?: Date;
}

export interface SuggestedReplyRequest {
  emailId: string;
  productContext?: string;
}

export interface CategoryResult {
  category: 'Interested' | 'Meeting Booked' | 'Not Interested' | 'Spam' | 'Out of Office';
  confidence?: number;
}
