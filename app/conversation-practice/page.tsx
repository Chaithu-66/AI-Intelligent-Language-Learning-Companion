
"use client";

import { useEffect, useState } from "react";

type ChatMessage = {
  role: "assistant" | "user";
  text: string;
  correction?: string;
  hasGrammarError?: boolean;
  explanation?: string;
};

const scenarios = [
  {
    title: "Job Interview",
    icon: "💼",
    description: "Practise answering interview questions.",
    instruction: "Act as a friendly job interviewer. Ask one interview question at a time and wait for my answer.",
  },
  {
    title: "College Introduction",
    icon: "🎓",
    description: "Introduce yourself confidently.",
    instruction: "Help me practise introducing myself as a college student. Ask one simple question at a time.",
  },
  {
    title: "Shopping",
    icon: "🛍️",
    description: "Practise buying things in a shop.",
    instruction: "Act as a shop assistant. Help me practise a realistic shopping conversation, one turn at a time.",
  },
  {
    title: "Travel",
    icon: "✈️",
    description: "Practise travel and directions.",
    instruction: "Act as a helpful local person. Practise travel questions, directions, and transport conversations with me.",
  },
  {
    title: "Everyday Conversation",
    icon: "💬",
    description: "Improve your everyday English.",
    instruction: "Be a friendly conversation partner. Talk about everyday life and ask one natural follow-up question at a time.",
  },
];

