# GIT_SETUP.md

## Setting Up Git Repository

### Initial Git Configuration

```bash
# Navigate to project directory
cd reachinbox-onebox

# Initialize git repository
git init

# Configure git user
git config user.name "Your Name"
git config user.email "your.email@example.com"

# Or globally (optional)
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

### Add Files to Git

```bash
# Check git status
git status

# Add all files
git add .

# Verify files are staged
git status

# Create initial commit
git commit -m "Initial commit: ReachInbox - Real-time AI Email Onebox

- IMAP IDLE real-time email synchronization
- Elasticsearch full-text search and indexing
- Gemini AI for email categorization
- RAG pipeline with Qdrant vector database
- Slack and webhook integration
- React-based responsive frontend
- Comprehensive API with 10 endpoints
- Docker containerization
- Full documentation and examples"
```

### Create GitHub Repository

1. Go to https://github.com/new
2. Create new repository:
   - **Repository Name**: `reachinbox-onebox` (or your preferred name)
   - **Description**: "Real-time AI Email Onebox with IMAP IDLE, Elasticsearch, and Gemini API"
   - **Visibility**: Public (for assignment submission)
   - **README**: Don't initialize (we have one)
   - **.gitignore**: Don't initialize (we have one)
   - **License**: MIT (or select from list)
3. Click "Create repository"

### Connect Local to Remote

```bash
# Add remote repository
git remote add origin https://github.com/YOUR_USERNAME/reachinbox-onebox.git

# Rename branch to main (if needed)
git branch -M main

# Push to GitHub
git push -u origin main

# Verify
git remote -v
```

### Commit History Best Practices

Make meaningful commits:

```bash
# Backend implementation
git add src/services/
git commit -m "feat(services): implement core services

- IMAP sync with IDLE support
- Elasticsearch integration
- Gemini API client
- Vector database integration
- Webhook service"

# Frontend implementation
git add frontend/
git commit -m "feat(frontend): create React dashboard

- Email list with pagination
- Real-time search
- Category filtering
- Email detail view
- Suggested reply generation"

# Documentation
git add *.md
git commit -m "docs: add comprehensive documentation

- Setup guide
- Architecture documentation
- API reference
- Testing guide
- Examples"

# Configuration
git add docker-compose.yml Dockerfile
git commit -m "chore: add Docker configuration

- Elasticsearch container
- Qdrant vector database
- Docker compose orchestration"
```

### View Commit History

```bash
# See all commits
git log

# See commit graph
git log --graph --oneline --all

# See specific file history
git log -- src/services/imap.service.ts
```

### Important Git Commands

```bash
# Check status
git status

# See changes
git diff

# See staged changes
git diff --staged

# Unstage file
git reset src/file.ts

# Undo last commit (keeps changes)
git reset --soft HEAD~1

# View branches
git branch -a

# Switch branch
git checkout branch-name

# Create and switch to new branch
git checkout -b feature/new-feature

# Merge branch
git merge feature/new-feature

# Push to remote
git push

# Pull from remote
git pull

# Push specific branch
git push origin branch-name

# Force push (use carefully!)
git push --force origin branch-name
```

### .gitignore Verification

Verify these items are in `.gitignore`:

```
node_modules/
dist/
build/
.env
.env.local
.env.production.local
npm-debug.log*
.DS_Store
.vscode/
.idea/
```

### Creating Release Tags

```bash
# Create version tag
git tag -a v1.0.0 -m "Version 1.0.0 - Initial Release"

# Push tags
git push origin --tags

# View tags
git tag -l
```

### Branching Strategy (For Team Development)

```bash
# Main development branch
git checkout main

# Create feature branch
git checkout -b feature/new-feature

# Make changes
# ... edit files ...

# Commit
git add .
git commit -m "feat: implement new feature"

# Push feature branch
git push origin feature/new-feature

# Create Pull Request on GitHub
# After review, merge to main
```

### GitHub Repository Configuration

**After pushing to GitHub:**

1. **Enable Issues**
   - Settings → Features → Issues ✓

2. **Add Topics**
   - Settings → Topics
   - Add: `email`, `imap`, `elasticsearch`, `ai`, `gemini`, `rag`

3. **Add Description**
   - Edit repo description with brief summary

4. **Enable Discussions** (Optional)
   - Settings → Features → Discussions ✓

5. **Set README.md as Homepage**
   - Settings → Code and automation
   - Verify default branch is `main`

### Adding Collaborators

```bash
# Via GitHub UI:
# Settings → Collaborators → Add people
```

### Protecting Main Branch** (Recommended)

```bash
# Via GitHub Settings:
# Settings → Branches → Add rule
# - Branch name pattern: main
# - Require pull request reviews
# - Dismiss stale reviews
# - Require status checks to pass
```

### GitHub Actions (Optional)

Create `.github/workflows/test.yml`:

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - run: npm test
```

### Viewing Repository Online

After pushing:
```
https://github.com/YOUR_USERNAME/reachinbox-onebox
```

### Cloning Your Repository

Anyone can clone:

```bash
git clone https://github.com/YOUR_USERNAME/reachinbox-onebox.git
cd reachinbox-onebox
npm install
```

### Common Issues & Solutions

**Issue: Permission denied (publickey)**
```bash
# Generate SSH key if needed
ssh-keygen -t rsa -b 4096 -C "your.email@example.com"

# Add to SSH agent
eval $(ssh-agent -s)
ssh-add ~/.ssh/id_rsa

# Add public key to GitHub
# Settings → SSH and GPG keys → New SSH key
```

**Issue: Commits show as "unverified"**
```bash
# Sign commits with GPG (optional)
git config --global user.signingkey YOUR_GPG_KEY
git config --global commit.gpgsign true
git commit -S -m "Signed commit"
```

**Issue: Accidentally pushed credentials**
```bash
# Remove file from history
git filter-branch --tree-filter 'rm -f .env' HEAD

# Or use BFG Repo-Cleaner
bfg --delete-files .env
```

### Deployment Ready Checklist

Before final submission:
- [ ] All code committed to main branch
- [ ] .env file NOT in repository
- [ ] README.md is comprehensive
- [ ] All documentation added
- [ ] Tests documented
- [ ] License file present
- [ ] No sensitive data in commits
- [ ] Commit history is clean
- [ ] Branch is up to date

---

## Quick Reference

```bash
# Clone
git clone <url>

# Status
git status

# Add & Commit
git add .
git commit -m "message"

# Push
git push

# Pull
git pull

# Create branch
git checkout -b feature-name

# Switch branch
git checkout branch-name

# Merge
git merge branch-name

# View log
git log --oneline

# View changes
git diff

# Revert commit
git revert <commit-hash>

# Reset to previous
git reset --hard <commit-hash>
```

---

## GitHub URLs

- **Repository**: `https://github.com/YOUR_USERNAME/reachinbox-onebox`
- **Issues**: `https://github.com/YOUR_USERNAME/reachinbox-onebox/issues`
- **PRs**: `https://github.com/YOUR_USERNAME/reachinbox-onebox/pulls`
- **Settings**: `https://github.com/YOUR_USERNAME/reachinbox-onebox/settings`

---

## For Assignment Submission

1. **GitHub URL**: Your public repository link
2. **Clone URL**: Copy from "Code" button
3. **Demo Video**: Max 5 minutes showing:
   - Real-time email sync
   - Search functionality
   - AI categorization
   - Suggested reply generation
   - Webhook integration

---

**Git Setup Complete!** Your code is now version controlled and ready for GitHub submission.
