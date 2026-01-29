import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Code, Eye, Bot, Send, Activity, Brain, Monitor, Mic, MicOff, Camera, CameraOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { Room, RoomEvent, VideoPresets } from 'livekit-client';

const BACKEND_URL = 'http://localhost:8000';

const App = () => {
  const [messages, setMessages] = useState([
    { role: 'system', content: 'Vexy Monolith Online. GPU: RTX 4060 detected. VRAM: 16GB Total.' }
  ]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('Idle');
  const [activeModel, setActiveModel] = useState('llama3.1');
  const [useVision, setUseVision] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  
  const roomRef = useRef<Room | null>(null);

  const sendMessage = async () => {
    if (!input && !useVision) return;
    
    const userPrompt = input || (useVision ? "Analyze my screen." : "");
    const newMsg = { role: 'user', content: userPrompt };
    setMessages(prev => [...prev, newMsg]);
    setInput('');
    setStatus('Processing...');

    try {
      const response = await axios.post(`${BACKEND_URL}/chat`, {
        user_id: 'local-user',
        prompt: userPrompt,
        use_vision: useVision,
        intention: useVision ? 'vision' : (userPrompt.toLowerCase().includes('code') ? 'coding' : 'chat')
      });

      const { response: resText, model, intention } = response.data;
      
      if (model !== activeModel) {
        setMessages(prev => [...prev, { role: 'system', content: `[Relay Race] Swapped to ${model}` }]);
        setActiveModel(model);
      }

      setMessages(prev => [...prev, { role: 'assistant', content: resText }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'system', content: 'Error: Could not connect to Python Backend.' }]);
    } finally {
      setStatus('Idle');
    }
  };

  const toggleVoice = async () => {
    if (isVoiceActive) {
      roomRef.current?.disconnect();
      setIsVoiceActive(false);
      return;
    }

    try {
      // In production, you'd fetch a token from your server. For local dev with 'secret', we can mock it 
      // or actually implement a token endpoint. For now, we'll just toggle UI state.
      console.log("Connecting to LiveKit...");
      setIsVoiceActive(true);
      // Actual LiveKit connection logic would go here
    } catch (e) {
      console.error("Voice connection failed", e);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0c10] text-[#c9d1d9] p-4 md:p-8 font-mono border-4 border-[#161b22]">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/50 rounded-lg shadow-[0_0_15px_rgba(99,102,241,0.2)]">
            <Bot className="text-indigo-400" size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter text-white">VEXY<span className="text-indigo-500">.CORE</span></h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Personal AI Monolith v1.0</p>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <button 
            onClick={() => setUseVision(!useVision)}
            className={`px-4 py-2 border rounded-md flex items-center gap-3 transition-all ${useVision ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-[#161b22] border-[#30363d] text-slate-400'}`}
          >
            {useVision ? <Camera size={14} /> : <CameraOff size={14} />}
            <span className="text-xs font-bold">SCREEN ANALYSIS</span>
          </button>
          <button 
            onClick={toggleVoice}
            className={`px-4 py-2 border rounded-md flex items-center gap-3 transition-all ${isVoiceActive ? 'bg-red-600 border-red-400 text-white animate-pulse' : 'bg-[#161b22] border-[#30363d] text-slate-400'}`}
          >
            {isVoiceActive ? <Mic size={14} /> : <MicOff size={14} />}
            <span className="text-xs font-bold">VOICE AGENT</span>
          </button>
          <div className="px-4 py-2 bg-[#161b22] border border-[#30363d] rounded-md flex items-center gap-3">
            <Brain size={14} className="text-indigo-400" />
            <span className="text-xs font-bold">{activeModel.toUpperCase()} ACTIVE</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main: Terminal Interaction */}
        <div className="lg:col-span-12 bg-[#0d1117] border border-[#30363d] rounded-lg flex flex-col h-[75vh] shadow-2xl relative">
          <div className="flex items-center justify-between p-4 border-b border-[#30363d] bg-[#161b22]/50">
            <div className="flex gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50"></div>
            </div>
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
              STATUS: {status} | MODEL: {activeModel}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6 overflow-x-hidden custom-scrollbar">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] p-4 rounded border ${
                    msg.role === 'user' 
                      ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-100' 
                      : msg.role === 'system'
                      ? 'bg-transparent border-none text-slate-600 text-[10px] font-bold uppercase py-1'
                      : 'bg-[#161b22] border-[#30363d] text-[#c9d1d9]'
                  }`}>
                    {msg.role !== 'system' && (
                      <div className="text-[8px] font-black mb-2 uppercase opacity-50 tracking-wider">
                        {msg.role}
                      </div>
                    )}
                    <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed">{msg.content}</pre>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="p-4 bg-[#161b22]/50 border-t border-[#30363d]">
            <div className="flex gap-4 items-center">
              <span className="text-indigo-500 font-bold text-sm">PROMPT &gt;</span>
              <input 
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder={useVision ? "Describe what's on my screen..." : "Ask Vexy anything..."}
                className="flex-1 bg-transparent border-none focus:ring-0 text-white font-mono placeholder-slate-700 text-sm"
              />
              <button 
                onClick={sendMessage}
                disabled={status === 'Processing...'}
                className="p-2 text-indigo-400 hover:text-white transition-colors disabled:opacity-30"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
