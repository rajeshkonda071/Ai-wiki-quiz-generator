# TESTING_GUIDE.md

## Testing the ReachInbox System

### Prerequisites
- All services running (Docker containers, Express server)
- Test email accounts with IMAP enabled
- Gemini API key configured
- (Optional) Slack workspace for webhook testing

---

## Phase 1: Setup Verification

### 1.1 Service Health Checks

```bash
# Express API
curl -i http://localhost:3000/health

# Elasticsearch
curl -i http://localhost:9200

# Qdrant
curl -i http://localhost:6333/health
```

All should return 200 OK status.

---

## Phase 2: IMAP Synchronization Testing

### 2.1 Connect Test Account

```bash
curl -X POST http://localhost:3000/api/accounts/connect \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test.account@gmail.com",
    "password": "xxxx xxxx xxxx xxxx"
  }'
```

**Expected Response:**
- Status: 200
- Message: "Successfully connected to test.account@gmail.com"

### 2.2 Verify Account Connection

```bash
curl http://localhost:3000/api/accounts
```

**Expected:**
- Account appears in list
- connectionStatus: "connected"

### 2.3 Test Real-Time Sync

1. Send test email to test.account@gmail.com
2. Wait 5-10 seconds
3. Search for email:

```bash
curl "http://localhost:3000/api/emails/search?q=test+subject"
```

**Expected:**
- Email appears in results
- Subject matches

### 2.4 Monitor IMAP Logs

```bash
npm run dev 2>&1 | grep -i "imap\|idle\|mail"
```

**Expected Log Messages:**
- "Connected to IMAP for..."
- "IDLE started for..."
- "New mail event for..."

---

## Phase 3: Elasticsearch Indexing

### 3.1 Check Index Creation

```bash
curl http://localhost:9200/emails

# Should return mapping information
```

### 3.2 Count Indexed Emails

```bash
curl http://localhost:9200/emails/_count
```

**Expected:**
- Count increases as emails arrive
- JSON response with count

### 3.3 Test Full-Text Search

```bash
curl "http://localhost:9200/emails/_search?q=hello"

# or using API
curl "http://localhost:3000/api/emails/search?q=hello"
```

### 3.4 Test Keyword Filtering

```bash
# By account
curl "http://localhost:9200/emails/_search?q=accountId:test.account@gmail.com"

# By folder
curl "http://localhost:9200/emails/_search?q=folder:INBOX"

# By category
curl "http://localhost:9200/emails/_search?q=aiCategory:Interested"
```

---

## Phase 4: AI Categorization Testing

### 4.1 Check Categorized Emails

```bash
curl "http://localhost:3000/api/emails"
```

**Expected:**
- Each email has `aiCategory` field
- Values: Interested, Meeting Booked, Not Interested, Spam, Out of Office, Uncategorized

### 4.2 Test Each Category

Send different types of emails and verify categorization:

**Interested Email:**
```
Subject: Very interested in your product!
Body: Your solution looks perfect for our needs...
```
Expected category: "Interested"

**Meeting Booked:**
```
Subject: Meeting confirmed for tomorrow at 2 PM
Body: See you tomorrow. Looking forward to it!
```
Expected category: "Meeting Booked"

**Not Interested:**
```
Subject: Not a fit for us
Body: Thanks for reaching out, but this doesn't match our requirements...
```
Expected category: "Not Interested"

**Spam:**
```
Subject: BUY VIAGRA NOW!!!
Body: Click here for cheap medications...
```
Expected category: "Spam"

**Out of Office:**
```
Subject: Out of office
Body: I'm out of the office until January 20 with limited email access...
```
Expected category: "Out of Office"

### 4.3 Monitor Categorization

```bash
npm run dev 2>&1 | grep -i "categor\|gemini"
```

---

## Phase 5: Vector Database & RAG Testing

### 5.1 Add Product Knowledge

