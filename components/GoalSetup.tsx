
import React, { useState } from 'react';
import { GoalType, TradeGoal } from '../types';
import { Target, Settings, TrendingUp } from 'lucide-react';

interface Props {
  onSetGoal: (goal: TradeGoal) => void;
}

const GoalSetup: React.FC<Props> = ({ onSetGoal }) => {
  const [mode, setMode] = useState<GoalType>(GoalType.CONSERVATIVE);
  const [start, setStart] = useState(1000);
  const [target, setTarget] = useState(10000);
  const [trades, setTrades] = useState(20);
  const [payout, setPayout] = useState(82);

  const applyPreset = (type: GoalType) => {
    setMode(type);
    if (type === GoalType.CONSERVATIVE) {
      setStart(1000);
      setTarget(10000);
      setTrades(20);
    } else if (type === GoalType.AGGRESSIVE) {
      setStart(10000);
      setTarget(100000);
      setTrades(15);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSetGoal({
      startBalance: start,
      targetBalance: target,
      maxTrades: trades,
      currentTradeCount: 0,
      currentBalance: start,
      payoutPercentage: payout,
      startTime: Date.now()
    });
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-xl">
      <div className="flex items-center gap-2 mb-6 text-emerald-400">
        <Target className="w-6 h-6" />
        <h2 className="text-xl font-bold">Trading Mission Control</h2>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <button
          onClick={() => applyPreset(GoalType.CONSERVATIVE)}
          className={`p-3 rounded-lg border text-sm font-medium transition-all ${
            mode === GoalType.CONSERVATIVE
              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
              : 'bg-slate-900 border-slate-700 hover:border-slate-500'
          }`}
        >
          Conservative
          <span className="block text-xs opacity-60 mt-1">1k → 10k (20 Trades)</span>
        </button>
        <button
          onClick={() => applyPreset(GoalType.AGGRESSIVE)}
          className={`p-3 rounded-lg border text-sm font-medium transition-all ${
            mode === GoalType.AGGRESSIVE
              ? 'bg-amber-500/20 border-amber-500 text-amber-300'
              : 'bg-slate-900 border-slate-700 hover:border-slate-500'
          }`}
        >
          Aggressive
          <span className="block text-xs opacity-60 mt-1">10k → 1L (15 Trades)</span>
        </button>
        <button
          onClick={() => setMode(GoalType.CUSTOM)}
          className={`p-3 rounded-lg border text-sm font-medium transition-all ${
            mode === GoalType.CUSTOM
              ? 'bg-blue-500/20 border-blue-500 text-blue-300'
              : 'bg-slate-900 border-slate-700 hover:border-slate-500'
          }`}
        >
          Custom
          <span className="block text-xs opacity-60 mt-1">Define your own</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Start Balance</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-500">₹</span>
              <input
                type="number"
                value={start}
                onChange={(e) => setStart(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2 pl-8 pr-4 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Target Balance</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-500">₹</span>
              <input
                type="number"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2 pl-8 pr-4 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
           <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Max Trades</label>
            <div className="relative">
              <TrendingUp className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input
                type="number"
                value={trades}
                onChange={(e) => setTrades(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2 pl-10 pr-4 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Avg Payout %</label>
            <div className="relative">
              <Settings className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input
                type="number"
                value={payout}
                onChange={(e) => setPayout(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2 pl-10 pr-4 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="md:col-span-2 w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3 rounded-lg shadow-lg transform transition active:scale-95"
        >
          Initialize Trading Session
        </button>
      </form>
    </div>
  );
};

export default GoalSetup;