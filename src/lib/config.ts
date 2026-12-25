export const POLAI_CONFIG = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, ''),
  contractId:
    process.env.NEXT_PUBLIC_CONTRACT_ID ||
    'CCK3DKDEZLS3LN2ROMBWSMTQKZTB7WADUWFYRGH4HYONVRFPMBOYYSDO',
  sorobanRpcUrl:
    process.env.NEXT_PUBLIC_SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org',
  horizonUrl:
    process.env.NEXT_PUBLIC_HORIZON_URL || 'https://horizon-testnet.stellar.org',
  networkPassphrase:
    process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE || 'Test SDF Network ; September 2015',
  collateralSymbol: process.env.NEXT_PUBLIC_COLLATERAL_SYMBOL || 'XLM',
  adminAddress:
    process.env.NEXT_PUBLIC_ADMIN_ADDRESS ||
    'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
  stroopsPerUnit: 10_000_000,
} as const;

export function isMainnet(): boolean {
  return POLAI_CONFIG.networkPassphrase.includes('Public Global Stellar Network');
}

export function explorerTxUrl(txHash: string): string {
  const net = isMainnet() ? 'public' : 'testnet';
  return `https://stellar.expert/explorer/${net}/tx/${txHash}`;
}

export function explorerContractUrl(contractId = POLAI_CONFIG.contractId): string {
  const net = isMainnet() ? 'public' : 'testnet';
  return `https://stellar.expert/explorer/${net}/contract/${contractId}`;
}
