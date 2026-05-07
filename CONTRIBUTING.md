# Contributing to VOID ENGINE

We appreciate your interest in contributing to VOID ENGINE! This document outlines the process and guidelines for contributing.

## Code of Conduct

- Be respectful and inclusive
- No harassment or discriminatory behavior
- Report issues to maintainers privately
- Focus on constructive feedback

## Getting Started

### 1. Fork and Clone
```bash
git clone https://github.com/your-username/void-engine.git
cd void-engine
pnpm install
```

### 2. Create a Feature Branch
```bash
git checkout -b feature/your-feature-name
```

### 3. Make Your Changes
- Follow the existing code style
- Add tests for new features
- Update documentation as needed

### 4. Commit and Push
```bash
git commit -m "Add: Brief description of changes"
git push origin feature/your-feature-name
```

### 5. Create a Pull Request
1. Go to GitHub and create a PR
2. Describe what you changed and why
3. Link any related issues
4. Wait for review

## Development Guidelines

### Code Style

#### TypeScript
- Use strict mode
- Define explicit types (no `any`)
- Export types from `src/types/`
- Use interfaces for object shapes

```typescript
// Good
interface UserProfile {
  id: string;
  email: string;
  createdAt: Date;
}

export async function getUserProfile(id: string): Promise<UserProfile> {
  // implementation
}

// Bad
export async function getUserProfile(id: any): Promise<any> {
  // implementation
}
```

#### React Components
- Use functional components
- Prop types should be explicit
- Extract complex logic to custom hooks
- Keep components focused and single-responsibility

```typescript
// Good
interface InputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchInput({ value, onChange, placeholder }: InputProps) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

// Bad
export function SearchInput(props: any) {
  return <input {...props} />;
}
```

#### CSS/Tailwind
- Use Tailwind utility classes
- Avoid inline styles
- Keep component-specific styles minimal
- Use CSS custom properties for theming

```tsx
// Good
<div className="p-4 rounded border border-gray-800 bg-gray-900/30">
  Content
</div>

// Bad
<div style={{ padding: '16px', borderRadius: '4px', border: '1px solid #333' }}>
  Content
</div>
```

### API Handler Guidelines

#### Vercel Functions
- Use TypeScript for type safety
- Handle errors gracefully
- Return appropriate HTTP status codes
- Validate input parameters

```typescript
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { data } = req.body;
  
  if (!data) {
    return res.status(400).json({ error: 'Missing required field: data' });
  }

  try {
    const result = await processData(data);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Processing error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
```

## Adding New Features

### Adding a New OSINT Source

1. **Create API Handler** (`api/osint/[service].ts`):
```typescript
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { query } = req.body;
  
  try {
    const data = await fetchFromService(query);
    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

async function fetchFromService(query: string) {
  const response = await fetch('https://api.service.com/search', {
    headers: { 'Authorization': `Bearer ${process.env.SERVICE_API_KEY}` }
  });
  
  if (!response.ok) throw new Error('Service unavailable');
  return response.json();
}
```

2. **Add Client Method** (`src/lib/api.ts`):
```typescript
export async function searchService(query: string): Promise<ServiceResult> {
  return apiCall('/osint/service', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
}
```

3. **Add Type Definition** (`src/types/osint.ts`):
```typescript
export interface ServiceResult {
  results: ServiceItem[];
  total: number;
}

export interface ServiceItem {
  id: string;
  title: string;
  url: string;
}
```

4. **Integrate in Scanner** (`api/scan/start.ts`):
Add service call in `processScan` function

5. **Update Results Display** (`src/App.tsx`):
Add rendering logic in `buildSections` function

### Testing Your Changes

```bash
# Type checking
pnpm run lint

# Build
pnpm run build

# Development server
pnpm dev
```

## Commit Message Format

Use conventional commits:
```
type(scope): description

[optional body]
[optional footer]
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Code style (formatting, semicolons, etc)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Adding tests
- `chore`: Maintenance tasks

### Examples
```
feat(osint): add LinkedIn search integration
fix(api): handle timeout errors gracefully
docs: update deployment guide
refactor(components): extract SearchInput to separate component
```

## Pull Request Process

### Before Submitting
- [ ] Code follows style guidelines
- [ ] All tests pass (`pnpm lint`, `pnpm build`)
- [ ] Documentation updated
- [ ] No console warnings or errors
- [ ] Commit messages are clear

### PR Description Template
```markdown
## Description
Brief explanation of what this PR does

## Related Issues
Closes #123

## Changes
- Change 1
- Change 2
- Change 3

## Testing
How to test these changes

## Screenshots
If UI changes, include before/after
```

## Review Process

1. **Code Review**: Maintainers review code quality and functionality
2. **Tests**: All automated checks must pass
3. **Feedback**: Address review comments
4. **Approval**: Maintainers approve when ready
5. **Merge**: PR is merged to main branch

## Development Setup

### Environment Variables
Copy `.env.example` to `.env.local` and fill in values:
```bash
cp .env.example .env.local
```

### Database Setup
See DEPLOYMENT.md for Supabase table creation

### Running Locally
```bash
pnpm dev
```
- Frontend: http://localhost:5173
- API: http://localhost:5173/api/*

## Performance Expectations

- **Page Load**: < 1 second
- **API Response**: < 2 seconds
- **Bundle Size**: Keep JS < 100KB gzipped
- **Lighthouse Score**: Target > 90

## Security Guidelines

- Never commit API keys or secrets
- Sanitize user input before processing
- Use parameterized queries for database
- Validate all API inputs
- Report security issues privately

## Documentation

- Update README.md for user-facing changes
- Add JSDoc comments to functions
- Document API endpoints in comments
- Include examples for complex features

## Questions?

- Check existing issues and discussions
- Read the README and docs
- Ask in GitHub discussions
- Contact maintainers via email

## License

By contributing, you agree your code is licensed under the same license as VOID ENGINE (MIT).

---

Thank you for contributing to VOID ENGINE! Your efforts help make this project better.
