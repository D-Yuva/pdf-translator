import React, { useState } from 'react';
import axios from 'axios';
import { FiMessageSquare, FiGlobe, FiDownload, FiSend } from 'react-icons/fi';
import ReactMarkdown from 'react-markdown';
import 'highlight.js/styles/atom-one-dark.css'; // Dark mode syntax highlighting

const ControlPanel = ({ filename, onFileChange, onCompare }) => {
    const [activeTab, setActiveTab] = useState('chat');
    const [prompt, setPrompt] = useState("");
    const [chatHistory, setChatHistory] = useState([]);
    const [targetLang, setTargetLang] = useState("Spanish");
    const [translating, setTranslating] = useState(false);
    const [translatedFile, setTranslatedFile] = useState(null);
    const [loadingChat, setLoadingChat] = useState(false);
    const [modelProvider, setModelProvider] = useState('ollama');

    // Load chat history from localStorage on filename change
    React.useEffect(() => {
        if (filename) {
            const savedHistory = localStorage.getItem(`chat_history_${filename}`);
            if (savedHistory) {
                setChatHistory(JSON.parse(savedHistory));
            } else {
                setChatHistory([]);
            }
        }
    }, [filename]);

    // Save chat history to localStorage whenever it changes
    React.useEffect(() => {
        if (filename && chatHistory.length > 0) {
            localStorage.setItem(`chat_history_${filename}`, JSON.stringify(chatHistory));
        }
    }, [chatHistory, filename]);

    // Chat Handler
    const handleChat = async (e) => {
        e.preventDefault();
        if (!prompt.trim()) return;

        const newHistory = [...chatHistory, { role: 'user', content: prompt }];
        setChatHistory(newHistory);
        setLoadingChat(true);
        setPrompt("");

        const formData = new FormData();
        formData.append("filename", filename);
        formData.append("prompt", prompt);
        formData.append("provider", modelProvider);

        try {
            const response = await axios.post("http://localhost:8080/chat", formData);
            setChatHistory([...newHistory, { role: 'ai', content: response.data.response }]);
        } catch (error) {
            console.error("Chat error:", error);
            setChatHistory([...newHistory, { role: 'ai', content: "Error communicating with the backend." }]);
        }
        setLoadingChat(false);
    };

    // Translate Handler
    const handleTranslate = async () => {
        setTranslating(true);
        const formData = new FormData();
        formData.append("filename", filename);
        formData.append("language", targetLang);
        formData.append("provider", modelProvider);

        try {
            const response = await axios.post("http://localhost:8080/translate", formData);
            setTranslatedFile(response.data.translated_filename);
        } catch (error) {
            console.error("Translation error:", error);
            const errorMsg = error.response?.data?.detail || "Error processing translation. Make sure API key is set for Gemini/Groq or Ollama is running.";
            alert(errorMsg);
        }
        setTranslating(false);
    };

    const handleDownload = () => {
        if (translatedFile) {
            window.open(`http://localhost:8080/files/${translatedFile}`, '_blank');
        }
    };

    return (
        <div className="flex flex-col h-full glass-panel rounded-2xl overflow-hidden shadow-2xl animate-fade-in relative z-10">
            {/* Model Switcher & Tabs Header */}
            <div className="bg-black/20 p-2 mx-2 mt-2 rounded-xl flex flex-col gap-2">
                {/* Model Switcher */}
                <div className="flex bg-white/5 rounded-lg p-1">
                    <button
                        onClick={() => setModelProvider('ollama')}
                        className={`flex-1 py-1 px-2 text-xs font-semibold rounded-md transition-all ${modelProvider === 'ollama' ? 'bg-orange-500 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                    >
                        🦙 Local (Ollama)
                    </button>
                    <button
                        onClick={() => setModelProvider('gemini')}
                        className={`flex-1 py-1 px-2 text-xs font-semibold rounded-md transition-all ${modelProvider === 'gemini' ? 'bg-blue-500 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                    >
                        ✨ Cloud (Gemini)
                    </button>
                    <button
                        onClick={() => setModelProvider('groq')}
                        className={`flex-1 py-1 px-2 text-xs font-semibold rounded-md transition-all ${modelProvider === 'groq' ? 'bg-purple-500 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                    >
                        ⚡ Cloud (Groq)
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex bg-white/5 rounded-lg p-1">
                    <button
                        onClick={() => setActiveTab('chat')}
                        className={`flex-1 py-2 text-center font-medium transition-all rounded-md flex items-center justify-center gap-2 ${activeTab === 'chat' ? 'bg-primary text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                    >
                        <FiMessageSquare /> Chat
                    </button>
                    <button
                        onClick={() => setActiveTab('translate')}
                        className={`flex-1 py-2 text-center font-medium transition-all rounded-md flex items-center justify-center gap-2 ${activeTab === 'translate' ? 'bg-secondary text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                    >
                        <FiGlobe /> Translate
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 p-4 overflow-y-auto custom-scrollbar relative">

                {activeTab === 'chat' && (
                    <div className="flex flex-col h-full">
                        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
                            {chatHistory.length === 0 && (
                                <div className="text-center text-gray-400 mt-20 p-6 bg-white/5 rounded-2xl border border-white/5">
                                    <div className="bg-primary/20 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                                        <FiMessageSquare className="text-2xl text-primary" />
                                    </div>
                                    <h3 className="text-white font-semibold mb-1">Chat with your PDF</h3>
                                    <p className="text-sm">Ask any question about your document to get instant answers.</p>
                                </div>
                            )}
                            {chatHistory.map((msg, idx) => (
                                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                                    <div className={`max-w-[85%] rounded-2xl p-4 shadow-sm ${msg.role === 'user' ? 'bg-primary text-white rounded-br-sm' : 'bg-white/10 text-gray-200 border border-white/10 rounded-bl-sm backdrop-blur-sm'}`}>
                                        <div className="markdown-body">
                                            <ReactMarkdown
                                                components={{
                                                    code({ node, inline, className, children, ...props }) {
                                                        const match = /language-(\w+)/.exec(className || '')
                                                        return !inline && match ? (
                                                            <div className="mockup-code bg-black/50 text-sm rounded-lg my-2 p-2 overflow-x-auto">
                                                                <code className={className} {...props}>
                                                                    {children}
                                                                </code>
                                                            </div>
                                                        ) : (
                                                            <code className={`${className} bg-white/10 px-1 rounded`} {...props}>
                                                                {children}
                                                            </code>
                                                        )
                                                    }
                                                }}
                                            >
                                                {msg.content}
                                            </ReactMarkdown>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {loadingChat && (
                                <div className="flex justify-start animate-fade-in">
                                    <div className="bg-white/10 text-gray-200 rounded-2xl rounded-bl-sm p-4 border border-white/10 flex gap-1 items-center">
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <form onSubmit={handleChat} className="relative mt-auto">
                            <input
                                type="text"
                                className="w-full glass-input rounded-xl py-4 px-5 pr-14 focus:ring-2 focus:ring-primary/50"
                                placeholder="Type a message..."
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                            />
                            <button type="submit" className="absolute right-2 top-2 p-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-all hover:scale-105 shadow-lg shadow-primary/30 disabled:opacity-50" disabled={!prompt.trim() || loadingChat}>
                                <FiSend />
                            </button>
                        </form>
                    </div>
                )}

                {activeTab === 'translate' && (
                    <div className="flex flex-col h-full items-center justify-start pt-10 px-4 space-y-8 animate-fade-in">
                        <div className="w-full relative group">
                            <label className="block text-gray-300 mb-2 text-sm font-medium ml-1">Target Language</label>
                            <div className="relative">
                                <select
                                    className="w-full glass-input rounded-xl py-4 px-5 appearance-none cursor-pointer hover:bg-white/10 transition-colors"
                                    value={targetLang}
                                    onChange={(e) => setTargetLang(e.target.value)}
                                >
                                    <option value="Spanish">Spanish</option>
                                    <option value="French">French</option>
                                    <option value="German">German</option>
                                    <option value="Italian">Italian</option>
                                    <option value="Portuguese">Portuguese</option>
                                    <option value="Hindi">Hindi</option>
                                    <option value="Chinese">Chinese</option>
                                    <option value="Japanese">Japanese</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                    ▼
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={handleTranslate}
                            disabled={translating}
                            className="w-full py-4 bg-gradient-to-r from-secondary to-pink-600 text-white font-bold rounded-xl shadow-lg shadow-secondary/30 hover:shadow-secondary/50 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                        >
                            {translating ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    Translating...
                                </>
                            ) : (
                                <><FiGlobe className="text-xl" /> Translate Document</>
                            )}
                        </button>

                        {translatedFile && (
                            <div className="w-full p-6 bg-gradient-to-br from-green-500/20 to-emerald-600/20 rounded-2xl border border-green-500/30 animate-slide-up text-center backdrop-blur-sm">
                                <div className="bg-green-500/20 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                                    <FiDownload className="text-green-400 text-xl" />
                                </div>
                                <p className="text-green-300 font-medium mb-4">Translation Complete!</p>
                                <div className="flex gap-2 justify-center flex-wrap">
                                    <button
                                        onClick={() => onFileChange(translatedFile)}
                                        className="px-4 py-2 bg-white/10 text-white font-bold rounded-xl hover:bg-white/20 transition-colors shadow-lg flex items-center gap-2 border border-white/10 hover:scale-105 transition-transform text-sm"
                                    >
                                        👀 Preview
                                    </button>
                                    <button
                                        onClick={() => onCompare(translatedFile)}
                                        className="px-4 py-2 bg-primary text-white font-bold rounded-xl hover:bg-blue-600 transition-colors shadow-lg flex items-center gap-2 hover:scale-105 transition-transform text-sm"
                                    >
                                        ⚖️ Compare
                                    </button>
                                    <button
                                        onClick={handleDownload}
                                        className="px-4 py-2 bg-white text-gray-900 font-bold rounded-xl hover:bg-gray-100 transition-colors shadow-lg flex items-center gap-2 hover:scale-105 transition-transform text-sm"
                                    >
                                        <FiDownload /> Download
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ControlPanel;
