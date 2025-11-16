# EXAMPLES.md

## Usage Examples

### 1. Connect Email Accounts

```bash
# Connect first account
curl -X POST http://localhost:3000/api/accounts/connect \
  -H "Content-Type: application/json" \
  -d '{
    "email": "sales@company.com",
    "password": "xxxx xxxx xxxx xxxx"
  }'

# Connect second account
curl -X POST http://localhost:3000/api/accounts/connect \
  -H "Content-Type: application/json" \
  -d '{
    "email": "support@company.com",
    "password": "yyyy yyyy yyyy yyyy"
  }'
```

### 2. List Connected Accounts

```bash
curl http://localhost:3000/api/accounts
```

### 3. Add Product Knowledge to Vector Database

```bash
# Product pricing information
curl -X POST http://localhost:3000/api/knowledge/add \
  -H "Content-Type: application/json" \
  -d '{
    "id": "pricing_2024",
    "content": "Our SaaS platform offers three pricing tiers: Starter at $99/month for small teams, Professional at $299/month for growing companies, and Enterprise with custom pricing for large organizations. All plans include email support, API access, and monthly updates.",
    "metadata": {
      "type": "pricing",
      "category": "sales",
      "version": "2024-Q1"
    }
  }'

# Product features
curl -X POST http://localhost:3000/api/knowledge/add \
  -H "Content-Type: application/json" \
  -d '{
    "id": "features_core",
    "content": "ReachInbox provides real-time email sync via IMAP IDLE, AI-powered categorization, full-text search across all emails, and intelligent reply suggestions. The platform handles multiple email accounts with unified inbox management.",
    "metadata": {
      "type": "features",
      "category": "product"
    }
  }'

# Meeting link
curl -X POST http://localhost:3000/api/knowledge/add \
  -H "Content-Type: application/json" \
  -d '{
    "id": "demo_meeting_link",
    "content": "Schedule a demo meeting with our team at https://calendly.com/reachinbox/demo. We offer 30-minute personalized walkthroughs of the platform, covering your specific use case and integration possibilities.",
    "metadata": {
      "type": "meeting",
      "category": "sales"
    }
  }'
```

### 4. Search Emails

```bash
# Search for all interested leads
curl "http://localhost:3000/api/emails/search?category=Interested&limit=20"

# Search by keyword
curl "http://localhost:3000/api/emails/search?q=proposal&limit=10"

# Search for specific account
curl "http://localhost:3000/api/emails/search?account=sales@company.com&limit=20"

# Combined search
curl "http://localhost:3000/api/emails/search?q=meeting&account=sales@company.com&category=Meeting+Booked&limit=20"

# Pagination
curl "http://localhost:3000/api/emails/search?q=interested&limit=20&offset=20"
```

### 5. Get Email Details

```bash
curl http://localhost:3000/api/emails/{email-id}
```

### 6. Generate Suggested Reply

```bash
curl -X POST http://localhost:3000/api/emails/{email-id}/suggest-reply \
  -H "Content-Type: application/json" \
  -d '{
    "productContext": "We're running a special promotion this month with 30% off annual plans."
  }'
```

### 7. Trigger Webhooks for Interested Emails

```bash
curl -X POST http://localhost:3000/api/emails/{email-id}/trigger-webhook \
  -H "Content-Type: application/json" \
  -d '{
    "slackWebhookUrl": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
    "genericWebhookUrl": "https://webhook.site/your-unique-id"
  }'
```

## Using the Web Interface

### Access the Dashboard

Open browser to `http://localhost:3000` (after starting frontend)

### Workflow Example

1. **View All Emails**
   - Default view shows latest emails
   - See AI-generated category tags

2. **Filter by Category**
   - Select "Interested" from category dropdown
   - See only potential leads

3. **Search**
   - Type "pricing" in search box
   - View all emails mentioning pricing

4. **Read Email Details**
   - Click on email to view full content
   - See metadata and attachment list

5. **Generate Reply**
   - Click "✨ Generate Reply" button
   - System generates contextual response
   - Edit before sending

6. **Send Webhook**
   - For interested leads, click "🔔 Trigger Webhook"
   - Notifies Slack and external systems

## Frontend Features Demo

### Category Filtering
```javascript
// Programmatically filter by category
const response = await fetch(
  'http://localhost:3000/api/emails/search?category=Interested'
);
const result = await response.json();
console.log(result.data); // Shows only interested leads
```

### Real-Time Search
```javascript
// Search while typing
const query = 'demo meeting';
const response = await fetch(
  `http://localhost:3000/api/emails/search?q=${encodeURIComponent(query)}`
);
```

### Pagination
```javascript
// Get page 2 with 20 results per page
const response = await fetch(
  'http://localhost:3000/api/emails?limit=20&offset=20'
);
```

## Monitoring and Debugging

### Check System Health

```bash
curl http://localhost:3000/health
```

### Monitor IMAP Sync

```bash
# Check server logs for IMAP events
npm run dev | grep "IMAP\|IDLE\|mail event"
```

### Monitor Elasticsearch

```bash
# Check cluster health
curl http://localhost:9200/_cluster/health

# Count indexed emails
curl http://localhost:9200/emails/_count

# Get recent emails
curl "http://localhost:9200/emails/_search?sort=indexedAt:desc&size=5"
```

### Monitor Qdrant

```bash
# Get collection info
curl http://localhost:6333/collections/product_knowledge

# Search vectors
curl -X POST http://localhost:6333/collections/product_knowledge/points/search \
  -H "Content-Type: application/json" \
  -d '{"vector": [0.1, 0.2, ...], "limit": 3}'
```

## Troubleshooting Examples

### Email Not Appearing

```bash
# Check if account is connected
curl http://localhost:3000/api/accounts

# Check Elasticsearch has the email
curl "http://localhost:9200/emails/_search?q=subject_of_email"

# Check logs for errors
docker logs es-onebox
```

### Categorization Not Working

```bash
# Check Gemini API key in .env
echo $GEMINI_API_KEY

# Test with manual categorization (would need to add endpoint)
# For now, check logs
npm run dev | grep "categorize\|Gemini"
```

### Vector Search Issues

```bash
# Check Qdrant is running
docker logs qdrant-onebox

# Test retrieval endpoint
curl -X POST http://localhost:3000/api/knowledge/retrieve \
  -H "Content-Type: application/json" \
  -d '{"query": "pricing", "limit": 3}'
```

## Advanced Use Cases

### Bulk Email Processing

Add to your application:

```typescript
// Process multiple emails
const emails = await elasticsearchService.searchEmails({
  limit: 100,
  offset: 0,
});

for (const email of emails.emails) {
  const category = await geminiService.categorizeEmail(
    email.subject,
    email.body
  );
  // Process...
}
```

### Custom Categorization Logic

```typescript
// Extend categorization with custom rules
async function customCategorize(email: EmailDocument): Promise<string> {
  if (email.from.includes('noreply@')) return 'Spam';
  if (email.subject.includes('OOO') || email.subject.includes('Out of office'))
    return 'Out of Office';
  
  // Use Gemini for complex categorization
  return (await geminiService.categorizeEmail(
    email.subject,
    email.body
  )).category;
}
```

### Integration with Zapier

Use the webhook endpoint with Zapier:

1. Create Zap: Webhook trigger
2. Connect: `https://your-domain/api/emails/:id/trigger-webhook`
3. Action: Create CRM record, send SMS, add to spreadsheet, etc.

```json
{
  "event": "InterestedLead",
  "email": {
    "from": "customer@example.com",
    "subject": "Interested in demo",
    "body": "...",
    "aiCategory": "Interested"
  }
}
```
