import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import Waveform from './Waveform';

export default function Home() {
  const navigate = useNavigate();
  const { recentQuestions, documentCount, startNewConversation } = useAppContext();
  const {
    isListening, transcript, interimTranscript, confidence, audioStream, error: micError,
    startListening, stopListening, resetTranscript, isSupported: micSupported,
  } = useSpeechRecognition();
  const { isSupported: ttsSupported } = useSpeechSynthesis();

  const [showConfirmation, setShowConfirmation] = useState(false);
  const [suggestedCorrection, setSuggestedCorrection] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fallbackText, setFallbackText] = useState('');

  // Detect common Indian-accent / phonetic mishearings using subject context
  const detectPhoneticSuggestion = useCallback((text) => {
    const replacements = [
      [/\barms law\b/i, "Ohm's Law"],
      [/\bhome's law\b/i, "Ohm's Law"],
      [/\bcatch off\b/i, "Kirchhoff's"],
      [/\bkirchoff\b/i, "Kirchhoff's"],
      [/\bimpedence\b/i, 'impedance'],
      [/\bfaradays\b/i, "Faraday's"],
    ];
    for (const [pattern, replacement] of replacements) {
      if (pattern.test(text)) {
        return text.replace(pattern, replacement);
      }
    }
    return null;
  }, []);

  // When transcript is captured, handle it
  useEffect(() => {
    if (transcript && !isListening && !showConfirmation && !isProcessing) {
      const clean = transcript.trim();
      const correction = detectPhoneticSuggestion(clean);
      setSuggestedCorrection(correction);

      if (clean.length > 3 && confidence >= 0.72 && !correction) {
        // Clear high-confidence speech: show briefly then proceed
        setShowConfirmation(true);
        const timer = setTimeout(() => {
          handleProceed(clean);
        }, 1500);
        return () => clearTimeout(timer);
      } else if (clean.length > 0) {
        // Low confidence, short, or ambiguous phonetic match: wait for user confirmation
        setShowConfirmation(true);
      }
    }
  }, [transcript, isListening, confidence, detectPhoneticSuggestion]);

  const handleProceed = useCallback((query) => {
    setIsProcessing(true);
    const convId = startNewConversation();
    navigate('/conversation', { state: { query, conversationId: convId } });
  }, [startNewConversation, navigate]);

  const handleMicClick = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      resetTranscript();
      setShowConfirmation(false);
      startListening();
    }
  }, [isListening, startListening, stopListening, resetTranscript]);

  const handleSpeakAgain = useCallback(() => {
    setShowConfirmation(false);
    resetTranscript();
    startListening();
  }, [resetTranscript, startListening]);

  const handleTextSubmit = useCallback((e) => {
    e.preventDefault();
    const query = fallbackText.trim();
    if (!query) return;
    handleProceed(query);
  }, [fallbackText, handleProceed]);

  const handleRecentClick = useCallback((question) => {
    handleProceed(question);
  }, [handleProceed]);

  if (isProcessing) {
    return (
      <div className="home-page">
        <div className="loading-state">
          <div className="spinner-lg" />
          <p>Opening your memory...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="home-page">
      {/* Hero */}
      <div className="hero-text">
        <h1>Ask your knowledge.</h1>
        <p>Just speak.</p>
      </div>

      {/* Waveform */}
      <Waveform isActive={isListening} audioStream={audioStream} />

      {/* Mic Button */}
      <div className="mic-container">
        <button
          className={`mic-button${isListening ? ' listening' : ''}`}
          onClick={handleMicClick}
          aria-label={isListening ? 'Stop listening' : 'Start listening'}
          disabled={!micSupported && !showConfirmation}
        >
          <span className="icon">🎤</span>
        </button>
        <span className={`mic-label${isListening ? ' listening' : ''}`}>
          {isListening ? 'Listening...' : 'Tap to speak'}
        </span>
      </div>

      {/* Interim transcript */}
      {isListening && interimTranscript && (
        <p className="status-text fade-in" style={{ color: 'var(--accent)' }}>
          {interimTranscript}
        </p>
      )}

      {/* Mic Error */}
      {micError && (
        <p className="status-text error fade-in">{micError}</p>
      )}

      {/* Not supported warning */}
      {!micSupported && (
        <p className="status-text" style={{ marginTop: 8 }}>
          🔇 Voice not supported in this browser. Use the text input below.
        </p>
      )}

      {/* Transcript Confirmation */}
      {showConfirmation && transcript && !isProcessing && (
        <div className="transcript-card glass-card slide-up">
          <p className="heard-text">
            I heard: <em>"{transcript}"</em>
          </p>
          {suggestedCorrection && (
            <p className="status-text" style={{ marginBottom: 10 }}>
              Did you mean: <strong>"{suggestedCorrection}"</strong>?
            </p>
          )}
          <div className="confirmation-buttons">
            {suggestedCorrection && (
              <button className="btn btn-primary" onClick={() => handleProceed(suggestedCorrection)}>
                ✅ Use "{suggestedCorrection}"
              </button>
            )}
            <button className="btn btn-primary" onClick={() => handleProceed(transcript.trim())}>
              ✅ Yes, continue
            </button>
            <button className="btn btn-secondary" onClick={handleSpeakAgain}>
              🎤 Speak again
            </button>
          </div>
        </div>
      )}

      {/* Text Fallback */}
      <form className="text-fallback" onSubmit={handleTextSubmit}>
        <input
          type="text"
          placeholder="Or type your question..."
          value={fallbackText}
          onChange={e => setFallbackText(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={!fallbackText.trim()}>
          Ask
        </button>
      </form>

      {/* Recent Questions */}
      {recentQuestions.length > 0 && (
        <div className="recent-section">
          <h3>Recent</h3>
          <div className="recent-list">
            {recentQuestions.slice(0, 5).map((q, i) => (
              <button key={i} className="recent-item" onClick={() => handleRecentClick(q)}>
                💬 {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Memory Stats */}
      <Link to="/library" className="memory-info">
        📚 {documentCount} documents in your vault
      </Link>
    </div>
  );
}
