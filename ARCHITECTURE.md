# ARCHITECTURE.md

## System Architecture

### Overview

The ReachInbox Email Onebox follows a modular, microservices-inspired architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React)                         │
│            Email List | Search | Categories | Reply             │
└────────────────────────────┬────────────────────────────────────┘
                             │
                    HTTP/REST API Layer
                             │
┌─────────────────────────────┴────────────────────────────────────┐
│                   Express.js API Server (3000)                   │
├───────────────────────────────────────────────────────────────────┤
│                          Service Layer                           │
│  ┌──────────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │  IMAP Sync       │  │ Elasticsearch│  │  Gemini AI      │   │
│  │  (Real-time)     │  │  (Search)    │  │  (Categorize)   │   │
│  └──────┬───────────┘  └──────┬───────┘  └────────┬────────┘   │
│         │                     │                    │            │
│         │    ┌─────────────┐  │   ┌────────────┐  │            │
│         │    │   Vector    │  │   │  Webhook   │  │            │
│         │    │   Service   │  │   │  Service   │  │            │
│         │    └──────┬──────┘  │   └────────────┘  │            │
│         │           │         │                   │            │
└─────────┼───────────┼─────────┼───────────────────┘            │
          │           │         │                                 │
          ▼           ▼         ▼                                 │
┌────────────────────────────────────────────────────────────────┐
│              Infrastructure & Data Layer                       │
├────────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   IMAP   │  │Elasticsearch │  │   Qdrant    │             │
│  │  Server  │  │   (Search)   │  │  (Vectors)  │             │
│  │ (Gmail)  │  │ (Port 9200)  │  │ (Port 6333) │             │
│  └──────────┘  └──────────────┘  └──────────────┘             │
└────────────────────────────────────────────────────────────────┘
```

## Core Services

### 1. IMAP Sync Service (`imap.service.ts`)

**Responsibility**: Real-time email synchronization without polling

**Key Features**:
- IMAP IDLE protocol implementation
- Persistent connection management
- Watchdog timer (29-minute refresh)
- Exponential backoff reconnection
- Initial sync (30-day history)

**Data Flow**:
1. Connect to IMAP server (Gmail)
2. Fetch initial batch of emails (SINCE 30 days ago)
3. Transition to IDLE mode
4. Listen for `mail` events in real-time
5. On new email: fetch metadata, pass to Elasticsearch
6. Send to Gemini for categorization
7. Update Elasticsearch with category

**Error Handling**:
- Connection errors trigger graceful reconnection
- Max 5 reconnection attempts with exponential backoff
- IDLE timeout watchdog keeps connection alive

### 2. Elasticsearch Service (`elasticsearch.service.ts`)

**Responsibility**: Full-text search and email indexing

**Index Mapping**:
```
emails/
├── text fields: subject, body, htmlBody (analyzed for search)
├── keyword fields: accountId, folder, from, aiCategory (exact match)
├── date fields: date, indexedAt, updatedAt
└── array fields: to, cc, bcc, attachments
```

**Query Types**:
- Full-text search: Multi-match on subject + body
- Filtering: Term queries on keywords
- Sorting: By date (descending)
- Aggregations: Category counts, folder stats

**Performance**:
- Single shard, no replicas (single-node setup)
- Bulk indexing for batch operations
- Query timeout: 30 seconds

### 3. Gemini Service (`gemini.service.ts`)

**Responsibility**: AI-powered email categorization and reply generation

**Categorization**:
- 5-category classification with JSON schema
- System instruction-based prompt engineering
- Confidence scoring

**Embedding Generation**:
- Converts text to 768-dimensional vectors
- Used for semantic search in Qdrant

**Reply Generation**:
- RAG-powered suggested replies
- Context from vector database
- System instruction for professional tone

### 4. Vector Service (`vector.service.ts`)

**Responsibility**: Semantic search and RAG pipeline

**Qdrant Collection**:
- Collection: `product_knowledge`
- Vector size: 768 (Gemini embedding)
- Distance metric: Cosine similarity
- Payloads: Text content + metadata

**RAG Flow**:
1. Retrieve email content
2. Generate query embedding (Gemini)
3. Search Qdrant (top-K=3)
4. Inject context into LLM prompt
5. Generate contextual reply

### 5. Webhook Service (`webhook.service.ts`)

**Responsibility**: External integrations for lead notifications

**Slack Integration**:
- Sends rich message blocks
- Triggers on "Interested" category
- Non-blocking (errors don't affect processing)

**Generic Webhook**:
- Sends standardized JSON payload
- Supports any HTTP endpoint
- Useful for automation platforms (Zapier, etc.)

## API Layer

### Routes Structure

```
/api/
├── /accounts
│   ├── GET    /        - List connected accounts
│   ├── POST   /connect - Connect new account
│   └── DELETE /:email  - Disconnect account
├── /emails
│   ├── GET    /              - List all emails (paginated)
│   ├── GET    /search        - Search emails (full-text + filter)
│   ├── GET    /:id           - Get email details
│   ├── POST   /:id/suggest-reply    - Generate AI reply
│   └── POST   /:id/trigger-webhook  - Send webhooks
└── /knowledge
    ├── POST   /add       - Store product knowledge
    └── POST   /retrieve  - Retrieve relevant context
