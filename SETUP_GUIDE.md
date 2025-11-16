# SETUP_GUIDE.md

## Detailed Setup Instructions

### Prerequisites Installation

#### 1. Install Docker
- **Windows**: https://docs.docker.com/desktop/install/windows-install/
- **Mac**: https://docs.docker.com/desktop/install/mac-install/
- **Linux**: https://docs.docker.com/engine/install/

#### 2. Install Node.js
Download from https://nodejs.org (LTS version recommended)

#### 3. Verify Installations

```bash
node --version  # Should be 18+
npm --version
docker --version
```

### Gmail App Password Setup

1. Go to https://myaccount.google.com/
2. Click "Security" in left sidebar
3. Enable 2-Step Verification if not already enabled
4. Under "App Passwords", select "Mail" and "Windows Computer"
5. Generate password (16 characters)
6. Copy and paste into `.env` as `IMAP_PASSWORD_1`

### Gemini API Key Setup

1. Visit https://ai.google.dev/
2. Click "Get API Key" button
3. Create new API key for Node.js
4. Copy key to `.env` as `GEMINI_API_KEY`

### Slack Webhook Setup (Optional)

1. Create Slack app: https://api.slack.com/apps
2. Enable "Incoming Webhooks"
3. Create new webhook
4. Copy webhook URL to `.env` as `SLACK_WEBHOOK_URL`

### Complete Setup Steps

```bash
# 1. Clone repository
git clone <your-repo-url>
cd reachinbox-onebox

# 2. Copy environment file
cp .env.example .env

# 3. Edit .env with your credentials
# (Use your editor: nano .env, or open in VS Code)

# 4. Start Docker services
docker-compose up -d

# 5. Wait for services to be healthy
docker-compose ps  # Check status

# 6. Install dependencies
npm install

# 7. Build TypeScript
npm run build

# 8. Start the server
npm start

# 9. In another terminal, start frontend (optional)
cd frontend
npm install
npm start
```

### Verify Setup

```bash
# Check API health
curl http://localhost:3000/health

# Check Elasticsearch
curl http://localhost:9200

# Check Qdrant
curl http://localhost:6333/health
```

### Troubleshooting

**Elasticsearch fails to start:**
- Ensure Docker has at least 2GB RAM allocated
- Check: `docker logs es-onebox`

**IMAP connection fails:**
- Verify email and app password in `.env`
- For Gmail, enable "Less secure app access"
- Check firewall blocking port 993

**Vector DB issues:**
- Ensure Qdrant is running: `docker ps | grep qdrant`
- Check logs: `docker logs qdrant-onebox`

**Port conflicts:**
- Change PORT in `.env` if port 3000 is in use
- Change `docker-compose.yml` port mappings if needed

## Production Deployment

### Using PM2

```bash
npm install -g pm2
npm run build
pm2 start dist/index.js --name reachinbox
pm2 save
pm2 startup
```

### Using Docker

```bash
docker build -t reachinbox:latest .
docker run -p 3000:3000 --env-file .env.production reachinbox:latest
```

### Environment Variables for Production

```env
NODE_ENV=production
LOG_LEVEL=info
ELASTICSEARCH_HOST=https://your-es-cluster:9200
ELASTICSEARCH_USERNAME=elastic
ELASTICSEARCH_PASSWORD=your-password
```

## Performance Tuning

### Elasticsearch
- Increase JVM heap: `ES_JAVA_OPTS=-Xms2g -Xmx2g`
- Enable disk space thresholds
- Configure retention policies

### IMAP
- Adjust `RECONNECT_DELAY_MS` for network conditions
- Monitor connection stability with logs

### API Rate Limiting

Add to production deployment:

```bash
npm install express-rate-limit
```

Then implement in `src/index.ts` before routes.
