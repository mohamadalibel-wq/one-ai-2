
"use client";

import { useEffect, useRef, useState } from "react";

type Message = {
  role: "user" | "assistant";
  text: string;
};

type Chat = {
  id: number;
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
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<number | null>(null);
  const [nextId, setNextId] = useState(1);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [files, setFiles] = useState<string[]>([]);

  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const currentChat = chats.find((chat) => chat.id === activeChat);
  const messages = currentChat?.messages || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  function newChat() {
    const id = nextId;

    setChats((old) => [
      { id, title: "New chat", messages: [] },
      ...old,
    ]);

    setActiveChat(id);
    setNextId((old) => old + 1);
    setPrompt("");
    setFiles([]);
    setSelectedTools([]);
    setError("");
    setSidebarOpen(false);
  }

  function toggleTool(name: string) {
    setSelectedTools((old) =>
      old.includes(name)
        ? old.filter((item) => item !== name)
        : [...old, name]
    );
  }

  async function sendMessage() {
    const userText = prompt.trim();
    if (!userText || loading) return;

    let chatId = activeChat;

    if (!chatId) {
      chatId = nextId;
      setNextId((old) => old + 1);
      setActiveChat(chatId);

      setChats((old) => [
        {
          id: chatId!,
          title: userText.slice(0, 35),
          messages: [],
        },
        ...old,
      ]);
    }

    const currentId = chatId;

    setChats((old) =>
      old.map((chat) =>
        chat.id === currentId
          ? {
              ...chat,
              title:
                chat.messages.length === 0
                  ? userText.slice(0, 35)
                  : chat.title,
              messages: [
                ...chat.messages,
                { role: "user", text: userText },
              ],
            }
          : chat
      )
    );

    setPrompt("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "OneAI kon niet antwoorden.");
      }

      setChats((old) =>
        old.map((chat) =>
          chat.id === currentId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: "assistant",
                    text: data.reply || "Geen antwoord ontvangen.",
                  },
                ],
              }
            : chat
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Er ging iets mis. Probeer opnieuw."
      );
    } finally {
      setLoading(false);
      setFiles([]);
    }
  }

  const filteredChats = chats.filter((chat) =>
    chat.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="flex h-screen overflow-hidden bg-[#08070e] text-white">
      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #08070e; }
        button { cursor: pointer; }

        /* ANIMATED ONEAI LOGO */
        .logo-orb {
          position: relative;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          filter: drop-shadow(0 0 9px rgba(139,92,246,.55));
        }

        .logo-large {
          width: 115px;
          height: 115px;
          margin: 0 auto;
          filter: drop-shadow(0 0 24px rgba(139,92,246,.65));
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
          box-shadow: 0 0 9px rgba(192,132,252,.6);
        }

        .orbit-two {
          border-left-color: #60a5fa;
          border-right-color: #22d3ee;
          transform: rotate(-35deg) scaleX(1.35);
          animation: orbitTwo 3.5s linear infinite;
          box-shadow: 0 0 9px rgba(56,189,248,.5);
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
          background: radial-gradient(circle at 30% 25%, #fff, #c084fc 35%, #6366f1 70%, #111);
          box-shadow: 0 0 12px #a78bfa, 0 0 28px rgba(59,130,246,.7);
          animation: corePulse 2.5s ease-in-out infinite;
        }

        @keyframes orbitOne {
          from { transform: rotate(35deg) scaleX(1.35); }
          to { transform: rotate(395deg) scaleX(1.35); }
        }

        @keyframes orbitTwo {
          from { transform: rotate(-35deg) scaleX(1.35); }
          to { transform: rotate(-395deg) scaleX(1.35); }
        }

        @keyframes orbitThree {
          from { transform: rotate(90deg) scaleX(1.5); }
          to { transform: rotate(450deg) scaleX(1.5); }
        }

        @keyframes corePulse {
          0%,100% { transform: scale(.85); opacity: .8; }
          50% { transform: scale(1.15); opacity: 1; }
        }

        /* LIQUID GLASS */
        .glass {
          background:
            radial-gradient(ellipse at 15% 0%, rgba(255,255,255,.13), transparent 45%),
            linear-gradient(145deg, rgba(255,255,255,.105), rgba(255,255,255,.025) 55%, rgba(139,92,246,.08));
          backdrop-filter: blur(35px) saturate(180%);
          -webkit-backdrop-filter: blur(35px) saturate(180%);
          border: 1px solid rgba(255,255,255,.16);
          box-shadow:
            inset 0 1px 2px rgba(255,255,255,.22),
            inset 0 -12px 25px rgba(0,0,0,.15),
            0 20px 55px rgba(0,0,0,.25);
        }

        .glass-composer {
          position: relative;
          background:
            radial-gradient(ellipse at 50% -20%, rgba(255,255,255,.18), transparent 60%),
            linear-gradient(145deg, rgba(255,255,255,.13), rgba(255,255,255,.035) 55%, rgba(139,92,246,.09));
          backdrop-filter: blur(45px) saturate(200%);
          -webkit-backdrop-filter: blur(45px) saturate(200%);
          border: 1px solid rgba(255,255,255,.2);
          border-radius: 27px;
          box-shadow:
            inset 0 2px 3px rgba(255,255,255,.25),
            inset 0 -12px 24px rgba(0,0,0,.15),
            0 0 30px rgba(139,92,246,.12),
            0 20px 60px rgba(0,0,0,.35);
          transition: .3s ease;
        }

        .glass-composer:focus-within {
          border-color: rgba(192,132,252,.55);
          box-shadow:
            inset 0 2px 3px rgba(255,255,255,.28),
            0 0 35px rgba(139,92,246,.22),
            0 20px 60px rgba(0,0,0,.35);
        }

        .glass-composer::before {
          content: "";
          position: absolute;
          pointer-events: none;
          top: 1px;
          left: 8%;
          right: 8%;
          height: 35%;
          border-top: 1px solid rgba(255,255,255,.3);
          border-radius: 50%;
          filter: blur(2px);
        }

        /* NEON LIGHTS */
        .neon-line {
          position: absolute;
          height: 2px;
          width: 45%;
          background: linear-gradient(90deg, transparent, #a855f7, #38bdf8, transparent);
          filter: blur(2px);
          opacity: .65;
          animation: neonMove 9s ease-in-out infinite alternate;
        }

        @keyframes neonMove {
          from { transform: translateX(-20%) rotate(-8deg); opacity: .25; }
          to { transform: translateX(100%) rotate(8deg); opacity: .8; }
        }

        .ambient {
          animation: ambientPulse 8s ease-in-out infinite alternate;
        }

        @keyframes ambientPulse {
          from { opacity: .25; transform: scale(.9); }
          to { opacity: .6; transform: scale(1.15); }
        }

        /* SIDEBAR */
        .sidebar {
          background: rgba(14,13,21,.94);
          border-right: 1px solid rgba(255,255,255,.08);
        }

        .side-button, .chat-item {
          transition: background .2s ease;
        }

        .side-button:hover, .chat-item:hover {
          background: rgba(255,255,255,.075);
        }

        .chat-item.active {
          background: rgba(167,139,250,.15);
          border: 1px solid rgba(167,139,250,.17);
        }

        /* TOOL MENU */
        .glass-menu {
          background: rgba(29,26,41,.97);
          border: 1px solid rgba(255,255,255,.15);
          box-shadow: 0 20px 60px rgba(0,0,0,.55);
          backdrop-filter: blur(30px);
          animation: menuIn .2s ease;
        }

        @keyframes menuIn {
          from { opacity: 0; transform: translateY(8px) scale(.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .tool-option {
          background: rgba(255,255,255,.04);
          border: 1px solid rgba(255,255,255,.08);
          transition: .2s ease;
        }

        .tool-option:hover, .tool-option.chosen {
          background: rgba(139,92,246,.18);
          border-color: rgba(192,132,252,.45);
        }

        .send-button {
          background: linear-gradient(135deg,#a855f7,#6366f1,#0ea5e9);
          box-shadow: 0 0 18px rgba(139,92,246,.3);
          transition: .2s ease;
        }

        .send-button:hover {
          transform: scale(1.08);
          box-shadow: 0 0 28px rgba(139,92,246,.6);
        }

        .message-user {
          background: rgba(139,92,246,.15);
          border: 1px solid rgba(167,139,250,.16);
          border-radius: 22px;
        }

        .scrollbar::-webkit-scrollbar { width: 6px; }
        .scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,.15);
          border-radius: 10px;
        }

        @media (max-width: 700px) {
          .sidebar {
            position: fixed;
            inset: 0 auto 0 0;
            z-index: 50;
            width: 275px;
            transform: translateX(-100%);
            transition: transform .25s ease;
          }
          .sidebar.open { transform: translateX(0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .orbit, .orb-core, .ambient, .neon-line {
            animation: none !important;
          }
        }
      `}</style>

      {/* BACKGROUND EFFECTS */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="ambient absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-purple-700/25 blur-[150px]" />
        <div className="ambient absolute -right-40 top-[25%] h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[150px]" />
        <div className="ambient absolute bottom-[-250px] left-[35%] h-[450px] w-[600px] rounded-full bg-fuchsia-700/15 blur-[150px]" />
        <div className="neon-line left-0 top-[30%]" />
        <div className="neon-line bottom-[20%] right-0" />
      </div>

      {/* SIDEBAR */}
      <aside className={`sidebar flex w-[260px] shrink-0 flex-col p-3 ${sidebarOpen ? "open" : ""}`}>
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
          <button onClick={() => setSidebarOpen(false)} className="ml-auto text-white/50 sm:hidden">✕</button>
        </div>

        <button onClick={newChat} className="side-button mb-3 flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm">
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
          RECENT CHATS
        </div>

        <div className="scrollbar flex-1 space-y-1 overflow-y-auto">
          {filteredChats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => {
                setActiveChat(chat.id);
                setSidebarOpen(false);
                setError("");
              }}
              className={`chat-item flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${
                activeChat === chat.id ? "active" : "text-white/65"
              }`}
            >
              <span className="text-white/40">◷</span>
              <span className="truncate">{chat.title}</span>
            </button>
          ))}
          {filteredChats.length === 0 && (
            <p className="px-3 py-4 text-xs text-white/30">No chats found</p>
          )}
        </div>

        <div className="border-t border-white/[.08] pt-3">
          <button className="side-button flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-white/65">
            <span>⚙</span> Settings
          </button>
          <button className="side-button mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-blue-500 font-semibold">M</div>
            <div className="text-left">
              <div className="text-sm">My account</div>
              <div className="text-[10px] text-white/35">Personal workspace</div>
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

        {/* CHAT MESSAGES */}
        <div className="scrollbar flex-1 overflow-y-auto px-4">
          {messages.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center pb-10 text-center">
              <OneAILogo large />

              <h1 className="mt-6 text-5xl font-semibold tracking-tight sm:text-6xl">
                One<span className="bg-gradient-to-r from-violet-300 via-purple-400 to-blue-400 bg-clip-text text-transparent">AI</span>
              </h1>

              <p className="mt-3 text-xs tracking-[.45em] text-white/50">
                D R E A M&nbsp; · &nbsp;A S K&nbsp; · &nbsp;C R E A T E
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
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-400/10">
                      <OneAILogo />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap text-sm leading-7 ${
                      message.role === "user"
                        ? "message-user px-5 py-3"
                        : "flex-1 pt-1 text-white/85"
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="mb-8 flex items-center gap-3 text-sm text-violet-200/75">
                  <OneAILogo />
                  <span className="animate-pulse">OneAI is thinking...</span>
                </div>
              )}

              {error && (
                <div className="mb-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">
                  {error}
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* CHAT INPUT */}
        <div className="shrink-0 px-4 pb-5 pt-3">
          <div className="mx-auto max-w-3xl">
            {files.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {files.map((file) => (
                  <span key={file} className="rounded-lg border border-white/10 bg-white/[.06] px-3 py-2 text-xs text-white/70">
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
                      <div className="mb-3 text-sm font-semibold">Add to your chat</div>

                      <button
                        onClick={() => fileRef.current?.click()}
                        className="mb-4 flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-white/10"
                      >
                        <span className="text-xl">📎</span>
                        <span className="text-sm">Upload files or images</span>
                      </button>

                      <div className="mb-2 text-xs font-semibold text-white/40">AI TOOLS</div>

                      <div className="grid grid-cols-2 gap-2">
                        {tools.map((tool) => (
                          <button
                            key={tool.name}
                            onClick={() => toggleTool(tool.name)}
                            className={`tool-option flex items-center gap-2 rounded-xl p-2.5 text-left text-xs ${
                              selectedTools.includes(tool.name) ? "chosen" : ""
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
    </main>
  );
}
