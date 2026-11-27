import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { queryMemory } from '../services/api';
import Waveform from './Waveform';

export default function Conversation() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    currentConversationId, conversations, addMessage,
    startNewConversation, settings, setCurrentConversationId,
  } = useAppContext();

  const {
    isListening, transcript, interimTranscript, audioStream,
    startListening, stopListening, resetTranscript, isSupported: micSupported,
    error: micError,
  } = useSpeechRecognition();
  const { isSpeaking, speak, stop: stopSpeech, pause, resume } = useSpeechSynthesis();

  const [messages, setMessages] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchPhase, setSearchPhase] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [conversationId, setConversationId] = useState(null);

  const messagesEndRef = useRef(null);
  const initialQueryProcessed = useRef(false);

  // Initialize conversation
  useEffect(() => {
    const query = location.state?.query;
    const convId = location.state?.conversationId || currentConversationId;

    if (!query) {
      navigate('/');
      return;
    }

    if (convId) {
      setConversationId(convId);
      setCurrentConversationId(convId);
    } else {
      const newId = startNewConversation();
      setConversationId(newId);
    }

    if (!initialQueryProcessed.current) {
      initialQueryProcessed.current = true;
      processQuery(query, convId || currentConversationId);
    }
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSearching]);

  // Handle voice follow-up
  useEffect(() => {
    if (transcript && !isListening) {
      const query = transcript.trim();
      if (query.length > 0) {
        resetTranscript();
        processQuery(query, conversationId);
      }
    }
  }, [transcript, isListening]);

  const processQuery = useCallback(async (query, convId) => {
    const activeConvId = convId || conversationId;
    if (!activeConvId) return;

    // Add user message
    const userMsg = { id: Date.now() + '-u', role: 'user', text: query };
    setMessages(prev => [...prev, userMsg]);
    addMessage(activeConvId, 'user', query);

    setIsSearching(true);
    setSearchPhase('🔍 Searching your memory...');

    try {
      await new Promise(r => setTimeout(r, 400));
      setSearchPhase('✨ Generating answer...');

      const response = await queryMemory(query, activeConvId);

      const assistantMsg = {
        id: Date.now() + '-a',
        role: 'assistant',
        text: response.answer || 'No answer found.',
        sources: response.sources || [],
        suggestions: response.suggestions || [],
        fromMemory: response.from_memory !== false,
        language: response.language || 'en',
      };

      setMessages(prev => [...prev, assistantMsg]);
      addMessage(activeConvId, 'assistant', assistantMsg.text, assistantMsg.sources, assistantMsg.suggestions);

      // Auto-speak
      if (settings.autoSpeak && settings.voiceEnabled) {
        speak(response.answer, response.language);
      }
    } catch (err) {
      const errorMsg = {
        id: Date.now() + '-e',
        role: 'assistant',
        text: `Sorry, something went wrong: ${err.message}`,
        sources: [],
        suggestions: [],
        fromMemory: true,
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsSearching(false);
      setSearchPhase('');
    }
  }, [conversationId, addMessage, settings, speak]);

  const handleFollowUp = useCallback((e) => {
    e.preventDefault();
    const query = followUpText.trim();
    if (!query) return;
    setFollowUpText('');
    processQuery(query, conversationId);
  }, [followUpText, conversationId, processQuery]);

  const handleSuggestionClick = useCallback((suggestion) => {
    processQuery(suggestion, conversationId);
  }, [conversationId, processQuery]);

  const handleFollowUpMic = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      resetTranscript();
      startListening();
    }
  }, [isListening, startListening, stopListening, resetTranscript]);

  return (
    <div className="conversation-page">
      <div className="messages-area">
        {messages.map(msg => (
          <div key={msg.id} className={`message-bubble ${msg.role} fade-in`}>
            <div className="message-role">
              {msg.role === 'user' ? '🎤 You' : '🧠 MemoryVault'}
            </div>
            <div className="message-text">{msg.text}</div>

            {msg.role === 'assistant' && !msg.fromMemory && (
              <div className="memory-warning">
                ⚠️ This answer is from general AI knowledge, not your saved material.
              </div>
            )}

            {/* Sources */}
            {msg.sources && msg.sources.length > 0 && (
              <div className="sources-section">
                <h4>📄 Sources</h4>
                {msg.sources.map((src, i) => (
                  <div
                    key={i}
                    className="source-card"
                    onClick={() => navigate(`/source/${encodeURIComponent(src.document_id || src.doc_id)}?page=${src.page || 1}&highlight=true`)}
                  >
                    <div className="source-info">
                      <h5>{src.document_title || src.title || 'Document'}</h5>
                      <p>Page {src.page || '?'} — {src.section || 'Section'}</p>
                      {src.passage && (
                        <p className="passage">
                          {src.passage.split(' ').slice(0, 50).join(' ')}
                          {src.passage.split(' ').length > 50 ? '...' : ''}
                        </p>
                      )}
                    </div>
                    <span className="arrow">→</span>
                  </div>
                ))}
              </div>
            )}

            {/* Playback Controls */}
            {msg.role === 'assistant' && msg.text && (
              <div className="playback-controls">
                <button
                  onClick={() => speak(msg.text, msg.language)}
                  className={isSpeaking ? 'active' : ''}
                >
                  🔊 Speak
                </button>
                <button onClick={pause}>⏸ Pause</button>
                <button onClick={resume}>▶️ Resume</button>
                <button onClick={() => { stopSpeech(); speak(msg.text, msg.language); }}>
                  🔄 Replay
                </button>
              </div>
            )}

            {/* Suggestions */}
            {msg.suggestions && msg.suggestions.length > 0 && (
              <div className="suggestions">
                {msg.suggestions.map((s, i) => (
                  <button
                    key={i}
                    className="suggestion-chip"
                    onClick={() => handleSuggestionClick(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Search Status */}
        {isSearching && (
          <div className="search-status fade-in">
            <div className="spinner" />
            <span>{searchPhase}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Follow-up Area */}
      <div className="followup-area">
        {micSupported && (
          <button
            className={`mic-button small${isListening ? ' listening' : ''}`}
            onClick={handleFollowUpMic}
            aria-label={isListening ? 'Stop' : 'Speak follow-up'}
          >
            <span className="icon">🎤</span>
          </button>
        )}

        {isListening && (
          <Waveform isActive={true} />
        )}

        <form className="input-wrap" onSubmit={handleFollowUp}>
          <input
            type="text"
            placeholder={isListening ? (interimTranscript || 'Listening...') : 'Ask a follow-up...'}
            value={followUpText}
            onChange={e => setFollowUpText(e.target.value)}
            disabled={isListening}
          />
          <button type="submit" className="btn btn-primary" disabled={!followUpText.trim() || isSearching}>
            Send
          </button>
        </form>
      </div>

      {micError && (
        <p className="status-text error" style={{ position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)', zIndex: 60 }}>
          {micError}
        </p>
      )}
    </div>
  );
}
