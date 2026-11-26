import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { sendChatMessage } from '../../services/aiService';
import { 
  Bot, User, Send, Trash2, AlertTriangle, Sparkles, Loader2, RefreshCw, Info, ShieldAlert 
} from 'lucide-react';

const formatMarkdown = (text) => {
  if (!text) return '';
  
  // Format bold **text**
  let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Format bullet points
  formatted = formatted.replace(/^[\*\-] (.*$)/gim, '• $1');
  
  return formatted;
};

const MedicalAssistantChat = ({ fullHeight = false, patientId = null }) => {
  const [messages, setMessages] = useState([
    {
      id: 'welcome-1',
      sender: 'assistant',
      text: "Hello! I'm your AI Medical Assistant. How can I help you with your health today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      provider: 'Groq AI'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showWarning, setShowWarning] = useState(true);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: Date.now() + '-user',
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const response = await sendChatMessage(trimmed, null, null, patientId);
      
      const assistantMsg = {
        id: Date.now() + '-ai',
        sender: 'assistant',
        text: response.reply || "No response received.",
        provider: response.provider || "Groq AI",
        targetModel: response.targetModel,
        missingFeatures: response.missingFeatures,
        isEmergency: response.isEmergency,
        timestamp: response.timestamp 
          ? new Date(response.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.message || err.message || "Unable to reach AI engine.";
      setError(errorMsg);

      const isAuthError = err.response?.status === 403 || 
                          errorMsg.toLowerCase().includes("authorized") || 
                          errorMsg.toLowerCase().includes("unauthorized");

      const isQuotaError = err.response?.status === 429 ||
                           errorMsg.toLowerCase().includes("quota exhausted") ||
                           errorMsg.toLowerCase().includes("rate limit") ||
                           errorMsg.toLowerCase().includes("resource_exhausted") ||
                           errorMsg.toLowerCase().includes("quota reached");

      let errorText;
      if (isAuthError) {
        errorText = "You are not authorized to access this patient's records.";
      } else if (isQuotaError) {
        errorText = "⚠️ AI Service Unavailable — API Quota Exhausted\n\nThe Groq AI quota for this API key has been reached. The AI assistant is temporarily unavailable.\n\n📋 Options:\n• Wait for the quota to reset (check Groq dashboard for reset time)\n• Use a different Groq API key in application.properties (groq.api.key)\n\nAll other app features (health records, consultations, prescriptions) continue to work normally.";
      } else {
        errorText = `⚠️ AI Error: ${errorMsg}`;
      }

      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + '-err',
          sender: 'assistant',
          isError: true,
          isQuotaError,
          text: errorText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: Date.now() + '-welcome',
        sender: 'assistant',
        text: "Conversation cleared. How can I help with your health questions?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        provider: 'Groq AI'
      }
    ]);
    setError(null);
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: fullHeight ? '100%' : '640px',
      maxHeight: '100%',
      backgroundColor: '#fff',
      borderRadius: '16px',
      boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
      border: '1px solid #e2e8f0',
      overflow: 'hidden',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      {/* ── HEADER ── */}
      <div style={{
        padding: '16px 20px',
        background: 'linear-gradient(135deg, #0057a0 0%, #0084c7 100%)',
        color: '#fff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            backgroundColor: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(4px)'
          }}>
            <Bot size={24} color="#fff" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              AI Medical Assistant
            </div>
            <div style={{ fontSize: '0.8rem', opacity: 0.9, marginTop: '2px' }}>
              Healthcare & Wellness Guidance
            </div>
          </div>
        </div>

        <button
          onClick={handleClearChat}
          title="Clear Conversation"
          style={{
            background: 'rgba(255,255,255,0.15)',
            border: 'none',
            color: '#fff',
            padding: '8px 12px',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.85rem',
            fontWeight: 600,
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
        >
          <Trash2 size={15} /> Clear Chat
        </button>
      </div>

      {/* ── DISCLAIMER BANNER ── */}
      {showWarning && (
        <div style={{
          padding: '10px 16px',
          backgroundColor: '#fffbeb',
          borderBottom: '1px solid #fef3c7',
          fontSize: '0.8rem',
          color: '#b45309',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          lineHeight: 1.4,
          flexShrink: 0
        }}>
          <ShieldAlert size={16} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <strong>Educational Purpose Only:</strong> This AI assistant provides general healthcare information and does not replace professional medical advice.
          </div>
          <button 
            onClick={() => setShowWarning(false)}
            style={{
              background: 'none', border: '1px solid #b45309', color: '#b45309', borderRadius: '4px',
              padding: '2px 8px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', flexShrink: 0
            }}
          >
            OK
          </button>
        </div>
      )}

      {/* ── MESSAGES LIST ── */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        backgroundColor: '#f8fafc'
      }}>
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              <div style={{
                display: 'flex',
                gap: '10px',
                maxWidth: '85%',
                flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row'
              }}>
                {/* Avatar */}
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: msg.sender === 'user' ? '#0057a0' : msg.isError ? '#ef4444' : '#0f172a',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  fontSize: '0.85rem'
                }}>
                  {msg.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
                </div>

                {/* Bubble */}
                <div style={{
                  backgroundColor: msg.sender === 'user' ? '#0057a0' : msg.isError ? '#fef2f2' : msg.isEmergency ? '#fff1f2' : '#ffffff',
                  color: msg.sender === 'user' ? '#ffffff' : msg.isError ? '#991b1b' : msg.isEmergency ? '#be123c' : '#1e293b',
                  padding: '12px 16px',
                  borderRadius: msg.sender === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  border: msg.sender === 'user' ? 'none' : msg.isError ? '1px solid #fecaca' : msg.isEmergency ? '1px solid #fecdd3' : '1px solid #e2e8f0',
                  boxShadow: msg.sender === 'user' ? '0 2px 8px rgba(0,87,160,0.2)' : '0 2px 6px rgba(0,0,0,0.04)',
                  fontSize: '0.92rem',
                  lineHeight: 1.6,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  width: msg.missingFeatures?.length ? '100%' : 'auto'
                }}>
                  <div dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.text) }} />
                  
                  {msg.missingFeatures && msg.missingFeatures.length > 0 && (
                    <div style={{ marginTop: '12px', borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
                      <p style={{ fontWeight: 600, marginBottom: '8px' }}>Please provide the following:</p>
                      <form onSubmit={async (e) => {
                        e.preventDefault();
                        const formData = new FormData(e.target);
                        const collectedData = Object.fromEntries(formData.entries());
                        
                        // Hide this form now
                        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, missingFeatures: null } : m));
                        
                        setLoading(true);
                        try {
                          const res = await sendChatMessage("Here is the information you requested.", msg.targetModel, collectedData, patientId);
                          
                          setMessages(prev => [
                            ...prev, 
                            {
                              id: Date.now() + '-user-form',
                              sender: 'user',
                              text: "Provided requested health information.",
                              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            },
                            {
                              id: Date.now() + '-ai',
                              sender: 'assistant',
                              text: res.reply,
                              provider: res.provider,
                              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            }
                          ]);
                        } catch (err) {
                           setMessages(prev => [...prev, {
                              id: Date.now() + '-err',
                              sender: 'assistant',
                              isError: true,
                              text: "Failed to submit data.",
                              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                           }]);
                        } finally {
                          setLoading(false);
                        }
                      }}>
                        {msg.missingFeatures.map(f => (
                          <div key={f.feature} style={{ marginBottom: '10px' }}>
                            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '4px' }}>
                              {f.feature} <span style={{ color: '#64748b', fontSize: '0.75rem' }}>({f.reason})</span>
                            </label>
                            <input 
                              name={f.feature} 
                              required
                              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            />
                          </div>
                        ))}
                        <button type="submit" style={{
                          background: '#0057a0', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '8px'
                        }}>Submit Information</button>
                      </form>
                    </div>
                  )}
                  
                  {/* Timestamp & metadata */}
                  <div style={{
                    fontSize: '0.72rem',
                    opacity: 0.75,
                    marginTop: '6px',
                    textAlign: msg.sender === 'user' ? 'right' : 'left',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start'
                  }}>
                    <span>{msg.timestamp}</span>
                    {msg.provider && msg.sender === 'assistant' && (
                      <span style={{ fontSize: '0.68rem', backgroundColor: 'rgba(0,0,0,0.05)', padding: '1px 6px', borderRadius: '4px' }}>
                        {msg.provider}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Loading Typing Indicator */}
        {loading && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ display: 'flex', gap: '10px', alignItems: 'center' }}
          >
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#0f172a',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Bot size={16} />
            </div>
            <div style={{
              backgroundColor: '#fff',
              border: '1px solid #e2e8f0',
              padding: '12px 18px',
              borderRadius: '18px 18px 18px 4px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: '#64748b',
              fontSize: '0.88rem'
            }}>
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
              <span>AI is thinking...</span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── INPUT FOOTER ── */}
      <div style={{
        padding: '14px 16px',
        backgroundColor: '#fff',
        borderTop: '1px solid #e2e8f0',
        display: 'flex',
        gap: '10px',
        alignItems: 'flex-end',
        flexShrink: 0
      }}>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a medical question..."
          disabled={loading}
          rows={1}
          style={{
            flex: 1,
            padding: '12px 14px',
            borderRadius: '12px',
            border: '1.5px solid #cbd5e1',
            fontSize: '0.92rem',
            outline: 'none',
            resize: 'none',
            height: '44px',
            overflow: 'hidden',
            fontFamily: 'inherit',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box'
          }}
          onFocus={(e) => e.target.style.borderColor = '#0057a0'}
          onBlur={(e) => e.target.style.borderColor = '#cbd5e1'}
          onInput={(e) => {
            e.target.style.height = '44px';
            if (e.target.scrollHeight > 44) {
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              e.target.style.overflow = e.target.scrollHeight > 120 ? 'auto' : 'hidden';
            }
          }}
        />

        <button
          onClick={handleSend}
          disabled={!input.trim() || loading}
          style={{
            height: '44px',
            padding: '0 18px',
            borderRadius: '12px',
            border: 'none',
            backgroundColor: (!input.trim() || loading) ? '#cbd5e1' : '#0057a0',
            color: '#fff',
            fontWeight: 600,
            fontSize: '0.9rem',
            cursor: (!input.trim() || loading) ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'background-color 0.2s'
          }}
        >
          <span>Send</span>
          <Send size={16} />
        </button>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default MedicalAssistantChat;
