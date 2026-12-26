# Security Policy — Polai Frontend (Stellar Web Client)

## Supported Versions
Only the latest release on `dev` / `main` is actively maintained with security updates.

## Reporting a Vulnerability
If you discover a security vulnerability (XSS, wallet signing spoofing, malicious XDR construction, CSP issue, or dependency CVE):

1. **Do not** open a public GitHub issue containing exploit details.
2. Report privately via GitHub Security Advisories on [`polaiLabs/polai-frontend`](https://github.com/polaiLabs/polai-frontend/security/advisories/new).
3. Include reproduction steps, affected component or dependency, and estimated impact.

## Built-In Security Controls
- **Non-Custodial Signing**: Private keys never touch the web client; all Soroban transactions are simulated via Soroban RPC and explicitly signed by Freighter, Albedo, or xBull.
- **Network Mismatch Protection**: Connected Stellar wallets are checked against the target Stellar network (`TESTNET` / `MAINNET`) before signing.
- **Public Env Isolation**: Only non-secret `NEXT_PUBLIC_*` Stellar RPC/contract endpoints are exposed to the browser bundle.
