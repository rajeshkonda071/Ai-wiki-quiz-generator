# API_DOCUMENTATION.md

## API Reference Guide

### Base URL
```
http://localhost:3000/api
```

### Authentication
Currently no authentication required. In production, add JWT bearer tokens.

---

## Accounts Management

### List Connected Accounts
```http
GET /accounts
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "email": "user@gmail.com",
      "status": "active",
      "connectionStatus": "connected"
    }
  ],
  "total": 1
}
```

### Connect New Account
```http
POST /accounts/connect
Content-Type: application/json

{
  "email": "user@gmail.com",
  "password": "xxxx xxxx xxxx xxxx"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully connected to user@gmail.com",
  "data": {
    "email": "user@gmail.com",
    "status": "active"
  }
}
```

### Disconnect Account
```http
DELETE /accounts/user@gmail.com
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully disconnected from user@gmail.com"
}
```

---

## Email Operations

### List All Emails
```http
GET /emails?limit=20&offset=0
```

**Query Parameters:**
- `limit` (optional): Results per page, max 100 (default: 20)
- `offset` (optional): Pagination offset (default: 0)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "user@gmail.com-message-123",
      "messageId": "<message-id@gmail.com>",
      "accountId": "user@gmail.com",
      "folder": "INBOX",
      "subject": "Meeting Tomorrow?",
      "body": "Hi, can we schedule a call?",
      "from": "sender@example.com",
      "to": ["user@gmail.com"],
      "date": "2024-01-15T10:30:00Z",
      "aiCategory": "Interested",
      "attachments": ["document.pdf"]
    }
  ],
  "pagination": {
    "limit": 20,
    "offset": 0,
    "total": 150
  }
}
```

### Search Emails
```http
GET /emails/search?q=meeting&account=user@gmail.com&category=Interested&limit=20
```

**Query Parameters:**
- `q` (optional): Search term (searches subject and body)
- `account` (optional): Filter by account email
- `folder` (optional): Filter by folder (INBOX, Sent, etc.)
- `category` (optional): Filter by AI category
- `limit` (optional): Results per page
- `offset` (optional): Pagination offset

**Response:** Same as list emails

### Get Email Details
```http
GET /emails/user@gmail.com-message-123
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "user@gmail.com-message-123",
    "subject": "Meeting Tomorrow?",
    "body": "Full email body text...",
    "from": "sender@example.com",
    "to": ["user@gmail.com"],
    "cc": [],
    "date": "2024-01-15T10:30:00Z",
    "aiCategory": "Interested",
    "folder": "INBOX",
    "accountId": "user@gmail.com"
  }
}
```

### Generate Suggested Reply
```http
POST /emails/user@gmail.com-message-123/suggest-reply
Content-Type: application/json

{
  "productContext": "Optional custom product information"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "emailId": "user@gmail.com-message-123",
    "suggestedReply": "Thank you for your interest! Our meeting link is...",
    "contextUsed": true,
    "retrievedContextCount": 3
  }
}
```

### Trigger Webhook
```http
POST /emails/user@gmail.com-message-123/trigger-webhook
Content-Type: application/json

{
  "slackWebhookUrl": "https://hooks.slack.com/services/...",
  "genericWebhookUrl": "https://webhook.site/unique-id"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Webhooks triggered successfully"
}
```

---

## Knowledge Base

### Add Product Knowledge
```http
POST /knowledge/add
Content-Type: application/json

{
  "id": "product_pricing_v1",
  "content": "Our premium plan costs $99/month with unlimited email support and priority response times.",
  "metadata": {
    "type": "pricing",
    "version": "1.0",
    "lastUpdated": "2024-01-01"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product knowledge stored successfully",
  "data": {
    "id": "product_pricing_v1"
  }
}
```

### Retrieve Relevant Knowledge
```http
POST /knowledge/retrieve
Content-Type: application/json

{
  "query": "What is your pricing for enterprise customers?",
  "limit": 5
}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "text": "Our premium plan costs $99/month...",
      "similarity": 0.89
    },
    {
      "text": "Enterprise customers get custom pricing...",
      "similarity": 0.85
    }
  ],
  "count": 2
}
```

---

## Health Check

### System Health
```http
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "environment": "development",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message",
  "details": "Additional context (development only)"
}
```

**HTTP Status Codes:**
- `200`: Success
- `400`: Bad request (missing/invalid parameters)
- `404`: Resource not found
- `500`: Server error

---

## Rate Limiting (Production)

Recommended rate limits:
- General endpoints: 100 requests/minute per IP
- Search endpoint: 50 requests/minute per IP
- Webhook endpoints: 10 requests/minute per IP

---

## Pagination

All list endpoints support pagination:

```
?limit=20&offset=0
```

- `limit`: Number of results (1-100)
- `offset`: Starting position (0-based)

**Example:** Get results 20-40
```
?limit=20&offset=20
```

---

## Filtering by Category

Supported AI categories:
- `Interested`
- `Meeting Booked`
- `Not Interested`
- `Spam`
- `Out of Office`
- `Uncategorized`

**Example:**
```
GET /emails/search?category=Interested
```

---

## Search Tips

### Full-Text Search
- Searches in subject and body fields
- Subject matches have higher weight
- Supports fuzzy matching (typos)

**Example:**
```
GET /emails/search?q=meeting+tomorrow
```

### Combined Filters
All filters work together:

```
GET /emails/search?q=interested&account=user@gmail.com&category=Interested&folder=INBOX
```

This finds "interested" emails in INBOX for specific account with "Interested" category.

---

## Common Examples

### Get all interested leads
```
GET /emails/search?category=Interested&limit=50
```

### Search for specific sender
```
GET /emails/search?q=john@example.com&limit=20
```

### Get unread meetings
```
GET /emails/search?category=Meeting+Booked&limit=20&offset=0
```

### Pagination
```
# Page 1
GET /emails?limit=20&offset=0

# Page 2
GET /emails?limit=20&offset=20

# Page 3
GET /emails?limit=20&offset=40
```

---

## WebSocket Support (Future)

Real-time email updates via WebSocket will be added in future versions.
