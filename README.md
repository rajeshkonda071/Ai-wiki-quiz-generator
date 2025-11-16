# ReachInbox - Real-Time AI Email Onebox

A modern, scalable email management system built with IMAP IDLE, Elasticsearch, and Gemini AI. This system synchronizes emails in real-time, intelligently categorizes them using AI, and provides RAG-powered suggested replies.

> **👋 New Here?** Start with [START_HERE.md](START_HERE.md) for a 5-minute quick start!

## 🎯 Key Features

- **Real-Time Email Sync**: Uses IMAP IDLE (not polling) for instant email detection
- **AI-Powered Categorization**: Automatically categorizes emails using Google's Gemini API
- **Full-Text Search**: Elasticsearch integration for fast, advanced email searching
- **RAG Pipeline**: Retrieval-Augmented Generation for context-aware suggested replies
- **Webhook Integration**: Automatic Slack and generic webhook triggers for "Interested" emails
- **Vector Database**: Qdrant for semantic search and knowledge management
- **Professional UI**: React-based frontend with real-time filtering and search

## 📋 Prerequisites

- Docker and Docker Compose
- Node.js 18+ and npm
- Google Gemini API Key
- (Optional) Gmail account(s) with App Passwords enabled
- (Optional) Slack Workspace for webhook integration

## 🚀 Quick Start

### 1. Clone and Setup

```bash
git clone <repository-url>
cd reachinbox-onebox
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
IMAP_EMAIL_1=your-email@gmail.com
IMAP_PASSWORD_1=your-app-password
GEMINI_API_KEY=your-gemini-api-key
ELASTICSEARCH_HOST=http://localhost:9200
QDRANT_URL=http://localhost:6333
```

### 3. Start Services

```bash
# Start Elasticsearch and Qdrant
docker-compose up -d

# In a new terminal, start the backend
npm run dev
```

The API will be available at `http://localhost:3000`.

### 4. Start Frontend (Optional)

```bash
cd frontend
npm install
npm start
```

## 📁 Project Structure

```
reachinbox-onebox/
├── src/
│   ├── services/
│   │   ├── imap.service.ts          # Real-time IMAP IDLE sync
│   │   ├── elasticsearch.service.ts # Search and indexing
│   │   ├── gemini.service.ts        # AI categorization
│   │   ├── vector.service.ts        # RAG with Qdrant
│   │   └── webhook.service.ts       # Slack & webhook triggers
│   ├── api/
│   │   ├── accounts.routes.ts       # Account management
│   │   ├── emails.routes.ts         # Email operations
│   │   └── knowledge.routes.ts      # Knowledge base management
│   ├── utils/
│   │   ├── logger.ts                # Structured logging
│   │   └── types.ts                 # TypeScript interfaces
│   └── index.ts                     # Express app
├── frontend/
│   ├── App.tsx                      # React main component
│   ├── App.css                      # Styling
│   └── public/
├── docker-compose.yml               # Service definitions
├── tsconfig.json                    # TypeScript config
├── package.json                     # Dependencies
└── README.md
```

## 🔧 API Endpoints

### Accounts
- `GET /api/accounts` - List connected accounts
- `POST /api/accounts/connect` - Connect new email account
- `DELETE /api/accounts/:email` - Disconnect account

### Emails
- `GET /api/emails` - List all emails with pagination
- `GET /api/emails/search?q=...&account=...&folder=...` - Search emails
- `GET /api/emails/:id` - Get single email details
- `POST /api/emails/:id/suggest-reply` - Generate AI-powered reply
- `POST /api/emails/:id/trigger-webhook` - Send webhook for interested emails

### Knowledge Base
- `POST /api/knowledge/add` - Store product knowledge
- `POST /api/knowledge/retrieve` - Retrieve relevant context

## 🏗️ Architecture

### Phase 1: IMAP Real-Time Sync
- Maintains persistent IMAP connection with IDLE support
- Fetches email metadata without full body initially
- Implements connection watchdog (29-minute refresh)
- Graceful reconnection with exponential backoff

### Phase 2: Elasticsearch Indexing
- Full-text search on subject and body
- Keyword filtering on accountId, folder, category
- Aggregations for analytics

### Phase 3: AI Categorization
- Gemini API with JSON schema enforcement
- 5-category classification: Interested, Meeting Booked, Not Interested, Spam, Out of Office
- Real-time categorization on email arrival

### Phase 4: Webhook Integration
- Automatic Slack notifications for "Interested" emails
- Generic webhook support for external automation
- Non-blocking operation (failures don't affect email processing)

### Phase 5: RAG Pipeline
- Vector embeddings via Gemini API
- Semantic search in Qdrant
- Context injection into LLM prompts

## 🔐 Security Notes

- Passwords stored in environment variables only
- Never commit `.env` file
- Use Gmail App Passwords (not main password)
- Implement rate limiting in production

## 📊 Sample Data

To test the system, add product knowledge:

```bash
curl -X POST http://localhost:3000/api/knowledge/add \
  -H "Content-Type: application/json" \
  -d '{
    "id": "product_pricing",
    "content": "Our premium plan costs $99/month with unlimited emails and support",
    "metadata": {"type": "pricing"}
  }'
```

## 🐛 Debugging

Enable verbose logging:

```bash
LOG_LEVEL=debug npm run dev
```

Check service health:

```bash
curl http://localhost:3000/health
```

## 📈 Performance Considerations

- IMAP IDLE connection timeout: 29 minutes (Gmail standard)
- Elasticsearch bulk indexing for batch operations
- Vector search limited to top-K results
- Connection pooling for Elasticsearch

## 🚀 Deployment

### Production Checklist
- [ ] Validate all environment variables
- [ ] Enable Elasticsearch authentication
- [ ] Set up proper logging (e.g., ELK stack)
- [ ] Implement rate limiting
- [ ] Use HTTPS for all external communication
- [ ] Set up monitoring and alerting
- [ ] Regular backups of Elasticsearch data

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! Please ensure:
- Code follows TypeScript strict mode
- All services have proper error handling
- Logging is comprehensive
- Tests pass before submitting PR

## 📞 Support

For issues or questions, check the logs or open an issue in the repository.
