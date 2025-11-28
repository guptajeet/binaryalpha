
export enum GoalType {
  CONSERVATIVE = 'CONSERVATIVE', // 1000 -> 10k in 20 trades
  AGGRESSIVE = 'AGGRESSIVE',     // 10000 -> 1L in 15 trades
  CUSTOM = 'CUSTOM'
}

export type MarketCondition = 'NORMAL' | 'TRENDING' | 'RANGING' | 'VOLATILE' | 'NEWS_EVENT';

export interface TradeGoal {
  startBalance: number;
  targetBalance: number;
  maxTrades: number;
  currentTradeCount: number;
  currentBalance: number;
  payoutPercentage: number; // e.g. 82 for 82%
  startTime: number; // Timestamp when the session started
}

export interface TradeSignal {
  direction: 'CALL' | 'PUT' | 'WAIT';
  pair: string;
  expiry: string; // e.g., "2 min", "5 min"
  entryTime: string; // "Now" or "15:30"
  confidence: number; // 0-100
  reasoning: string;
  detectedTime: string; // The time read from the chart
  indicatorsDetected: string[];
  suggestedStake: number;
  confirmationAdvice: string; // Specific visual check before entry
  riskAnalysis: string; // Brief explanation of risks and visual cues
}

export interface TradeRecord {
  id: string;
  timestamp: number;
  pair: string;
  direction: 'CALL' | 'PUT';
  stake: number;
  result: 'WIN' | 'LOSS' | 'PENDING';
  payout: number; // 0 if loss, stake * (1+payout%) if win
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
