'use client';

import React, { useState } from 'react';
import { Market, WalletSession } from '@/lib/types';
import { StellarBalance } from '@/lib/stellar-balance';
import { POLAI_CONFIG, explorerTxUrl } from '@/lib/config';
import { placeBetOnChain } from '@/lib/soroban';
import { recordBetApi } from '@/lib/api';
import { TrendingUp, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

interface TradeModalProps {
  market: Market | null;
  initialOutcome?: 'YES' | 'NO';
  isOpen: boolean;
  onClose: () => void;
  wallet: WalletSession | null;
  userBalance?: StellarBalance;
  onRequireWallet: () => void;
  onTradeSuccess: (marketId: number, outcome: 'YES' | 'NO', amountUnits: number, txHash: string) => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  market,
  initialOutcome = 'YES',
  isOpen,
  onClose,
  wallet,
  userBalance = { asset: POLAI_CONFIG.collateralSymbol, balance: '0.00' },
  onRequireWallet,
  onTradeSuccess,
}) => {
  const [outcome, setOutcome] = useState<'YES' | 'NO'>(initialOutcome);
  const [amount, setAmount] = useState<string>('10');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedTx, setConfirmedTx] = useState<string | null>(null);

  if (!isOpen || !market) return null;

  const totalPool = market.total_yes_amount + market.total_no_amount;
  const yesShare = totalPool > 0 ? market.total_yes_amount / totalPool : 0.5;
  const yesPrice = yesShare;
  const noPrice = 1 - yesShare;

  const numericAmount = parseFloat(amount) || 0;
  const amountStroops = Math.round(numericAmount * POLAI_CONFIG.stroopsPerUnit);

  // Post-trade parimutuel projection: (stake * (totalPool + stake)) / (sidePool + stake)
  const sidePoolStroops = outcome === 'YES' ? market.total_yes_amount : market.total_no_amount;
  const newTotalPool = totalPool + amountStroops;
  const newSidePool = sidePoolStroops + amountStroops;
  const projectedPayoutUnits =
    numericAmount > 0 && newSidePool > 0
      ? ((amountStroops * newTotalPool) / newSidePool) / POLAI_CONFIG.stroopsPerUnit
      : 0;
  const potentialProfit = projectedPayoutUnits - numericAmount;
  const roiPct = numericAmount > 0 ? (potentialProfit / numericAmount) * 100 : 0;

  const handleConfirm = async () => {
    if (!wallet) {
      onRequireWallet();
      return;
    }
    if (numericAmount <= 0 || amountStroops <= 0) {
      setErrorMessage('Enter a stake amount greater than zero.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setConfirmedTx(null);

    try {
      const { txHash } = await placeBetOnChain({
        user: wallet.address,
        marketId: market.id,
        outcome,
        amountStroops,
        walletId: wallet.walletId,
        onStatus: setStatusMessage,
      });

      setConfirmedTx(txHash);
      setStatusMessage('Recording confirmed bet in Polai API...');

      try {
        await recordBetApi({
          market_id: market.id,
          user: wallet.address,
          outcome,
          amount: amountStroops,
          tx_hash: txHash,
        });
      } catch {
        // The backend Soroban event indexer will also reconcile bet_new automatically
      }

      onTradeSuccess(market.id, outcome, numericAmount, txHash);

      setTimeout(() => {
        setConfirmedTx(null);
        setStatusMessage('');
        onClose();
      }, 1800);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Soroban transaction failed.');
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
            <TrendingUp className="h-4 w-4 text-[#76b900]" />
            <h3 className="text-sm font-bold tracking-wider uppercase text-white">
              Execute Prediction Order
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

        <div className="mt-4">
          <span className="text-[11px] font-mono font-bold uppercase text-[#76b900] tracking-widest">
            MARKET #{market.id} • {market.category}
          </span>
          <h4 className="mt-1 text-base font-bold text-white leading-tight">
            {market.title}
          </h4>
        </div>

        {errorMessage && (
          <div
            className="mt-4 border border-[#e52020]/40 bg-[#e52020]/10 p-3 text-xs text-[#e52020] flex items-start space-x-2"
            style={{ borderRadius: '2px' }}
          >
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Outcome Toggle */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => setOutcome('YES')}
            className={`flex flex-col items-center justify-center p-4 transition-all border ${
              outcome === 'YES'
                ? 'border-[#76b900] bg-[#1a2800] text-[#76b900]'
                : 'border-[#262626] bg-[#000000] text-[#898989] hover:border-[#404040]'
            }`}
            style={{ borderRadius: '2px' }}
          >
            <span className="text-xs font-bold uppercase tracking-wider">BUY YES</span>
            <span className="text-xl font-bold font-mono mt-1 text-white">${yesPrice.toFixed(2)}</span>
            <span className="text-[11px] font-mono text-[#898989] mt-0.5">
              {(yesPrice * 100).toFixed(0)}% Implied
            </span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => setOutcome('NO')}
            className={`flex flex-col items-center justify-center p-4 transition-all border ${
              outcome === 'NO'
                ? 'border-[#76b900] bg-[#1a2800] text-[#76b900]'
                : 'border-[#262626] bg-[#000000] text-[#898989] hover:border-[#404040]'
            }`}
            style={{ borderRadius: '2px' }}
          >
            <span className="text-xs font-bold uppercase tracking-wider">BUY NO</span>
            <span className="text-xl font-bold font-mono mt-1 text-white">${noPrice.toFixed(2)}</span>
            <span className="text-[11px] font-mono text-[#898989] mt-0.5">
              {(noPrice * 100).toFixed(0)}% Implied
            </span>
          </button>
        </div>

        {/* Amount Input */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-mono text-[#898989] mb-1.5">
            <span className="uppercase tracking-wider">
              Escrow Stake ({POLAI_CONFIG.collateralSymbol})
            </span>
            <span>
              AVAILABLE: {userBalance.balance} {userBalance.asset}
            </span>
          </div>
          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              disabled={loading}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full border border-[#262626] bg-black py-2.5 pl-3.5 pr-32 font-mono text-sm text-white focus:border-[#76b900] focus:outline-none"
              style={{ borderRadius: '2px' }}
              placeholder="0.00"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex space-x-1">
              {['5', '25', '100'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={loading}
                  onClick={() => setAmount(preset)}
                  className="bg-[#1a1a1a] px-2 py-0.5 font-mono text-xs text-[#a7a7a7] hover:bg-[#262626] hover:text-white"
                  style={{ borderRadius: '2px' }}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Trade Summary */}
        <div
          className="mt-5 space-y-2 border border-[#262626] bg-black p-3.5 font-mono text-xs text-[#898989]"
          style={{ borderRadius: '2px' }}
        >
          <div className="flex justify-between">
            <span>ESCROW DEPOSIT:</span>
            <span className="text-white">
              {numericAmount.toFixed(2)} {POLAI_CONFIG.collateralSymbol} ({outcome})
            </span>
          </div>
          <div className="flex justify-between">
            <span>PROJECTED WINNING PAYOUT:</span>
            <span className="text-[#76b900] font-bold">
              {projectedPayoutUnits.toFixed(2)} {POLAI_CONFIG.collateralSymbol} (+{roiPct.toFixed(1)}%)
            </span>
          </div>
          <div className="flex justify-between">
            <span>STELLAR PROTOCOL FEE:</span>
            <span className="text-[#898989]">&lt; 0.001 XLM</span>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6">
          {confirmedTx ? (
            <div
              className="flex items-center justify-between border border-[#76b900] bg-[#1a2800] px-4 py-3 text-[#76b900]"
              style={{ borderRadius: '2px' }}
            >
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4" />
                <span className="font-bold text-xs uppercase tracking-wider">
                  Finalized on Soroban
                </span>
              </div>
              <a
                href={explorerTxUrl(confirmedTx)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 font-mono text-xs underline"
              >
                <span>Explorer</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <button
              onClick={handleConfirm}
              disabled={loading || numericAmount <= 0}
              className="nv-btn-primary w-full py-3 text-xs tracking-wider uppercase disabled:opacity-40"
            >
              {loading
                ? statusMessage || 'Signing & Submitting on Soroban...'
                : wallet
                ? `Sign & Stake ${numericAmount} ${POLAI_CONFIG.collateralSymbol} (${outcome})`
                : 'Connect Wallet to Place Order'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
