# Polai: Decentralized Prediction Market Frontend

Modern, responsive web client for the **Polai Prediction Market** protocol built with **Next.js 16**, **Tailwind CSS v4**, and **Stellar Soroban**.

## Features
- **Live Backend & Indexer Sync**: Fetches markets, user positions, and live indexer ledger telemetry from `polai-backend` with graceful preview fallback.
- **Real On-Chain Soroban Execution**: Builds, simulates, signs, and submits `create_market`, `place_bet`, `resolve_market`, and `claim_winnings` contract invocations via `@stellar/stellar-sdk`.
- **Multi-Wallet Stellar Signing**: Supports Freighter, Albedo, and xBull wallets with persistent sessions and live Horizon balance queries.
- **Full Market Lifecycle UI**: Deploy new prediction markets, stake collateralized YES/NO positions, settle outcomes as designated resolver/admin, and claim escrowed payouts in the **My Positions** portfolio view.

## Tech Stack
- **Framework**: Next.js 16 (App Router) & React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4 (NVIDIA Engineering Design System)
- **Icons**: Lucide React
- **Blockchain SDK**: `@stellar/stellar-sdk`, `@stellar/freighter-api`, `@albedo-link/intent`

## Getting Started
```bash
# Copy environment variables
cp .env.example .env.local

# Install dependencies
pnpm install

# Run development server
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.