```

## Data Models

### EmailDocument
```typescript
{
  id: string;                    // Unique identifier
  messageId: string;             // IMAP Message-ID
  accountId: string;             // Email address
  folder: string;                // INBOX, Sent, etc.
  subject: string;               // Email subject
  body: string;                  // Plain text body
  from: string;                  // Sender email
  to: string[];                  // Recipients
  date: Date;                    // Email date
  aiCategory: string;            // 5-category classification
  attachments?: string[];        // File names
  indexedAt: Date;               // When added to ES
}
```

### SearchParams
```typescript
{
  query?: string;      // Full-text search
  accountId?: string;  // Filter by account
  folder?: string;     // Filter by folder
  category?: string;   // Filter by AI category
  limit?: number;      // Results per page (max 100)
  offset?: number;     // Pagination offset
}
```

## Data Flow Examples

### Real-Time Email Arrival
```
1. Email arrives at Gmail
   ↓
2. IMAP IDLE sends 'mail' event
   ↓
3. ImapSyncService fetches email metadata
   ↓
4. ElasticsearchService.indexEmail()
   ↓
5. GeminiService.categorizeEmail()
   ↓
6. Update ES with category
   ↓
7. If "Interested" → WebhookService.sendSlackNotification()
```

### Search Operation
```
1. Frontend sends GET /api/emails/search?q=meeting&category=Interested
   ↓
2. ElasticsearchService.searchEmails(params)
   ↓
3. Build bool query:
   - must: [multi_match on subject, body]
   - filter: [term on category, accountId]
   ↓
4. Execute search, return sorted results
   ↓
5. Response includes pagination metadata
```

### Suggested Reply Generation
```
1. User clicks "Generate Reply" on email
   ↓
2. Frontend POST /api/emails/:id/suggest-reply
   ↓
3. Get email from Elasticsearch
   ↓
4. VectorService.retrieveRelevantContext()
   ├─ Generate embedding of email content
   ├─ Search Qdrant for similar product knowledge
   └─ Return top 3 results
   ↓
5. GeminiService.generateSuggestedReply()
   ├─ Combine email + context in prompt
   └─ Generate contextual response
   ↓
6. Return suggested reply to frontend
```

## Scaling Considerations

### Horizontal Scaling

**Stateless API Tier**:
- Deploy multiple Express instances behind load balancer
- Shared Elasticsearch and Qdrant backends

**IMAP Connections**:
- Each account needs dedicated connection
- Can be distributed across multiple servers

### Vertical Scaling

**Elasticsearch**:
- Increase shard count
- Increase replica count for HA
- Adjust JVM heap size

**Qdrant**:
- Larger vector collections
- Configure disk optimizations

## Security Architecture

### Authentication
- Currently: No auth (add in production)
- Recommended: JWT tokens
- IMAP credentials: Environment variables only

### Data Protection
- HTTPS only (production)
- Rate limiting on API endpoints
- Input validation on all endpoints

### Audit Logging
- All API requests logged
- IMAP operations logged
- Error logging with context

## Monitoring & Observability

### Logging
- Pino structured JSON logging
- Log levels: debug, info, warn, error
- Production: ELK stack integration

### Metrics
- IMAP connection status
- Elasticsearch cluster health
- API request latency
- Categorization accuracy

### Health Checks
```
GET /health
├─ Elasticsearch connection
├─ Qdrant connection
├─ IMAP connection status
└─ Overall system status
```
