import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Bot, History, MessageSquarePlus, Send, Settings, Trash2, User, X } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import MarkdownText from '../../components/MarkdownText';
import { PageLoader } from '../../components/ui/Feedback';
import useAsync from '../../hooks/useAsync';
import useVehicles from '../../hooks/useVehicles';
import { aiApi, getErrorMessage } from '../../services/api';
import { formatDateTime, vehicleName } from '../../utils/format';

const SUGGESTIONS = [
  'When should I change the engine oil?',
  'What maintenance is recommended for my vehicle?',
  'What does the check-engine warning light mean?',
  "Summarize my vehicle's maintenance history.",
  'Which vehicle has the highest maintenance expenses?',
  'What service should I schedule next?',
];

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-brand-500 dark:bg-navy-100">
        <Bot className="h-4 w-4" />
      </div>
      <div className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-surface px-4 py-3 shadow-card" aria-label="Assistant is typing">
        {[0, 150, 300].map((d) => (
          <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${d}ms` }} />
        ))}
      </div>
    </div>
  );
}

function Message({ message }) {
  const isUser = message.role === 'user';
  if (isUser) {
    return (
      <div className="flex justify-end gap-3">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-brand-500 px-4 py-3 text-sm text-navy-950 sm:max-w-[75%]">
          {message.content}
        </div>
        <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-100 text-heading sm:flex">
          <User className="h-4 w-4" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-brand-500 dark:bg-navy-100">
        <Bot className="h-4 w-4" />
      </div>
      <div className={`max-w-[90%] rounded-2xl rounded-tl-md px-4 py-3 shadow-card sm:max-w-[80%] ${message.error ? 'border border-danger-100 bg-danger-50 text-danger-700' : 'bg-surface text-ink'}`}>
        {message.error ? <p className="text-sm">{message.content}</p> : <MarkdownText text={message.content} />}
      </div>
    </div>
  );
}

export default function Assistant() {
  const [params, setParams] = useSearchParams();
  const { vehicles, options: vehicleOptions, loading: vehiclesLoading } = useVehicles();
  const { data: status, loading: statusLoading } = useAsync(() => aiApi.status(), []);
  const { data: conversations, reload: reloadConversations } = useAsync(() => aiApi.conversations(), []);

  const [vehicleId, setVehicleId] = useState(params.get('vehicle') || '');
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (!vehicleId && vehicles.length === 1) setVehicleId(vehicles[0]._id);
  }, [vehicles, vehicleId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const selectedVehicle = useMemo(() => vehicles.find((v) => v._id === vehicleId), [vehicles, vehicleId]);

  const changeVehicle = (value) => {
    setVehicleId(value);
    setParams(value ? { vehicle: value } : {}, { replace: true });
  };

  const newChat = () => {
    setMessages([]);
    setConversationId(null);
    setHistoryOpen(false);
  };

  const openConversation = async (id) => {
    try {
      const res = await aiApi.conversation(id);
      setMessages(res.data.messages);
      setConversationId(res.data._id);
      if (res.data.vehicle?._id) changeVehicle(res.data.vehicle._id);
      setHistoryOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const deleteConversation = async (id) => {
    try {
      await aiApi.deleteConversation(id);
      if (id === conversationId) newChat();
      reloadConversations();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const clearAll = async () => {
    try {
      await aiApi.clearConversations();
      newChat();
      reloadConversations();
      toast.success('Conversation history cleared.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirmClear(false);
    }
  };

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || sending) return;
    setInput('');
    setMessages((m) => [...m, { _id: `local-${Date.now()}`, role: 'user', content: message }]);
    setSending(true);
    try {
      const res = await aiApi.chat({ message, vehicleId: vehicleId || undefined, conversationId: conversationId || undefined });
      setConversationId(res.data.conversationId);
      setMessages((m) => [...m, res.data.reply]);
      reloadConversations();
    } catch (err) {
      setMessages((m) => [...m, { _id: `err-${Date.now()}`, role: 'assistant', error: true, content: getErrorMessage(err) }]);
    } finally {
      setSending(false);
    }
  };

  if (statusLoading || vehiclesLoading) return <PageLoader />;

  const notConfigured = status && !status.configured;

  const historyPanel = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-heading">
          <History className="h-4 w-4" /> Conversations
        </p>
        <button type="button" className="btn btn-ghost btn-sm btn-icon lg:hidden" onClick={() => setHistoryOpen(false)} aria-label="Close history">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="p-3">
        <Button variant="secondary" icon={MessageSquarePlus} className="w-full" onClick={newChat}>
          New chat
        </Button>
      </div>
      <ul className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {(conversations || []).map((c) => (
          <li key={c._id} className="group flex items-center gap-1">
            <button
              type="button"
              onClick={() => openConversation(c._id)}
              className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-left transition-colors ${c._id === conversationId ? 'bg-brand-50' : 'hover:bg-navy-50'}`}
            >
              <p className="truncate text-sm font-medium text-heading">{c.title}</p>
              <p className="truncate text-xs text-muted">
                {c.vehicle ? `${c.vehicle.make} ${c.vehicle.model} · ` : ''}
                {formatDateTime(c.updatedAt)}
              </p>
            </button>
            <button
              type="button"
              onClick={() => deleteConversation(c._id)}
              className="rounded-md p-1.5 text-slate-400 opacity-100 hover:bg-danger-50 hover:text-danger-600 lg:opacity-0 lg:group-hover:opacity-100"
              aria-label="Delete conversation"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {!conversations?.length && <li className="px-3 py-2 text-xs text-muted">No saved conversations yet.</li>}
      </ul>
      {conversations?.length > 0 && (
        <div className="border-t border-line p-3">
          <button type="button" onClick={() => setConfirmClear(true)} className="btn btn-ghost btn-sm w-full text-danger-600">
            <Trash2 className="h-4 w-4" /> Clear all history
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">AI Vehicle Care Assistant</h1>
          <p className="mt-1 text-sm text-muted">Maintenance guidance based on your vehicle's data and service history.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={History} className="lg:hidden" onClick={() => setHistoryOpen(true)}>
            History
          </Button>
          <Button variant="secondary" icon={MessageSquarePlus} onClick={newChat} disabled={!messages.length}>
            Clear chat
          </Button>
        </div>
      </div>

      {notConfigured && (
        <div className="mb-5 flex gap-3 rounded-2xl border border-warning-100 bg-warning-50 p-4 text-sm text-warning-700">
          <Settings className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">The AI assistant is not configured yet</p>
            <p className="mt-1">
              An administrator needs to add a <code className="rounded bg-surface/70 px-1">GEMINI_API_KEY</code> (or set{' '}
              <code className="rounded bg-surface/70 px-1">AI_PROVIDER=openai</code> with an <code className="rounded bg-surface/70 px-1">OPENAI_API_KEY</code>) to{' '}
              <code className="rounded bg-surface/70 px-1">backend/.env</code> and restart the server. Everything else in AutoCare Hub works without it.
            </p>
          </div>
        </div>
      )}

      <div className="grid h-[calc(100vh-15rem)] min-h-[520px] gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="card hidden overflow-hidden lg:block">{historyPanel}</aside>
        {historyOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-navy-950/50" onClick={() => setHistoryOpen(false)} />
            <div className="absolute inset-y-0 right-0 w-80 max-w-[85vw] bg-surface shadow-pop">{historyPanel}</div>
          </div>
        )}

        <section className="card flex min-h-0 flex-col overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center">
            <label htmlFor="ai-vehicle" className="text-sm font-medium text-ink">
              Vehicle context
            </label>
            <select id="ai-vehicle" className="input sm:max-w-sm" value={vehicleId} onChange={(e) => changeVehicle(e.target.value)}>
              <option value="">All my vehicles (general)</option>
              {vehicleOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {status?.configured && (
              <span className="text-xs text-muted sm:ml-auto">
                Powered by {status.providerLabel}
              </span>
            )}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto bg-page/60 p-4 sm:p-6">
            {messages.length === 0 ? (
              <div className="mx-auto flex max-w-2xl flex-col items-center py-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-brand-500 dark:bg-navy-100">
                  <Bot className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-lg font-semibold">How can I help with your vehicle today?</h2>
                <p className="mt-1 text-sm text-muted">
                  {selectedVehicle
                    ? `I'll use the details and service history of your ${vehicleName(selectedVehicle)}.`
                    : vehicles.length
                      ? 'Select a vehicle for answers based on its history, or ask about all your vehicles.'
                      : 'Add a vehicle to get answers based on your own service history.'}
                </p>
                <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      disabled={sending || notConfigured}
                      className="rounded-xl border border-line bg-surface px-4 py-3 text-left text-sm text-ink transition-colors hover:border-brand-200 hover:bg-brand-50/50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => <Message key={m._id} message={m} />)
            )}
            {sending && <TypingIndicator />}
            <div ref={endRef} />
          </div>

          <div className="border-t border-line bg-surface p-3 sm:p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-end gap-2"
            >
              <textarea
                className="input max-h-36 min-h-[42px] resize-none"
                rows={1}
                value={input}
                maxLength={2000}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={notConfigured ? 'AI assistant is not configured' : 'Ask about maintenance, warning lights or your service history...'}
                disabled={notConfigured}
                aria-label="Message"
              />
              <Button type="submit" size="icon" className="h-[42px] w-[42px] shrink-0" disabled={!input.trim() || sending || notConfigured} aria-label="Send message">
                <Send className="h-4 w-4" />
              </Button>
            </form>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-muted">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-warning-500" />
              {status?.disclaimer ||
                'AI suggestions are for general information only. They do not replace a professional inspection or the advice of a qualified mechanic.'}
            </p>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={clearAll}
        title="Clear all conversations?"
        confirmLabel="Clear history"
        message="All saved AI conversations will be permanently deleted."
      />
    </>
  );
}