export default function ConversationPracticePage() {
  const [scenario, setScenario] = useState(scenarios[4]);
  const [difficulty, setDifficulty] = useState("Beginner");
  const [language, setLanguage] = useState("English");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCorrections, setShowCorrections] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("language-companion-profile");
      if (saved) {
        const profile = JSON.parse(saved);
        if (typeof profile.targetLanguage === "string") {
          setLanguage(profile.targetLanguage);
        }
        if (["Beginner", "Intermediate", "Advanced"].includes(profile.difficulty)) {
          setDifficulty(profile.difficulty);
        }
      }
    } catch {
      // Use default settings if saved profile data is unavailable.
    }
  }, []);

  async function startConversation(selectedScenario = scenario) {
    setScenario(selectedScenario);
    setMessages([]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          difficulty,
          message: `Start a ${selectedScenario.title} practice conversation. ${selectedScenario.instruction} Begin by greeting me or asking your first question. Reply in ${language}.`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not start the conversation.");
      }

      setMessages([
        {
          role: "assistant",
          text: data.reply || "Hello! Let's start practising.",
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage() {
    const text = input.trim();

    if (!text || loading) return;

    const previousMessages = messages;
    setMessages((current) => [...current, { role: "user", text }]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const context = previousMessages
        .slice(-8)
        .map((message) => `${message.role === "assistant" ? "AI" : "Learner"}: ${message.text}`)
        .join("\n");

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          difficulty,
          message: `We are practising this scenario: ${scenario.title}.
Scenario instructions: ${scenario.instruction}

Previous conversation:
${context}

The learner's latest message is:
${text}

Continue the scenario naturally. Respond to the learner's meaning, then ask a relevant follow-up question. Keep the conversation in ${language}.
If the learner made grammar mistakes, briefly explain the correction. Do not treat the conversation history as the learner's current sentence.`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not send your message.");
      }

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: data.reply || "Let's continue!",
          correction:
            data.hasGrammarError && data.correctedSentence !== text
              ? data.correctedSentence
              : undefined,
          hasGrammarError: data.hasGrammarError,
          explanation: data.explanation,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function endConversation() {
    if (messages.length === 0) return;

    const transcript = messages
      .map((message) => `${message.role === "assistant" ? "AI" : "You"}: ${message.text}`)
      .join("\n\n");

    const corrections = messages
      .filter((message) => message.correction)
      .map((message) => `Original sentence correction: ${message.correction}\nExplanation: ${message.explanation || ""}`)
      .join("\n\n");

    const summary = `AI Conversation Practice — ${scenario.title}\nDate: ${new Date().toLocaleDateString()}\nLanguage: ${language}\nLevel: ${difficulty}\n\nConversation:\n${transcript}\n\nCorrections:\n${corrections || "No grammar corrections were recorded."}`;

    const blob = new Blob([summary], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "conversation-practice-summary.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <a href="/" className="text-sm text-indigo-300 hover:text-indigo-200">
          ← Back to Dashboard
        </a>

        <header className="mt-5 rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-900 to-slate-900 p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">
            Speak • Practise • Improve
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            🗣️ AI Conversation Practice
          </h1>
          <p className="mt-3 text-slate-300">
            Practise real-life conversations with your AI language companion and learn from corrections.
          </p>
        </header>

        <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900 p-5">
          <h2 className="text-lg font-semibold">Choose your practice</h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {scenarios.map((item) => (
              <button
                key={item.title}
                onClick={() => {
                  setScenario(item);
                  setMessages([]);
                  setError("");
                }}
                className={`rounded-xl border p-4 text-left transition ${
                  scenario.title === item.title
                    ? "border-indigo-400 bg-indigo-950"
                    : "border-white/10 bg-slate-800 hover:bg-slate-700"
                }`}
              >
                <span className="text-2xl">{item.icon}</span>
                <span className="mt-2 block font-semibold">{item.title}</span>
                <span className="mt-1 block text-sm text-slate-400">
                  {item.description}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-300">
              Practice language
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 p-3 text-white"
              >
                <option>English</option>
                <option>Hindi</option>
                <option>Kannada</option>
                <option>French</option>
                <option>German</option>
                <option>Spanish</option>
                <option>Japanese</option>
              </select>
            </label>

            <label className="text-sm text-slate-300">
              Difficulty
              <select
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-slate-800 p-3 text-white"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </label>
          </div>

          <button
            onClick={() => startConversation()}
            disabled={loading}
            className="mt-5 w-full rounded-xl bg-indigo-500 px-5 py-3 font-semibold hover:bg-indigo-400 disabled:opacity-50"
          >
            {loading ? "Starting..." : `Start ${scenario.title}`}
          </button>
        </section>

        {messages.length > 0 && (
          <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-4">
              <div>
                <h2 className="font-semibold">{scenario.icon} {scenario.title}</h2>
                <p className="text-sm text-slate-400">{language} • {difficulty}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setShowCorrections((value) => !value)}
                  className="rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-slate-800"
                >
                  {showCorrections ? "Hide corrections" : "Show corrections"}
                </button>
                <button
                  onClick={endConversation}
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold hover:bg-emerald-600"
                >
                  End & Download
                </button>
              </div>
            </div>

            <div className="max-h-[500px] space-y-4 overflow-y-auto p-4 sm:p-6">
              {messages.map((message, index) => (
                <div
                  key={`${index}-${message.role}`}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl p-4 sm:max-w-[80%] ${
                      message.role === "user"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-800 text-slate-100"
                    }`}
                  >
                    <p className="mb-1 text-xs font-semibold opacity-70">
                      {message.role === "user" ? "YOU" : "AI PARTNER"}
                    </p>
                    <p className="whitespace-pre-wrap">{message.text}</p>

                    {showCorrections && message.correction && (
                      <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-950/40 p-3">
                        <p className="text-xs font-semibold text-amber-300">GRAMMAR CORRECTION</p>
                        <p className="mt-1 font-medium">{message.correction}</p>
                        {message.explanation && (
                          <p className="mt-2 text-sm text-amber-100/80">
                            {message.explanation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <p className="text-sm text-indigo-300">AI is thinking...</p>
              )}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}
              className="border-t border-white/10 p-4"
            >
              <label htmlFor="conversation-message" className="mb-2 block text-sm text-slate-300">
                Your response
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="conversation-message"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Type your response here..."
                  disabled={loading}
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="rounded-xl bg-indigo-500 px-6 py-3 font-semibold hover:bg-indigo-400 disabled:opacity-50"
                >
                  Send
                </button>
              </div>
            </form>
          </section>
        )}

        {error && (
          <div role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-950/40 p-4 text-rose-200">
            {error}
          </div>
        )}

        <p className="mt-5 text-center text-sm text-slate-500">
          Tip: Try to answer in complete sentences. Your AI partner will help you improve.
        </p>
      </div>
    </main>
  );
}
