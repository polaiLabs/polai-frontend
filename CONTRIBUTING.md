# Contributing to Polai Frontend (Stellar Prediction Markets)

Thank you for contributing to **Polai on Stellar**! This Next.js application is the web trading and portfolio client for Stellar Soroban prediction markets.

## Prerequisites
- [Node.js](https://nodejs.org/) (v22+)
- [pnpm](https://pnpm.io/) (v10+)

## Local Development & Testing
```bash
# Clone the repository (default branch: dev)
git clone https://github.com/polaiLabs/polai-frontend.git
cd polai-frontend

# Copy Stellar Testnet environment defaults
cp .env.example .env.local

# Install dependencies (frozen lockfile enforced in CI)
pnpm install --frozen-lockfile

# Run development server
pnpm run dev

# Verify TypeScript, ESLint, and production build
pnpm exec tsc --noEmit
pnpm run lint
pnpm run build
```

## Pull Request & Stellar Wave Guidelines
We welcome contributors through the **Drips Wave (Stellar Wave)** program:

- Target all Pull Requests against the **`dev`** branch.
- Browse open issues labeled **`Stellar Wave`** or **`good first issue`**.
- Follow the [Polai Stellar Design System](./DESIGN.md) (`#000000` canvas, `#fdda24` Stellar Gold accent, `2px` precision radius, monospace on-chain metrics).
- Ensure `pnpm exec tsc --noEmit`, `pnpm run lint`, and `pnpm run build` pass cleanly before requesting review.
