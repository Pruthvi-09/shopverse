import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { MessageCircle, X, Send, Mic, MicOff, Volume2, VolumeX, Sparkles, Bot, User, ChevronDown, Loader2, Globe, Trash2 } from 'lucide-react';
import api from '../utils/api';

const ChatBot = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [detectedLang, setDetectedLang] = useState(null);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  // Check voice support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupported(false);
    }
    if (!synthRef.current) {
      setVoiceSupported(false);
    }
  }, []);

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen, scrollToBottom]);

  // Handle scroll button visibility
  const handleScroll = useCallback(() => {
    const container = chatContainerRef.current;
    if (container) {
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;
      setShowScrollBtn(!isNearBottom);
    }
  }, []);

  // Detect language
  const detectLanguage = async (text) => {
    try {
      const response = await api.get(`/chatbot/language?text=${encodeURIComponent(text)}`);
      if (response.data && !response.data.error) {
        setDetectedLang(response.data.data);
        return response.data.data;
      }
    } catch (error) {
      console.error('Language detection error:', error);
    }
    return null;
  };

  // Send message
  const sendMessage = async (text) => {
    if (!text.trim() || isLoading) return;

    const userMessage = text.trim();
    setInput('');

    // Add user message
    const userMsg = { role: 'user', content: userMessage, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);

    // Detect language
    const lang = await detectLanguage(userMessage);
    setDetectedLang(lang);
    setIsLoading(true);

    try {
      const response = await api.post('/chatbot/chat', {
        message: userMessage,
        history: messages.slice(-20).map(m => ({ role: m.role, content: m.content }))
      });

      if (response.data && !response.data.error) {
        const botMsg = {
          role: 'assistant',
          content: response.data.data.response,
          language: response.data.data.language,
          model: response.data.data.model,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMsg]);
      } else {
        throw new Error(response.data?.message || 'Chat failed');
      }
    } catch (error) {
      console.error('ChatBot sendMessage error:', error.response?.status, error.response?.data || error.message);
      // Extract meaningful error message
      let errorContent = "😔 I'm having trouble connecting. ";
      
      if (error.response) {
        const status = error.response.status;
        const serverMsg = error.response.data?.message || error.response.data?.details || '';
        
        if (status === 401 || status === 403) {
          errorContent = "🔒 Please **sign in** first to use the AI assistant! " + (serverMsg ? `(${serverMsg})` : '');
        } else if (status === 500) {
          errorContent = "🛠️ The server hit an issue: " + (serverMsg || 'Internal error') + ". Please try again.";
        } else {
          errorContent = "😔 Error (" + status + "): " + (serverMsg || 'Something went wrong') + ". Please try again.";
        }
      } else if (error.request) {
        errorContent = "🌐 Can't reach the server. Make sure both the frontend and backend are running.";
      } else if (error.message) {
        errorContent = "😔 " + error.message;
      }
      
      const errorMsg = {
        role: 'assistant',
        content: errorContent,
        isError: true,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle form submit
  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  // Handle key press
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  // ──────────── VOICE INPUT (Speech-to-Text) ────────────

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      // Try multi-language support; fallback to English if browser doesn't support it
      // Use Indian English for speech recognition so spoken words
      // are transcribed as English/Romanized text (not Devanagari)
      // e.g. "Tell me about iPhone" → "Tell me about iPhone" 
      // instead of "टेल मी अबाउट आईफोन"
      try {
        recognition.lang = 'en-IN';
      } catch (e) {
        recognition.lang = 'en-US';
      }
      recognition.maxAlternatives = 3;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => prev + ' ' + transcript);
        setIsListening(false);
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setVoiceSupported(false);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      console.error('Failed to start speech recognition:', error);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // ──────────── VOICE OUTPUT (Text-to-Speech) ────────────

  const speakText = (text) => {
    if (!synthRef.current) {
      setVoiceSupported(false);
      return;
    }

    // Cancel any ongoing speech
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // Try to find a good voice
    const voices = synthRef.current.getVoices();
    const preferredVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google'))
      || voices.find(v => v.lang.startsWith('en'))
      || voices[0];

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current.speak(utterance);
  };

  const stopSpeaking = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
  };

  // ──────────── MARKDOWN PARSER ────────────

  /**
   * Parse markdown text into safe HTML with support for:
   * - Tables (| col1 | col2 |)
   * - Headers (# ## ###)
   * - Bold (**text**) and Italic (*text*)
   * - Inline code (`code`) and code blocks (```code```)
   * - Blockquotes (> text)
   * - Ordered/Unordered lists
   * - Horizontal rules (---, ***, ___)
   * - Links ([text](url))
   */
  const parseMarkdown = (text) => {
    if (!text) return '';

    // Step 1: Escape HTML entities (prevent XSS)
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Step 2: Split into blocks (double newline separated)
    const blocks = html.split(/\n\n+/);
    const resultBlocks = [];

    for (let block of blocks) {
      const lines = block.split('\n');

      // ---- Detect and render tables ----
      if (isTable(lines)) {
        resultBlocks.push(renderTable(lines));
        continue;
      }

      // ---- Detect and render code blocks ----
      if (lines[0].trim().startsWith('```') || lines[0].trim().startsWith('~~~')) {
        const codeContent = lines
          .filter(l => !l.trim().startsWith('```') && !l.trim().startsWith('~~~'))
          .join('\n');
        resultBlocks.push(`<pre><code>${codeContent}</code></pre>`);
        continue;
      }

      // ---- Detect blockquotes ----
      if (lines.every(l => l.trim().startsWith('&gt;') || l.trim() === '')) {
        const quoteContent = lines
          .map(l => l.replace(/^&gt;\s*/, '').trim())
          .filter(l => l)
          .join('<br>');
        resultBlocks.push(`<blockquote>${applyInlineFormat(quoteContent)}</blockquote>`);
        continue;
      }

      // ---- Detect unordered lists ----
      if (lines.some(l => /^\s*[\-\*]\s/.test(l.trim()))) {
        const items = lines
          .filter(l => /^\s*[\-\*]\s/.test(l.trim()))
          .map(l => `<li>${applyInlineFormat(l.trim().replace(/^[\-\*]\s+/, ''))}</li>`);
        resultBlocks.push(`<ul>${items.join('')}</ul>`);
        continue;
      }

      // ---- Detect ordered lists ----
      if (lines.some(l => /^\s*\d+\.\s/.test(l.trim()))) {
        const items = lines
          .filter(l => /^\s*\d+\.\s/.test(l.trim()))
          .map(l => `<li>${applyInlineFormat(l.trim().replace(/^\d+\.\s+/, ''))}</li>`);
        resultBlocks.push(`<ol>${items.join('')}</ol>`);
        continue;
      }

      // ---- Process each line for inline formatting ----
      const processedLines = lines.map((line, idx) => {
        const trimmed = line.trim();

        // Horizontal rules
        if (/^[-\*_]{3,}$/.test(trimmed)) {
          return '<hr>';
        }

        // Headers
        if (/^#{1,4}\s/.test(trimmed)) {
          const level = trimmed.match(/^#+/)[0].length;
          const headerText = trimmed.replace(/^#+\s*/, '');
          const tag = level <= 3 ? `h${level}` : 'h4';
          return `<${tag}>${applyInlineFormat(headerText)}</${tag}>`;
        }

        // Regular paragraph line
        const formatted = applyInlineFormat(line);
        return formatted ? `<p>${formatted}</p>` : '<br>';
      });

      resultBlocks.push(processedLines.join(''));
    }

    return resultBlocks.join('\n');
  };

  /**
   * Check if a group of lines forms a markdown table
   */
  const isTable = (lines) => {
    if (lines.length < 2) return false;
    // First line must be a header row: | text | text |
    // Second line must be a separator: | --- | --- |
    const headerMatch = /^\s*\|.+\|\s*$/.test(lines[0].trim());
    const sepMatch = /^\s*\|[\s\-:|]+\|\s*$/.test(lines[1].trim());
    return headerMatch && sepMatch;
  };

  /**
   * Render a markdown table as HTML
   */
  const renderTable = (lines) => {
    const headerCells = parseRow(lines[0]);
    const headers = headerCells.map(c => `<th>${applyInlineFormat(c.trim())}</th>`);

    const bodyRows = lines.slice(2).filter(l => /\|/.test(l)).map(row => {
      const cells = parseRow(row).map(c => `<td>${applyInlineFormat(c.trim())}</td>`);
      return `<tr>${cells.join('')}</tr>`;
    });

    return `
      <div class="chat-table-wrapper">
        <table>
          <thead><tr>${headers.join('')}</tr></thead>
          <tbody>${bodyRows.join('')}</tbody>
        </table>
      </div>
    `;
  };

  /**
   * Parse a table row into cells
   */
  const parseRow = (row) => {
    return row
      .split('|')
      .slice(1, -1) // Remove leading/trailing empty cells from split
      .map(c => c.trim());
  };

  /**
   * Apply inline markdown formatting (bold, italic, code, links)
   */
  const applyInlineFormat = (text) => {
    if (!text) return '';
    let result = text;
    // Images: ![alt](url) — skip for now, just show alt text
    result = result.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<em>$1</em>');
    // Links: [text](url)
    result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    // Bold: **text**
    result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // Italic: *text*
    result = result.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // Inline code: `code`
    result = result.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Strikethrough: ~~text~~
    result = result.replace(/~~(.+?)~~/g, '<del>$1</del>');
    return result;
  };

  // ──────────── HELPER FUNCTIONS ────────────

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const handleOpenChat = () => {
    setIsOpen(true);
    if (messages.length === 0) {
      // Add welcome message
      const greeting = user
        ? `${getGreeting()}, ${user.name}! 👋 Welcome to **ShopVerse AI**! I'm your personal shopping assistant. Ask me anything about our products!`
        : `${getGreeting()}! 👋 Welcome to **ShopVerse AI**! I'm your personal shopping assistant. Sign in to get the most out of me!`;
      setMessages([
        {
          role: 'assistant',
          content: greeting,
          isWelcome: true,
          timestamp: new Date()
        }
      ]);
    }
  };

  const handleQuickAction = (query) => {
    sendMessage(query);
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const quickActions = [
    { label: '🔍 Compare Products', query: 'Help me compare different products available in the store' },
    { label: '🎯 Recommendations', query: 'Give me product recommendations based on what I might need' },
    { label: '🏷️ Best Deals', query: 'Show me the best deals and affordable products' },
    { label: '🌐 Talk in Hindi', query: 'Mujhe kuch aache phone dikhao 20,000 rupaye ke andar' },
  ];

  // Render message content with full markdown support
  const renderMessageContent = (msg) => {
    const content = msg.content;
    const parsedHtml = parseMarkdown(content);

    return (
      <div className={`chat-message-content ${msg.isWelcome ? 'welcome' : ''} ${msg.isError ? 'chat-error' : ''}`}>
        <div
          className="chat-message-text markdown-body"
          dangerouslySetInnerHTML={{ __html: parsedHtml }}
        />
        {msg.language && (
          <div className="chat-message-lang-badge">
            <Globe size={12} />
            <span>{msg.language.name}</span>
          </div>
        )}
        {msg.model && msg.model !== 'fallback' && (
          <div className="chat-message-model-badge">
            <Sparkles size={10} />
            <span>AI</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Chat Toggle Button */}
      <button
        className={`chatbot-toggle ${isOpen ? 'open' : ''}`}
        onClick={() => isOpen ? setIsOpen(false) : handleOpenChat()}
        aria-label={isOpen ? 'Close chat' : 'Open chat'}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {/* Chat Window */}
      <div className={`chatbot-window ${isOpen ? 'open' : ''}`}>
        {/* Header */}
        <div className="chatbot-header">
          <div className="chatbot-header-left">
            <div className="chatbot-avatar">
              <Bot size={20} />
            </div>
            <div>
              <div className="chatbot-header-title">ShopVerse AI</div>
              <div className="chatbot-header-status">
                <span className="status-dot" />
                {isLoading ? 'Thinking...' : 'Online'}
              </div>
            </div>
          </div>
          <div className="chatbot-header-actions">
            {detectedLang && (
              <div className="chatbot-lang-indicator" title={`Detected: ${detectedLang.name}`}>
                <Globe size={14} />
              </div>
            )}
            <button className="chatbot-header-btn" onClick={() => setMessages([])} title="Clear chat">
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div
          className="chatbot-messages"
          ref={chatContainerRef}
          onScroll={handleScroll}
        >
          {messages.length === 0 && (
            <div className="chatbot-empty">
              <Sparkles size={32} className="chatbot-empty-icon" />
              <p>Ask me anything about ShopVerse products!</p>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.role === 'user' ? 'user' : 'bot'}`}>
              <div className="chat-message-avatar">
                {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div className="chat-message-bubble">
                {renderMessageContent(msg)}
                <div className="chat-message-time">{formatTime(msg.timestamp)}</div>
              </div>
              {msg.role === 'assistant' && voiceSupported && !msg.isWelcome && (
                <button
                  className={`chat-speak-btn ${isSpeaking ? 'speaking' : ''}`}
                  onClick={() => isSpeaking ? stopSpeaking() : speakText(msg.content)}
                  title={isSpeaking ? 'Stop speaking' : 'Read aloud'}
                >
                  {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="chat-message bot">
              <div className="chat-message-avatar">
                <Bot size={14} />
              </div>
              <div className="chat-message-bubble typing-indicator">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Actions (shown on first message or when empty) */}
        {messages.length <= 1 && (
          <div className="chatbot-quick-actions">
            {quickActions.map((action, idx) => (
              <button
                key={idx}
                className="chatbot-quick-btn"
                onClick={() => handleQuickAction(action.query)}
                disabled={isLoading}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}

        {/* Scroll to bottom button */}
        {showScrollBtn && (
          <button className="chatbot-scroll-btn" onClick={scrollToBottom}>
            <ChevronDown size={18} />
          </button>
        )}

        {/* Input Area */}
        <form className="chatbot-input-area" onSubmit={handleSubmit}>
          <div className="chatbot-input-wrapper">
            <textarea
              ref={inputRef}
              className="chatbot-input"
              placeholder="Ask about products, compare, or get recommendations..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={isLoading}
            />
            {voiceSupported && (
              <button
                type="button"
                className={`chatbot-voice-btn ${isListening ? 'listening' : ''}`}
                onClick={toggleListening}
                disabled={isLoading}
                title={isListening ? 'Stop listening' : 'Voice input'}
              >
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
            )}
          </div>
          <button
            type="submit"
            className="chatbot-send-btn"
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? <Loader2 size={18} className="spin" /> : <Send size={18} />}
          </button>
        </form>
      </div>
    </>
  );
};

export default ChatBot;
