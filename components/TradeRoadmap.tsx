import React from 'react';
import { TradeGoal, TradeRecord } from '../types';
import { CheckCircle, AlertCircle, TrendingUp, Circle } from 'lucide-react';

interface Props {
  goal: TradeGoal;
  tradeHistory: TradeRecord[];
}

const TradeRoadmap: React.FC<Props> = ({ goal, tradeHistory }) => {
  const plan = [];
  
  // 1. Process Past Trades
  for (let i = 0; i < tradeHistory.length; i++) {
    const record = tradeHistory[i];
    // Reconstruct balance for display (approximate or tracked)
    plan.push({
      step: i + 1,
      requiredStake: record.stake,
      targetBal: '-', // Past targets irrelevant now
      result: record.result,
      profit: record.result === 'WIN' ? record.payout - record.stake : -record.stake,
      status: record.result === 'WIN' ? 'WON' : 'LOST',
      isPast: true
    });
  }

  // 2. Calculate Future Path
  const remainingTrades = goal.maxTrades - goal.currentTradeCount;
  let currentProjection = goal.currentBalance;

  if (remainingTrades > 0 && currentProjection < goal.targetBalance) {
    // Calculate required growth rate per trade to reach target
    const totalGrowthNeeded = goal.targetBalance / Math.max(1, currentProjection);
    const growthRatePerTrade = Math.pow(totalGrowthNeeded, 1 / remainingTrades);
    
    // Payout multiplier (e.g., 1.82 for 82% payout)
    // To grow by factor G, we need stake S such that:
    // Balance_new = Balance_old + (S * Payout%) = Balance_old * G
    // S * Payout% = Balance_old * (G - 1)
    // S = Balance_old * (G - 1) / Payout%

    const payoutDecimal = goal.payoutPercentage / 100;

    for (let i = 0; i < remainingTrades; i++) {
      const stepIndex = goal.currentTradeCount + i + 1;
      
      const requiredGrowth = currentProjection * (growthRatePerTrade - 1);
      const requiredStake = requiredGrowth / payoutDecimal;
      const nextBalance = currentProjection * growthRatePerTrade;

      plan.push({
        step: stepIndex,
        requiredStake: requiredStake,
        targetBal: nextBalance,
        result: null,
        profit: nextBalance - currentProjection,
        status: i === 0 ? 'CURRENT' : 'PENDING',
        isPast: false
      });

      currentProjection = nextBalance;
    }
  }

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden mt-6 shadow-xl">
      <div className="p-4 border-b border-slate-700 bg-slate-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
        <div>
            <h3 className="font-bold text-slate-200 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Compounding Roadmap
            </h3>
            <p className="text-xs text-slate-500 mt-1">
                Dynamic plan to reach <span className="text-emerald-400">₹{goal.targetBalance.toLocaleString()}</span> from current balance.
            </p>
        </div>
        <div className="bg-slate-800 px-3 py-1 rounded text-xs font-mono text-blue-300 border border-slate-700">
            {remainingTrades} Trades Remaining
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-900 text-slate-400 uppercase text-xs font-semibold tracking-wider">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Rec. Stake</th>
              <th className="px-4 py-3">Est. Profit</th>
              <th className="px-4 py-3">Balance Goal</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {plan.map((row) => (
              <tr 
                key={row.step} 
                className={`${
                  row.status === 'CURRENT' ? 'bg-blue-600/10' : 
                  row.isPast ? 'bg-slate-800/50 opacity-70' : 'hover:bg-slate-700/30'
                } transition-colors`}
              >
                <td className="px-4 py-3 font-mono text-slate-500">
                    {row.step < 10 ? `0${row.step}` : row.step}
                </td>
                <td className="px-4 py-3">
                    <span className={`font-mono font-medium ${row.status === 'CURRENT' ? 'text-yellow-400 text-lg' : 'text-slate-300'}`}>
                        ₹{Math.ceil(row.requiredStake).toLocaleString()}
                    </span>
                    {row.status === 'CURRENT' && <span className="block text-[10px] text-yellow-500/80">REQUIRED</span>}
                </td>
                <td className="px-4 py-3 text-slate-400">
                   {row.isPast ? (
                     <span className={row.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {row.profit >= 0 ? '+' : ''}{Math.floor(row.profit).toLocaleString()}
                     </span>
                   ) : (
                     <span className="text-emerald-500/60">+₹{Math.floor(row.profit).toLocaleString()}</span>
                   )}
                </td>
                <td className="px-4 py-3 font-mono text-emerald-400/90">
                    {typeof row.targetBal === 'number' ? `₹${Math.floor(row.targetBal).toLocaleString()}` : row.targetBal}
                </td>
                <td className="px-4 py-3">
                    {row.status === 'WON' && <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-bold uppercase"><CheckCircle className="w-3 h-3"/> Won</span>}
                    {row.status === 'LOST' && <span className="inline-flex items-center gap-1 text-red-400 text-xs font-bold uppercase"><AlertCircle className="w-3 h-3"/> Lost</span>}
                    {row.status === 'CURRENT' && <span className="inline-flex items-center gap-1 text-blue-400 text-xs font-bold uppercase animate-pulse"><Circle className="w-3 h-3 fill-current"/> Next Trade</span>}
                    {row.status === 'PENDING' && <span className="text-slate-600 text-xs uppercase font-medium">Upcoming</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TradeRoadmap;