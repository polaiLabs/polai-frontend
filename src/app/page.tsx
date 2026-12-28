'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Market,
  INITIAL_MARKETS,
  STELLAR_CATEGORIES,
  UserPosition,
  WalletSession,
  BackendHealth,
} from '@/lib/types';
import { MarketCard } from '@/components/MarketCard';
import { TradeModal } from '@/components/TradeModal';
import { WalletModal } from '@/components/WalletModal';
import { CreateMarketModal } from '@/components/CreateMarketModal';
import { ResolveModal } from '@/components/ResolveModal';
import { PortfolioPanel } from '@/components/PortfolioPanel';
import { PolaiLogo } from '@/components/PolaiLogo';
import {
  fetchStellarBalances,
  fundTestnetWithFriendbot,
  StellarBalance,
} from '@/lib/stellar-balance';
import { fetchMarkets, fetchUserPositions, fetchBackendHealth } from '@/lib/api';
import {
  POLAI_CONFIG,
  isMainnet,
  expectedNetworkLabel,
  explorerContractUrl,
  stellarLabContractUrl,
} from '@/lib/config';
import {
  Wallet,
  Search,
  LogOut,
  RefreshCw,
  Plus,
  ExternalLink,
  Activity,
  Droplets,
  AlertTriangle,
} from 'lucide-react';

const WALLET_STORAGE_KEY = 'polai_connected_wallet_v2';
const LEGACY_WALLET_KEY = 'polai_connected_wallet';

