import React, { useState, useRef, useEffect } from 'react';
import { Send, FileText, HelpCircle, Table } from 'lucide-react';
import { ChatMessage, AIChatMode } from '../types';
import { aiChat } from '../utils/api';

interface Props {
  docId: string;
}

export default function AIChat({ docId }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<AIChatMode>('qa');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const msg = mode === 'summary' ? 'Résume ce document' :
                mode === 'extract' ? 'Extrais les informations clés' :
                input.trim();
    if (!msg) return;

    const userMsg: ChatMessage = { role: 'user', content: msg, mode, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const result = await aiChat(docId, msg, mode, history);
      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: result.reply,
        mode,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (e: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Erreur : ${e.message}`,
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="ai-panel">
      <div className="ai-modes">
        <button className={`ai-mode-btn ${mode === 'qa' ? 'active' : ''}`} onClick={() => setMode('qa')}>
          <HelpCircle size={12} style={{ marginRight: 4 }} /> Q&R
        </button>
        <button className={`ai-mode-btn ${mode === 'summary' ? 'active' : ''}`} onClick={() => setMode('summary')}>
          <FileText size={12} style={{ marginRight: 4 }} /> Résumé
        </button>
        <button className={`ai-mode-btn ${mode === 'extract' ? 'active' : ''}`} onClick={() => setMode('extract')}>
          <Table size={12} style={{ marginRight: 4 }} /> Extraction
        </button>
      </div>

      <div className="ai-messages">
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)', fontSize: 13 }}>
            <p style={{ marginBottom: 8 }}>Assistant IA — Claude Sonnet</p>
            <p>Posez une question sur votre document, demandez un résumé, ou extrayez des données.</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`ai-msg ${msg.role}`}>
            <MessageContent content={msg.content} />
          </div>
        ))}
        {loading && (
          <div className="ai-msg assistant" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="spinner" />
            <span>Réflexion en cours...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="ai-input-area">
        {mode === 'qa' ? (
          <>
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Posez une question sur le document..."
              disabled={loading}
            />
            <button className="btn btn-primary btn-icon" onClick={handleSend} disabled={loading || !input.trim()}>
              <Send size={16} />
            </button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={handleSend} disabled={loading} style={{ width: '100%' }}>
            {mode === 'summary' ? 'Générer le résumé' : 'Extraire les données'}
          </button>
        )}
      </div>
    </div>
  );
}

function MessageContent({ content }: { content: string }) {
  // Simple markdown-like rendering
  const lines = content.split('\n');
  return (
    <div>
      {lines.map((line, i) => {
        if (line.startsWith('# ')) return <h3 key={i} style={{ fontSize: 15, marginBottom: 4 }}>{line.slice(2)}</h3>;
        if (line.startsWith('## ')) return <h4 key={i} style={{ fontSize: 14, marginBottom: 4 }}>{line.slice(3)}</h4>;
        if (line.startsWith('### ')) return <h5 key={i} style={{ fontSize: 13, marginBottom: 4 }}>{line.slice(4)}</h5>;
        if (line.startsWith('- ') || line.startsWith('* '))
          return <p key={i} style={{ paddingLeft: 12, marginBottom: 2 }}>• {line.slice(2)}</p>;
        if (line.startsWith('> '))
          return <blockquote key={i} style={{ borderLeft: '3px solid var(--accent)', paddingLeft: 8, margin: '4px 0', fontStyle: 'italic' }}>{line.slice(2)}</blockquote>;
        if (line.trim() === '') return <br key={i} />;

        // Bold and inline code
        const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        return (
          <p key={i} style={{ marginBottom: 4 }}>
            {parts.map((part, j) => {
              if (part.startsWith('**') && part.endsWith('**'))
                return <strong key={j}>{part.slice(2, -2)}</strong>;
              if (part.startsWith('`') && part.endsWith('`'))
                return <code key={j}>{part.slice(1, -1)}</code>;
              return <span key={j}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}
