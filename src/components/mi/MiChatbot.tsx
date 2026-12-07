import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { askMiAssistant } from "@/lib/mi/chat.functions";
import {
  MI_CHAT_MESSAGE_LIMIT,
  MI_CHAT_USER_CHARACTER_LIMIT,
  type MiChatMessage,
} from "@/lib/mi/chat";
import { cn } from "@/lib/utils";

type DisplayMessage = MiChatMessage & { id: number };

const WELCOME: DisplayMessage = {
  id: 0,
  role: "assistant",
  content: "Hello — I’m the MI Academy assistant. Tell me your role or training goal, and I can help you find a suitable course or make a sales enquiry.",
};

const VISITOR_PROMPTS = [
  "What courses does MI Academy offer?",
  "Which course suits my role?",
  "How can I enquire about team training?",
];

export function MiChatbot() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const askAssistant = useServerFn(askMiAssistant);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<DisplayMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const conversationFull = messages.length > MI_CHAT_MESSAGE_LIMIT;

  useEffect(() => {
    const viewport = scrollRef.current;
    if (viewport) viewport.scrollTop = viewport.scrollHeight;
  }, [messages, busy, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  async function sendQuestion(question: string) {
    const content = question.trim();
    if (!content || busy || conversationFull) return;

    const userMessage: DisplayMessage = { id: nextId.current++, role: "user", content };
    const history = [...messages, userMessage];
    setMessages(history);
    setInput("");
    setError(null);
    setBusy(true);

    try {
      const response = await askAssistant({
        data: {
          pagePath: path,
          messages: history
            .filter((message) => message.id !== WELCOME.id)
            .map(({ role, content: messageContent }) => ({ role, content: messageContent })),
        },
      });
      if (!response.answer) {
        setError(response.error ?? "Unable to answer right now. Please try again.");
        return;
      }
      setMessages([
        ...history,
        { id: nextId.current++, role: "assistant", content: response.answer },
      ]);
    } catch {
      setError("Unable to reach the assistant. Your question is still here — please try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void sendQuestion(input);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendQuestion(input);
    }
  }

  function resetConversation() {
    setMessages([WELCOME]);
    setInput("");
    setError(null);
    setBusy(false);
    inputRef.current?.focus();
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end sm:bottom-6 sm:right-6">
      {open && (
        <section
          id="mi-academy-assistant"
          role="dialog"
          aria-label="MI Academy assistant"
          className="mb-3 flex h-[34rem] max-h-[calc(100dvh-7rem)] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-4 py-3 text-sidebar-foreground">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold">MI Academy Assistant</h2>
                <p className="text-[11px] text-sidebar-foreground/75">Courses & customer sales enquiries</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                onClick={resetConversation}
                disabled={busy}
                aria-label="Start a new chat"
                title="Start a new chat"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-muted/35 p-4" aria-live="polite">
            {messages.map((message) => (
              <div key={message.id} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[88%] rounded-lg px-3 py-2.5 text-sm leading-relaxed shadow-xs",
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-card-foreground",
                  )}
                >
                  {message.role === "user" ? (
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                  ) : (
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className="mb-2 break-words last:mb-0">{children}</p>,
                        ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
                        ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
                        a: ({ children, href }) => (
                          <a href={href} target="_blank" rel="noreferrer" className="font-medium text-accent underline underline-offset-2">
                            {children}
                          </a>
                        ),
                        strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2">
                {VISITOR_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuestion(prompt)}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-secondary-foreground shadow-xs transition-colors hover:bg-secondary"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground" role="status">
                <LoaderCircle className="h-4 w-4 animate-spin" />
                MI Academy Assistant is thinking…
              </div>
            )}
          </div>

          <div className="border-t border-border bg-card p-3">
            {error && <p role="alert" className="mb-2 text-xs leading-relaxed text-destructive">{error}</p>}
            {conversationFull ? (
              <div className="mb-2 flex items-center justify-between gap-3 rounded-md bg-secondary p-2 text-xs text-secondary-foreground">
                <span>This chat is full. Start a new chat to continue.</span>
                <Button type="button" size="sm" variant="outline" onClick={resetConversation}>New chat</Button>
              </div>
            ) : (
              <form onSubmit={submit} className="flex items-end gap-2">
                <label className="sr-only" htmlFor="mi-chat-question">Ask the MI Academy assistant</label>
                <Textarea
                  id="mi-chat-question"
                  ref={inputRef}
                  rows={2}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleInputKeyDown}
                  maxLength={MI_CHAT_USER_CHARACTER_LIMIT}
                  disabled={busy}
                  placeholder="Ask a question…"
                  className="max-h-28 min-h-[44px] flex-1 resize-none text-sm"
                />
                <Button
                  type="submit"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  disabled={busy || !input.trim()}
                  aria-label="Send question"
                >
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            )}
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">AI can make mistakes. Verify course details with MI Academy.</p>
          </div>
        </section>
      )}

      <Button
        type="button"
        size="lg"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls="mi-academy-assistant"
        className="h-12 gap-2 rounded-full px-4 shadow-xl sm:px-5"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="font-semibold">{open ? "Close chat" : "Ask MI Academy"}</span>
      </Button>
    </div>
  );
}
