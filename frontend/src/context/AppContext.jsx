import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { getDocuments, healthCheck } from '../services/api';

const AppContext = createContext(null);

const DEFAULT_SETTINGS = {
  language: 'auto',
  voiceSpeed: 1,
  voiceEnabled: true,
  autoSpeak: true,
};

export function AppProvider({ children }) {
  const [conversations, setConversations] = useState({});
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [documentCount, setDocumentCount] = useState(0);
  const [recentQuestions, setRecentQuestions] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(false);

  // Load persisted data on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('mv-settings');
      if (saved) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
    } catch {}
    try {
      const saved = localStorage.getItem('mv-recent');
      if (saved) setRecentQuestions(JSON.parse(saved));
    } catch {}
  }, []);

  // Fetch documents and health on mount
  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = useCallback(async () => {
    setIsLoading(true);
    try {
      const [docRes] = await Promise.all([
        getDocuments(),
        healthCheck().catch(() => null),
      ]);
      setDocuments(docRes.documents || []);
      setDocumentCount(docRes.total || 0);
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const startNewConversation = useCallback(() => {
    const id = uuidv4();
    setConversations(prev => ({ ...prev, [id]: { messages: [] } }));
    setCurrentConversationId(id);
    return id;
  }, []);

  const addMessage = useCallback((convId, role, text, sources = [], suggestions = []) => {
    setConversations(prev => {
      const conv = prev[convId] || { messages: [] };
      return {
        ...prev,
        [convId]: {
          messages: [...conv.messages, { id: uuidv4(), role, text, sources, suggestions, timestamp: Date.now() }],
        },
      };
    });
    // Track recent questions
    if (role === 'user' && text) {
      setRecentQuestions(prev => {
        const updated = [text, ...prev.filter(q => q !== text)].slice(0, 10);
        try { localStorage.setItem('mv-recent', JSON.stringify(updated)); } catch {}
        return updated;
      });
    }
  }, []);

  const updateSettings = useCallback((partial) => {
    setSettings(prev => {
      const next = { ...prev, ...partial };
      try { localStorage.setItem('mv-settings', JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setConversations({});
    setCurrentConversationId(null);
    setRecentQuestions([]);
    try {
      localStorage.removeItem('mv-recent');
    } catch {}
  }, []);

  return (
    <AppContext.Provider value={{
      conversations, currentConversationId, setCurrentConversationId,
      documents, documentCount, recentQuestions,
      settings, isLoading,
      startNewConversation, addMessage, updateSettings, loadDocuments, clearHistory,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