```bash
curl -X POST http://localhost:3000/api/knowledge/add \
  -H "Content-Type: application/json" \
  -d '{
    "id": "test_knowledge_1",
    "content": "Our product solves email management problems with AI-powered categorization.",
    "metadata": {"type": "test"}
  }'
```

**Expected Response:**
- Status: 200
- Message: "Product knowledge stored successfully"

### 5.2 Test Knowledge Retrieval

```bash
curl -X POST http://localhost:3000/api/knowledge/retrieve \
  -H "Content-Type: application/json" \
  -d '{
    "query": "email management solution",
    "limit": 3
  }'
```

**Expected Response:**
- Returns stored knowledge items
- Includes similarity scores
- Similar items ranked higher

### 5.3 Test RAG Pipeline

1. Get an email ID:
```bash
curl "http://localhost:3000/api/emails?limit=1" | grep '"id"'
```

2. Generate suggested reply:
```bash
curl -X POST http://localhost:3000/api/emails/{email-id}/suggest-reply \
  -H "Content-Type: application/json" \
  -d '{
    "productContext": "Optional context about products"
  }'
```

**Expected Response:**
- Status: 200
- `suggestedReply`: Contains professional response text
- `contextUsed`: true (if knowledge base populated)

---

## Phase 6: Webhook Integration Testing

### 6.1 Setup Webhook Test Endpoints

Use https://webhook.site for testing:
1. Visit https://webhook.site
2. Copy your unique URL

### 6.2 Create "Interested" Email

Send email with content showing interest:
```
Subject: Great solution for our team
Body: This looks like exactly what we need...
```

### 6.3 Trigger Webhook

```bash
curl -X POST http://localhost:3000/api/emails/{email-id}/trigger-webhook \
  -H "Content-Type: application/json" \
  -d '{
    "slackWebhookUrl": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
    "genericWebhookUrl": "https://webhook.site/your-unique-id"
  }'
```

**Expected:**
- Status: 200
- Webhook.site page updates with new request
- (Optional) Slack notification appears

### 6.4 Verify Webhook Payload

Check webhook.site to see:
```json
{
  "event": "InterestedLead",
  "timestamp": "2024-01-15T10:30:00Z",
  "email": {
    "subject": "Great solution for our team",
    "from": "client@example.com",
    "aiCategory": "Interested",
    ...
  }
}
```

---

## Phase 7: Search & Filtering Testing

### 7.1 Test Search Combinations

```bash
# Search by keyword
curl "http://localhost:3000/api/emails/search?q=meeting"

# Filter by category
curl "http://localhost:3000/api/emails/search?category=Interested"

# Filter by account
curl "http://localhost:3000/api/emails/search?account=test@gmail.com"

# Combined
curl "http://localhost:3000/api/emails/search?q=proposal&account=test@gmail.com&category=Meeting+Booked"
```

### 7.2 Test Pagination

```bash
# Page 1
curl "http://localhost:3000/api/emails?limit=5&offset=0"

# Page 2
curl "http://localhost:3000/api/emails?limit=5&offset=5"

# Verify total count in pagination metadata
```

### 7.3 Test Sorting

```bash
# Should be sorted by date descending
curl "http://localhost:3000/api/emails?limit=10" | grep -i date
```

---

## Phase 8: Frontend Testing

### 8.1 Access Dashboard

```bash
cd frontend
npm install
npm start
# Opens http://localhost:3000
```

### 8.2 Test UI Features

**Email List:**
- [ ] Emails load on startup
- [ ] Category badges display with correct colors
- [ ] Pagination controls work

**Search:**
- [ ] Type in search box
- [ ] Results update
- [ ] Search clears with proper filter reset

**Filtering:**
- [ ] Category dropdown works
- [ ] Folder dropdown works
- [ ] Multiple filters work together

**Email Detail View:**
- [ ] Click email to see full content
- [ ] Metadata displays correctly
- [ ] Close button works

**Suggested Reply:**
- [ ] "Generate Reply" button works
- [ ] Reply generates in reasonable time
- [ ] Reply text can be edited

