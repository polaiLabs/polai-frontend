export const POLAI_CONFIG = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, ''),
  contractId:
    process.env.NEXT_PUBLIC_CONTRACT_ID ||
    'CBKKIIGUXVIZIUTTLGDF4M3AQB3724RHIWDG62T3MS7MVCAJPJVDX73L',
  collateralTokenId:
    process.env.NEXT_PUBLIC_COLLATERAL_TOKEN_ID ||
    'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
  sorobanRpcUrl:
    process.env.NEXT_PUBLIC_SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org',
  horizonUrl:
    process.env.NEXT_PUBLIC_HORIZON_URL || 'https://horizon-testnet.stellar.org',
  friendbotUrl:
    process.env.NEXT_PUBLIC_FRIENDBOT_URL || 'https://friendbot.stellar.org',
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

export function expectedNetworkLabel(): 'MAINNET' | 'TESTNET' {
  return isMainnet() ? 'MAINNET' : 'TESTNET';
}

export function explorerTxUrl(txHash: string): string {
  const net = isMainnet() ? 'public' : 'testnet';
  return `https://stellar.expert/explorer/${net}/tx/${txHash}`;
}

export function explorerContractUrl(contractId: string = POLAI_CONFIG.contractId): string {
  const net = isMainnet() ? 'public' : 'testnet';
  return `https://stellar.expert/explorer/${net}/contract/${contractId}`;
}

export function explorerAccountUrl(address: string): string {
  const net = isMainnet() ? 'public' : 'testnet';
  return `https://stellar.expert/explorer/${net}/account/${address}`;
}

export function stellarLabContractUrl(contractId: string = POLAI_CONFIG.contractId): string {
  const net = isMainnet() ? 'mainnet' : 'testnet';
  return `https://lab.stellar.org/r/${net}/contract/${contractId}`;
}
