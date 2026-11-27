import { useState, useEffect, useRef, useCallback } from 'react';

export default function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [confidence, setConfidence] = useState(1);
  const [audioStream, setAudioStream] = useState(null);
  const [error, setError] = useState(null);
  const [isSupported, setIsSupported] = useState(false);

  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);
  const finalTextRef = useRef('');
  const latestInterimRef = useRef('');

  useEffect(() => {
    mountedRef.current = true;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
    return () => {
      mountedRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const stopAudioStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (mountedRef.current) setAudioStream(null);
  }, []);

  const startListening = useCallback(async () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice recognition requires Chrome or Edge. Please use the text input below.');
      return;
    }

    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
    }
    stopAudioStream();

    setError(null);
    setTranscript('');
    setInterimTranscript('');
    setConfidence(1);
    finalTextRef.current = '';
    latestInterimRef.current = '';

    // Request mic with noise suppression so permissions are granted and Waveform gets real audio
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            noiseSuppression: true,
            echoCancellation: true,
            autoGainControl: true,
          },
        });
        if (!mountedRef.current) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        setAudioStream(stream);
      } catch (permErr) {
        if (mountedRef.current) {
          setError('Microphone permission denied or no mic found. Please allow mic access in your browser.');
          setIsListening(false);
        }
        return;
      }
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      if (mountedRef.current) setIsListening(true);
    };

    recognition.onresult = (event) => {
      if (!mountedRef.current) return;
      let finalText = '';
      let interimText = '';
      let lastConfidence = 1;

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
          if (typeof result[0].confidence === 'number' && result[0].confidence > 0) {
            lastConfidence = result[0].confidence;
          }
        } else {
          interimText += result[0].transcript;
        }
      }

      if (finalText) {
        finalTextRef.current = finalText;
        setTranscript(finalText);
        setConfidence(lastConfidence);
      }
      latestInterimRef.current = interimText;
      setInterimTranscript(interimText);
    };

    recognition.onerror = (event) => {
      if (!mountedRef.current) return;
      const errorMap = {
        'not-allowed': 'Microphone permission denied. Please allow microphone access.',
        'service-not-allowed': 'Speech service blocked by browser. Try Chrome or Edge, or type below.',
        'no-speech': "I couldn't hear that clearly. Please say it again.",
        'audio-capture': 'No microphone found. Please connect a microphone.',
        'network': 'Speech recognition network error (requires Chrome/Edge with internet). You can type below.',
        'aborted': null,
      };
      const message = event.error in errorMap
        ? errorMap[event.error]
        : `Speech recognition error: ${event.error}`;
      if (message) setError(message);
      setIsListening(false);
      stopAudioStream();
    };

    recognition.onend = () => {
      if (!mountedRef.current) return;
      // Preserve interim transcript if recognition ended before marking it final
      if (!finalTextRef.current && latestInterimRef.current.trim()) {
        setTranscript(latestInterimRef.current.trim());
        setConfidence(0.65);
      }
      setIsListening(false);
      setInterimTranscript('');
      stopAudioStream();
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      setError('Failed to start speech recognition. Please try again.');
      setIsListening(false);
      stopAudioStream();
    }
  }, [stopAudioStream]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
    setIsListening(false);
    stopAudioStream();
  }, [stopAudioStream]);

  const resetTranscript = useCallback(() => {
    finalTextRef.current = '';
    latestInterimRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    setConfidence(1);
    setError(null);
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    confidence,
    audioStream,
    error,
    startListening,
    stopListening,
    resetTranscript,
    isSupported,
  };
}
