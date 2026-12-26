import { POLAI_CONFIG, isMainnet } from './config';

export interface StellarBalance {
  asset: string;
  balance: string;
}

export async function fetchStellarBalances(address: string): Promise<StellarBalance[]> {
  try {
    const res = await fetch(`${POLAI_CONFIG.horizonUrl}/accounts/${address}`, {
      cache: 'no-store',
    });

    if (!res.ok) {
      if (res.status === 404) {
        return [{ asset: POLAI_CONFIG.collateralSymbol, balance: '0.00' }];
      }
      throw new Error(`Horizon error: ${res.statusText}`);
    }

    const data = await res.json();
    const balances: StellarBalance[] = (data.balances || []).map(
      (b: { asset_type: string; asset_code?: string; balance: string }) => {
        const asset = b.asset_type === 'native' ? 'XLM' : b.asset_code || 'TOKEN';
        return {
          asset,
          balance: parseFloat(b.balance).toFixed(2),
        };
      }
    );

    return balances.length > 0 ? balances : [{ asset: POLAI_CONFIG.collateralSymbol, balance: '0.00' }];
  } catch (err) {
    console.error('Failed to fetch Stellar balances:', err);
    return [{ asset: POLAI_CONFIG.collateralSymbol, balance: '0.00' }];
  }
}

export async function fundTestnetWithFriendbot(address: string): Promise<void> {
  if (isMainnet()) {
    throw new Error('Friendbot faucet is only available on Stellar Testnet.');
  }
  const res = await fetch(
    `${POLAI_CONFIG.friendbotUrl}/?addr=${encodeURIComponent(address)}`,
    { cache: 'no-store' }
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (text.includes('createAccountAlreadyExist')) {
      return;
    }
    throw new Error('Friendbot funding request failed. Your Testnet account may already be funded.');
  }
}
