# Changelog

All notable changes to **Polai Frontend (Stellar Prediction Markets Web Client)** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-26

### Added
- **Polai Stellar Design System** (`DESIGN.md`): Deep Space Obsidian canvas with Stellar Gold (`#fdda24`) brand accents and semantic YES/NO market indicators.
- Real Soroban smart contract execution via `@stellar/stellar-sdk` (`create_market`, `place_bet`, `resolve_market`, `claim_winnings`) with simulation (`prepareTransaction`), signing, and finality polling.
- Multi-wallet Stellar signing for **Freighter**, **Albedo**, and **xBull**, persistent sessions, live Horizon balances, automatic Testnet/Mainnet mismatch detection, and 1-click Stellar Testnet Friendbot funding.
- Full lifecycle UI: Stellar ecosystem tracks (`Protocol`, `Soroban DeFi`, `Ecosystem`, `Anchors & RWA`), live `polai-backend` feed sync, market creation modal, resolver settlement modal, and **My Positions** payout claiming panel.
- Patched Next.js `16.5.3`, TypeScript/ESLint/production build CI workflow, `SECURITY.md`, and contributor templates.
