import React, { useState, useCallback } from 'react';
import { useAppContext } from '../context/AppContext';

export default function Settings() {
  const { settings, updateSettings, clearHistory } = useAppContext();
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleLanguageChange = useCallback((e) => {
    updateSettings({ language: e.target.value });
  }, [updateSettings]);

  const handleSpeedChange = useCallback((e) => {
    updateSettings({ voiceSpeed: parseFloat(e.target.value) });
  }, [updateSettings]);

  const handleVoiceToggle = useCallback(() => {
    updateSettings({ voiceEnabled: !settings.voiceEnabled });
  }, [settings.voiceEnabled, updateSettings]);

  const handleAutoSpeakToggle = useCallback(() => {
    updateSettings({ autoSpeak: !settings.autoSpeak });
  }, [settings.autoSpeak, updateSettings]);

  const handleClearHistory = useCallback(() => {
    clearHistory();
    setShowClearConfirm(false);
  }, [clearHistory]);

  return (
    <div className="settings-page">
      <h1>⚙️ Settings</h1>

      {/* Response Language */}
      <div className="settings-group glass-card">
        <h3>Language</h3>
        <div className="setting-row">
          <div>
            <div className="setting-label">Response Language</div>
            <div className="setting-description">Choose the language for answers</div>
          </div>
          <select
            className="select-dropdown"
            value={settings.language}
            onChange={handleLanguageChange}
          >
            <option value="auto">Auto-detect</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="hinglish">Hinglish</option>
          </select>
        </div>
      </div>

      {/* Voice Settings */}
      <div className="settings-group glass-card">
        <h3>Voice</h3>

        <div className="setting-row">
          <div>
            <div className="setting-label">Voice Output</div>
            <div className="setting-description">Enable or disable spoken answers</div>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={settings.voiceEnabled}
              onChange={handleVoiceToggle}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Auto-Speak Answers</div>
            <div className="setting-description">Automatically read out answers</div>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={settings.autoSpeak}
              onChange={handleAutoSpeakToggle}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Voice Speed</div>
            <div className="setting-description">Adjust speech rate</div>
          </div>
          <div className="range-row">
            <input
              type="range"
              className="range-slider"
              min="0.5"
              max="2"
              step="0.1"
              value={settings.voiceSpeed}
              onChange={handleSpeedChange}
            />
            <span className="range-value">{settings.voiceSpeed.toFixed(1)}x</span>
          </div>
        </div>
      </div>

      {/* Data */}
      <div className="settings-group glass-card">
        <h3>Data</h3>
        <div className="setting-row">
          <div>
            <div className="setting-label">Clear Conversation History</div>
            <div className="setting-description">Remove all conversations and recent questions</div>
          </div>
          {showClearConfirm ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-danger" onClick={handleClearHistory}>
                Confirm
              </button>
              <button className="btn btn-secondary" onClick={() => setShowClearConfirm(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="btn btn-danger" onClick={() => setShowClearConfirm(true)}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* About */}
      <div className="settings-group glass-card">
        <h3>About</h3>
        <div className="about-section">
          <p><strong>MemoryVault Voice</strong> v1.0.0</p>
          <p>Voice-first AI second brain for Indian college students.</p>
          <p>Built with React, Web Speech API, and FastAPI.</p>
          <p>Supports English, Hindi, and Hinglish.</p>
        </div>
      </div>
    </div>
  );
}
