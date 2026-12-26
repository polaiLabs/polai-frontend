'use client';

import React, { useState } from 'react';
import { Market, WalletSession } from '@/lib/types';
import { resolveMarketOnChain } from '@/lib/soroban';
import { resolveMarketApi } from '@/lib/api';
import { explorerTxUrl } from '@/lib/config';
import { ShieldCheck, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

interface ResolveModalProps {
  market: Market | null;
  isOpen: boolean;
  onClose: () => void;
  wallet: WalletSession | null;
  onResolved: (market: Market) => void;
}

export const ResolveModal: React.FC<ResolveModalProps> = ({
  market,
  isOpen,
  onClose,
  wallet,
  onResolved,
}) => {
  const [outcome, setOutcome] = useState<'YES' | 'NO' | 'INVALID'>('YES');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  if (!isOpen || !market) return null;

  const handleResolve = async () => {
    if (!wallet) return;

    setLoading(true);
    setError(null);
    setTxHash(null);

    try {
      const chainRes = await resolveMarketOnChain({
        caller: wallet.address,
        marketId: market.id,
        outcome,
        walletId: wallet.walletId,
        onStatus: setStatusMessage,
      });

      setTxHash(chainRes.txHash);
      setStatusMessage('Updating resolution state in Polai Stellar API...');

      let updated: Market;
      try {
        updated = await resolveMarketApi(market.id, {
          caller: wallet.address,
          outcome,
          tx_hash: chainRes.txHash,
        });
      } catch {
        updated = {
          ...market,
          outcome,
          resolved_at: new Date().toISOString(),
        };
      }

      onResolved(updated);
      setTimeout(() => {
        setTxHash(null);
        setStatusMessage('');
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve market on-chain.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
      <div
        className="relative w-full max-w-md border border-[#262626] bg-[#0a0a0c] p-6 text-white shadow-2xl"
        style={{ borderRadius: '2px' }}
      >
        <div className="st-corner-accent" />

        <div className="flex items-center justify-between pb-4 border-b border-[#262626]">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="h-4 w-4 text-[#fdda24]" />
            <h3 className="text-sm font-bold tracking-wider uppercase text-white">
              Resolve Soroban Market #{market.id}
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-[#757575] hover:text-white text-sm"
          >
            ✕
          </button>
        </div>

        <p className="mt-4 text-sm font-bold text-white leading-snug">{market.title}</p>
        <p className="mt-1 text-xs text-[#898989]">{market.description}</p>

        {error && (
          <div
            className="mt-4 border border-[#ef4444]/40 bg-[#ef4444]/10 p-3 text-xs text-[#ef4444] flex items-start space-x-2"
            style={{ borderRadius: '2px' }}
          >
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2">
          {(['YES', 'NO', 'INVALID'] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setOutcome(opt)}
              className={`border py-3 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                outcome === opt
                  ? 'border-[#fdda24] bg-[#fdda24]/15 text-[#fdda24]'
                  : 'border-[#262626] bg-black text-[#898989] hover:border-[#404040]'
              }`}
              style={{ borderRadius: '2px' }}
            >
              {opt}
            </button>
          ))}
        </div>

        <p className="mt-3 text-[11px] font-mono text-[#757575]">
          {outcome === 'INVALID'
            ? 'INVALID refunds 100% of escrowed Stellar SAC collateral to every participant.'
            : `Settling as ${outcome} unlocks proportional parimutuel claims for ${outcome} bettors.`}
        </p>

        <div className="mt-5">
          {txHash ? (
            <div
              className="border border-[#22c55e] bg-[#22c55e]/15 p-3 text-xs text-[#22c55e] flex items-center justify-between"
              style={{ borderRadius: '2px' }}
            >
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4" />
                <span className="font-bold uppercase tracking-wider">Resolved on Soroban</span>
              </div>
              <a
                href={explorerTxUrl(txHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 underline font-mono"
              >
                <span>Stellar Expert</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <button
              onClick={handleResolve}
              disabled={loading}
              className="st-btn-primary w-full py-3 text-xs tracking-wider uppercase disabled:opacity-40"
            >
              {loading ? statusMessage || 'Settling on Soroban...' : `Finalize Resolution (${outcome})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
