
import React, { useState, useRef, useEffect } from 'react';
import { TradeGoal, TradeSignal, TradeRecord, MarketCondition } from '../types';
import { analyzeCharts } from '../services/geminiService';
import { UploadCloud, ArrowUpCircle, ArrowDownCircle, Loader2, AlertTriangle, CheckCircle, Clock, Zap, Timer, BarChart2, RefreshCcw, XCircle, Eye, PlusCircle, Save, X, ShieldAlert, Volume2, VolumeX, Download, Settings2, AlertOctagon, Globe } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import TradeRoadmap from './TradeRoadmap';

interface Props {
  goal: TradeGoal;
  onUpdateGoal: (goal: TradeGoal) => void;
  onAnalysisComplete: (result: TradeSignal) => void;
  addTradeRecord: (record: TradeRecord) => void;
  tradeHistory: TradeRecord[];
}

const Dashboard: React.FC<Props> = ({ goal, onUpdateGoal, onAnalysisComplete, addTradeRecord, tradeHistory }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentSignal, setCurrentSignal] = useState<TradeSignal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'WIN' | 'LOSS' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Advanced Features State
  const [marketCondition, setMarketCondition] = useState<MarketCondition>('NORMAL');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Manual Trade State
  const [showManualTrade, setShowManualTrade] = useState(false);
  const [manualData, setManualData] = useState({
    pair: 'EUR/USD',
    stake: 0,
    direction: 'CALL',
    result: 'WIN'
  });

  // Current System Time for UI Sync Check
  const [systemTimeStr, setSystemTimeStr] = useState('');

  useEffect(() => {
      const updateTime = () => {
        const now = new Date();
        setSystemTimeStr(now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }));
      };
      const interval = setInterval(updateTime, 1000);
      updateTime();
      return () => clearInterval(interval);
  }, []);

  // Text-to-Speech Effect
  useEffect(() => {
    if (currentSignal && soundEnabled && !loading) {
      const text = currentSignal.direction === 'WAIT' 
        ? "Wait. Market conditions not suitable."
        : `${currentSignal.direction} ${currentSignal.pair} for ${currentSignal.expiry}. Stake ${currentSignal.suggestedStake}.`;
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.1; // Slightly faster
      window.speechSynthesis.cancel(); // Clear queue
      window.speechSynthesis.speak(utterance);
    }
  }, [currentSignal, soundEnabled]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).slice(0, 4); // Limit to 4 images
      setFiles(newFiles);
      setError(null);
    }
  };

  const getNextRequiredStake = () => {
      const remainingTrades = goal.maxTrades - goal.currentTradeCount;
      if(remainingTrades <= 0) return 0;
      
      const currentProjection = goal.currentBalance;
      if(currentProjection >= goal.targetBalance) return 100; 

      const totalGrowthNeeded = goal.targetBalance / Math.max(1, currentProjection);
      const growthRatePerTrade = Math.pow(totalGrowthNeeded, 1 / remainingTrades);
      const payoutDecimal = goal.payoutPercentage / 100;
      
      const requiredGrowth = currentProjection * (growthRatePerTrade - 1);
      const requiredStake = requiredGrowth / payoutDecimal;
      
      return Math.min(requiredStake, currentProjection); 
  };

  const handleAnalyze = async () => {
    if (files.length === 0) {
      setError("Please upload chart images (2m, 5m, 15m recommended).");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const requiredStake = getNextRequiredStake();
      
      const now = new Date();
      const istTime = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false });
      
      const signal = await analyzeCharts(files, goal, tradeHistory, requiredStake, istTime, marketCondition);
      setCurrentSignal(signal);
      onAnalysisComplete(signal);
    } catch (err) {
      setError("Analysis failed. Please ensure API key is valid and images are clear.");
    } finally {
      setLoading(false);
    }
  };

  const resetAnalysis = () => {
      setCurrentSignal(null);
      setFiles([]);
      setConfirmAction(null);
      if(fileInputRef.current) fileInputRef.current.value = '';
  };

  const executeTradeResult = () => {
    if (!currentSignal || !confirmAction) return;

    const result = confirmAction;
    const payoutMultiplier = goal.payoutPercentage / 100;
    const profit = result === 'WIN' ? currentSignal.suggestedStake * payoutMultiplier : -currentSignal.suggestedStake;
    
    const newBalance = goal.currentBalance + profit;
    
    const record: TradeRecord = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      pair: currentSignal.pair,
      direction: currentSignal.direction as 'CALL' | 'PUT',
      stake: currentSignal.suggestedStake,
      result: result,
      payout: result === 'WIN' ? currentSignal.suggestedStake + profit : 0
    };
    addTradeRecord(record);

    onUpdateGoal({
      ...goal,
      currentBalance: Math.floor(newBalance),
      currentTradeCount: goal.currentTradeCount + 1
    });

    resetAnalysis();
  };

  const openManualTradeModal = () => {
    setManualData({
      pair: 'EUR/USD',
      stake: Math.ceil(getNextRequiredStake()),
      direction: 'CALL',
      result: 'WIN'
    });
    setShowManualTrade(true);
  };

  const submitManualTrade = () => {
    const result = manualData.result as 'WIN' | 'LOSS';
    const stake = Number(manualData.stake);
    const payoutMultiplier = goal.payoutPercentage / 100;
    const profit = result === 'WIN' ? stake * payoutMultiplier : -stake;
    const payout = result === 'WIN' ? stake + profit : 0;

    const record: TradeRecord = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        pair: manualData.pair || 'Manual',
        direction: manualData.direction as 'CALL' | 'PUT',
        stake: stake,
        result: result,
        payout: payout
    };

    addTradeRecord(record);
    onUpdateGoal({
        ...goal,
        currentBalance: Math.floor(goal.currentBalance + profit),
        currentTradeCount: goal.currentTradeCount + 1
    });
    setShowManualTrade(false);
  };

  const exportToCSV = () => {
    const headers = ["Timestamp", "Pair", "Direction", "Stake", "Result", "Payout"];
    const rows = tradeHistory.map(t => [
        new Date(t.timestamp).toLocaleString(),
        t.pair,
        t.direction,
        t.stake,
        t.result,
        t.payout
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
        + headers.join(",") + "\n" 
        + rows.map(e => e.join(",")).join("\n");
        
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `trading_session_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Prepare Chart Data
  const chartData = [
    { name: 'Start', balance: goal.startBalance, target: goal.startBalance },
    ...tradeHistory.map((t, i) => {
        return { name: `T${i+1}`, balance: 0, target: 0 }
    })
  ];
  
  let runningBalance = goal.startBalance;
  let idealBalance = goal.startBalance;
  const idealGrowthRate = Math.pow(goal.targetBalance / goal.startBalance, 1 / goal.maxTrades);

  chartData.forEach((point, index) => {
      if(index === 0) return;
      const record = tradeHistory[index - 1];
      if(record.result === 'WIN') {
          runningBalance = runningBalance + (record.stake * (goal.payoutPercentage/100));
      } else {
          runningBalance = runningBalance - record.stake;
      }
      point.balance = Math.floor(runningBalance);
      idealBalance = idealBalance * idealGrowthRate;
      point.target = Math.floor(idealBalance);
  });

  return (
    <div className="space-y-6 relative">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Upload & Analysis */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Upload Section */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-blue-400" />
                Chart Analysis
                </h3>
                
                {/* Advanced Controls */}
                <div className="flex gap-2">
                    <button 
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`p-2 rounded-lg transition-colors border ${soundEnabled ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-700 border-slate-600 text-slate-400'}`}
                        title={soundEnabled ? "Mute Voice Alerts" : "Enable Voice Alerts"}
                    >
                        {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    </button>
                    <select 
                        value={marketCondition}
                        onChange={(e) => setMarketCondition(e.target.value as MarketCondition)}
                        className="bg-slate-900 border border-slate-600 text-xs rounded-lg px-2 py-1 text-slate-300 outline-none focus:border-blue-500"
                    >
                        <option value="NORMAL">Normal Market</option>
                        <option value="TRENDING">Strong Trend</option>
                        <option value="RANGING">Ranging/Choppy</option>
                        <option value="VOLATILE">High Volatility</option>
                        <option value="NEWS_EVENT">News Event Pending</option>
                    </select>
                </div>
            </div>

            <div className="border-2 border-dashed border-slate-600 rounded-lg p-6 text-center hover:bg-slate-700/50 transition-colors relative">
              <input 
                ref={fileInputRef}
                type="file" 
                multiple 
                accept="image/*" 
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {files.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-emerald-400 font-medium">{files.length} charts loaded</p>
                  <div className="flex justify-center gap-2 flex-wrap">
                     {files.map((f, i) => <span key={i} className="text-xs bg-slate-700 px-2 py-1 rounded">{f.name}</span>)}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-4">
                  <p className="text-slate-300">Click to upload 2m, 5m, & 15m charts</p>
                  <p className="text-xs text-slate-500">AI will detect time alignment automatically</p>
                </div>
              )}
            </div>

            <button 
              onClick={handleAnalyze} 
              disabled={loading || files.length === 0}
              className={`w-full mt-4 py-4 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${
                loading ? 'bg-slate-700 cursor-not-allowed text-slate-400' : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/25'
              }`}
            >
              {loading ? <><Loader2 className="animate-spin w-5 h-5"/> Analyzing Market Structure...</> : <><Zap className="w-5 h-5"/> Generate Signal</>}
            </button>
            {error && <p className="text-red-400 text-sm mt-3 text-center bg-red-400/10 p-2 rounded">{error}</p>}
          </div>

          {/* Signal Execution Board */}
          {currentSignal && (
            <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
              
              {/* Header: Direction & Pair */}
              <div className={`p-5 flex items-center justify-between ${
                currentSignal.direction === 'CALL' ? 'bg-emerald-600/20 border-b border-emerald-600/30' : 
                currentSignal.direction === 'PUT' ? 'bg-red-600/20 border-b border-red-600/30' : 'bg-slate-700/50 border-b border-slate-600/30'
              }`}>
                 <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-full ${
                        currentSignal.direction === 'CALL' ? 'bg-emerald-500 text-slate-900' : 
                        currentSignal.direction === 'PUT' ? 'bg-red-500 text-white' : 'bg-slate-500 text-white'
                    }`}>
                        {currentSignal.direction === 'CALL' ? <ArrowUpCircle className="w-8 h-8"/> : 
                         currentSignal.direction === 'PUT' ? <ArrowDownCircle className="w-8 h-8"/> : <Clock className="w-8 h-8"/>}
                    </div>
                    <div>
                        <h2 className={`text-3xl font-black tracking-tight ${
                             currentSignal.direction === 'CALL' ? 'text-emerald-400' : 
                             currentSignal.direction === 'PUT' ? 'text-red-400' : 'text-slate-200'
                        }`}>
                            {currentSignal.direction}
                        </h2>
                        {/* Time Sync Status */}
                        <div className="flex items-center gap-3 text-xs font-mono mt-1">
                            <span className="text-slate-400 flex items-center gap-1">
                                {currentSignal.pair}
                            </span>
                            <span className="w-px h-3 bg-slate-600"></span>
                            <span className="flex items-center gap-1 text-slate-400" title="Detected Chart Time">
                                <Clock size={12}/> AI Time: <span className="text-white">{currentSignal.detectedTime || 'N/A'}</span>
                            </span>
                            <span className="flex items-center gap-1 text-slate-400" title="Your System Time">
                                <Globe size={12}/> Sys: <span className="text-white">{systemTimeStr}</span>
                            </span>
                        </div>
                    </div>
                 </div>
                 <div className="text-right">
                    <div className="bg-slate-900/60 px-4 py-2 rounded-lg backdrop-blur-sm border border-slate-700">
                        <p className="text-xs text-slate-400 uppercase tracking-wide">Confidence</p>
                        <p className={`text-2xl font-bold ${currentSignal.confidence > 80 ? 'text-emerald-400' : 'text-yellow-400'}`}>
                            {currentSignal.confidence}%
                        </p>
                    </div>
                 </div>
              </div>
              
              {/* Tabular Execution Details */}
              <div className="p-0">
                  <div className="grid grid-cols-3 divide-x divide-slate-700 border-b border-slate-700 bg-slate-800/50">
                      <div className="p-4 text-center">
                          <p className="text-xs text-slate-500 uppercase flex items-center justify-center gap-1"><Timer className="w-3 h-3"/> Entry Trigger</p>
                          <p className={`text-sm md:text-lg font-bold mt-1 ${currentSignal.direction === 'WAIT' ? 'text-yellow-400' : 'text-white'}`}>{currentSignal.entryTime}</p>
                      </div>
                      <div className="p-4 text-center">
                          <p className="text-xs text-slate-500 uppercase flex items-center justify-center gap-1"><Clock className="w-3 h-3"/> Expiry</p>
                          <p className="text-sm md:text-lg font-bold text-white mt-1">{currentSignal.expiry}</p>
                      </div>
                      <div className="p-4 text-center bg-slate-700/20">
                          <p className="text-xs text-slate-500 uppercase">Invest</p>
                          <p className="text-xl font-mono font-bold text-yellow-400 mt-1">₹{currentSignal.suggestedStake}</p>
                      </div>
                  </div>

                  {/* Concise Analysis */}
                  <div className="p-5">
                      <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                          <BarChart2 className="w-4 h-4"/> Key Insight
                      </h4>
                      <div className={`p-4 rounded-lg border mb-4 ${currentSignal.direction === 'WAIT' ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-slate-900/40 border-slate-700/50'}`}>
                          <p className="text-lg font-medium text-slate-200 leading-relaxed text-center">
                              {currentSignal.reasoning}
                          </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Execution Confirmation */}
                        {currentSignal.direction !== 'WAIT' && currentSignal.confirmationAdvice && (
                          <div className="p-4 rounded-lg bg-blue-900/10 border border-blue-500/20 flex gap-3">
                              <Eye className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                              <div>
                                  <h5 className="text-xs font-bold text-blue-400 uppercase mb-1">Entry Confirmation</h5>
                                  <p className="text-sm text-slate-300 font-medium">
                                      {currentSignal.confirmationAdvice}
                                  </p>
                              </div>
                          </div>
                        )}

                        {/* Risk Analysis */}
                        {currentSignal.direction !== 'WAIT' && currentSignal.riskAnalysis && (
                          <div className="p-4 rounded-lg bg-amber-900/10 border border-amber-500/20 flex gap-3">
                              <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                              <div>
                                  <h5 className="text-xs font-bold text-amber-400 uppercase mb-1">Risk Factors</h5>
                                  <p className="text-sm text-slate-300 font-medium">
                                      {currentSignal.riskAnalysis}
                                  </p>
                              </div>
                          </div>
                        )}
                      </div>
                  </div>

                  {/* Indicators Detected */}
                  {currentSignal.indicatorsDetected && currentSignal.indicatorsDetected.length > 0 && (
                      <div className="px-5 pb-5">
                          <p className="text-xs font-bold text-slate-500 uppercase mb-2">Indicators Detected</p>
                          <div className="flex flex-wrap gap-2">
                              {currentSignal.indicatorsDetected.map((ind, i) => (
                                  <span key={i} className="text-xs bg-slate-700 text-slate-300 px-2 py-1 rounded border border-slate-600">
                                      {ind}
                                  </span>
                              ))}
                          </div>
                      </div>
                  )}

                  {/* Action Buttons */}
                  <div className="bg-slate-900/30 border-t border-slate-700">
                    {confirmAction ? (
                         <div className="p-4 animate-in fade-in slide-in-from-bottom-2">
                             <div className="flex flex-col items-center text-center mb-4">
                                 <h4 className="text-white font-bold text-lg mb-1">
                                     Confirm Trade Result: <span className={confirmAction === 'WIN' ? 'text-emerald-400' : 'text-red-400'}>{confirmAction}</span>
                                 </h4>
                                 <p className="text-slate-400 text-sm">
                                     Update balance by {confirmAction === 'WIN' ? '+' : '-'}{Math.floor(currentSignal.suggestedStake * (confirmAction === 'WIN' ? (goal.payoutPercentage/100) : 1))}.
                                 </p>
                             </div>
                             <div className="flex gap-4">
                                 <button 
                                     onClick={executeTradeResult}
                                     className={`flex-1 py-3 rounded-lg font-bold uppercase tracking-wide text-white transition-colors ${
                                         confirmAction === 'WIN' ? 'bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-900/20' : 'bg-red-600 hover:bg-red-500 shadow-lg shadow-red-900/20'
                                     }`}
                                 >
                                     Confirm
                                 </button>
                                 <button 
                                     onClick={() => setConfirmAction(null)}
                                     className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 py-3 rounded-lg font-bold uppercase tracking-wide transition-colors"
                                 >
                                     Cancel
                                 </button>
                             </div>
                         </div>
                    ) : (
                        <div className="flex p-4 gap-4">
                            {currentSignal.direction === 'WAIT' ? (
                            <button 
                                onClick={resetAnalysis}
                                className="w-full bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-bold uppercase tracking-wide transition-colors flex items-center justify-center gap-2"
                            >
                                <RefreshCcw className="w-4 h-4" /> Reset / Upload New Charts
                            </button>
                            ) : (
                            <>
                                <button 
                                onClick={() => setConfirmAction('WIN')}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-lg font-bold uppercase tracking-wide transition-colors shadow-lg shadow-emerald-900/20"
                                >
                                Trade Won
                                </button>
                                <button 
                                onClick={() => setConfirmAction('LOSS')}
                                className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white py-3 rounded-lg font-bold uppercase tracking-wide transition-colors"
                                >
                                Trade Lost
                                </button>
                            </>
                            )}
                             
                             {/* Skip Button */}
                             {currentSignal.direction !== 'WAIT' && (
                                 <button
                                    onClick={resetAnalysis}
                                    className="px-4 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg border border-slate-700 transition-colors flex items-center justify-center"
                                    title="Skip/Reset Analysis"
                                 >
                                     <RefreshCcw className="w-5 h-5" />
                                 </button>
                             )}
                        </div>
                    )}
                  </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Stats & Progress */}
        <div className="space-y-6">
          {/* Progress Card */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <h3 className="text-sm font-bold text-slate-400 uppercase mb-4">Goal Trajectory</h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" tick={{fontSize: 10}} stroke="#64748b" />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9'}}
                    itemStyle={{color: '#f1f5f9'}}
                  />
                  <ReferenceLine y={goal.targetBalance} stroke="#10b981" strokeDasharray="3 3" />
                  <Line type="monotone" dataKey="target" stroke="#64748b" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="balance" stroke="#3b82f6" strokeWidth={3} activeDot={{r: 6}} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex justify-between items-end">
              <div>
                <p className="text-xs text-slate-500">Current Balance</p>
                <p className="text-2xl font-bold text-white">₹{goal.currentBalance}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Progress</p>
                <p className="text-xl font-bold text-emerald-400">
                  {Math.min(100, Math.round(((goal.currentBalance - goal.startBalance) / (goal.targetBalance - goal.startBalance)) * 100))}%
                </p>
              </div>
            </div>
          </div>

          {/* Recent History */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 flex-1">
            <div className="flex items-center justify-between mb-4">
                 <h3 className="text-sm font-bold text-slate-400 uppercase">Recent Trades</h3>
                 <div className="flex gap-2">
                    {tradeHistory.length > 0 && (
                        <button 
                            onClick={exportToCSV}
                            className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-2 py-1 rounded transition-colors flex items-center gap-1"
                            title="Download CSV"
                        >
                            <Download size={14} />
                        </button>
                    )}
                    <button 
                        onClick={openManualTradeModal}
                        className="flex items-center gap-1.5 text-xs bg-slate-700 hover:bg-slate-600 text-blue-300 px-2 py-1 rounded transition-colors"
                    >
                        <PlusCircle size={14} /> Manual
                    </button>
                 </div>
            </div>
            
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {tradeHistory.length === 0 && <p className="text-slate-600 text-sm text-center py-4">No trades recorded yet.</p>}
              {[...tradeHistory].reverse().map((trade) => (
                <div key={trade.id} className="flex justify-between items-center bg-slate-900/50 p-3 rounded border border-slate-700/50">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${trade.direction === 'CALL' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                        {trade.direction}
                      </span>
                      <span className="text-sm font-medium text-slate-300">{trade.pair}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{new Date(trade.timestamp).toLocaleTimeString()}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${trade.result === 'WIN' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {trade.result === 'WIN' ? '+' : '-'}{trade.result === 'WIN' ? Math.floor(trade.payout - trade.stake) : trade.stake}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <TradeRoadmap goal={goal} tradeHistory={tradeHistory} />

      {/* Manual Trade Modal */}
      {showManualTrade && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-slate-800 border border-slate-700 rounded-xl shadow-2xl w-full max-w-sm p-6 space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-700 pb-4">
                      <h3 className="text-lg font-bold text-white">Log Manual Trade</h3>
                      <button onClick={() => setShowManualTrade(false)} className="text-slate-400 hover:text-white">
                          <X size={20} />
                      </button>
                  </div>
                  
                  <div className="space-y-3">
                      <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Pair</label>
                          <input 
                             type="text" 
                             value={manualData.pair}
                             onChange={(e) => setManualData({...manualData, pair: e.target.value})}
                             className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white outline-none focus:border-emerald-500"
                          />
                      </div>
                      
                      <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Stake Amount</label>
                          <input 
                             type="number" 
                             value={manualData.stake}
                             onChange={(e) => setManualData({...manualData, stake: Number(e.target.value)})}
                             className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white outline-none focus:border-emerald-500"
                          />
                          <p className="text-[10px] text-slate-500 mt-1">Suggested: {Math.ceil(getNextRequiredStake())}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Direction</label>
                              <div className="flex bg-slate-900 rounded p-1 border border-slate-600">
                                  <button 
                                      onClick={() => setManualData({...manualData, direction: 'CALL'})}
                                      className={`flex-1 text-xs py-1.5 rounded font-bold ${manualData.direction === 'CALL' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
                                  >
                                      CALL
                                  </button>
                                  <button 
                                      onClick={() => setManualData({...manualData, direction: 'PUT'})}
                                      className={`flex-1 text-xs py-1.5 rounded font-bold ${manualData.direction === 'PUT' ? 'bg-red-600 text-white' : 'text-slate-400'}`}
                                  >
                                      PUT
                                  </button>
                              </div>
                          </div>
                          <div>
                              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Result</label>
                              <div className="flex bg-slate-900 rounded p-1 border border-slate-600">
                                  <button 
                                      onClick={() => setManualData({...manualData, result: 'WIN'})}
                                      className={`flex-1 text-xs py-1.5 rounded font-bold ${manualData.result === 'WIN' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
                                  >
                                      WIN
                                  </button>
                                  <button 
                                      onClick={() => setManualData({...manualData, result: 'LOSS'})}
                                      className={`flex-1 text-xs py-1.5 rounded font-bold ${manualData.result === 'LOSS' ? 'bg-red-600 text-white' : 'text-slate-400'}`}
                                  >
                                      LOSS
                                  </button>
                              </div>
                          </div>
                      </div>
                  </div>

                  <button 
                      onClick={submitManualTrade}
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 mt-2"
                  >
                      <Save size={16} /> Save Record
                  </button>
              </div>
          </div>
      )}
    </div>
  );
};

export default Dashboard;
