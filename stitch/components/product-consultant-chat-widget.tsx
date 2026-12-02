"use client";

import { shouldShowStorefrontChat } from "@/lib/storefront-path";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type ChatTurn = { role: "user" | "assistant"; content: string; time: string };

/* ── Suggestion chips ── */
const QUICK_CHIPS = [
  { icon: "local_fire_department", label: "Sản phẩm nổi bật" },
  { icon: "sell", label: "Đang có khuyến mãi gì?" },
  { icon: "account_balance_wallet", label: "Tư vấn theo ngân sách" },
  { icon: "help", label: "Hướng dẫn đặt hàng" },
];

/* ── Simple markdown: **bold**, bullet points ── */
function renderMarkdown(text: string) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let key = 0;

  for (const line of lines) {
    if (line.trim() === "") {
      elements.push(<br key={key++} />);
      continue;
    }
    // Bold: **text**
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} style={{ fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });

    // Bullet point
    const trimmed = line.trimStart();
    if (trimmed.startsWith("• ") || trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      elements.push(
        <div key={key++} style={{ display: "flex", gap: 6, marginTop: 2, paddingLeft: 2 }}>
          <span style={{ color: "#818cf8", flexShrink: 0, fontWeight: 700 }}>•</span>
          <span>{rendered.map((r, i) => typeof r === "string" ? r.replace(/^[•\-*]\s/, "") : r)}</span>
        </div>
      );
    } else {
      elements.push(<span key={key++}>{rendered}</span>);
    }
  }
  return elements;
}

