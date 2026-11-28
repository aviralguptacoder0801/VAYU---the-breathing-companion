import { AlertCircle, RotateCcw, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { sendAssistantChatMessage } from '../services/api';
import type { AirQualityData, ChatMessage, HouseholdProfile } from '../types';
import { FormattedMessage } from './FormattedMessage';

export interface ExternalChatPrompt {
  id: number;
  text: string;
}

interface AssistantChatPanelProps {
  profile: HouseholdProfile;
  airQuality: AirQualityData;
  externalPrompt: ExternalChatPrompt | null;
}

function formatWelcomeMessage(airQuality: AirQualityData): string {
  return `Hello from Vayu. I have your ${airQuality.city} air quality telemetry (US AQI ${airQuality.usAqi}, PM2.5 ${airQuality.pm25} µg/m³) and your household profile loaded. Ask me about school commutes, indoor filtration on a budget, low-smoke winter cooking, or neighborhood clean-air actions.`;
}

function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function AssistantChatPanel({
  profile,
  airQuality,
  externalPrompt,
}: AssistantChatPanelProps) {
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

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const chatAbortRef = useRef<AbortController | null>(null);
  const lastExternalPromptIdRef = useRef<number>(0);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    return () => {
      chatAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0 || sending) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, sending]);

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

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) {
      setChatError('Enter a question about winter smog, indoor air, or daily routines first.');
      return;
    }
    void sendMessage(input);
  };

  const handleResetChat = () => {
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
  };

  const starterPrompts = [
    `Is it safe to walk our child to school in ${airQuality.city} tomorrow morning when AQI is around ${airQuality.usAqi}?`,
    'How can we cook dinner tonight in a small closed apartment without spiking indoor PM2.5?',
    'Draft a friendly message for our apartment group proposing a winter no-idling and no-leaf-burning pledge.',
  ];

  return (
    <section
      id="assistant-chat-panel"
      aria-labelledby="assistant-chat-heading"
      className="xl:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col min-h-[540px] max-h-[700px]"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div>
          <h2 id="assistant-chat-heading" className="text-sm font-semibold text-slate-900">
            Ask Vayu Anything
          </h2>
          <p className="text-xs text-slate-600">
            Every answer explains the direct health or emission impact of your options.
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetChat}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-700 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          New Chat
        </button>
      </div>

      <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200">
        <div className="text-xs text-slate-600 mb-2">
          Suggested family &amp; community questions:
        </div>
        <div className="flex flex-col gap-1.5">
          {starterPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => void sendMessage(prompt)}
              className="text-left text-xs text-slate-700 hover:text-teal-900 hover:bg-teal-50/60 px-2.5 py-2 rounded-md border border-slate-200/80 bg-white transition-colors disabled:opacity-60"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation messages"
        className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="text-[11px] text-slate-600 mb-1">
              {msg.role === 'user' ? 'You' : 'Vayu'} · {msg.timestamp}
            </div>
            <div
              data-testid={`chat-msg-${msg.role}`}
              className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-50 border border-slate-200 text-slate-800'
              }`}
            >
              <FormattedMessage text={msg.content} isUser={msg.role === 'user'} />
            </div>
          </div>
        ))}

        {sending && (
          <div role="status" className="flex flex-col items-start">
            <div className="text-[11px] text-slate-600 mb-1">Vayu · Thinking</div>
            <div className="rounded-xl px-4 py-3 text-xs text-slate-600 bg-slate-50 border border-slate-200">
              Analyzing {airQuality.city} inversion data and your household context...
            </div>
          </div>
        )}

        {chatError && (
          <div
            id="assistant-chat-error"
            role="alert"
            className="flex items-start gap-2.5 p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{chatError}</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSubmitChat}
        className="p-4 border-t border-slate-200 flex items-center gap-2.5"
      >
        <label htmlFor="assistant-chat-input" className="sr-only">
          Ask the clean-air assistant a question
        </label>
        <input
          id="assistant-chat-input"
          type="text"
          value={input}
          aria-invalid={Boolean(chatError)}
          aria-describedby={chatError ? 'assistant-chat-error' : undefined}
          onChange={(e) => {
            setInput(e.target.value);
            setChatError(null);
          }}
          placeholder="Ask about outdoor play, DIY filters, safe cooking, or local swaps..."
          className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send message to assistant"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          Send
        </button>
      </form>
    </section>
  );
}
