'use client';

import React from 'react';
import { Market } from '@/lib/types';
import { POLAI_CONFIG, explorerAccountUrl } from '@/lib/config';
import { Clock, ShieldCheck, ExternalLink } from 'lucide-react';

interface MarketCardProps {
  market: Market;
  nowMs?: number | null;
  canResolve?: boolean;
  onSelect: (market: Market, side: 'YES' | 'NO') => void;
  onResolve?: (market: Market) => void;
}

function formatDeadlineLabel(
  deadlineIso: string,
  nowMs: number | null
): { label: string; expired: boolean } {
  const ts = Date.parse(deadlineIso);
  if (Number.isNaN(ts)) return { label: 'ACTIVE RUN', expired: false };
  if (nowMs === null) {
    return { label: `ENDS ${deadlineIso.slice(0, 10)}`, expired: false };
  }
  const diffMs = ts - nowMs;
  if (diffMs <= 0) return { label: 'BETTING CLOSED', expired: true };
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return { label: `${days}D ${hours}H LEFT`, expired: false };
  const mins = Math.max(1, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));
  return { label: `${hours}H ${mins}M LEFT`, expired: false };
}

export const MarketCard: React.FC<MarketCardProps> = ({
  market,
  nowMs = null,
  canResolve = false,
  onSelect,
  onResolve,
}) => {
  const totalPool = market.total_yes_amount + market.total_no_amount;
  const yesShare = totalPool > 0 ? (market.total_yes_amount / totalPool) * 100 : 50;
  const noShare = 100 - yesShare;
  const totalVolUnits = totalPool / POLAI_CONFIG.stroopsPerUnit;
  const { label: deadlineLabel, expired } = formatDeadlineLabel(market.deadline, nowMs);
  const isResolved = market.outcome !== 'PENDING';
  const tradingClosed = isResolved || expired;

  const formattedVol =
    totalVolUnits >= 1000
      ? `${(totalVolUnits / 1000).toFixed(1)}K`
      : totalVolUnits.toFixed(1);

  return (
    <div className="st-card flex flex-col justify-between p-6 transition-all duration-150">
      {/* Polai Stellar Gold corner accent */}
      <div className="st-corner-accent" />

      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#fdda24]">
            {market.category}
          </span>
          {isResolved ? (
            <span className="border border-[#fdda24] bg-[#fdda24]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#fdda24]">
              RESOLVED: {market.outcome}
            </span>
          ) : (
            <div className="flex items-center space-x-1.5 text-xs font-mono text-[#898989]">
              <Clock className="h-3 w-3" />
              <span>{deadlineLabel}</span>
            </div>
          )}
        </div>

        <h3 className="mt-3 text-lg font-bold text-white leading-tight">
          {market.title}
        </h3>

        <p className="mt-2 text-sm text-[#a7a7a7] leading-relaxed line-clamp-2">
          {market.description}
        </p>

        <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-[#6b6b6b]">
          <span>SOROBAN #{market.id}</span>
          {market.resolver && (
            <a
              href={explorerAccountUrl(market.resolver)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 hover:text-[#fdda24]"
              title="Inspect designated Stellar resolver on Stellar Expert"
            >
              <span>
                RESOLVER {market.resolver.slice(0, 4)}...{market.resolver.slice(-4)}
              </span>
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
        </div>
      </div>

      <div className="mt-5 border-t border-[#262626] pt-4">
        {/* Parimutuel Probability Bar */}
        <div className="flex items-center justify-between text-xs font-mono font-bold mb-1.5">
          <span className="text-[#22c55e]">{yesShare.toFixed(0)}% YES</span>
          <span className="text-[#a7a7a7]">{noShare.toFixed(0)}% NO</span>
        </div>
        <div className="h-1.5 w-full bg-[#1a1a1a] flex">
          <div
            className="h-full bg-[#22c55e] transition-all duration-300"
            style={{ width: `${yesShare}%` }}
          />
          <div
            className="h-full bg-[#404040] transition-all duration-300"
            style={{ width: `${noShare}%` }}
          />
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-xs font-mono text-[#898989]">
            POOL: {formattedVol} {POLAI_CONFIG.collateralSymbol}
          </span>

          <div className="flex items-center space-x-2">
            {!isResolved && canResolve && onResolve && (
              <button
                onClick={() => onResolve(market)}
                title="Settle market as designated Stellar resolver"
                className="border border-[#404040] bg-black px-2.5 py-1.5 text-[11px] font-mono font-bold uppercase text-[#a7a7a7] hover:border-[#fdda24] hover:text-[#fdda24] flex items-center space-x-1"
                style={{ borderRadius: '2px' }}
              >
                <ShieldCheck className="h-3 w-3" />
                <span>Resolve</span>
              </button>
            )}

            {!tradingClosed ? (
              <>
                <button
                  onClick={() => onSelect(market, 'YES')}
                  className="st-btn-yes px-3 py-1.5 text-xs tracking-wider uppercase"
                >
                  YES ${(yesShare / 100).toFixed(2)}
                </button>
                <button
                  onClick={() => onSelect(market, 'NO')}
                  className="st-btn-no px-3 py-1.5 text-xs tracking-wider uppercase"
                >
                  NO ${(noShare / 100).toFixed(2)}
                </button>
              </>
            ) : (
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#5e5e5e]">
                {isResolved ? 'SETTLED' : 'AWAITING RESOLVER'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
