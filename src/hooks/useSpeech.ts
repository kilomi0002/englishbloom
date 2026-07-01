import { useCallback, useRef, useState } from 'react';

interface SpeechRecognitionResult {
  transcript: string;
  confidence: number;
}

interface ISpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: {
    results: SpeechRecognitionResult[][];
    resultIndex: number;
  }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => ISpeechRecognition;
    webkitSpeechRecognition: new () => ISpeechRecognition;
  }
}

export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);

  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const speak = useCallback(
    (text: string, rate: number = 1) => {
      if (!supported) return;

      window.speechSynthesis.cancel();

      const clampedRate = Math.max(0.5, Math.min(1.25, rate));
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = clampedRate;
      utterance.lang = 'en-US';

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [supported]
  );

  const stopSpeaking = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [supported]);

  const startListening = useCallback(
    (lang: string = 'en-US'): Promise<string> => {
      return new Promise((resolve, reject) => {
        const SpeechRecognitionAPI =
          window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognitionAPI) {
          setIsListening(false);
          reject(new Error('SpeechRecognition is not supported in this browser.'));
          return;
        }

        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = lang;

        recognition.onresult = (event: { results: SpeechRecognitionResult[][]; resultIndex: number }) => {
          const result = event.results[0][0];
          resolve(result.transcript);
        };

        recognition.onerror = (event: { error: string }) => {
          setIsListening(false);
          reject(new Error(event.error));
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
      });
    },
    []
  );

  return {
    speak,
    stopSpeaking,
    startListening,
    isSpeaking,
    isListening,
    supported,
  };
}
