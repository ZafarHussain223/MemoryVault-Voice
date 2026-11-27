import { useState, useEffect, useRef, useCallback } from 'react';
import { useAppContext } from '../context/AppContext';

export default function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const { settings } = useAppContext();
  const utteranceRef = useRef(null);

  useEffect(() => {
    setIsSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
  }, []);

  const findVoice = useCallback((lang) => {
    const voices = window.speechSynthesis.getVoices();
    if (lang === 'hi' || lang === 'hinglish') {
      return voices.find(v => v.lang.startsWith('hi')) || voices.find(v => v.lang.startsWith('en-IN')) || null;
    }
    // Default: prefer Indian English
    return voices.find(v => v.lang === 'en-IN') || voices.find(v => v.lang.startsWith('en')) || null;
  }, []);

  const speak = useCallback((text, lang = 'en') => {
    if (!window.speechSynthesis || !settings.voiceEnabled) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.voiceSpeed;
    utterance.pitch = 1;

    const voice = findVoice(lang);
    if (voice) utterance.voice = voice;

    if (lang === 'hi' || lang === 'hinglish') {
      utterance.lang = 'hi-IN';
    } else {
      utterance.lang = 'en-IN';
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [settings.voiceEnabled, settings.voiceSpeed, findVoice]);

  const stop = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  const pause = useCallback(() => {
    if (window.speechSynthesis) window.speechSynthesis.pause();
  }, []);

  const resume = useCallback(() => {
    if (window.speechSynthesis) window.speechSynthesis.resume();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

  return { isSpeaking, speak, stop, pause, resume, isSupported };
}
