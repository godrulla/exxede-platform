# Exxede

The Exxede platform monorepo -- an AI-powered digital agency ecosystem.

## Overview

Exxede is a collection of projects powering the world's first fully autonomous AI digital agency. This repository contains the core platform, context engineering toolkit, and the Exxede.DIY development environment.

## Projects

| Directory | Description |
|-----------|-------------|
| `exxedeonepage/` | Exxede Platform -- the main web application (Next.js) |
| `Context-Engineering/` | Context engineering guides, templates, and reference materials |
| `exxede.diy/` | AI-powered web development platform (see [exxede.diy](https://exxede.diy)) |

## Tech Stack

- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **Backend**: Firebase (Auth, Firestore, Storage, Functions)
- **AI**: OpenAI, Anthropic Claude, Google Gemini
- **Payments**: Stripe
- **Deployment**: Vercel, Firebase Hosting

## Getting Started

1. Clone the repository:
```bash
git clone https://github.com/godrulla/exxede-platform.git
cd exxede-platform
```

2. Navigate to a subproject and follow its README for setup instructions.

3. Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

## Environment Variables

Each subproject requires its own environment variables. See the `.env.example` file in each directory. Key variables include:

- `NEXT_PUBLIC_FIREBASE_API_KEY` -- Firebase API key
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID` -- Firebase project ID
- `ANTHROPIC_API_KEY` -- Anthropic Claude API key
- `OPENAI_API_KEY` -- OpenAI API key
- `STRIPE_SECRET_KEY` -- Stripe secret key
- `NEXTAUTH_SECRET` -- NextAuth session secret

**Never commit real credentials.** Use environment variables and `.env` files (excluded via `.gitignore`).

## Project Structure

```
Exxede/
  exxedeonepage/          # Main platform (Next.js + Firebase)
    exxede-platform/      # Next.js application
    functions/            # Firebase Cloud Functions
    firebase.json         # Firebase configuration
  Context-Engineering/    # Guides and templates for context engineering
  exxede.diy/            # AI web dev platform
```

## Contributing

PRs welcome. Please ensure:
- No credentials or API keys in committed code
- Tests pass before submitting
- Follow existing code style

## License

MIT License -- see [LICENSE](LICENSE) for details.

---

Built by Armando Diaz Silverio
