import React, { useState, useEffect } from 'react';
import './App.css';

interface Email {
  id: string;
  subject: string;
  from: string;
  to: string[];
  date: string;
  aiCategory: 'Interested' | 'Meeting Booked' | 'Not Interested' | 'Spam' | 'Out of Office' | 'Uncategorized';
  body: string;
  folder: string;
  accountId: string;
}

interface SearchResult {
  success: boolean;
  data: Email[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

function App(): React.ReactElement {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [suggestedReply, setSuggestedReply] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalEmails, setTotalEmails] = useState(0);

  const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';
  const LIMIT = 20;

  // Fetch emails on component mount and when filters change
  useEffect(() => {
    fetchEmails();
  }, [searchQuery, selectedFolder, selectedCategory, currentPage]);

  const fetchEmails = async (): Promise<void> => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('q', searchQuery);
      if (selectedFolder) params.append('folder', selectedFolder);
      if (selectedCategory) params.append('category', selectedCategory);
      params.append('limit', LIMIT.toString());
      params.append('offset', (currentPage * LIMIT).toString());

      const endpoint = searchQuery || selectedFolder || selectedCategory ? '/search' : '';
      const response = await fetch(`${API_BASE}/emails${endpoint}?${params}`);
      const result: SearchResult = await response.json();

      if (result.success) {
        setEmails(result.data);
        setTotalEmails(result.pagination.total);
      }
    } catch (error) {
      console.error('Error fetching emails:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateSuggestedReply = async (emailId: string): Promise<void> => {
    setReplyLoading(true);
    try {
      const response = await fetch(`${API_BASE}/emails/${emailId}/suggest-reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const result = await response.json();

      if (result.success) {
        setSuggestedReply(result.data.suggestedReply);
      }
    } catch (error) {
      console.error('Error generating reply:', error);
    } finally {
      setReplyLoading(false);
    }
  };

  const triggerWebhook = async (emailId: string): Promise<void> => {
    try {
      const response = await fetch(`${API_BASE}/emails/${emailId}/trigger-webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slackWebhookUrl: process.env.REACT_APP_SLACK_WEBHOOK_URL,
          genericWebhookUrl: process.env.REACT_APP_WEBHOOK_URL,
        }),
      });
      const result = await response.json();

      if (result.success) {
        alert('Webhooks triggered successfully!');
      }
    } catch (error) {
      console.error('Error triggering webhook:', error);
    }
  };

  const getCategoryColor = (category: string): string => {
    switch (category) {
      case 'Interested':
        return '#10b981';
      case 'Meeting Booked':
        return '#3b82f6';
      case 'Not Interested':
        return '#ef4444';
      case 'Spam':
        return '#f97316';
      case 'Out of Office':
        return '#8b5cf6';
      default:
        return '#6b7280';
    }
  };

  const totalPages = Math.ceil(totalEmails / LIMIT);

  return (
    <div className='App'>
      <header className='header'>
        <h1>📧 ReachInbox Email Onebox</h1>
        <p>Real-time AI Email Management with IMAP IDLE</p>
      </header>

      <main className='main-content'>
        <aside className='sidebar'>
          <div className='search-box'>
            <input
              type='text'
              placeholder='Search emails...'
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
            />
          </div>

          <div className='filter-section'>
            <h3>Filters</h3>
            <div className='filter-group'>
              <label>Category</label>
              <select value={selectedCategory} onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(0);
              }}>
                <option value=''>All Categories</option>
                <option value='Interested'>Interested</option>
                <option value='Meeting Booked'>Meeting Booked</option>
                <option value='Not Interested'>Not Interested</option>
                <option value='Spam'>Spam</option>
                <option value='Out of Office'>Out of Office</option>
                <option value='Uncategorized'>Uncategorized</option>
              </select>
            </div>

            <div className='filter-group'>
              <label>Folder</label>
              <select value={selectedFolder} onChange={(e) => {
                setSelectedFolder(e.target.value);
                setCurrentPage(0);
              }}>
                <option value=''>All Folders</option>
                <option value='INBOX'>INBOX</option>
                <option value='Sent'>Sent</option>
                <option value='Drafts'>Drafts</option>
              </select>
            </div>
          </div>

          <div className='stats'>
            <h3>Statistics</h3>
            <p>Total Emails: <strong>{totalEmails}</strong></p>
            <p>Page {currentPage + 1} of {totalPages}</p>
          </div>
        </aside>

        <section className='email-list'>
          {loading ? (
            <div className='loading'>Loading emails...</div>
          ) : emails.length === 0 ? (
            <div className='no-results'>No emails found</div>
          ) : (
            <>
              <div className='emails'>
                {emails.map((email) => (
                  <div
                    key={email.id}
                    className='email-item'
                    onClick={() => {
                      setSelectedEmail(email);
                      setSuggestedReply('');
                    }}
                  >
                    <div className='email-header'>
                      <h4>{email.subject || '(No Subject)'}</h4>
                      <span
                        className='category-badge'
                        style={{ backgroundColor: getCategoryColor(email.aiCategory) }}
                      >
                        {email.aiCategory}
                      </span>
                    </div>
                    <p className='email-from'>From: {email.from}</p>
                    <p className='email-date'>{new Date(email.date).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>

              <div className='pagination'>
                <button
                  onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                  disabled={currentPage === 0}
                >
                  ← Previous
                </button>
                <span>
                  Page {currentPage + 1} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                  disabled={currentPage >= totalPages - 1}
                >
                  Next →
                </button>
              </div>
            </>
          )}
        </section>

        {selectedEmail && (
          <aside className='email-detail'>
            <div className='detail-header'>
              <h2>{selectedEmail.subject}</h2>
              <button onClick={() => setSelectedEmail(null)}>✕</button>
            </div>

            <div className='detail-meta'>
              <p>
                <strong>From:</strong> {selectedEmail.from}
              </p>
              <p>
                <strong>To:</strong> {selectedEmail.to.join(', ')}
              </p>
              <p>
                <strong>Date:</strong> {new Date(selectedEmail.date).toLocaleString()}
              </p>
              <p>
                <strong>Category:</strong>
                <span
                  className='category-badge'
                  style={{
                    backgroundColor: getCategoryColor(selectedEmail.aiCategory),
                    marginLeft: '8px',
                  }}
                >
                  {selectedEmail.aiCategory}
                </span>
              </p>
            </div>

            <div className='detail-body'>
              <h3>Email Body</h3>
              <p>{selectedEmail.body}</p>
            </div>

            <div className='detail-actions'>
              <button
                onClick={() => generateSuggestedReply(selectedEmail.id)}
                disabled={replyLoading}
              >
                {replyLoading ? 'Generating...' : '✨ Generate Reply'}
              </button>
              {selectedEmail.aiCategory === 'Interested' && (
                <button onClick={() => triggerWebhook(selectedEmail.id)} className='webhook-btn'>
                  🔔 Trigger Webhook
                </button>
              )}
            </div>

            {suggestedReply && (
              <div className='suggested-reply'>
                <h3>Suggested Reply</h3>
                <div className='reply-content'>{suggestedReply}</div>
                <textarea
                  defaultValue={suggestedReply}
                  placeholder='You can edit the suggested reply here...'
                  rows={6}
                />
              </div>
            )}
          </aside>
        )}
      </main>
    </div>
  );
}

export default App;
