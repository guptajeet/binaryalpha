
import React, { useState, useEffect } from 'react';
import GoalSetup from './components/GoalSetup';
import Dashboard from './components/Dashboard';
import ChatGuru from './components/ChatGuru';
import { TradeGoal, TradeSignal, TradeRecord } from './types';
import { Activity, RefreshCw, Trash2, Clock, Globe } from 'lucide-react';

const SessionTimer: React.FC<{ startTime: number }> = ({ startTime }) => {
  const [elapsed, setElapsed] = useState('0m 0s');

  useEffect(() => {
    const updateTimer = () => {
      const now = Date.now();
      const diff = Math.floor((now - startTime) / 1000); // in seconds

      const hours = Math.floor(diff / 3600);
      const mins = Math.floor((diff % 3600) / 60);
      const secs = diff % 60;

      if (hours > 0) {
        setElapsed(`${hours}h ${mins}m`);
      } else {
        setElapsed(`${mins}m ${secs}s`);
      }
    };

    const interval = setInterval(updateTimer, 1000);
    updateTimer(); // initial

    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <div className="hidden lg:flex items-center gap-2 text-slate-500 bg-slate-800/50 px-3 py-1 rounded-lg border border-slate-700/50">
      <Clock className="w-3.5 h-3.5" />
      <span className="text-xs font-mono">Session: {elapsed}</span>
    </div>
  );
};

const CurrentISTClock: React.FC = () => {
  const [time, setTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-IN', { 
        timeZone: 'Asia/Kolkata', 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }));
    };
    const interval = setInterval(updateTime, 1000);
    updateTime(); // initial

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hidden lg:flex items-center gap-2 text-emerald-400/80 bg-slate-800/50 px-3 py-1 rounded-lg border border-slate-700/50">
      <Globe className="w-3.5 h-3.5" />
      <span className="text-xs font-mono">IST: {time}</span>
    </div>
  );
};

const App: React.FC = () => {
  const [goal, setGoal] = useState<TradeGoal | null>(null);
  const [lastSignal, setLastSignal] = useState<TradeSignal | null>(null);
  const [tradeHistory, setTradeHistory] = useState<TradeRecord[]>([]);

  const handleUpdateGoal = (updatedGoal: TradeGoal) => {
    setGoal(updatedGoal);
  };

  const handleAnalysisComplete = (signal: TradeSignal) => {
    setLastSignal(signal);
  };

  const handleAddTrade = (record: TradeRecord) => {
    setTradeHistory(prev => [...prev, record]);
  };

  const handleResetSession = () => {
    // Removed window.confirm to ensure responsiveness
    setGoal(null);
    setLastSignal(null);
    setTradeHistory([]);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 selection:bg-emerald-500/30">
      
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
              <Activity className="w-6 h-6 text-emerald-400" />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              BinaryAlpha AI
            </h1>
          </div>
          {goal && (
             <div className="flex items-center gap-4 md:gap-6 text-sm">
                <div className="hidden md:block">
                  <span className="text-slate-500 mr-2">Target</span>
                  <span className="font-mono text-emerald-400">₹{goal.targetBalance.toLocaleString()}</span>
                </div>
                <div className="bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                  <span className="text-slate-500 mr-2">Balance</span>
                  <span className="font-mono text-white font-bold">₹{goal.currentBalance.toLocaleString()}</span>
                </div>
                
                {/* Session Timer */}
                <SessionTimer startTime={goal.startTime} />

                {/* Current IST Clock */}
                <CurrentISTClock />

                <button 
                  onClick={handleResetSession}
                  className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-2 rounded-lg border border-red-500/20 transition-colors font-medium"
                  title="Reset Goal"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">New Goal</span>
                </button>
             </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {!goal ? (
          <div className="max-w-2xl mx-auto mt-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="text-center mb-10 space-y-4">
              <h2 className="text-4xl font-extrabold text-white">Define Your Edge</h2>
              <p className="text-slate-400 text-lg">
                Configure your capital growth strategy. Our AI agent calculates probability, optimal stake sizing, and entry points.
              </p>
            </div>
            <GoalSetup onSetGoal={setGoal} />
          </div>
        ) : (
          <Dashboard 
            goal={goal} 
            onUpdateGoal={handleUpdateGoal} 
            onAnalysisComplete={handleAnalysisComplete}
            addTradeRecord={handleAddTrade}
            tradeHistory={tradeHistory}
          />
        )}
      </main>

      {goal && <ChatGuru lastSignal={lastSignal} tradeHistory={tradeHistory} sessionStartTime={goal.startTime} />}
    </div>
  );
};

export default App;
