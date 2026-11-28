import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  extractSpeechChunks,
  formatSpeechErrorNotice,
  mergeTranscriptText,
  type SpeechRecognitionConstructor,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionLike,
} from '../utils/speechRecognition';

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface SpeechCaptureState {
  isSupported: boolean;
  isListening: boolean;
  usedVoice: boolean;
  combinedText: string;
  speechNotice: string | null;
  startRecording: () => void;
  stopRecording: () => void;
  setManualText: (value: string) => void;
  resetCapture: () => void;
}

/**
 * Encapsulates Web Speech API recognition lifecycle, interim/final transcript merging,
 * error notices, and unmount cleanup for the Voice-to-Alert symptom recorder.
 */
export function useSpeechCapture(): SpeechCaptureState {
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [usedVoice, setUsedVoice] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const isSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors if speech engine already stopped
      }
    };
  }, []);

  const stopRecording = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors if already inactive
    }
    setIsListening(false);
    setInterimText('');
  }, []);

  const startRecording = useCallback(() => {
    setSpeechNotice(null);

    const SpeechCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setSpeechNotice(
        'Web Speech API is not supported in this browser. You can still type symptoms below for instant smog-alert triage.'
      );
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setUsedVoice(true);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const { finalText, interimText: nextInterim } = extractSpeechChunks(event);
        if (finalText) {
          setTranscript((prev) => mergeTranscriptText(prev, finalText));
        }
        setInterimText(nextInterim);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        setInterimText('');
        setSpeechNotice(formatSpeechErrorNotice(event.error));
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText('');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechNotice(
        'Could not start voice recording right now. You can type your symptoms directly below.'
      );
    }
  }, []);

  const setManualText = useCallback((value: string) => {
    setTranscript(value);
    setInterimText('');
  }, []);

  const resetCapture = useCallback(() => {
    setTranscript('');
    setInterimText('');
    setUsedVoice(false);
    setSpeechNotice(null);
  }, []);

  const combinedText = `${transcript}${interimText ? (transcript ? ' ' : '') + interimText : ''}`;

  return {
    isSupported,
    isListening,
    usedVoice,
    combinedText,
    speechNotice,
    startRecording,
    stopRecording,
    setManualText,
    resetCapture,
  };
}
