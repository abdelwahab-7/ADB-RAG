import React, { useState, useRef, useEffect } from 'react';

const ChatWindow = () => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const chatEndRef = useRef(null);

    useEffect(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);

    const sendMessage = async () => {
        if (!input.trim()) return;
        const userMsg = { role: 'user', text: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');

        try {
            const res = await fetch('http://127.0.0.1:8000/ask', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: input })
            });
            const data = await res.json();
            
            // Adding the bot response with the refined query meta-data
            setMessages(prev => [...prev, { 
                role: 'bot', 
                text: data.answer, 
                refined: data.refined_query 
            }]);
        } catch (err) {
            console.error("Chat error", err);
        }
    };

    return (
        <main className="flex-1 flex flex-col bg-zinc-950">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] p-4 rounded-2xl ${m.role === 'user' ? 'bg-blue-600' : 'bg-zinc-800 border border-zinc-700'}`}>
                            <p className="text-sm">{m.text}</p>
                            {m.refined && (
                                <div className="mt-2 text-[10px] text-zinc-500 border-t border-zinc-700 pt-1 italic">
                                    Refined: {m.refined}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                <div ref={chatEndRef} />
            </div>
            <div className="p-4 bg-zinc-900">
                <div className="flex gap-2 max-w-4xl mx-auto">
                    <input 
                        value={input} 
                        onChange={e => setInput(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && sendMessage()}
                        className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500" 
                        placeholder="Ask about your data..."
                    />
                    <button onClick={sendMessage} className="bg-blue-600 px-6 py-2 rounded-lg">Send</button>
                </div>
            </div>
        </main>
    );
};

export default ChatWindow;
