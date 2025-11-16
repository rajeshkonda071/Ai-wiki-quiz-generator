# Contributing to ReachInbox

Thank you for your interest in contributing! This document provides guidelines for contributions.

## Code Quality Standards

- TypeScript strict mode enabled
- All functions must have proper error handling
- Logging required for debugging
- Unit tests recommended

## Commit Guidelines

- Use descriptive commit messages
- Format: `type(scope): description`
- Examples:
  - `feat(imap): add reconnection logic`
  - `fix(elasticsearch): handle mapping errors`
  - `docs(readme): update setup instructions`

## Pull Request Process

1. Fork the repository
2. Create feature branch: `git checkout -b feature/your-feature`
3. Make changes with proper error handling
4. Test thoroughly
5. Commit with descriptive messages
6. Push to your fork
7. Create pull request with detailed description

## Reporting Issues

- Use GitHub Issues
- Include: Environment, steps to reproduce, expected vs actual behavior
- Add error logs and stack traces

## Development Setup

```bash
npm install
npm run dev
```

## Testing

```bash
npm test
```

## Code Style

- Use 2-space indentation
- Follow existing patterns
- Add JSDoc comments for public APIs
- Keep functions focused and small

## Questions?

Create a discussion or issue on GitHub.
