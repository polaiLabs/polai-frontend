# Polai Stellar Design System

A high-contrast, dark-mode financial interface system crafted natively for **Polai on Stellar**—combining Stellar's signature **Deep Space Obsidian** and **Stellar Gold (`#fdda24`)** brand palette with sharp `2px` precision geometry, semantic prediction signals, and monospace on-chain ledger telemetry.

## Color Tokens

| Role | Token | Hex | Usage |
|---|---|---|---|
| Canvas | `--background` | `#000000` | Primary page background, header, footer |
| Surface | `--surface` | `#0a0a0c` | Market cards, telemetry panels, modal containers |
| Border | `--hairline` | `#262626` | 1px crisp structural dividers and card rules |
| Stellar Gold | `--stellar-gold` | `#fdda24` | Primary brand accent, primary CTAs, active tabs, corner beacons |
| Stellar Gold Dark | `--stellar-gold-dark` | `#e5c100` | Hover/active state for primary Stellar Gold CTAs |
| YES Signal | `--signal-yes` | `#22c55e` | Implied YES probability bar, winning states, live sync indicators |
| NO Signal | `--signal-no` | `#ef4444` | Implied NO contrast, destructive/error alerts |
| Text Primary | `--foreground` | `#ffffff` | Headlines, numeric balances, market titles |
| Text Muted | `--text-muted` | `#898989` | Secondary descriptions, timestamps, metadata |

## Typography & Geometry

- **Interface Font**: System sans-serif stack with crisp antialiasing for headings and market questions.
- **On-Chain Telemetry Font**: Monospace (`font-mono`) for Stellar StrKey addresses (`G...` / `C...`), Soroban ledger heights, SEP-41 collateral amounts, implied probabilities, and transaction hashes.
- **Border Radius**: Uniform `2px` angular radius across cards, buttons, modals, and inputs—zero decorative gradients or blurry shadows.
- **Corner Beacon (`.st-corner-accent`)**: `8px × 8px` Stellar Gold (`#fdda24`) top-left indicator marking interactive market and modal containers.

## Stellar-Native UX Principles

1. **Verifiable On-Chain Links**: Every Soroban contract ID, collateral SEP-41 SAC address, and confirmed transaction links directly to **Stellar Expert** and **Stellar Lab**.
2. **Zero-Friction Testnet Onboarding**: Connected Stellar Testnet wallets receive a one-click **Friendbot XLM Faucet** action and automatic Freighter network mismatch detection.
3. **Deterministic Escrow Transparency**: Trade modals show exact XLM/SAC escrow deposit, post-trade parimutuel payout projection, and Stellar protocol fees before wallet signature.
