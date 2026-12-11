"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  RotateCcw,
  RefreshCw,
  Calendar,
  MapPin,
  Ticket,
  ArrowUpRight,
  Copy,
  Check,
} from "lucide-react";
import { formatPrice } from "@/lib/format";

interface EventResult {
  id: number;
  title: string;
  category: string;
  location: string;
  ticketPriceCents: number;
  startsAt?: string;
  ticketsRemaining?: number;
  imageUrl?: string | null;
  matchReason?: string;
}

interface ActionLink {
  label: string;
  href: string;
}

interface DetectedFilters {
  category?: string;
  city?: string;
  maxPriceCents?: number;
  timeframe?: string;
  inheritedFromHistory?: boolean;
}

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  events?: EventResult[];
  actions?: ActionLink[];
  detectedFilters?: DetectedFilters;
  isError?: boolean;
  retryPrompt?: string;
}

const DEFAULT_PROMPTS = [
  "🎸 Find live music shows",
  "🎬 Movies in Surat",
  "😂 Stand-up comedy nearby",
  "💸 Events under ₹500",
  "✨ Recommend events for me",
  "🎟️ Show my bookings",
  "🔄 How do refunds work?",
  "💺 How to book specific seats?",
];

const INITIAL_WELCOME: ChatMessage = {
  id: "initial-welcome",
  sender: "bot",
  text: "Hello! I'm your Gatherly AI Concierge. Ask me for events by category, city, budget, or weekend (e.g., \"Music in Surat under ₹1,000\"), check your bookings, or ask about seats, refunds & payments.",
  actions: [{ label: "Explore Events", href: "/events" }],
};

