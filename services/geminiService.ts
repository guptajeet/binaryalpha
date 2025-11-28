
import { GoogleGenAI, Type } from "@google/genai";
import { TradeGoal, TradeSignal, TradeRecord, MarketCondition } from "../types";

const apiKey = process.env.API_KEY || ''; // Ensure this is set in environment
const ai = new GoogleGenAI({ apiKey });

const MODEL_NAME = 'gemini-2.5-flash';

// Helper to convert file to base64
export const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const analyzeCharts = async (
  files: File[], 
  goal: TradeGoal,
  lastTrades: TradeRecord[],
  mathematicalStake: number | undefined,
  systemTimeIST: string,
  marketCondition: MarketCondition
): Promise<TradeSignal> => {
  
  if (!apiKey) throw new Error("API Key missing");

  const systemTimeUTC = new Date().toISOString().split('T')[1].split('.')[0];

  console.log("--- Starting Analysis ---");
  console.log("System IST:", systemTimeIST);
  console.log("System UTC:", systemTimeUTC);
  console.log("Market Condition:", marketCondition);

  const imageParts = await Promise.all(files.map(fileToGenerativePart));

  // Summarize history for context
  const historySummary = lastTrades.length > 0 
    ? lastTrades.map((t, i) => `T${i+1}:${t.result}`).join(', ')
    : "Start of Session";

  const prompt = `
    ROLE: Elite Binary Options Analyst (High Frequency).
    TASK: Analyze charts for an immediate trade setup based on CURRENT MARKET STATE.
    
    CRITICAL TIME SYNCHRONIZATION:
    - User's Real-World System Time (IST): ${systemTimeIST}
    - User's Real-World System Time (UTC): ${systemTimeUTC}
    - **INSTRUCTION**: You must locate the time on the chart to verify data freshness.
    - **LOCATION**: Look specifically at the **TOP-LEFT CORNER** or **TOP HEADER** of the image for the current time (e.g., Quotex/PocketOption interface). Do NOT rely on the bottom X-Axis labels for the "Current" time.
    - **ASSUMPTION**: If the chart time matches either IST or UTC (approx), assume the data is LIVE. If the chart time is missing, assume the last candle on the right is forming NOW.

    SESSION CONTEXT:
    - Target: ${goal.targetBalance} (Current: ${goal.currentBalance})
    - Trades Left: ${goal.maxTrades - goal.currentTradeCount}
    - Next Stake: ${mathematicalStake ? Math.ceil(mathematicalStake) : 'Calculated by Risk'}
    - History: ${historySummary}
    - CONDITION: ${marketCondition}

    ANALYSIS RULES:
    1. **ENTRY TRIGGER**: 
       - If "Immediate", implies the setup is valid NOW.
       - If "Wait", specify the EXACT trigger (e.g., "Wait for current 2m candle to close RED").
    2. **EXPIRY LOGIC (CRITICAL)**:
       - Expiry must be calculated **RELATIVE TO THE ENTRY TIME**.
       - If Entry is "Immediate", Expiry is standard (e.g., "2 min").
       - If Entry is "Wait for Close", Expiry applies **AFTER** the close.
       - *Example*: "Entry: Wait for Close", "Expiry: 2 min (Start AFTER close)".
    3. **STRATEGY**:
       - Trend Following: Look for SMC (Structure Breaks) + EMA bounce.
       - Reversal: Look for Bollinger Band blast + RSI divergence.
    4. **DECISION**: 
       - If market is choppy or timestamp is >5 mins old (and not explained by timezone), output "WAIT".
       - If CONFIDENCE < 85%, output "WAIT".

    OUTPUT FORMAT RULES:
    - reasoning: Max 25 words. Direct technical facts.
    - confirmationAdvice: A specific visual check. (e.g. "Ensure next candle breaks low of previous").
    - expiry: Clear duration (e.g., "5 min (End of Candle)" or "2 min Turbo").

    OUTPUT JSON:
    {
      "direction": "CALL" | "PUT" | "WAIT",
      "pair": "string",
      "expiry": "string",
      "entryTime": "string",
      "confidence": number,
      "reasoning": "string",
      "detectedTime": "string",
      "indicatorsDetected": ["string"],
      "suggestedStake": number (0 if WAIT),
      "confirmationAdvice": "string",
      "riskAnalysis": "string"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [...imageParts, { text: prompt }]
      },
      config: {
        temperature: 0, // Force deterministic output
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            direction: { type: Type.STRING, enum: ["CALL", "PUT", "WAIT"] },
            pair: { type: Type.STRING },
            expiry: { type: Type.STRING },
            entryTime: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
            detectedTime: { type: Type.STRING },
            indicatorsDetected: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedStake: { type: Type.NUMBER },
            confirmationAdvice: { type: Type.STRING },
            riskAnalysis: { type: Type.STRING }
          },
          required: ["direction", "entryTime", "expiry", "suggestedStake", "reasoning", "confirmationAdvice", "riskAnalysis", "indicatorsDetected", "detectedTime"]
        }
      }
    });

    if (response.text) {
      const parsedSignal = JSON.parse(response.text) as TradeSignal;
      console.log("AI Analysis Result:", parsedSignal);
      return parsedSignal;
    }
    throw new Error("No response text generated");
  } catch (error) {
    console.error("Analysis failed", error);
    throw error;
  }
};

export const chatWithGuru = async (
  history: { role: string; parts: { text: string }[] }[],
  newMessage: string,
  currentContext?: string
): Promise<string> => {
  if (!apiKey) throw new Error("API Key missing");

  const chat = ai.chats.create({
    model: MODEL_NAME,
    history: history,
    config: {
      temperature: 0.2,
      systemInstruction: `You are 'BinaryAlpha', a professional binary options mentor.
      Context: ${currentContext || "No chart analyzed yet."}
      Keep answers short (under 50 words) and trading-focused.`
    }
  });

  const response = await chat.sendMessage({ message: newMessage });
  return response.text || "I couldn't generate a response.";
};