**Webhooks:**
- [ ] "Trigger Webhook" button appears for interested emails
- [ ] Webhook notification appears

---

## Performance Testing

### 8.1 Load Testing

Test with 100+ emails:

```bash
# Generate test load
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/knowledge/add \
    -H "Content-Type: application/json" \
    -d "{\"id\": \"test_$i\", \"content\": \"Test content $i\"}"
done
```

### 8.2 Search Performance

```bash
# Time a search
time curl "http://localhost:3000/api/emails/search?q=test" > /dev/null

# Should complete in < 500ms
```

### 8.3 Vector Search Performance

```bash
# Time vector retrieval
time curl -X POST http://localhost:3000/api/knowledge/retrieve \
  -H "Content-Type: application/json" \
  -d '{"query": "test", "limit": 3}' > /dev/null

# Should complete in < 200ms
```

---

## Error Handling Testing

### 9.1 Invalid Requests

```bash
# Missing required fields
curl -X POST http://localhost:3000/api/accounts/connect \
  -H "Content-Type: application/json" \
  -d '{"email": "test@gmail.com"}'

# Expected: 400 error

# Non-existent email
curl http://localhost:3000/api/emails/nonexistent-id

# Expected: 404 error

# Invalid search params
curl "http://localhost:3000/api/emails/search?limit=999"

# Expected: 200 (limit capped at 100)
```

### 9.2 Service Failures

Test resilience:

```bash
# Stop Elasticsearch
docker stop es-onebox

# Try to search
curl http://localhost:3000/api/emails/search?q=test

# Expected: 500 error with informative message

# Restart service
docker start es-onebox
docker wait es-onebox  # Wait for health check
```

---

## Automated Test Script

Create `test.sh`:

```bash
#!/bin/bash

echo "🧪 ReachInbox Test Suite"

# Health checks
echo "1. Testing health endpoints..."
curl -s http://localhost:3000/health | grep -q "ok" && echo "✓ API health OK" || echo "✗ API health FAILED"
curl -s http://localhost:9200 | grep -q "version" && echo "✓ Elasticsearch OK" || echo "✗ Elasticsearch FAILED"
curl -s http://localhost:6333/health | grep -q "ok" && echo "✓ Qdrant OK" || echo "✗ Qdrant FAILED"

# List accounts
echo ""
echo "2. Testing accounts..."
ACCOUNTS=$(curl -s http://localhost:3000/api/accounts | grep -c "email")
[ $ACCOUNTS -gt 0 ] && echo "✓ Accounts API OK" || echo "✗ Accounts API FAILED"

# List emails
echo ""
echo "3. Testing emails..."
EMAILS=$(curl -s http://localhost:3000/api/emails | grep -c "subject")
[ $EMAILS -gt 0 ] && echo "✓ Emails API OK" || echo "✗ Emails API FAILED"

# Search
echo ""
echo "4. Testing search..."
curl -s "http://localhost:3000/api/emails/search?q=test" | grep -q "success" && echo "✓ Search API OK" || echo "✗ Search API FAILED"

echo ""
echo "✅ Test suite complete"
```

Run with: `bash test.sh`

---

## Checklist for Full Coverage

- [ ] All services start without errors
- [ ] IMAP sync connects to test account
- [ ] New emails appear within 10 seconds
- [ ] Emails get categorized correctly
- [ ] Search finds emails by keyword
- [ ] Filtering works by category/folder
- [ ] Suggested replies generate
- [ ] Knowledge retrieval works
- [ ] Webhooks trigger correctly
- [ ] Frontend loads and is responsive
- [ ] Pagination works correctly
- [ ] Error handling is graceful
- [ ] Performance is acceptable

---

## Reporting Issues

If tests fail:

1. Check logs: `docker-compose logs`
2. Verify services: `docker-compose ps`
3. Check environment: `env | grep IMAP\|GEMINI`
4. Review API docs: `API_DOCUMENTATION.md`
5. Create GitHub issue with:
   - Error message
   - Steps to reproduce
   - Environment details
   - Relevant logs
