
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, TradeSignal, TradeRecord } from '../types';
import { chatWithGuru } from '../services/geminiService';
import { MessageSquare, Send, Bot, User, X, Trash2 } from 'lucide-react';

interface Props {
  lastSignal: TradeSignal | null;
  tradeHistory: TradeRecord[];
  sessionStartTime: number;
}

const ChatGuru: React.FC<Props> = ({ lastSignal, tradeHistory, sessionStartTime }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hello! I am BinaryAlpha. I am monitoring your trading session. Ask me anything about strategies, psychology, or the current market structure.', timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = { role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      // Convert internal message format to Gemini API format
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const historySummary = tradeHistory.length > 0 
        ? tradeHistory.map(t => `${t.result}`).join(', ') 
        : "None";

      // Calculate session duration
      const durationMinutes = Math.floor((Date.now() - sessionStartTime) / 60000);
      const sessionInfo = `Session started: ${durationMinutes} mins ago`;

      // Create context string from last signal AND history
      const context = lastSignal 
        ? `${sessionInfo}. Last Signal: ${lastSignal.direction} on ${lastSignal.pair} (Reasoning: ${lastSignal.reasoning}). Session History: ${historySummary}.`
        : `${sessionInfo}. No active analysis. Session History: ${historySummary}.`;

      const responseText = await chatWithGuru(history, userMsg.text, context);
      
      const botMsg: ChatMessage = { role: 'model', text: responseText, timestamp: Date.now() };
      setMessages(prev => [...prev, botMsg]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "I'm having trouble connecting to the strategy server. Please try again.", timestamp: Date.now() }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearChat = () => {
    setMessages([{ role: 'model', text: 'Chat cleared. How can I help you with your next trade?', timestamp: Date.now() }]);
  };

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex flex-col items-end`}>
      {/* Chat Window */}
      {isOpen && (
        <div className="bg-slate-800 w-80 md:w-96 h-[500px] rounded-xl shadow-2xl border border-slate-700 flex flex-col mb-4 overflow-hidden animate-in fade-in slide-in-from-bottom-10">
          <div className="p-4 bg-slate-900 border-b border-slate-700 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-white">Strategy Guru</span>
            </div>
            <div className="flex gap-1">
              <button onClick={handleClearChat} className="p-1 text-slate-400 hover:text-red-400 rounded transition-colors" title="Clear Chat">
                <Trash2 className="w-4 h-4" />
              </button>
              <button onClick={() => setIsOpen(false)} className="p-1 text-slate-400 hover:text-white rounded transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-800/50" ref={scrollRef}>
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-lg text-sm ${
                  msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-none' 
                    : 'bg-slate-700 text-slate-200 rounded-tl-none border border-slate-600'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                 <div className="bg-slate-700 p-3 rounded-lg rounded-tl-none border border-slate-600">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                    </div>
                 </div>
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-900 border-t border-slate-700 flex gap-2">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about the last trade..." 
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white"
            />
            <button 
              onClick={handleSend}
              disabled={isTyping || !input.trim()}
              className="bg-emerald-600 hover:bg-emerald-500 text-white p-2 rounded-lg disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Toggle Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-full shadow-lg shadow-emerald-500/20 transition-transform hover:scale-105 flex items-center justify-center"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>
    </div>
  );
};

export default ChatGuru;
