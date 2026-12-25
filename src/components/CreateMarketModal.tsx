'use client';

import React, { useState } from 'react';
import { WalletSession, Market } from '@/lib/types';
import { createMarketOnChain } from '@/lib/soroban';
import { createMarketApi } from '@/lib/api';
import { explorerTxUrl } from '@/lib/config';
import { PlusSquare, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

interface CreateMarketModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallet: WalletSession | null;
  onRequireWallet: () => void;
  onCreated: (market: Market) => void;
}

const CATEGORIES = ['Crypto', 'AI/Tech', 'Gaming', 'Governance'];

export const CreateMarketModal: React.FC<CreateMarketModalProps> = ({
  isOpen,
  onClose,
  wallet,
  onRequireWallet,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Crypto');
  const [resolver, setResolver] = useState('');
  const [deadlineInput, setDeadlineInput] = useState('2026-12-31T23:59');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallet) {
      onRequireWallet();
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (!trimmedTitle) {
      setError('Market question is required.');
      return;
    }

    const deadlineMs = new Date(deadlineInput).getTime();
    const deadlineUnix = Math.floor(deadlineMs / 1000);
    if (!Number.isFinite(deadlineUnix) || deadlineUnix <= Math.floor(Date.now() / 1000)) {
      setError('Deadline must be set in the future.');
      return;
    }

    const resolverAddr = resolver.trim() || wallet.address;

    setLoading(true);
    setError(null);
    setTxHash(null);

    try {
      const chainRes = await createMarketOnChain({
        creator: wallet.address,
        resolver: resolverAddr,
        title: trimmedTitle,
        description: trimmedDesc || 'Settled on-chain via designated Soroban resolver.',
        deadlineUnix,
        walletId: wallet.walletId,
        onStatus: setStatusMessage,
      });

      setTxHash(chainRes.txHash);
      setStatusMessage('Indexing market in Polai API...');

      let createdMarket: Market;
      try {
        createdMarket = await createMarketApi({
          id: chainRes.marketId || undefined,
          creator: wallet.address,
          resolver: resolverAddr,
          title: trimmedTitle,
          description: trimmedDesc || 'Settled on-chain via designated Soroban resolver.',
          category,
          deadline: deadlineUnix,
        });
      } catch {
        createdMarket = {
          id: chainRes.marketId || Date.now(),
          creator: wallet.address,
          resolver: resolverAddr,
          title: trimmedTitle,
          description: trimmedDesc || 'Settled on-chain via designated Soroban resolver.',
          category,
          deadline: new Date(deadlineUnix * 1000).toISOString(),
          total_yes_amount: 0,
          total_no_amount: 0,
          outcome: 'PENDING',
          created_at: new Date().toISOString(),
        };
      }

      onCreated(createdMarket);
      setTimeout(() => {
        setTitle('');
        setDescription('');
        setResolver('');
        setTxHash(null);
        setStatusMessage('');
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create market on Soroban.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
      <div
        className="relative w-full max-w-lg border border-[#262626] bg-[#0d0d0d] p-6 text-white shadow-2xl"
        style={{ borderRadius: '2px' }}
      >
        <div className="nv-corner-square" />

        <div className="flex items-center justify-between pb-4 border-b border-[#262626]">
          <div className="flex items-center space-x-2">
            <PlusSquare className="h-4 w-4 text-[#76b900]" />
            <h3 className="text-sm font-bold tracking-wider uppercase text-white">
              Deploy Binary Market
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div
              className="border border-[#e52020]/40 bg-[#e52020]/10 p-3 text-xs text-[#e52020] flex items-start space-x-2"
              style={{ borderRadius: '2px' }}
            >
              <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-[#898989] mb-1.5">
              Prediction Question
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Will Stellar TVL surpass $1B before Q4?"
              className="w-full border border-[#262626] bg-black px-3 py-2 text-xs text-white placeholder-[#5e5e5e] focus:border-[#76b900] focus:outline-none"
              style={{ borderRadius: '2px' }}
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-[#898989] mb-1.5">
              Resolution Criteria
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Define exact data source and settlement criteria for YES / NO / INVALID..."
              className="w-full border border-[#262626] bg-black px-3 py-2 text-xs text-white placeholder-[#5e5e5e] focus:border-[#76b900] focus:outline-none"
              style={{ borderRadius: '2px' }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#898989] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-[#262626] bg-black px-3 py-2 text-xs text-white focus:border-[#76b900] focus:outline-none font-mono"
                style={{ borderRadius: '2px' }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#898989] mb-1.5">
                Betting Deadline (UTC)
              </label>
              <input
                type="datetime-local"
                value={deadlineInput}
                onChange={(e) => setDeadlineInput(e.target.value)}
                className="w-full border border-[#262626] bg-black px-3 py-2 text-xs text-white focus:border-[#76b900] focus:outline-none font-mono"
                style={{ borderRadius: '2px' }}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-[#898989] mb-1.5">
              Designated Resolver Address (defaults to connected wallet)
            </label>
            <input
              type="text"
              value={resolver}
              onChange={(e) => setResolver(e.target.value)}
              placeholder={wallet?.address || 'G...'}
              className="w-full border border-[#262626] bg-black px-3 py-2 font-mono text-xs text-white placeholder-[#5e5e5e] focus:border-[#76b900] focus:outline-none"
              style={{ borderRadius: '2px' }}
            />
          </div>

          {txHash ? (
            <div
              className="border border-[#76b900] bg-[#1a2800] p-3 text-xs text-[#76b900] flex items-center justify-between"
              style={{ borderRadius: '2px' }}
            >
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4" />
                <span className="font-bold uppercase tracking-wider">Market Deployed on Soroban</span>
              </div>
              <a
                href={explorerTxUrl(txHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 underline font-mono"
              >
                <span>TX</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="nv-btn-primary w-full py-3 text-xs tracking-wider uppercase disabled:opacity-40"
            >
              {loading ? statusMessage || 'Deploying on Soroban...' : 'Sign & Create Market'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
