import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sendAssistantChatMessage } from '../services/api';
import type { AirQualityData, ChatMessage, HouseholdProfile } from '../types';

export interface ExternalChatPrompt {
  id: number;
  text: string;
}

function formatWelcomeMessage(airQuality: AirQualityData): string {
  return `Hello from Vayu. I have your ${airQuality.city} air quality telemetry (US AQI ${airQuality.usAqi}, PM2.5 ${airQuality.pm25} µg/m³) and your household profile loaded. Ask me about school commutes, indoor filtration on a budget, low-smoke winter cooking, or neighborhood clean-air actions.`;
}

function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

interface UseAssistantChatOptions {
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  externalPrompt: ExternalChatPrompt | null;
}

/**
 * Manages Clean-Air Assistant conversation state, abortable Gemini requests,
 * welcome-banner synchronization, and external prompt injection from the health journal.
 */
export function useAssistantChat({ profile, airQuality, externalPrompt }: UseAssistantChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content: formatWelcomeMessage(airQuality),
      timestamp: getCurrentTimeLabel(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const messagesRef = useRef<ChatMessage[]>(messages);
  const chatAbortRef = useRef<AbortController | null>(null);
  const lastExternalPromptIdRef = useRef<number>(0);

  messagesRef.current = messages;

  useEffect(() => {
    return () => {
      chatAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [{ ...prev[0], content: formatWelcomeMessage(airQuality) }];
      }
      return prev;
    });
  }, [airQuality]);

  const sendMessage = useCallback(
    async (textToSend: string) => {
      const trimmed = textToSend.trim();
      if (!trimmed || sending) return;

      chatAbortRef.current?.abort();
      const controller = new AbortController();
      chatAbortRef.current = controller;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: getCurrentTimeLabel(),
      };

      const nextHistory = [...messagesRef.current, userMsg];
      setMessages(nextHistory);
      setInput('');
      setChatError(null);
      setSending(true);

      try {
        const reply = await sendAssistantChatMessage({
          messages: nextHistory
            .filter((m) => !m.error)
            .map((m) => ({ role: m.role, content: m.content })),
          profile,
          airQuality,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            role: 'assistant',
            content: reply,
            timestamp: getCurrentTimeLabel(),
          },
        ]);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setChatError(err instanceof Error ? err.message : 'Failed to connect to the assistant.');
      } finally {
        if (chatAbortRef.current === controller) {
          setSending(false);
        }
      }
    },
    [sending, profile, airQuality]
  );

  useEffect(() => {
    if (externalPrompt && externalPrompt.id > lastExternalPromptIdRef.current) {
      lastExternalPromptIdRef.current = externalPrompt.id;
      void sendMessage(externalPrompt.text);
    }
  }, [externalPrompt, sendMessage]);

  const updateInput = useCallback((value: string) => {
    setInput(value);
    setChatError(null);
  }, []);

  const submitChat = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim()) {
        setChatError('Enter a question about winter smog, indoor air, or daily routines first.');
        return;
      }
      void sendMessage(input);
    },
    [input, sendMessage]
  );

  const resetChat = useCallback(() => {
    chatAbortRef.current?.abort();
    setSending(false);
    setMessages([
      {
        id: `reset-${Date.now()}`,
        role: 'assistant',
        content: `Conversation reset. I'm ready with ${airQuality.city} telemetry (AQI ${airQuality.usAqi})—what would you like help navigating today?`,
        timestamp: getCurrentTimeLabel(),
      },
    ]);
    setChatError(null);
  }, [airQuality.city, airQuality.usAqi]);

  const starterPrompts = useMemo(
    () => [
      `Is it safe to walk our child to school in ${airQuality.city} tomorrow morning when AQI is around ${airQuality.usAqi}?`,
      'How can we cook dinner tonight in a small closed apartment without spiking indoor PM2.5?',
      'Draft a friendly message for our apartment group proposing a winter no-idling and no-leaf-burning pledge.',
    ],
    [airQuality.city, airQuality.usAqi]
  );

  return {
    messages,
    input,
    sending,
    chatError,
    starterPrompts,
    updateInput,
    sendMessage,
    submitChat,
    resetChat,
  };
}