export default function Home() {
  const [markets, setMarkets] = useState<Market[]>(INITIAL_MARKETS);
  const [dataSource, setDataSource] = useState<'live' | 'preview'>('preview');
  const [loadingMarkets, setLoadingMarkets] = useState<boolean>(true);
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null);

  const [activeTab, setActiveTab] = useState<'markets' | 'positions'>('markets');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [selectedSide, setSelectedSide] = useState<'YES' | 'NO'>('YES');
  const [isTradeOpen, setIsTradeOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [resolveTarget, setResolveTarget] = useState<Market | null>(null);
  const [isWalletOpen, setIsWalletOpen] = useState(false);

  const [wallet, setWallet] = useState<WalletSession | null>(null);
  const [balances, setBalances] = useState<StellarBalance[]>([]);
  const [loadingBalances, setLoadingBalances] = useState<boolean>(false);
  const [fundingFaucet, setFundingFaucet] = useState<boolean>(false);
  const [faucetNotice, setFaucetNotice] = useState<string | null>(null);
  const [positions, setPositions] = useState<UserPosition[]>([]);
  const [loadingPositions, setLoadingPositions] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const categories = ['All', ...STELLAR_CATEGORIES];

  // Client-only clock tick for live market countdowns
  useEffect(() => {
    const update = () => setNowMs(Date.now());
    const initTimer = setTimeout(update, 0);
    const interval = setInterval(update, 60_000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const loadMarkets = useCallback(async () => {
    setLoadingMarkets(true);
    try {
      const [liveMarkets, health] = await Promise.all([
        fetchMarkets(),
        fetchBackendHealth().catch(() => null),
      ]);
      setMarkets(liveMarkets);
      setDataSource('live');
      if (health) setBackendHealth(health);
    } catch {
      setDataSource('preview');
    } finally {
      setLoadingMarkets(false);
    }
  }, []);

  const loadBalances = useCallback(async (address: string) => {
    setLoadingBalances(true);
    try {
      const bList = await fetchStellarBalances(address);
      setBalances(bList);
    } finally {
      setLoadingBalances(false);
    }
  }, []);

  const loadPositions = useCallback(async (address: string) => {
    setLoadingPositions(true);
    try {
      const list = await fetchUserPositions(address);
      setPositions(list);
    } catch {
      // Retain local positions if API is unreachable
    } finally {
      setLoadingPositions(false);
    }
  }, []);

  // Load live markets on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [liveMarkets, health] = await Promise.all([
          fetchMarkets(),
          fetchBackendHealth().catch(() => null),
        ]);
        if (!active) return;
        setMarkets(liveMarkets);
        setDataSource('live');
        if (health) setBackendHealth(health);
      } catch {
        if (active) setDataSource('preview');
      } finally {
        if (active) setLoadingMarkets(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Restore wallet session on mount
  useEffect(() => {
    let active = true;
    try {
      const savedV2 = localStorage.getItem(WALLET_STORAGE_KEY);
      const savedLegacy = localStorage.getItem(LEGACY_WALLET_KEY);
      let restored: WalletSession | null = null;

      if (savedV2) {
        const parsed = JSON.parse(savedV2) as WalletSession;
        if (parsed?.address && parsed?.walletId) {
          restored = parsed;
        }
      } else if (savedLegacy) {
        restored = {
          address: savedLegacy,
          walletId: 'freighter',
          walletName: 'Freighter',
        };
      }

      if (restored && active) {
        const session = restored;
        queueMicrotask(() => {
          if (active) {
            setWallet(session);
            loadBalances(session.address);
            loadPositions(session.address);
          }
        });
      }
    } catch (e) {
      console.warn('LocalStorage unavailable', e);
    }
    return () => {
      active = false;
    };
  }, [loadBalances, loadPositions]);

  const handleWalletConnect = (session: WalletSession) => {
    setWallet(session);
    setFaucetNotice(null);
    try {
      localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(session));
      localStorage.removeItem(LEGACY_WALLET_KEY);
    } catch (e) {
      console.warn('Failed to persist wallet session', e);
    }
    loadBalances(session.address);
    loadPositions(session.address);
  };

  const handleDisconnect = () => {
    setWallet(null);
    setBalances([]);
    setPositions([]);
    setFaucetNotice(null);
    try {
      localStorage.removeItem(WALLET_STORAGE_KEY);
      localStorage.removeItem(LEGACY_WALLET_KEY);
    } catch (e) {
      console.warn('Failed to clear wallet', e);
    }
  };

  const handleFriendbotFund = async () => {
    if (!wallet || isMainnet()) return;
    setFundingFaucet(true);
    setFaucetNotice(null);
    try {
      await fundTestnetWithFriendbot(wallet.address);
      await loadBalances(wallet.address);
      setFaucetNotice('Testnet wallet funded via Stellar Friendbot.');
    } catch (err) {
      setFaucetNotice(
        err instanceof Error ? err.message : 'Friendbot request failed.'
      );
    } finally {
      setFundingFaucet(false);
    }
  };

  const filteredMarkets = markets.filter((m) => {
    const matchesCategory = selectedCategory === 'All' || m.category === selectedCategory;
    const matchesSearch =
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleOpenTrade = (market: Market, side: 'YES' | 'NO') => {
    setSelectedMarket(market);
    setSelectedSide(side);
    setIsTradeOpen(true);
  };

  const handleTradeSuccess = (
    marketId: number,
    outcome: 'YES' | 'NO',
    amountUnits: number,
    txHash: string
  ) => {
    const addedStroops = Math.round(amountUnits * POLAI_CONFIG.stroopsPerUnit);
    setMarkets((prev) =>
      prev.map((m) =>
        m.id === marketId
          ? {
              ...m,
              total_yes_amount:
                outcome === 'YES' ? m.total_yes_amount + addedStroops : m.total_yes_amount,
              total_no_amount:
                outcome === 'NO' ? m.total_no_amount + addedStroops : m.total_no_amount,
            }
          : m
      )
    );
    if (wallet) {
      setPositions((prev) => [
        {
          id: txHash,
          market_id: marketId,
          user: wallet.address,
          outcome,
          amount: addedStroops,
          tx_hash: txHash,
          claimed: false,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      loadBalances(wallet.address);
      loadPositions(wallet.address);
    }
    loadMarkets();
  };

  const handleMarketCreated = (created: Market) => {
    setMarkets((prev) => [created, ...prev.filter((m) => m.id !== created.id)]);
    loadMarkets();
  };

  const handleMarketResolved = (resolved: Market) => {
    setMarkets((prev) => prev.map((m) => (m.id === resolved.id ? resolved : m)));
    loadMarkets();
    if (wallet) {
      loadPositions(wallet.address);
    }
  };

  const handlePositionClaimed = (marketId: number) => {
    setPositions((prev) =>
      prev.map((p) => (p.market_id === marketId ? { ...p, claimed: true } : p))
    );
    if (wallet) {
      loadBalances(wallet.address);
      loadPositions(wallet.address);
    }
  };

  const primaryBalance =
    balances.find((b) => b.asset === POLAI_CONFIG.collateralSymbol) ||
    balances[0] || { asset: POLAI_CONFIG.collateralSymbol, balance: '0.00' };

  const targetNetwork = expectedNetworkLabel();
  const walletNetworkUpper = wallet?.network?.toUpperCase() || '';
  const hasNetworkMismatch =
    wallet !== null &&
    walletNetworkUpper !== '' &&
    ((targetNetwork === 'TESTNET' && walletNetworkUpper.includes('PUBLIC')) ||
      (targetNetwork === 'MAINNET' && walletNetworkUpper.includes('TESTNET')));

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans">
      {/* Polai Stellar Global Header */}
      <header className="sticky top-0 z-40 border-b border-[#262626] bg-black">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 gap-3">
          <div className="flex items-center space-x-3">
            <div className="border border-[#262626]" style={{ borderRadius: '2px' }}>
              <PolaiLogo className="h-8 w-8 block" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-base font-extrabold tracking-wider uppercase text-white">
                POLAI
              </span>
              <span className="hidden sm:inline text-[10px] font-mono tracking-widest text-[#fdda24]">
                / STELLAR SOROBAN MARKETS
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {wallet && !isMainnet() && (
              <button
                onClick={handleFriendbotFund}
                disabled={fundingFaucet}
                title="Fund connected account via Stellar Testnet Friendbot"
                className="border border-[#262626] bg-[#0a0a0c] hover:border-[#fdda24] px-3 py-2 text-[11px] font-mono uppercase text-[#fdda24] flex items-center space-x-1.5 disabled:opacity-50"
                style={{ borderRadius: '2px' }}
              >
                <Droplets className={`h-3.5 w-3.5 ${fundingFaucet ? 'animate-pulse' : ''}`} />
                <span className="hidden md:inline">
                  {fundingFaucet ? 'Funding...' : 'Friendbot XLM'}
                </span>
              </button>
            )}

            <button
              onClick={() => (wallet ? setIsCreateOpen(true) : setIsWalletOpen(true))}
              className="st-btn-outline flex items-center space-x-1.5 px-3 py-2 text-xs tracking-wider uppercase"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Market</span>
            </button>

            {wallet ? (
              <div
                className="flex items-center space-x-2 border border-[#262626] bg-[#0a0a0c] px-3 py-1.5 font-mono text-xs"
                style={{ borderRadius: '2px' }}
              >
                <span className="h-1.5 w-1.5 bg-[#22c55e] animate-pulse" />
                <span className="text-[#a7a7a7]">
                  {wallet.address.slice(0, 4)}...{wallet.address.slice(-4)}
                </span>
                <span className="text-[#333333]">|</span>
                <span className="text-white font-bold flex items-center space-x-1">
                  <span>
                    {primaryBalance.balance} {primaryBalance.asset}
                  </span>
                  {loadingBalances && (
                    <RefreshCw className="h-2.5 w-2.5 animate-spin text-[#fdda24]" />
                  )}
                </span>
                <button
                  onClick={handleDisconnect}
                  title="Disconnect Stellar wallet"
                  className="ml-1 text-[#757575] hover:text-[#ef4444] transition-colors"
                >
                  <LogOut className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsWalletOpen(true)}
                className="st-btn-primary flex items-center space-x-2 px-4 py-2 text-xs tracking-wider uppercase"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>Connect Stellar Wallet</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Network Mismatch or Friendbot Notification Bar */}
      {hasNetworkMismatch && (
        <div className="border-b border-[#fdda24]/40 bg-[#fdda24]/10 px-6 py-2.5">
          <div className="mx-auto max-w-7xl flex items-center space-x-2 font-mono text-xs text-[#fdda24]">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            <span>
              Wallet network mismatch: connected wallet reports {walletNetworkUpper}, but Polai is configured for STELLAR {targetNetwork}. Switch networks in {wallet?.walletName} before signing.
            </span>
          </div>
        </div>
      )}

      {faucetNotice && (
        <div className="border-b border-[#22c55e]/40 bg-[#22c55e]/10 px-6 py-2">
          <div className="mx-auto max-w-7xl flex items-center justify-between font-mono text-xs text-[#22c55e]">
            <span>{faucetNotice}</span>
            <button onClick={() => setFaucetNotice(null)} className="text-[#a7a7a7] hover:text-white">
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Stellar Protocol Hero Chapter */}
      <section className="relative border-b border-[#262626] bg-[#050507] py-12">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="flex items-center space-x-2 text-[11px] font-mono uppercase tracking-widest text-[#fdda24]">
                <span>STELLAR {targetNetwork}</span>
                <span>•</span>
                <span>SOROBAN SEP-41 TOKEN ESCROW</span>
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl text-white uppercase">
                Stellar Ecosystem <span className="text-[#fdda24]">Prediction</span> Markets
              </h1>
              <p className="mt-4 text-sm text-[#898989] leading-relaxed max-w-2xl">
                Non-custodial parimutuel prediction markets built natively on Stellar Soroban.
                Forecast Stellar protocol upgrades, Soroban DeFi liquidity, ecosystem adoption, and RWA anchor volume with real SEP-41 token escrow and sub-second finality.
              </p>
            </div>

            {/* Live Stellar Soroban Telemetry Panel */}
            <div
              className="border border-[#262626] bg-[#0a0a0c] px-4 py-3 font-mono text-[11px] space-y-1.5 min-w-[290px]"
              style={{ borderRadius: '2px' }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[#757575] flex items-center space-x-1.5">
                  <Activity className="h-3 w-3 text-[#fdda24]" />
                  <span>STELLAR FEED</span>
                </span>
                <span className={dataSource === 'live' ? 'text-[#22c55e] font-bold' : 'text-[#fdda24]'}>
                  {dataSource === 'live' ? 'LIVE INDEXER' : `SOROBAN ${targetNetwork}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#757575]">INDEXED LEDGER</span>
                <span className="text-white">
                  {backendHealth?.indexer?.enabled
                    ? `#${backendHealth.indexer.last_ledger || 'SYNCING'}`
                    : 'DIRECT RPC'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#757575]">CONTRACT ID</span>
                <a
                  href={explorerContractUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#fdda24] hover:underline inline-flex items-center space-x-1"
                >
                  <span>
                    {POLAI_CONFIG.contractId.slice(0, 6)}...{POLAI_CONFIG.contractId.slice(-4)}
                  </span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#757575]">COLLATERAL SAC</span>
                <a
                  href={explorerContractUrl(POLAI_CONFIG.collateralTokenId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#a7a7a7] hover:text-[#fdda24] inline-flex items-center space-x-1"
                >
                  <span>
                    {POLAI_CONFIG.collateralSymbol} ({POLAI_CONFIG.collateralTokenId.slice(0, 4)}...
                    {POLAI_CONFIG.collateralTokenId.slice(-4)})
                  </span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl flex-1 px-6 py-8 w-full">
        {/* Top View Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#1a1a1a]">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('markets')}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                activeTab === 'markets'
                  ? 'bg-[#fdda24] text-black'
                  : 'border border-[#262626] bg-[#0a0a0c] text-[#898989] hover:text-white'
              }`}
              style={{ borderRadius: '2px' }}
            >
              Stellar Markets ({markets.length})
            </button>
            <button
              onClick={() => setActiveTab('positions')}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                activeTab === 'positions'
                  ? 'bg-[#fdda24] text-black'
                  : 'border border-[#262626] bg-[#0a0a0c] text-[#898989] hover:text-white'
              }`}
              style={{ borderRadius: '2px' }}
            >
              My Positions ({positions.length})
            </button>
          </div>

          <button
            onClick={() => {
              loadMarkets();
              if (wallet) {
                loadBalances(wallet.address);
                loadPositions(wallet.address);
              }
            }}
            className="text-xs font-mono uppercase text-[#898989] hover:text-[#fdda24] inline-flex items-center space-x-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingMarkets ? 'animate-spin text-[#fdda24]' : ''}`} />
            <span>Sync Ledger</span>
          </button>
        </div>

        {activeTab === 'markets' ? (
          <>
            {/* Stellar Category Controls & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6">
              <div className="flex items-center space-x-1 overflow-x-auto">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? 'bg-white text-black'
                        : 'bg-transparent text-[#898989] hover:text-white'
                    }`}
                    style={{ borderRadius: '2px' }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5e5e5e]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter Stellar markets..."
                  className="w-full border border-[#262626] bg-[#0a0a0c] py-2 pl-9 pr-3 text-xs text-white placeholder-[#5e5e5e] focus:border-[#fdda24] focus:outline-none font-mono"
                  style={{ borderRadius: '2px' }}
                />
              </div>
            </div>

            {/* Markets Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMarkets.map((market) => {
                const canResolve =
                  wallet !== null &&
                  (wallet.address === market.resolver ||
                    wallet.address === POLAI_CONFIG.adminAddress);
                return (
                  <MarketCard
                    key={market.id}
                    market={market}
                    nowMs={nowMs}
                    canResolve={canResolve}
                    onSelect={handleOpenTrade}
                    onResolve={setResolveTarget}
                  />
                );
              })}
            </div>

            {filteredMarkets.length === 0 && (
              <div className="text-center py-20 text-[#5e5e5e] text-xs font-mono uppercase tracking-widest">
                No active Stellar prediction markets matched your filter.
              </div>
            )}
          </>
        ) : (
          <PortfolioPanel
            wallet={wallet}
            positions={positions}
            markets={markets}
            loading={loadingPositions}
            onRefresh={() => wallet && loadPositions(wallet.address)}
            onClaimed={handlePositionClaimed}
            onConnectWallet={() => setIsWalletOpen(true)}
          />
        )}
      </main>

      {/* Polai Stellar Global Footer */}
      <footer className="border-t border-[#262626] bg-[#000000] py-12 text-xs text-[#757575]">
        <div className="mx-auto max-w-7xl px-6 grid grid-cols-2 md:grid-cols-4 gap-8 pb-8 border-b border-[#1a1a1a]">
          <div>
            <div className="font-bold text-white uppercase tracking-wider mb-3">Soroban Protocol</div>
            <ul className="space-y-2 text-[#898989]">
              <li>
                <a
                  href={explorerContractUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#fdda24]"
                >
                  Stellar Expert Contract
                </a>
              </li>
              <li>
                <a
                  href={stellarLabContractUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#fdda24]"
                >
                  Inspect in Stellar Lab
                </a>
              </li>
              <li>
                <a
                  href={explorerContractUrl(POLAI_CONFIG.collateralTokenId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#fdda24]"
                >
                  SEP-41 XLM Escrow SAC
                </a>
              </li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-white uppercase tracking-wider mb-3">Stellar Ecosystem</div>
            <ul className="space-y-2 text-[#898989]">
              <li><a href="https://stellar.org" target="_blank" rel="noopener noreferrer" className="hover:text-[#fdda24]">Stellar Network</a></li>
              <li><a href="https://developers.stellar.org" target="_blank" rel="noopener noreferrer" className="hover:text-[#fdda24]">Soroban Developer Docs</a></li>
              <li><a href="https://drips.network/wave" target="_blank" rel="noopener noreferrer" className="hover:text-[#fdda24]">Drips Stellar Wave</a></li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-white uppercase tracking-wider mb-3">Open Source</div>
            <ul className="space-y-2 text-[#898989]">
              <li><a href="https://github.com/polaiLabs/polai-contracts" target="_blank" rel="noopener noreferrer" className="hover:text-[#fdda24]">polai-contracts (Rust)</a></li>
              <li><a href="https://github.com/polaiLabs/polai-backend" target="_blank" rel="noopener noreferrer" className="hover:text-[#fdda24]">polai-backend (Go Indexer)</a></li>
              <li><a href="https://github.com/polaiLabs/polai-frontend" target="_blank" rel="noopener noreferrer" className="hover:text-[#fdda24]">polai-frontend (Next.js)</a></li>
            </ul>
          </div>
          <div>
            <div className="font-bold text-white uppercase tracking-wider mb-3">Built for Stellar</div>
            <p className="text-[11px] leading-relaxed text-[#757575]">
              Open-source Soroban prediction infrastructure settling exclusively on the Stellar ledger with SEP-41 collateral escrow, Freighter/Albedo/xBull signing, and real-time XDR event indexing.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-6 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-[#5e5e5e] font-mono">
          <div>© 2026 POLAI LABS • BUILT ON STELLAR SOROBAN</div>
          <div className="mt-2 sm:mt-0">MIT OPEN SOURCE LICENSE • STELLAR {targetNetwork}</div>
        </div>
      </footer>

      {/* Modals */}
      <TradeModal
        key={`${selectedMarket?.id ?? 'none'}-${selectedSide}-${isTradeOpen}`}
        market={selectedMarket}
        initialOutcome={selectedSide}
        isOpen={isTradeOpen}
        onClose={() => setIsTradeOpen(false)}
        wallet={wallet}
        userBalance={primaryBalance}
        onRequireWallet={() => setIsWalletOpen(true)}
        onTradeSuccess={handleTradeSuccess}
      />

      <CreateMarketModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        wallet={wallet}
        onRequireWallet={() => setIsWalletOpen(true)}
        onCreated={handleMarketCreated}
      />

      <ResolveModal
        market={resolveTarget}
        isOpen={resolveTarget !== null}
        onClose={() => setResolveTarget(null)}
        wallet={wallet}
        onResolved={handleMarketResolved}
      />

      <WalletModal
        isOpen={isWalletOpen}
        onClose={() => setIsWalletOpen(false)}
        onConnect={handleWalletConnect}
      />
    </div>
  );
}
