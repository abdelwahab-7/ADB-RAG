import React, { useState, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid'; 
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [sessionId, setSessionId] = useState(uuidv4()); 
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const startNewChat = () => {
    setMessages([]);
    setSessionId(uuidv4());
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('session_id', sessionId); 

    try {
      await fetch('http://127.0.0.1:8000/upload', { method: 'POST', body: formData });
      setMessages(prev => [...prev, { role: 'system', text: `Successfully indexed: ${file.name}` }]);
    } catch (error) {
      alert("Upload failed. Ensure Flask is running on port 8000.");
    } finally { setIsUploading(false); }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput("");
    setIsThinking(true);

    try {
      const res = await fetch('http://127.0.0.1:8000/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: currentInput, session_id: sessionId })
      });
      const data = await res.json();

      let cleanedText = data.answer
        .replace(/<sub>(.*?)<\/sub>/g, '_{$1}') 
        .replace(/<sup>(.*?)<\/sup>/g, '^{$1}') 
        .replace(/\\\((.*?)\\\)/g, '$$$1$$')    
        .replace(/\\\[(.*?)\\\]/g, '$$$$$1$$$$');

      setMessages(prev => [...prev, { 
        role: 'bot', 
        text: cleanedText, 
        refined: data.refined_query,
        sources: data.sources 
      }]);
    } catch (error) { console.error(error); } finally { setIsThinking(false); }
  };

  return (
    <div className="flex h-screen w-full bg-[#131314] text-[#e3e3e3] font-sans overflow-hidden">
      
      {}
      <aside className="w-64 bg-[#1e1f20] p-4 flex flex-col hidden md:flex border-r border-zinc-800 h-full">
        <div className="p-2 mb-8 font-bold text-xl text-white tracking-tight">RAG Assistant</div>
        <button onClick={startNewChat} className="flex items-center gap-3 p-3 bg-[#2b2c2e] rounded-full hover:bg-[#37393b] transition-all text-sm mb-10 text-gray-200">
          <span className="text-lg">+</span> New Chat
        </button>
        <div className="px-2">
          <div className="text-xs font-semibold text-gray-500 uppercase mb-4 tracking-wider">Knowledge Base</div>
          <label className={`group flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${isUploading ? 'border-blue-500 bg-[#2b2c2e]' : 'border-gray-700 hover:border-gray-500 hover:bg-[#2b2c2e]'}`}>
            <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-2">
              <span className="text-2xl mb-2">{isUploading ? "⏳" : "📄"}</span>
              <p className="text-[11px] text-gray-400 group-hover:text-gray-200">
                {isUploading ? "Processing..." : "Index PDF"}
              </p>
            </div>
            <input type="file" className="hidden" accept=".pdf" onChange={handleFileUpload} disabled={isUploading} />
          </label>
        </div>
        <div className="mt-auto p-4 text-[10px] text-gray-600">
          Session ID: {sessionId.substring(0, 8)}
        </div>
      </aside>

      {}
      <main className="flex-1 flex flex-col h-full relative">
        
        {}
        <div className="flex-1 overflow-y-auto p-4 space-y-8 scrollbar-hide pt-10">
          <div className="max-w-3xl mx-auto w-full">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-30 mt-20">
                <h2 className="text-3xl font-medium mb-2">Ready to Help</h2>
                <p className="text-sm">Upload your docs to begin.</p>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`flex gap-4 mb-8 animate-in fade-in slide-in-from-bottom-2 duration-500 ${m.role === 'system' ? 'justify-center opacity-50 text-xs italic' : ''}`}>
                {m.role !== 'system' && (
                  <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold ${m.role === 'user' ? 'bg-indigo-600' : 'bg-emerald-600'}`}>
                    {m.role === 'user' ? 'U' : 'AI'}
                  </div>
                )}
                <div className="flex-1 space-y-2 overflow-hidden">
                  <div className="prose prose-invert max-w-none text-[15px] leading-relaxed text-zinc-200">
                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {m.text}
                    </ReactMarkdown>
                  </div>
                  {m.sources?.map((s, idx) => (
                    <span key={idx} className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-1 rounded-md border border-zinc-700 mr-2 inline-block">📍 {s}</span>
                  ))}
                </div>
              </div>
            ))}
            {isThinking && (
              <div className="flex gap-4 animate-pulse mb-8">
                <div className="w-8 h-8 rounded-full bg-zinc-800"></div>
                <div className="h-4 bg-zinc-800 rounded w-1/2 mt-2"></div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        </div>

        {}
        <div className="w-full bg-gradient-to-t from-[#131314] via-[#131314] to-transparent pt-10 pb-6">
          <div className="max-w-3xl mx-auto px-4">
            <div className="relative flex items-center bg-[#1e1f20] rounded-3xl px-6 py-4 shadow-2xl border border-transparent focus-within:border-zinc-700 transition-all">
              <input 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                onKeyPress={(e) => e.key === 'Enter' && handleSend()} 
                className="bg-transparent flex-1 outline-none text-[15px] placeholder-zinc-500" 
                placeholder="Ask about your documents..." 
              />
              <button 
                onClick={handleSend} 
                className={`ml-4 transition-all ${input.trim() ? 'text-blue-500 hover:scale-110' : 'text-zinc-600'}`} 
                disabled={!input.trim() || isThinking}
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