function formatEventDate(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AIChatbotModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME]);
  const [quickPrompts, setQuickPrompts] = useState<string[]>(DEFAULT_PROMPTS);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const idCounterRef = useRef(1);

  const nextId = (prefix: string) => {
    idCounterRef.current += 1;
    return `${prefix}-${idCounterRef.current}`;
  };

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, loading]);

  const handleClearChat = () => {
    setMessages([INITIAL_WELCOME]);
    setQuickPrompts(DEFAULT_PROMPTS);
    setInput("");
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSend = async (queryText?: string, skipUserAppend = false) => {
    const raw = queryText ?? input;
    const trimmed = raw.trim();
    if (!trimmed || loading) return;

    const historySnapshot = messages
      .filter((m) => m.id !== "initial-welcome" && !m.isError)
      .slice(-6)
      .map((m) => ({
        role: m.sender === "bot" ? ("assistant" as const) : ("user" as const),
        text: m.text,
      }));

    if (!skipUserAppend) {
      const userMsg: ChatMessage = {
        id: nextId("user"),
        sender: "user",
        text: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
    }
    if (!queryText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chatbot", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot,
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("bot"),
            sender: "bot",
            text: data.reply,
            events: Array.isArray(data.events) ? data.events : [],
            actions: Array.isArray(data.actions) ? data.actions : [],
            detectedFilters: data.detectedFilters,
          },
        ]);
        if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          setQuickPrompts(data.suggestions);
        }
      } else {
        const serverErr =
          res.status === 429
            ? "You're sending messages too quickly. Please wait a few seconds and retry."
            : data?.error ||
              "I couldn't reach the assistant service right now. Please tap Retry below.";

        setMessages((prev) => [
          ...prev,
          {
            id: nextId("bot-err"),
            sender: "bot",
            text: serverErr,
            isError: true,
            retryPrompt: trimmed,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("bot-net"),
          sender: "bot",
          text: "Network error while contacting Gatherly AI. Check your connection and tap Retry.",
          isError: true,
          retryPrompt: trimmed,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open AI Concierge"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-[#F84464] px-4 py-3.5 text-xs font-extrabold text-white shadow-2xl shadow-indigo-500/40 hover:scale-105 active:scale-95 transition-all"
      >
        <Sparkles className="h-4 w-4 animate-spin text-amber-300" style={{ animationDuration: "6s" }} />
        <span>Ask AI Concierge</span>
      </button>

      {/* Chat Drawer / Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-sm transition">
          <div className="flex flex-col h-[90dvh] sm:h-[640px] w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden border border-gray-200">
            {/* Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-gray-950 via-slate-900 to-indigo-950 px-4 py-3.5 text-white shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-300 border border-white/10">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold flex items-center gap-1.5">
                    <span>Gatherly AI Concierge</span>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
                      Smart
                    </span>
                  </h3>
                  <p className="text-[11px] text-gray-400 truncate">
                    NLU search, budget filters, bookings &amp; support
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="p-1.5 text-gray-400 hover:text-white rounded-lg transition"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close AI Concierge"
                  className="p-1.5 text-gray-400 hover:text-white rounded-lg transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/60">
              {messages.map((msg) => {
                const filterPills: string[] = [];
                if (msg.detectedFilters?.category) filterPills.push(msg.detectedFilters.category);
                if (msg.detectedFilters?.city) filterPills.push(msg.detectedFilters.city);
                if (msg.detectedFilters?.maxPriceCents === 0) {
                  filterPills.push("Free");
                } else if (msg.detectedFilters?.maxPriceCents !== undefined) {
                  filterPills.push(`≤ ${formatPrice(msg.detectedFilters.maxPriceCents)}`);
                }
                if (msg.detectedFilters?.timeframe) filterPills.push(msg.detectedFilters.timeframe);

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.sender === "bot" && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white text-xs mt-0.5">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[86%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-sm ${
                        msg.sender === "user"
                          ? "bg-indigo-600 text-white rounded-br-none"
                          : msg.isError
                            ? "bg-rose-50 text-rose-900 border border-rose-200 rounded-bl-none"
                            : "bg-white text-gray-800 border border-gray-200 rounded-bl-none"
                      }`}
                    >
                      {/* Detected Filter Badges */}
                      {filterPills.length > 0 && (
                        <div className="mb-2 flex flex-wrap gap-1">
                          {filterPills.map((pill) => (
                            <span
                              key={pill}
                              className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-100"
                            >
                              {pill}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-start justify-between gap-2">
                        <p className="whitespace-pre-line flex-1">{msg.text}</p>
                        {msg.sender === "bot" && !msg.isError && msg.id !== "initial-welcome" && (
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.text)}
                            aria-label="Copy message"
                            className="shrink-0 p-1 text-gray-400 hover:text-gray-700 rounded transition"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>

                      {/* Retry Button on Failure */}
                      {msg.isError && msg.retryPrompt && (
                        <button
                          type="button"
                          onClick={() => handleSend(msg.retryPrompt, true)}
                          disabled={loading}
                          className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50 transition"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Retry</span>
                        </button>
                      )}

                      {/* Rich Event Cards */}
                      {msg.events && msg.events.length > 0 && (
                        <div className="mt-3 space-y-2 border-t border-gray-100 pt-2.5">
                          {msg.events.map((evt) => {
                            const formattedDate = formatEventDate(evt.startsAt);
                            const showFallbackThumb = !evt.imageUrl || failedImages[evt.id];

                            return (
                              <Link
                                key={evt.id}
                                href={`/events/${evt.id}`}
                                onClick={() => setIsOpen(false)}
                                className="group flex items-center gap-3 rounded-xl border border-gray-200/80 bg-gray-50/70 p-2.5 hover:bg-indigo-50/60 hover:border-indigo-200 transition"
                              >
                                {showFallbackThumb ? (
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-[#F84464] text-white">
                                    <Ticket className="h-5 w-5" />
                                  </div>
                                ) : (
                                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-200">
                                    <Image
                                      src={evt.imageUrl!}
                                      alt={evt.title}
                                      fill
                                      unoptimized
                                      sizes="48px"
                                      className="object-cover"
                                      onError={() =>
                                        setFailedImages((prev) => ({ ...prev, [evt.id]: true }))
                                      }
                                    />
                                  </div>
                                )}

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <p className="text-xs font-bold text-gray-900 group-hover:text-indigo-600 truncate">
                                      {evt.title}
                                    </p>
                                  </div>
                                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-gray-500 truncate">
                                    <MapPin className="h-3 w-3 shrink-0 text-gray-400" />
                                    <span className="truncate">{evt.location}</span>
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                                    {formattedDate && (
                                      <span className="inline-flex items-center gap-0.5 text-gray-500">
                                        <Calendar className="h-2.5 w-2.5" />
                                        {formattedDate}
                                      </span>
                                    )}
                                    {evt.matchReason && (
                                      <span className="rounded bg-indigo-100/70 px-1.5 py-0.5 font-semibold text-indigo-700">
                                        {evt.matchReason}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="shrink-0 text-right">
                                  <span className="block text-xs font-extrabold text-gray-900">
                                    {formatPrice(evt.ticketPriceCents)}
                                  </span>
                                  <span className="mt-0.5 inline-flex items-center text-[10px] font-semibold text-indigo-600 group-hover:underline">
                                    Book <ArrowUpRight className="h-3 w-3" />
                                  </span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      )}

                      {/* Deep-Link Action Pills */}
                      {msg.actions && msg.actions.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 pt-1">
                          {msg.actions.map((act) => (
                            <Link
                              key={`${act.href}-${act.label}`}
                              href={act.href}
                              onClick={() => setIsOpen(false)}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 transition"
                            >
                              <span>{act.label}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    {msg.sender === "user" && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-600 text-xs mt-0.5">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                  <span className="rounded-2xl bg-white border border-gray-200 px-3 py-2 animate-pulse text-[11px]">
                    Searching live events &amp; analyzing your request...
                  </span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Dynamic Follow-up Quick Prompt Chips */}
            <div className="px-4 py-2 border-t border-gray-100 bg-white flex gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => handleSend(prompt)}
                  className="shrink-0 rounded-full bg-gray-100 px-3 py-1.5 text-[11px] font-semibold text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-50 transition"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 p-3 border-t border-gray-200 bg-white shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Try: Music in Surat under ₹1000, or My bookings..."
                maxLength={500}
                className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2 text-xs text-gray-900 outline-none focus:border-indigo-600 transition"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 transition shadow-sm"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
