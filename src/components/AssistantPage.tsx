import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  AppPage,
  ChatConversation,
  ChatMessage,
  ExtractedRequirements,
} from '../types/travel.ts';
import { formatCurrency } from '../lib/budget.ts';

const STARTER_PROMPTS = [
  'I want to travel from Nellore to Bengaluru for 3 days. My budget is ₹10,000. I like historical places and nature.',
  'Plan a relaxed 4-day road trip from Bengaluru to Coorg for 2 people under ₹18,000.',
  'Suggest family-friendly attractions and local dining stops near Hampi.',
  'Reduce the trip budget to ₹8,000 and remove expensive activities.',
];

export function AssistantPage({
  isAuthenticated,
  geminiReady,
  conversations,
  activeConversationId,
  messages,
  extractedRequirements,
  loading,
  onSelectConversation,
  onNewConversation,
  onSendMessage,
  onNavigate,
  onUseRequirementsForPlan,
}: {
  isAuthenticated: boolean;
  geminiReady: boolean;
  conversations: ChatConversation[];
  activeConversationId: string | null;
  messages: ChatMessage[];
  extractedRequirements: ExtractedRequirements | null;
  loading: boolean;
  onSelectConversation: (convId: string) => void;
  onNewConversation: () => void;
  onSendMessage: (message: string, coords: { lat: number; lng: number } | null) => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onUseRequirementsForPlan: (req: ExtractedRequirements) => void;
}) {
  const [input, setInput] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const requestLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setError('Location access was denied. You can still type your starting city directly.');
      }
    );
  };

  const handleSubmit = async (e?: React.FormEvent, preset?: string) => {
    e?.preventDefault();
    const text = (preset ?? input).trim();
    if (!text) return;
    setError(null);

    if (!isAuthenticated) {
      setError('Please sign in to chat with Gemini and persist your conversations in PostgreSQL.');
      return;
    }

    if (!preset) setInput('');
    try {
      await onSendMessage(text, coords);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    }
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-12">
      {/* Left Conversation History Sidebar */}
      <aside className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-3 lg:h-[calc(100vh-140px)] lg:flex lg:flex-col">
        <button
          type="button"
          onClick={onNewConversation}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] cursor-pointer"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>New Chat</span>
        </button>

        <div className="clean-scroll mt-4 flex-1 space-y-1 overflow-y-auto">
          <p className="px-2 pb-1 text-xs font-medium text-slate-400">Saved Conversations</p>
          {!isAuthenticated ? (
            <p className="px-2 py-3 text-xs text-slate-500">
              Sign in to view and resume your saved PostgreSQL chat sessions.
            </p>
          ) : conversations.length === 0 ? (
            <p className="px-2 py-3 text-xs text-slate-500">No conversations yet.</p>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv.id)}
                className={`block w-full truncate rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  activeConversationId === conv.id
                    ? 'bg-slate-100 text-[#0B1F3A]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A]'
                }`}
              >
                {conv.title}
              </button>
            ))
          )}
        </div>

        {/* Extracted Requirements Panel */}
        {extractedRequirements &&
          (extractedRequirements.origin ||
            extractedRequirements.destination ||
            extractedRequirements.budget) && (
            <div className="mt-4 border-t border-slate-200 pt-4 text-xs">
              <p className="font-display text-xs font-semibold text-[#0B1F3A]">
                Extracted Requirements
              </p>
              <dl className="mt-2 space-y-1 text-slate-600">
                {extractedRequirements.origin && (
                  <div className="flex justify-between gap-2">
                    <dt>Origin</dt>
                    <dd className="font-medium text-[#0B1F3A]">{extractedRequirements.origin}</dd>
                  </div>
                )}
                {extractedRequirements.destination && (
                  <div className="flex justify-between gap-2">
                    <dt>Destination</dt>
                    <dd className="font-medium text-[#0B1F3A]">
                      {extractedRequirements.destination}
                    </dd>
                  </div>
                )}
                {extractedRequirements.durationDays && (
                  <div className="flex justify-between gap-2">
                    <dt>Duration</dt>
                    <dd className="font-mono font-medium text-[#0B1F3A]">
                      {extractedRequirements.durationDays} days
                    </dd>
                  </div>
                )}
                {extractedRequirements.budget && (
                  <div className="flex justify-between gap-2">
                    <dt>Budget</dt>
                    <dd className="font-mono font-medium text-[#0B1F3A]">
                      {formatCurrency(
                        extractedRequirements.budget,
                        extractedRequirements.currency || 'INR'
                      )}
                    </dd>
                  </div>
                )}
              </dl>
              {extractedRequirements.origin && extractedRequirements.destination && (
                <button
                  type="button"
                  onClick={() => onUseRequirementsForPlan(extractedRequirements)}
                  className="mt-3 w-full rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F766E] cursor-pointer"
                >
                  Open in Trip Planner
                </button>
              )}
            </div>
          )}
      </aside>

      {/* Chat Viewport */}
      <section className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-9 lg:h-[calc(100vh-140px)]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0B1F3A]">
              TravelPlanningAgent · Grounded with Google Maps
            </h2>
            <p className="text-xs text-slate-500">
              {geminiReady
                ? 'Live Gemini model connected on the server with Google Maps place grounding.'
                : 'Gemini key not configured in Settings > Secrets.'}
            </p>
          </div>
          <button
            type="button"
            onClick={requestLocation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5 text-[#0D9488]" />
            <span>{coords ? 'Location Added' : 'Use My Location'}</span>
          </button>
        </div>

        <div className="clean-scroll flex-1 space-y-5 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-2xl py-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B1F3A] text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#0B1F3A]">
                Where would you like to travel next?
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Describe your route, days, budget, and interests in natural language. I will extract
                your details, suggest places grounded in Google Maps, and refine plans across turns.
              </p>

              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleSubmit(undefined, prompt)}
                    className="rounded-lg border border-slate-200 p-3.5 text-left text-xs leading-relaxed text-slate-700 transition-colors hover:border-[#1D4ED8] hover:bg-slate-50 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-3xl rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0B1F3A] text-white'
                      : 'border border-slate-200 bg-slate-50/70 text-[#0B1F3A]'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p>{msg.content}</p>
                  ) : (
                    <>
                      <div className="ai-markdown">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>

                      {msg.placeCitations && msg.placeCitations.length > 0 && (
                        <div className="mt-3 border-t border-slate-200 pt-2.5">
                          <p className="mb-1.5 text-[11px] font-semibold text-[#0D9488]">
                            Google Maps Sources
                          </p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                            {msg.placeCitations.map((cite) => (
                              <a
                                key={cite.url}
                                href={cite.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                              >
                                <span>{cite.name || 'Open in Google Maps'}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
              <span>Consulting Gemini and Google Maps grounding...</span>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
              {error}
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="ml-2 font-semibold underline cursor-pointer"
                >
                  Sign in
                </button>
              )}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex items-center gap-3 border-t border-slate-200 bg-white p-4"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. Plan a 3-day road trip from Nellore to Bengaluru under ₹10,000..."
            className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
