export type MarketOutcome = 'PENDING' | 'YES' | 'NO' | 'INVALID';
export type WalletProviderId = 'freighter' | 'albedo' | 'xbull';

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

export const INITIAL_MARKETS: Market[] = [
  {
    id: 1,
    creator: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    resolver: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    title: 'Will Stellar Soroban reach 50M total contract transactions in Q4?',
    description:
      'Resolves to YES if public ledger stats report 50,000,000+ contract invocations before Dec 31, 2026.',
    category: 'Crypto',
    deadline: '2026-12-31T23:59:59Z',
    total_yes_amount: 68000000000,
    total_no_amount: 32000000000,
    outcome: 'PENDING',
    created_at: '2026-10-20T10:00:00Z',
  },
  {
    id: 2,
    creator: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    resolver: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    title: 'Will OpenAI publicly release GPT-5 before end of 2026?',
    description:
      'Resolves to YES upon public availability of OpenAI frontier model labeled GPT-5.',
    category: 'AI/Tech',
    deadline: '2026-12-31T23:59:59Z',
    total_yes_amount: 42000000000,
    total_no_amount: 58000000000,
    outcome: 'PENDING',
    created_at: '2026-10-22T14:30:00Z',
  },
  {
    id: 3,
    creator: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    resolver: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    title: 'Will Rockstar Games launch GTA VI on PC before 2027?',
    description:
      'Resolves to YES if an official PC version is launched and playable before January 1, 2027.',
    category: 'Gaming',
    deadline: '2026-12-31T23:59:59Z',
    total_yes_amount: 78000000000,
    total_no_amount: 22000000000,
    outcome: 'PENDING',
    created_at: '2026-10-23T09:15:00Z',
  },
  {
    id: 4,
    creator: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    resolver: 'GCBC42NQP56ZHPWYFR3GRET2B4ATHMK3UJPVP7ETVHJ73XFJVNEB24PM',
    title: 'Will Protocol 26 pass on Stellar Mainnet by December 2026?',
    description:
      'Resolves to YES once validators officially vote and activate Protocol 26 on Stellar Mainnet.',
    category: 'Governance',
    deadline: '2026-12-31T18:00:00Z',
    total_yes_amount: 55000000000,
    total_no_amount: 45000000000,
    outcome: 'PENDING',
    created_at: '2026-10-24T11:00:00Z',
  },
];
