export type MarketOutcome = 'PENDING' | 'YES' | 'NO' | 'INVALID';
export type WalletProviderId = 'freighter' | 'albedo' | 'xbull';

export const STELLAR_CATEGORIES = [
  'Protocol',
  'Soroban DeFi',
  'Ecosystem',
  'Anchors & RWA',
] as const;

export interface WalletSession {
  address: string;
  walletId: WalletProviderId;
  walletName: string;
  network?: string;
}

export interface Market {
  id: number;
  creator: string;
  resolver: string;
  title: string;
  description: string;
  category: string;
  deadline: string;
  total_yes_amount: number;
  total_no_amount: number;
  outcome: MarketOutcome;
  resolved_at?: string | null;
  created_at: string;
}

export interface UserPosition {
  id: string;
  market_id: number;
  user: string;
  outcome: 'YES' | 'NO';
  amount: number;
  tx_hash: string;
  claimed: boolean;
  created_at: string;
}

export interface BackendHealth {
  status: string;
  service: string;
  network?: string;
  db_driver: string;
  contract_id?: string;
  indexer?: {
    enabled: boolean;
    contract_id?: string;
    last_ledger: number;
    events_indexed: number;
    last_sync_at?: string;
    last_error?: string;
  };
}

export interface StellarNetworkStatus {
  stellar: {
    network: string;
    network_passphrase: string;
    soroban_rpc_url: string;
    horizon_url: string;
    contract_id: string;
    collateral_token_id: string;
    rpc_status: string;
    latest_ledger: number;
    protocol_version: number;
    core_version?: string;
  };
  indexer?: BackendHealth['indexer'];
}

export const INITIAL_MARKETS: Market[] = [
  {
    id: 1,
    creator: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    resolver: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    title: 'Will Stellar Soroban surpass 50M total smart contract invocations this quarter?',
    description:
      'Resolves to YES if Stellar public ledger telemetry reports 50,000,000+ cumulative Soroban contract invocations before the deadline.',
    category: 'Ecosystem',
    deadline: '2027-01-31T23:59:59Z',
    total_yes_amount: 68000000000,
    total_no_amount: 32000000000,
    outcome: 'PENDING',
    created_at: '2026-12-20T10:00:00Z',
  },
  {
    id: 2,
    creator: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    resolver: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    title: 'Will Stellar Protocol 26 activate on Mainnet before year-end?',
    description:
      'Resolves to YES once Stellar validator quorum votes and activates Protocol 26 on the Public Global Stellar Network.',
    category: 'Protocol',
    deadline: '2027-02-28T18:00:00Z',
    total_yes_amount: 55000000000,
    total_no_amount: 45000000000,
    outcome: 'PENDING',
    created_at: '2026-12-21T11:00:00Z',
  },
  {
    id: 3,
    creator: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    resolver: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    title: 'Will Soroban DeFi TVL exceed $250M across Stellar DEX, Blend & Aquarius?',
    description:
      'Resolves to YES if combined verified TVL across Soroban DeFi lending and AMM protocols surpasses $250M prior to deadline.',
    category: 'Soroban DeFi',
    deadline: '2027-02-15T23:59:59Z',
    total_yes_amount: 42000000000,
    total_no_amount: 58000000000,
    outcome: 'PENDING',
    created_at: '2026-12-22T14:30:00Z',
  },
  {
    id: 4,
    creator: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    resolver: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    title: 'Will Stellar USDC & RWA anchor payment volume cross $10B quarterly?',
    description:
      'Resolves to YES if Horizon settlement metrics record $10B+ quarterly transfer volume across Circle USDC and Stellar RWA anchors.',
    category: 'Anchors & RWA',
    deadline: '2027-02-20T23:59:59Z',
    total_yes_amount: 74000000000,
    total_no_amount: 26000000000,
    outcome: 'PENDING',
    created_at: '2026-12-23T09:15:00Z',
  },
];
