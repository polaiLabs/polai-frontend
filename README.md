<p align="left">
  <img src="./public/polai-logo.svg" alt="Polai on Stellar" width="64" height="64" />
</p>

# Polai on Stellar — Prediction Market Web Client

[![Frontend CI](https://github.com/polaiLabs/polai-frontend/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/polaiLabs/polai-frontend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-fdda24.svg)](./LICENSE)
[![Built on Stellar Soroban](https://img.shields.io/badge/Built%20on-Stellar%20Soroban-000000.svg?logo=stellar)](https://stellar.org/soroban)

Non-custodial web client for **Polai**, a Stellar-native parimutuel prediction market protocol settled on **Stellar Soroban** smart contracts using **SEP-41 / Stellar Asset Contract (SAC)** token escrow.

- **Live App (Testnet)**: [https://polai-sable.vercel.app](https://polai-sable.vercel.app)
- **Live Soroban Contract**: [`CBKKIIGUXVIZIUTTLGDF4M3AQB3724RHIWDG62T3MS7MVCAJPJVDX73L`](https://stellar.expert/explorer/testnet/contract/CBKKIIGUXVIZIUTTLGDF4M3AQB3724RHIWDG62T3MS7MVCAJPJVDX73L)
- **Collateral Token (XLM SAC)**: [`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`](https://stellar.expert/explorer/testnet/contract/CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC)

## Stellar-Native Features
- **Stellar Ecosystem Markets**: Dedicated prediction tracks for `Protocol`, `Soroban DeFi`, `Ecosystem`, and `Anchors & RWA`.
- **Direct Soroban Contract Invocation**: Builds, simulates (`prepareTransaction`), signs, submits, and polls finality for `create_market`, `place_bet`, `resolve_market`, and `claim_winnings` via `@stellar/stellar-sdk`.
- **Multi-Wallet Stellar Signing**: Supports **Freighter**, **Albedo**, and **xBull** with persistent sessions, live Horizon balances, and automatic Testnet/Mainnet mismatch detection.
- **1-Click Testnet Friendbot Faucet**: Instant Testnet XLM funding directly from the header for rapid Soroban testing.
- **Live Indexer Sync & Portfolio Claims**: Connects to [`polai-backend`](https://github.com/polaiLabs/polai-backend) for real-time Soroban event feeds and one-click on-chain escrow payout claims.

## Tech Stack
- **Blockchain**: `@stellar/stellar-sdk`, `@stellar/freighter-api`, `@albedo-link/intent`, Stellar Horizon & Soroban RPC
- **Framework**: Next.js 16 (App Router) & React 19
- **Language & Styling**: TypeScript, Tailwind CSS v4 ([Polai Stellar Design System](./DESIGN.md))

## Getting Started
```bash
cp .env.example .env.local
pnpm install --frozen-lockfile
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000).
