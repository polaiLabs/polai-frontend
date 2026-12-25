'use client';

import React, { useState } from 'react';
import { Market, UserPosition, WalletSession } from '@/lib/types';
import { POLAI_CONFIG, explorerTxUrl } from '@/lib/config';
import { claimWinningsOnChain } from '@/lib/soroban';
import { claimPositionApi } from '@/lib/api';
import { Award, CheckCircle2, ExternalLink, AlertCircle, RefreshCw } from 'lucide-react';

interface PortfolioPanelProps {
  wallet: WalletSession | null;
  positions: UserPosition[];
  markets: Market[];
  loading: boolean;
  onRefresh: () => void;
  onClaimed: (marketId: number) => void;
  onConnectWallet: () => void;
}

interface GroupedPosition {
  marketId: number;
  market?: Market;
  outcome: 'YES' | 'NO';
  totalStroops: number;
  claimed: boolean;
  txHashes: string[];
}

export const PortfolioPanel: React.FC<PortfolioPanelProps> = ({
  wallet,
  positions,
  markets,
  loading,
  onRefresh,
  onClaimed,
  onConnectWallet,
}) => {
  const [claimingMarketId, setClaimingMarketId] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [claimedTxs, setClaimedTxs] = useState<Record<number, string>>({});

  if (!wallet) {
    return (
      <div className="nv-card p-10 text-center mt-8">
        <div className="nv-corner-square" />
        <p className="text-xs font-mono uppercase tracking-widest text-[#898989]">
          Connect your Stellar wallet to inspect open bets and claim escrowed Soroban payouts.
        </p>
        <button
          onClick={onConnectWallet}
          className="nv-btn-primary mt-5 px-5 py-2.5 text-xs uppercase tracking-wider"
        >
          Connect Wallet
        </button>
      </div>
    );
  }

  // Group user's bets per market (contract tracks aggregate position per (user, market_id))
  const marketMap = new Map<number, Market>(markets.map((m) => [m.id, m]));
  const groupedMap = new Map<number, GroupedPosition>();

  for (const pos of positions) {
    const existing = groupedMap.get(pos.market_id);
    if (existing) {
      existing.totalStroops += pos.amount;
      existing.claimed = existing.claimed && pos.claimed;
      existing.txHashes.push(pos.tx_hash);
    } else {
      groupedMap.set(pos.market_id, {
        marketId: pos.market_id,
        market: marketMap.get(pos.market_id),
        outcome: pos.outcome,
        totalStroops: pos.amount,
        claimed: pos.claimed,
        txHashes: [pos.tx_hash],
      });
    }
  }

  const grouped = Array.from(groupedMap.values());

  const computePayoutUnits = (item: GroupedPosition): number | null => {
    const m = item.market;
    if (!m || m.outcome === 'PENDING') return null;
    const totalPool = m.total_yes_amount + m.total_no_amount;
    if (m.outcome === 'INVALID') {
      return item.totalStroops / POLAI_CONFIG.stroopsPerUnit;
    }
    if (m.outcome !== item.outcome) return 0;
    const winningPool = m.outcome === 'YES' ? m.total_yes_amount : m.total_no_amount;
    if (winningPool <= 0) return 0;
    return ((item.totalStroops * totalPool) / winningPool) / POLAI_CONFIG.stroopsPerUnit;
  };

  const handleClaim = async (item: GroupedPosition) => {
    setClaimingMarketId(item.marketId);
    setErrorMsg(null);
    setStatusMsg('');

    try {
      const res = await claimWinningsOnChain({
        user: wallet.address,
        marketId: item.marketId,
        walletId: wallet.walletId,
        onStatus: setStatusMsg,
      });

      setClaimedTxs((prev) => ({ ...prev, [item.marketId]: res.txHash }));

      try {
        await claimPositionApi(item.marketId, {
          user: wallet.address,
          tx_hash: res.txHash,
        });
      } catch {
        // Indexer will also sync mkt_clm event asynchronously
      }

      onClaimed(item.marketId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Claim transaction failed.');
    } finally {
      setClaimingMarketId(null);
      setStatusMsg('');
    }
  };

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-mono uppercase tracking-widest text-[#898989]">
          Active &amp; Settled Positions ({grouped.length})
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="nv-btn-outline px-3 py-1.5 text-[11px] font-mono uppercase flex items-center space-x-1.5"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync</span>
        </button>
      </div>

      {errorMsg && (
        <div
          className="border border-[#e52020]/40 bg-[#e52020]/10 p-3 text-xs text-[#e52020] flex items-start space-x-2"
          style={{ borderRadius: '2px' }}
        >
          <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {grouped.length === 0 ? (
        <div className="nv-card p-10 text-center">
          <div className="nv-corner-square" />
          <p className="text-xs font-mono uppercase tracking-widest text-[#5e5e5e]">
            No positions recorded for {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {grouped.map((item) => {
            const stakeUnits = item.totalStroops / POLAI_CONFIG.stroopsPerUnit;
            const payoutUnits = computePayoutUnits(item);
            const isClaimable =
              !item.claimed &&
              item.market !== undefined &&
              item.market.outcome !== 'PENDING' &&
              payoutUnits !== null &&
              payoutUnits > 0;
            const claimTx = claimedTxs[item.marketId];

            return (
              <div key={item.marketId} className="nv-card p-5 flex flex-col justify-between">
                <div className="nv-corner-square" />
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase">
                    <span className="text-[#76b900]">
                      MARKET #{item.marketId} • {item.outcome}
                    </span>
                    <span
                      className={
                        item.market?.outcome === 'PENDING'
                          ? 'text-[#898989]'
                          : item.market?.outcome === item.outcome || item.market?.outcome === 'INVALID'
                          ? 'text-[#76b900]'
                          : 'text-[#e52020]'
                      }
                    >
                      {item.market ? `STATUS: ${item.market.outcome}` : 'SYNCING'}
                    </span>
                  </div>

                  <h4 className="mt-2 text-sm font-bold text-white leading-snug">
                    {item.market?.title || `On-Chain Market #${item.marketId}`}
                  </h4>

                  <div className="mt-4 grid grid-cols-2 gap-2 border border-[#262626] bg-black p-3 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-[#757575]">STAKED</div>
                      <div className="text-white font-bold mt-0.5">
                        {stakeUnits.toFixed(2)} {POLAI_CONFIG.collateralSymbol}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#757575]">
                        {item.market?.outcome === 'PENDING' ? 'SETTLEMENT' : 'PAYOUT'}
                      </div>
                      <div className="text-[#76b900] font-bold mt-0.5">
                        {payoutUnits === null
                          ? 'PENDING'
                          : `${payoutUnits.toFixed(2)} ${POLAI_CONFIG.collateralSymbol}`}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <a
                    href={explorerTxUrl(claimTx || item.txHashes[0])}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 text-[11px] font-mono text-[#898989] hover:text-[#76b900]"
                  >
                    <span>VIEW TX</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>

                  {item.claimed || claimTx ? (
                    <span className="inline-flex items-center space-x-1 text-xs font-mono font-bold text-[#76b900] uppercase">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>CLAIMED</span>
                    </span>
                  ) : isClaimable ? (
                    <button
                      onClick={() => handleClaim(item)}
                      disabled={claimingMarketId === item.marketId}
                      className="nv-btn-primary px-4 py-1.5 text-xs uppercase tracking-wider flex items-center space-x-1.5 disabled:opacity-40"
                    >
                      <Award className="h-3.5 w-3.5" />
                      <span>
                        {claimingMarketId === item.marketId
                          ? statusMsg || 'Claiming...'
                          : 'Claim Payout'}
                      </span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-mono uppercase text-[#5e5e5e]">
                      {item.market?.outcome === 'PENDING' ? 'ESCROWED' : 'NO PAYOUT'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
