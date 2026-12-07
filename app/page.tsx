"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import "katex/dist/katex.min.css";

type Message = {
  role: "user" | "assistant";
  text: string;
};

type Chat = {
  id: string;
  title: string;
  messages: Message[];
};

const tools = [
  { icon: "⌘", name: "Code" },
  { icon: "✎", name: "Writing" },
  { icon: "🎨", name: "Image generation" },
  { icon: "🧠", name: "AI Experts" },
  { icon: "🔍", name: "Research" },
  { icon: "▤", name: "File analysis" },
];

function OneAILogo({ large = false }: { large?: boolean }) {
  return (
    <div className={`logo-orb ${large ? "logo-large" : ""}`}>
      <div className="orbit orbit-one" />
      <div className="orbit orbit-two" />
      <div className="orbit orbit-three" />
      <div className="orb-core" />
    </div>
  );
}

export default function Home() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [files, setFiles] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const currentChat = chats.find((chat) => chat.id === activeChat);
  const messages = currentChat?.messages || [];

  // LOAD USER AND CHAT HISTORY
  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        if (cancelled) return;

        setUserId(user.id);
        setUserEmail(user.email || "");

        const { data, error: dbError } = await supabase
          .from("oneai_conversations")
          .select("id, title, messages")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false });

        if (dbError) throw dbError;

        if (cancelled) return;

        setChats(
          (data || []).map((chat) => ({
            id: chat.id,
            title: chat.title,
            messages: Array.isArray(chat.messages)
              ? (chat.messages as Message[])
              : [],
          }))
        );

        setHistoryLoaded(true);
      } catch (err) {
        console.error("History loading error:", err);

        if (!cancelled) {
          setError("Chatgeschiedenis kon niet geladen worden.");
          setHistoryLoaded(true);
        }
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [supabase, router]);

  // AUTO SCROLL
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  // SAVE CHAT TO SUPABASE
  async function saveChat(chat: Chat) {
    if (!userId) return;

    const { error } = await supabase.from("oneai_conversations").upsert(
      {
        id: chat.id,
        user_id: userId,
        title: chat.title,
        messages: chat.messages,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) {
      console.error("Chat save error details:", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      throw error;
    }
  }

  // NEW CHAT
  function newChat() {
    setActiveChat(null);
    setPrompt("");
    setFiles([]);
    setSelectedTools([]);
    setError("");
    setSidebarOpen(false);
  }

  // OPEN CHAT
  function openChat(id: string) {
    setActiveChat(id);
    setPrompt("");
    setError("");
    setSidebarOpen(false);
  }

  // DELETE CHAT
  async function deleteChat(id: string) {
    const confirmed = window.confirm(
      "Weet je zeker dat je deze chat wilt verwijderen?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("oneai_conversations")
      .delete()
      .eq("id", id);

    if (error) {
      setError("Chat verwijderen is mislukt.");
      return;
    }

    setChats((old) => old.filter((chat) => chat.id !== id));

    if (activeChat === id) {
      setActiveChat(null);
    }
  }

  // RENAME CHAT
  async function renameChat(chat: Chat) {
    const newTitle = window.prompt(
      "Nieuwe naam voor deze chat:",
      chat.title
    );

    if (!newTitle?.trim()) return;

    const updated = {
      ...chat,
      title: newTitle.trim(),
    };

    setChats((old) =>
      old.map((item) =>
        item.id === chat.id ? updated : item
      )
    );

    try {
      await saveChat(updated);
    } catch {
      setError("Chat hernoemen is mislukt.");
    }
  }

  // DELETE ALL HISTORY
  async function clearHistory() {
    const confirmed = window.confirm(
      "Wil je echt al je gesprekken permanent verwijderen?"
    );

    if (!confirmed || !userId) return;

    const { error } = await supabase
      .from("oneai_conversations")
      .delete()
      .eq("user_id", userId);

    if (error) {
      setError("Geschiedenis verwijderen is mislukt.");
      return;
    }

    setChats([]);
    setActiveChat(null);
    setSettingsOpen(false);
  }

  // SIGN OUT
  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("Uitloggen is mislukt.");
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  // TOGGLE AI TOOLS
  function toggleTool(name: string) {
    setSelectedTools((old) =>
      old.includes(name)
        ? old.filter((item) => item !== name)
        : [...old, name]
    );
  }

  // AUTOMATIC AI CHAT TITLE
  async function generateChatTitle(
    userText: string,
    assistantText: string
  ): Promise<string> {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: `Maak een korte, duidelijke titel van maximaal 5 woorden voor dit gesprek.

Gebruik dezelfde taal als de gebruiker.
Geef uitsluitend de titel terug, zonder uitleg, aanhalingstekens of opmaak.

Gebruikersbericht:
${userText}

Antwoord van OneAI:
${assistantText}`,
      }),
    });

    if (!response.ok) {
      throw new Error("Titel genereren is mislukt.");
    }

    const data = await response.json();

    const title = String(data.reply || "")
      .split("\n")[0]
      .replace(/^["'“”*#\s]+|["'“”*#\s]+$/g, "")
      .trim()
      .slice(0, 60);

    return title;
  }

  // SEND MESSAGE
  async function sendMessage() {
    const userText = prompt.trim();

    if (!userText || loading || !userId) return;

    const currentId = activeChat || crypto.randomUUID();

    const previousChat = chats.find(
      (chat) => chat.id === currentId
    );

    const isFirstMessage =
      !previousChat || previousChat.messages.length === 0;

    const newMessages: Message[] = [
      ...(previousChat?.messages || []),
      { role: "user", text: userText },
    ];

    const initialTitle = isFirstMessage
      ? userText.slice(0, 35)
      : previousChat.title;

    const updatedChat: Chat = {
      id: currentId,
      title: initialTitle,
      messages: newMessages,
    };

    setActiveChat(currentId);

    setChats((old) => {
      const exists = old.some((chat) => chat.id === currentId);

      if (exists) {
        return old.map((chat) =>
          chat.id === currentId ? updatedChat : chat
        );
      }

      return [updatedChat, ...old];
    });

    setPrompt("");
    setError("");
    setLoading(true);

    try {
      await saveChat(updatedChat);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userText,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "OneAI kon niet antwoorden."
        );
      }

      const assistantMessage: Message = {
        role: "assistant",
        text: data.reply || "Geen antwoord ontvangen.",
      };

      let finalTitle = initialTitle;

      if (isFirstMessage) {
        try {
          const generatedTitle = await generateChatTitle(
            userText,
            assistantMessage.text
          );

          if (generatedTitle) {
            finalTitle = generatedTitle;
          }
        } catch (titleError) {
          console.warn(
            "Automatic title generation failed:",
            titleError
          );
        }
      }

      const finalChat: Chat = {
        ...updatedChat,
        title: finalTitle,
        messages: [...newMessages, assistantMessage],
      };

      setChats((old) =>
        old.map((chat) =>
          chat.id === currentId ? finalChat : chat
        )
      );

      await saveChat(finalChat);
    } catch (err) {
      console.error("SEND MESSAGE ERROR:", err);

      const errorMessage =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String(err.message)
            : JSON.stringify(err);

      setError(errorMessage || "Onbekende fout.");
    } finally {
      setLoading(false);
      setFiles([]);
    }
  }

  const filteredChats = chats.filter((chat) =>
    chat.title.toLowerCase().includes(search.toLowerCase())
  );

  if (!historyLoaded) {
    return (
      <main className="flex h-screen items-center justify-center bg-[#08070e] text-white">
        <div className="text-center">
          <OneAILogo large />
          <p className="mt-6 text-sm text-violet-200">
            Loading OneAI...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex h-screen overflow-hidden bg-[#08070e] text-white">
      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          background: #08070e;
        }

        button {
          cursor: pointer;
        }

        .logo-orb {
          position: relative;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          filter: drop-shadow(0 0 9px rgba(139, 92, 246, 0.55));
        }

        .logo-large {
          width: 115px;
          height: 115px;
          margin: 0 auto;
          filter: drop-shadow(0 0 24px rgba(139, 92, 246, 0.65));
        }

        .orbit {
          position: absolute;
          inset: 20%;
          border: 3px solid transparent;
          border-radius: 50%;
          transform-style: preserve-3d;
        }

        .orbit-one {
          border-top-color: #e879f9;
          border-bottom-color: #8b5cf6;
          transform: rotate(35deg) scaleX(1.35);
          animation: orbitOne 4s linear infinite;
          box-shadow: 0 0 9px rgba(192, 132, 252, 0.6);
        }

        .orbit-two {
          border-left-color: #60a5fa;
          border-right-color: #22d3ee;
          transform: rotate(-35deg) scaleX(1.35);
          animation: orbitTwo 3.5s linear infinite;
          box-shadow: 0 0 9px rgba(56, 189, 248, 0.5);
        }

        .orbit-three {
          inset: 28%;
          border-top-color: #c084fc;
          border-bottom-color: #38bdf8;
          transform: rotate(90deg) scaleX(1.5);
          animation: orbitThree 5s linear infinite;
        }

        .orb-core {
          position: absolute;
          inset: 39%;
          border-radius: 50%;
          background: radial-gradient(
            circle at 30% 25%,
            #fff,
            #c084fc 35%,
            #6366f1 70%,
            #111
          );
          box-shadow: 0 0 12px #a78bfa, 0 0 28px rgba(59, 130, 246, 0.7);
          animation: corePulse 2.5s ease-in-out infinite;
        }

        @keyframes orbitOne {
          from {
            transform: rotate(35deg) scaleX(1.35);
          }
          to {
            transform: rotate(395deg) scaleX(1.35);
          }
        }

        @keyframes orbitTwo {
          from {
            transform: rotate(-35deg) scaleX(1.35);
          }
          to {
            transform: rotate(-395deg) scaleX(1.35);
          }
        }

        @keyframes orbitThree {
          from {
            transform: rotate(90deg) scaleX(1.5);
          }
          to {
            transform: rotate(450deg) scaleX(1.5);
          }
        }

        @keyframes corePulse {
          0%,
          100% {
            transform: scale(0.85);
            opacity: 0.8;
          }
          50% {
            transform: scale(1.15);
            opacity: 1;
          }
        }

        .glass {
          background:
            radial-gradient(
              ellipse at 15% 0%,
              rgba(255, 255, 255, 0.13),
              transparent 45%
            ),
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.105),
              rgba(255, 255, 255, 0.025) 55%,
              rgba(139, 92, 246, 0.08)
            );
          backdrop-filter: blur(35px) saturate(180%);
          -webkit-backdrop-filter: blur(35px) saturate(180%);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow:
            inset 0 1px 2px rgba(255, 255, 255, 0.22),
            0 20px 55px rgba(0, 0, 0, 0.25);
        }

        .glass-composer {
          position: relative;
          background:
            radial-gradient(
              ellipse at 50% -20%,
              rgba(255, 255, 255, 0.18),
              transparent 60%
            ),
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.13),
              rgba(255, 255, 255, 0.035) 55%,
              rgba(139, 92, 246, 0.09)
            );
          backdrop-filter: blur(45px) saturate(200%);
          -webkit-backdrop-filter: blur(45px) saturate(200%);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 27px;
          box-shadow:
            inset 0 2px 3px rgba(255, 255, 255, 0.25),
            0 0 30px rgba(139, 92, 246, 0.12),
            0 20px 60px rgba(0, 0, 0, 0.35);
          transition: 0.3s ease;
        }

        .glass-composer:focus-within {
          border-color: rgba(192, 132, 252, 0.55);
          box-shadow:
            0 0 35px rgba(139, 92, 246, 0.22),
            0 20px 60px rgba(0, 0, 0, 0.35);
        }

        .ambient {
          animation: ambientPulse 8s ease-in-out infinite alternate;
        }

        @keyframes ambientPulse {
          from {
            opacity: 0.25;
            transform: scale(0.9);
          }
          to {
            opacity: 0.6;
            transform: scale(1.15);
          }
        }

        .sidebar {
          background: rgba(14, 13, 21, 0.94);
          border-right: 1px solid rgba(255, 255, 255, 0.08);
        }

        .side-button,
        .chat-item {
          transition: background 0.2s ease;
        }

        .side-button:hover,
        .chat-item:hover {
          background: rgba(255, 255, 255, 0.075);
        }

        .chat-item.active {
          background: rgba(167, 139, 250, 0.15);
          border: 1px solid rgba(167, 139, 250, 0.17);
        }

        .glass-menu {
          background: rgba(29, 26, 41, 0.97);
          border: 1px solid rgba(255, 255, 255, 0.15);
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.55);
          backdrop-filter: blur(30px);
          animation: menuIn 0.2s ease;
        }

        @keyframes menuIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .tool-option {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
          transition: 0.2s ease;
        }

        .tool-option:hover,
        .tool-option.chosen {
          background: rgba(139, 92, 246, 0.18);
          border-color: rgba(192, 132, 252, 0.45);
        }

        .send-button {
          background: linear-gradient(135deg, #a855f7, #6366f1, #0ea5e9);
          box-shadow: 0 0 18px rgba(139, 92, 246, 0.3);
          transition: 0.2s ease;
        }

        .send-button:hover {
          transform: scale(1.08);
          box-shadow: 0 0 28px rgba(139, 92, 246, 0.6);
        }

        .message-user {
          background: rgba(139, 92, 246, 0.15);
          border: 1px solid rgba(167, 139, 250, 0.16);
          border-radius: 22px;
        }

        /* MARKDOWN AND SPECIAL CHARACTERS */

        .markdown-content {
          color: rgba(255, 255, 255, 0.88);
          line-height: 1.8;
          overflow-wrap: anywhere;
          word-break: normal;
          min-width: 0;
          unicode-bidi: plaintext;
        }

        .markdown-content h1 {
          font-size: 1.8rem;
          font-weight: 700;
          margin: 24px 0 12px;
          color: white;
        }

        .markdown-content h2 {
          font-size: 1.45rem;
          font-weight: 700;
          margin: 22px 0 10px;
          color: white;
        }

        .markdown-content h3 {
          font-size: 1.2rem;
          font-weight: 650;
          margin: 18px 0 8px;
          color: white;
        }

        .markdown-content p {
          margin: 10px 0;
        }

        .markdown-content strong {
          color: white;
          font-weight: 700;
        }

        .markdown-content em {
          color: #ddd6fe;
        }

        .markdown-content ul {
          list-style: disc;
          padding-left: 25px;
          margin: 12px 0;
        }

        .markdown-content ol {
          list-style: decimal;
          padding-left: 25px;
          margin: 12px 0;
        }

        .markdown-content li {
          margin: 5px 0;
          padding-left: 3px;
        }

        .markdown-content blockquote {
          border-left: 3px solid #a78bfa;
          padding-left: 15px;
          color: #c4b5fd;
          margin: 15px 0;
        }

        .markdown-content pre {
          background: #11101b;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 12px;
          padding: 16px;
          overflow-x: auto;
          margin: 14px 0;
          max-width: 100%;
          white-space: pre;
        }

        .markdown-content code {
          background: rgba(167, 139, 250, 0.15);
          color: #d8b4fe;
          padding: 2px 5px;
          border-radius: 5px;
          font-size: 0.9em;
          overflow-wrap: anywhere;
        }

        .markdown-content pre code {
          background: transparent;
          padding: 0;
          color: #e9d5ff;
          overflow-wrap: normal;
        }

        .markdown-content a {
          color: #a78bfa;
          text-decoration: underline;
        }

        .markdown-content hr {
          border-color: rgba(255, 255, 255, 0.15);
          margin: 20px 0;
        }

        .markdown-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0;
          display: block;
          overflow-x: auto;
        }

        .markdown-content th,
        .markdown-content td {
          border: 1px solid rgba(255, 255, 255, 0.15);
          padding: 9px;
          text-align: left;
        }

        .markdown-content th {
          background: rgba(167, 139, 250, 0.12);
          color: white;
        }

        /* LATEX / KATEX */

        .markdown-content .katex {
          color: #e9d5ff;
          font-size: 1.05em;
        }

        .markdown-content .katex-display {
          display: block;
          max-width: 100%;
          overflow-x: auto;
          overflow-y: hidden;
          padding: 12px 0;
        }

        .markdown-content .katex-display > .katex {
          white-space: nowrap;
        }

        .scrollbar::-webkit-scrollbar {
          width: 6px;
        }

        .scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.15);
          border-radius: 10px;
        }

        .modal-backdrop {
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(12px);
        }

        .modal-card {
          background: linear-gradient(
            145deg,
            rgba(35, 30, 51, 0.98),
            rgba(15, 14, 24, 0.98)
          );
          border: 1px solid rgba(255, 255, 255, 0.13);
          box-shadow: 0 25px 100px rgba(0, 0, 0, 0.6);
        }

        @media (max-width: 700px) {
          .sidebar {
            position: fixed;
            inset: 0 auto 0 0;
            z-index: 50;
            width: 275px;
            transform: translateX(-100%);
            transition: transform 0.25s ease;
          }

          .sidebar.open {
            transform: translateX(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .orbit,
          .orb-core,
          .ambient {
            animation: none !important;
          }
        }
      `}</style>

      {/* BACKGROUND */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="ambient absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-purple-700/25 blur-[150px]" />
        <div className="ambient absolute -right-40 top-[25%] h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[150px]" />
        <div className="ambient absolute bottom-[-250px] left-[35%] h-[450px] w-[600px] rounded-full bg-fuchsia-700/15 blur-[150px]" />
      </div>

      {/* SIDEBAR */}
      <aside
        className={`sidebar flex w-[260px] shrink-0 flex-col p-3 ${
          sidebarOpen ? "open" : ""
        }`}
      >
        <div className="mb-6 flex items-center gap-3 px-2 py-2">
          <OneAILogo />
          <div>
            <div className="text-sm font-bold tracking-widest">
              OneAI <span className="text-violet-300">2.0</span>
            </div>
            <div className="text-[9px] tracking-[.2em] text-white/40">
              DREAM · ASK · CREATE
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto text-white/50 sm:hidden"
          >
            ✕
          </button>
        </div>

        <button
          onClick={newChat}
          className="side-button mb-3 flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm"
        >
          <span className="text-xl text-violet-300">＋</span>
          New chat
        </button>

        <div className="mb-5 flex items-center gap-3 rounded-xl border border-white/[.07] bg-white/[.04] px-3 py-2.5">
          <span className="text-white/40">⌕</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-white/35"
          />
        </div>

        <div className="mb-2 px-3 text-[10px] font-semibold tracking-[.2em] text-white/35">
          CHAT HISTORY
        </div>

        <div className="scrollbar flex-1 space-y-1 overflow-y-auto">
          {filteredChats.map((chat) => (
            <div
              key={chat.id}
              className={`chat-item group flex items-center rounded-xl ${
                activeChat === chat.id ? "active" : "text-white/65"
              }`}
            >
              <button
                onClick={() => openChat(chat.id)}
                className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left text-sm"
              >
                <span className="text-white/40">◷</span>
                <span className="truncate">{chat.title}</span>
              </button>

              <div className="flex pr-2 opacity-0 transition group-hover:opacity-100">
                <button
                  title="Rename chat"
                  onClick={() => renameChat(chat)}
                  className="rounded-lg p-2 text-xs text-white/50 hover:bg-white/10 hover:text-white"
                >
                  ✎
                </button>
                <button
                  title="Delete chat"
                  onClick={() => deleteChat(chat.id)}
                  className="rounded-lg p-2 text-xs text-red-300/60 hover:bg-red-400/10 hover:text-red-300"
                >
                  ×
                </button>
              </div>
            </div>
          ))}

          {filteredChats.length === 0 && (
            <p className="px-3 py-4 text-xs text-white/30">
              {search ? "No chats found" : "Your chats will appear here"}
            </p>
          )}
        </div>

        {/* SIDEBAR FOOTER */}
        <div className="border-t border-white/[.08] pt-3">
          <button
            onClick={() => router.push("/settings")}
            className="side-button flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-white/65"
          >
            <span>⚙</span>
            Settings
          </button>

          <button
            onClick={() => setSettingsOpen(true)}
            className="side-button mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-blue-500 font-semibold">
              {userEmail.charAt(0).toUpperCase() || "M"}
            </div>
            <div className="min-w-0 text-left">
              <div className="text-sm">My account</div>
              <div className="max-w-[145px] truncate text-[10px] text-white/35">
                {userEmail}
              </div>
            </div>
            <span className="ml-auto text-white/35">•••</span>
          </button>
        </div>
      </aside>

      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 sm:hidden"
          aria-label="Close sidebar"
        />
      )}

      {/* MAIN CHAT */}
      <section className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="glass flex h-[60px] shrink-0 items-center justify-between border-x-0 border-t-0 px-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-lg text-white/65 hover:bg-white/10 sm:hidden"
            >
              ☰
            </button>
            <span className="text-sm font-medium text-white/80">
              OneAI <span className="text-violet-300">2.0</span>
            </span>
            <span className="rounded-md border border-violet-300/20 bg-violet-400/10 px-2 py-1 text-[10px] text-violet-200">
              AI Workspace
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/45">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_9px_#34d399]" />
            Online
          </div>
        </header>

        {/* MESSAGES */}
        <div className="scrollbar flex-1 overflow-y-auto px-4">
          {messages.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center pb-10 text-center">
              <OneAILogo large />

              <h1 className="mt-6 text-5xl font-semibold tracking-tight sm:text-6xl">
                One
                <span className="bg-gradient-to-r from-violet-300 via-purple-400 to-blue-400 bg-clip-text text-transparent">
                  AI
                </span>
              </h1>

              <p className="mt-3 text-xs tracking-[.45em] text-white/50">
                D R E A M · A S K · C R E A T E
              </p>

              <h2 className="mt-16 text-2xl font-medium sm:text-3xl">
                What’s on your mind?
              </h2>

              <p className="mt-3 text-sm text-white/40">
                Your personal AI workspace. Ask anything.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl py-8">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`mb-8 flex gap-4 ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-400/10">
                      <OneAILogo />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] text-sm leading-7 ${
                      message.role === "user"
                        ? "message-user whitespace-pre-wrap px-5 py-3"
                        : "markdown-content min-w-0 flex-1 pt-1"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {message.text}
                      </ReactMarkdown>
                    ) : (
                      message.text
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="mb-8 flex items-center gap-3 text-sm text-violet-200/75">
                  <OneAILogo />
                  <span className="animate-pulse">
                    OneAI is thinking...
                  </span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}

          {error && (
            <div className="mx-auto mb-4 max-w-3xl rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">
              {error}
            </div>
          )}
        </div>

        {/* CHAT INPUT */}
        <div className="shrink-0 px-4 pb-5 pt-3">
          <div className="mx-auto max-w-3xl">
            {files.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {files.map((file, index) => (
                  <span
                    key={`${file}-${index}`}
                    className="rounded-lg border border-white/10 bg-white/[.06] px-3 py-2 text-xs text-white/70"
                  >
                    📎 {file}
                  </span>
                ))}
              </div>
            )}

            {selectedTools.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {selectedTools.map((tool) => (
                  <button
                    key={tool}
                    onClick={() => toggleTool(tool)}
                    className="rounded-full border border-violet-300/25 bg-violet-400/10 px-3 py-1 text-xs text-violet-200"
                  >
                    {tool} ×
                  </button>
                ))}
              </div>
            )}

            <div className="glass-composer p-3">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask OneAI anything..."
                rows={2}
                className="max-h-40 min-h-[55px] w-full resize-none bg-transparent px-3 py-2 text-sm leading-6 outline-none placeholder:text-white/35"
              />

              <div className="flex items-center justify-between px-1 pt-2">
                <div className="relative">
                  <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-xl text-white/65 transition hover:bg-white/10"
                  >
                    {menuOpen ? "×" : "+"}
                  </button>

                  {menuOpen && (
                    <div className="glass-menu absolute bottom-12 left-0 z-30 w-[280px] rounded-2xl p-4">
                      <div className="mb-3 text-sm font-semibold">
                        Add to your chat
                      </div>

                      <button
                        onClick={() => fileRef.current?.click()}
                        className="mb-4 flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-white/10"
                      >
                        <span className="text-xl">📎</span>
                        <span className="text-sm">
                          Upload files or images
                        </span>
                      </button>

                      <div className="mb-2 text-xs font-semibold text-white/40">
                        AI TOOLS
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {tools.map((tool) => (
                          <button
                            key={tool.name}
                            onClick={() => toggleTool(tool.name)}
                            className={`tool-option flex items-center gap-2 rounded-xl p-2.5 text-left text-xs ${
                              selectedTools.includes(tool.name)
                                ? "chosen"
                                : ""
                            }`}
                          >
                            <span>{tool.icon}</span>
                            <span>{tool.name}</span>
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => setMenuOpen(false)}
                        className="mt-3 w-full rounded-xl bg-violet-500 py-2 text-xs font-semibold hover:bg-violet-400"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden text-[10px] text-white/30 sm:block">
                    Enter to send · Shift + Enter for new line
                  </span>

                  <button
                    onClick={sendMessage}
                    disabled={!prompt.trim() || loading}
                    className="send-button flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold disabled:opacity-30"
                  >
                    ↑
                  </button>
                </div>
              </div>
            </div>

            <p className="mt-3 text-center text-[10px] text-white/25">
              OneAI can make mistakes. Check important information.
            </p>

            <input
              ref={fileRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                const chosen = Array.from(e.target.files || []);

                setFiles((old) => [
                  ...old,
                  ...chosen.map((file) => file.name),
                ]);

                setMenuOpen(false);
                e.target.value = "";
              }}
            />
          </div>
        </div>
      </section>

      {/* SETTINGS MODAL */}
      {settingsOpen && (
        <div
          className="modal-backdrop fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="modal-card w-full max-w-lg rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold">
                  Settings
                </h2>
                <p className="mt-1 text-xs text-white/40">
                  Manage your OneAI workspace
                </p>
              </div>

              <button
                onClick={() => setSettingsOpen(false)}
                className="rounded-xl bg-white/5 px-3 py-2 text-white/60 hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            {/* ACCOUNT */}
            <div className="mb-5 rounded-2xl border border-white/10 bg-white/[.04] p-4">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-blue-500 text-lg font-bold">
                  {userEmail.charAt(0).toUpperCase() || "M"}
                </div>

                <div className="min-w-0">
                  <div className="font-semibold">
                    My account
                  </div>
                  <div className="truncate text-xs text-white/40">
                    {userEmail}
                  </div>
                </div>
              </div>

              <div className="text-xs text-emerald-300">
                ● Account connected
              </div>
            </div>

            {/* PREFERENCES */}
            <div className="mb-5">
              <h3 className="mb-3 text-xs font-semibold tracking-widest text-white/40">
                PREFERENCES
              </h3>

              <div className="flex items-center justify-between rounded-xl bg-white/[.04] p-4">
                <div>
                  <div className="text-sm font-medium">
                    Appearance
                  </div>
                  <div className="mt-1 text-xs text-white/40">
                    OneAI Dark Theme
                  </div>
                </div>

                <span className="rounded-lg bg-violet-400/15 px-3 py-2 text-xs text-violet-200">
                  Dark
                </span>
              </div>
            </div>

            {/* HISTORY */}
            <div className="mb-5">
              <h3 className="mb-3 text-xs font-semibold tracking-widest text-white/40">
                DATA & HISTORY
              </h3>

              <div className="flex items-center justify-between rounded-xl bg-white/[.04] p-4">
                <div>
                  <div className="text-sm font-medium">
                    Chat history
                  </div>
                  <div className="mt-1 text-xs text-white/40">
                    {chats.length} saved conversations
                  </div>
                </div>

                <button
                  onClick={clearHistory}
                  className="rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-xs text-red-300 hover:bg-red-400/20"
                >
                  Clear all
                </button>
              </div>
            </div>

            {/* ACCOUNT ACTIONS */}
            <div>
              <h3 className="mb-3 text-xs font-semibold tracking-widest text-white/40">
                ACCOUNT
              </h3>

              <button
                onClick={signOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/20 bg-red-400/10 py-3 text-sm font-medium text-red-300 transition hover:bg-red-400/20"
              >
                ↪ Sign out
              </button>
            </div>

            <p className="mt-6 text-center text-[10px] text-white/25">
              OneAI 2.0 · Your personal AI workspace
            </p>
          </div>
        </div>
      )}
    </main>
  );
}