function getNow(): string {
  return new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

/* ── CSS Animations ── */
const CHAT_STYLES = `
@keyframes chat-slide-up {
  from { opacity: 0; transform: translateY(16px) scale(0.96); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes chat-msg-in {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes chat-fab-pulse {
  0%   { box-shadow: 0 4px 20px rgba(99,102,241,0.35); }
  50%  { box-shadow: 0 4px 30px rgba(99,102,241,0.55), 0 0 0 8px rgba(99,102,241,0.08); }
  100% { box-shadow: 0 4px 20px rgba(99,102,241,0.35); }
}
@keyframes chat-dot-bounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}
@keyframes chat-fab-spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(180deg); }
}
`;

export function ProductConsultantChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: "assistant",
      content: "Xin chào! 👋 Mình là trợ lý AI của cửa hàng. Mình có thể giúp bạn:\n\n• Tư vấn sản phẩm phù hợp\n• Thông tin khuyến mãi đang có\n• Hướng dẫn đặt hàng & thanh toán\n\nBạn cần hỗ trợ gì nào?",
      time: getNow(),
    },
  ]);
  const [showChips, setShowChips] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) {
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }, [messages, open]);

  const send = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? input).trim();
      if (!text || busy) return;
      setInput("");
      setShowChips(false);
      const nextUser: ChatTurn = { role: "user", content: text, time: getNow() };
      setMessages((m) => [...m, nextUser]);
      setBusy(true);
      try {
        const prior = messages.slice(-12).map((t) => ({ role: t.role, content: t.content }));
        const res = await fetch("/api/chatbot/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ message: text, history: prior }),
          cache: "no-store",
        });
        let data: { reply?: string; demoMode?: boolean; error?: string; detail?: string; upstream?: string; hint?: string };
        try {
          data = (await res.json()) as typeof data;
        } catch {
          setMessages((m) => [...m, { role: "assistant", content: `Lỗi: Phản hồi không phải JSON (${res.status})`, time: getNow() }]);
          return;
        }
        if (!res.ok) {
          const bits = [data.error, data.detail, data.hint].filter((x) => x && String(x).trim());
          const err = bits.length > 0 ? bits.join("\n\n") : res.statusText;
          const where = data.upstream ? `\n\n(Đang gọi: ${data.upstream})` : "";
          setMessages((m) => [...m, { role: "assistant", content: `Lỗi: ${err}${where}`, time: getNow() }]);
          return;
        }
        const reply = data.reply?.trim() || "(Không có phản hồi)";
        const tag = data.demoMode ? "\n\n— Đang chế độ demo hoặc catalog/AI chưa sẵn sàng." : "";
        setMessages((m) => [...m, { role: "assistant", content: reply + tag, time: getNow() }]);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Lỗi mạng";
        setMessages((m) => [...m, { role: "assistant", content: `Không gửi được tin: ${msg}`, time: getNow() }]);
      } finally {
        setBusy(false);
      }
    },
    [busy, input, messages],
  );

  if (!shouldShowStorefrontChat(pathname)) {
    return null;
  }

  return (
    <>
      <style>{CHAT_STYLES}</style>
      <div 
        className="fixed bottom-0 right-0 z-[100] flex flex-col items-end gap-3 pointer-events-none p-4 pb-[100px] md:pb-6 md:pr-6"
      >

        {/* ═══ LIQUID GLASS ULTRA CHAT WINDOW ═══ */}
        {open && (
          <div
            role="dialog"
            aria-label="Tư vấn AI"
            className="liquid-glass-ultra pointer-events-auto flex flex-col overflow-hidden rounded-[2rem] text-slate-900 dark:text-slate-100"
            style={{
              width: isMaximized ? "min(100vw - 2rem, 800px)" : "min(100vw - 2rem, 400px)",
              height: isMaximized ? "min(800px, 90vh)" : undefined,
              maxHeight: isMaximized ? "90vh" : "min(540px, 76vh)",
              transition: "width 0.3s cubic-bezier(0.16,1,0.3,1), height 0.3s cubic-bezier(0.16,1,0.3,1), max-height 0.3s cubic-bezier(0.16,1,0.3,1)",
              animation: "chat-slide-up 0.4s cubic-bezier(0.16,1,0.3,1) both",
            }}
          >
            {/* ── Header ── */}
            <div className="relative flex shrink-0 items-center justify-between border-b border-white/50 dark:border-white/15 bg-gradient-to-r from-indigo-600/90 via-blue-600/85 to-cyan-500/90 px-5 py-4 backdrop-blur-2xl">
              <div className="pointer-events-none absolute inset-x-6 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/90 to-transparent" />
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/35 bg-white/20 backdrop-blur-md shadow-inner">
                  <span className="material-symbols-outlined text-[22px] text-white">smart_toy</span>
                </div>
                <div>
                  <p className="m-0 font-headline text-[15px] font-black tracking-tight text-white">Trợ lý AI Liquid</p>
                  <p className="m-0 mt-0.5 text-[11px] font-semibold text-cyan-100">
                    {busy ? "Đang phân tích..." : "Trực tuyến 24/7"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMaximized((v) => !v)}
                  aria-label={isMaximized ? "Thu nhỏ" : "Phóng to"}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white transition hover:bg-white/30"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {isMaximized ? "close_fullscreen" : "open_in_full"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng chat"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white transition hover:bg-white/30"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>

            {/* ── Messages ── */}
            <div
              ref={listRef}
              className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pt-4 pb-2"
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                  style={{
                    animation: "chat-msg-in 0.3s ease-out both",
                    animationDelay: `${Math.min(i * 0.05, 0.3)}s`,
                  }}
                >
                  <div
                    className={
                      m.role === "user"
                        ? "liquid-glass-btn-primary max-w-[85%] rounded-[1.25rem] rounded-br-md px-4 py-3 text-[13px] font-medium leading-relaxed text-white break-words"
                        : "liquid-glass-card max-w-[85%] rounded-[1.25rem] rounded-bl-md px-4 py-3 text-[13px] font-medium leading-relaxed text-slate-800 dark:text-slate-100 break-words"
                    }
                  >
                    <div className="relative z-10 whitespace-pre-wrap">{renderMarkdown(m.content)}</div>
                  </div>
                  <span className="mt-1 px-1 text-[10px] font-semibold text-slate-400 dark:text-slate-500">{m.time}</span>
                </div>
              ))}

              {/* Typing indicator */}
              {busy && (
                <div className="flex items-start" style={{ animation: "chat-msg-in 0.3s ease-out both" }}>
                  <div className="liquid-glass-card flex items-center gap-1.5 rounded-[1.25rem] rounded-bl-md px-5 py-3">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-2 w-2 rounded-full bg-indigo-500 dark:bg-cyan-400"
                        style={{
                          animation: "chat-dot-bounce 1.4s infinite",
                          animationDelay: `${i * 0.2}s`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── Quick suggestion chips ── */}
            {showChips && messages.length <= 1 && (
              <div className="flex shrink-0 flex-wrap gap-1.5 px-4 pb-3">
                {QUICK_CHIPS.map((chip, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => send(chip.label)}
                    disabled={busy}
                    className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-cyan-300 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[15px] text-indigo-500 dark:text-cyan-400">{chip.icon}</span>
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {/* ── Input bar ── */}
            <div className="shrink-0 border-t border-white/50 dark:border-white/10 bg-white/40 dark:bg-slate-950/40 px-4 pt-3 pb-4 backdrop-blur-xl">
              <div className="flex items-end gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), void send())}
                    placeholder="Nhập câu hỏi tư vấn..."
                    disabled={busy}
                    autoComplete="off"
                    className="liquid-glass-input w-full rounded-2xl px-4 py-3 text-[13px] font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void send()}
                  disabled={busy || !input.trim()}
                  aria-label="Gửi"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-all ${
                    !busy && input.trim()
                      ? "liquid-glass-btn-primary text-white"
                      : "liquid-glass-btn text-slate-400 opacity-60 cursor-default"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] relative z-10">send</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══ LIQUID GEL FAB BUTTON ═══ */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Thu gọn tư vấn" : "Mở tư vấn AI"}
          className="liquid-glass-btn-primary pointer-events-auto flex h-15 w-15 items-center justify-center rounded-[1.35rem]"
          style={{
            width: 58,
            height: 58,
            animation: open ? "none" : "chat-fab-pulse 3s infinite",
          }}
        >
          <span
            className="material-symbols-outlined relative z-10 text-[27px] text-white transition-transform duration-300"
            style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
          >
            {open ? "expand_more" : "support_agent"}
          </span>
        </button>
      </div>
    </>
  );
}
