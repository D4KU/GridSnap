# Contributing to GridSnap

Thank you for your interest in contributing!

## Getting Started

Use Node.js 24 and pnpm 10.33.0 (pinned in `package.json`).

```bash
git clone https://github.com/Kingson4Wu/GridSnap.git
cd GridSnap
pnpm install --frozen-lockfile
pnpm run dev
```

Open `http://localhost:5173/GridSnap/` in your browser.

## Development

Run `pnpm exec playwright install chromium` before running E2E tests or regenerating icons with `pnpm run generate:icons`.

| Command | Description |
|---------|-------------|
| `pnpm run dev` | Start dev server |
| `pnpm test` | Run unit tests (Vitest) |
| `pnpm run e2e` | Run E2E tests (Playwright) |
| `pnpm run build` | Production build |
| `pnpm run typecheck` | Type-check the app, tooling, and tests |
| `pnpm run lint` | Lint source files |

## Making Changes

1. Fork the repo and create a branch from `main`
2. Make your changes with tests where applicable
3. Run `pnpm test` and `pnpm run lint` — both must pass
4. Open a Pull Request

## Pull Request Guidelines

- Keep PRs focused — one feature or fix per PR
- Add/update tests for new behaviour
- Update README if you change user-facing functionality
- Write a clear PR description explaining the "why"

## Reporting Bugs

Use the [Bug Report](.github/ISSUE_TEMPLATE/bug_report.yml) template. Include your device, browser, and steps to reproduce.

## Suggesting Features

Use the [Feature Request](.github/ISSUE_TEMPLATE/feature_request.yml) template.

## Code Style

- TypeScript strict mode is enforced
- ESLint must pass (`pnpm run lint`)
- Follow the existing patterns in the codebase (React hooks, Tailwind utility classes)

## License

By contributing you agree that your contributions will be licensed under the [MIT License](LICENSE).
