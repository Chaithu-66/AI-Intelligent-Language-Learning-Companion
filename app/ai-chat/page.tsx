"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { recordChatActivity } from "@/lib/progress";
import { recordActivity } from "@/lib/activity";

const PROFILE_KEY = "language-companion-profile";

const languages = [
  { name: "English", code: "en", voiceCode: "en-US", greeting: "Hi! 👋 I'm your AI language companion. Let's practise together. How was your day?" },
  { name: "Hindi", code: "hi", voiceCode: "hi-IN", greeting: "नमस्ते! 👋 आइए, हिंदी में बातचीत का अभ्यास करें। आपका दिन कैसा रहा?" },
  { name: "Kannada", code: "kn", voiceCode: "kn-IN", greeting: "ನಮಸ್ಕಾರ! 👋 ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡೋಣ. ನಿಮ್ಮ ದಿನ ಹೇಗಿತ್ತು?" },
  { name: "Telugu", code: "te", voiceCode: "te-IN", greeting: "నమస్కారం! 👋 తెలుగులో మాట్లాడటం అభ్యసిద్దాం. మీ రోజు ఎలా గడిచింది?" },
  { name: "Tamil", code: "ta", voiceCode: "ta-IN", greeting: "வணக்கம்! 👋 தமிழில் பேசிப் பழகுவோம். உங்கள் நாள் எப்படி இருந்தது?" },
  { name: "French", code: "fr", voiceCode: "fr-FR", greeting: "Bonjour ! 👋 Pratiquons le français ensemble. Comment s'est passée votre journée ?" },
  { name: "Spanish", code: "es", voiceCode: "es-ES", greeting: "¡Hola! 👋 Practiquemos español juntos. ¿Cómo estuvo tu día?" },
  { name: "German", code: "de", voiceCode: "de-DE", greeting: "Hallo! 👋 Lass uns gemeinsam Deutsch üben. Wie war dein Tag?" },
];

type ChatMessage =
  | { id: number; type: "user"; text: string }
  | { id: number; type: "ai"; text: string }
  | {
      id: number;
      type: "feedback";
      original: string;
      corrected: string;
      explanation: string;
      hasGrammarError: boolean;
    };

type ProfileSettings = {
  displayName: string;
  targetLanguage: string;
  difficulty: string;
};

const defaultProfile: ProfileSettings = {
  displayName: "",
  targetLanguage: "English",
  difficulty: "Beginner",
};

export default function AIChat() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [languageCode, setLanguageCode] = useState("en");
  const [profile, setProfile] = useState<ProfileSettings>(defaultProfile);

  const selectedLanguage =
    languages.find((language) => language.code === languageCode) ??
    languages[0];

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        const language = languages.find(
          (item) => item.name === parsed.targetLanguage
        );

        setProfile({
          displayName:
            typeof parsed.displayName === "string"
              ? parsed.displayName
              : "",
          targetLanguage: language?.name ?? "English",
          difficulty: [
            "Beginner",
            "Intermediate",
            "Advanced",
          ].includes(parsed.difficulty)
            ? parsed.difficulty
            : "Beginner",
        });

        if (language) {
          setLanguageCode(language.code);
        }
      }
    } catch (error) {
      console.error("Could not load profile settings:", error);
    }
  }, []);

  const startVoiceInput = () => {
    const browserWindow = window as Window & {
      SpeechRecognition?: new () => any;
      webkitSpeechRecognition?: new () => any;
    };

    const SpeechRecognition =
      browserWindow.SpeechRecognition ||
      browserWindow.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition is unavailable. Please try Google Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = selectedLanguage.voiceCode;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event: any) => {
      let transcript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      if (transcript.trim()) {
        setMessage(transcript.trim());
      }
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      console.warn("Speech recognition error:", event.error);
    };

    recognition.onend = () => setIsListening(false);

    try {
      recognition.start();
    } catch (error) {
      setIsListening(false);
      console.warn("Could not start recognition:", error);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || isLoading) return;

    const userMessage = message.trim();

    setMessages((previous) => [
      ...previous,
      { id: Date.now(), type: "user", text: userMessage },
    ]);

    setMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          language: selectedLanguage.name,
          languageCode: selectedLanguage.code,
          difficulty: profile.difficulty,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      recordChatActivity(5);

await recordActivity("/ai-chat");

window.dispatchEvent(new Event("learning-progress-updated"));

      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          type: "feedback",
          original: userMessage,
          corrected:
            typeof data.correctedSentence === "string"
              ? data.correctedSentence
              : userMessage,
          explanation:
            typeof data.explanation === "string"
              ? data.explanation
              : "Keep practising!",
          hasGrammarError: Boolean(data.hasGrammarError),
        },
        {
          id: Date.now() + 2,
          type: "ai",
          text:
            typeof data.reply === "string"
              ? data.reply
              : "Let's continue practising!",
        },
      ]);
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 3,
          type: "ai",
          text:
            error instanceof Error
              ? `Sorry, ${error.message}`
              : "Sorry, I couldn't respond right now.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="flex items-center gap-4 border-b bg-white px-6 py-5">
        <button
          onClick={() => router.back()}
          className="text-2xl text-slate-600"
          aria-label="Go back"
        >
          ←
        </button>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-2xl">
          🤖
        </div>

        <div>
          <h1 className="font-bold text-slate-900">
            AI Language Companion
          </h1>
          <p className="text-sm text-green-500">● Online</p>
          <p className="text-xs text-slate-500">
            {profile.difficulty} · {selectedLanguage.name}
          </p>
        </div>

        <button
          onClick={() => router.push("/profile")}
          className="ml-auto text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          ⚙ Settings
        </button>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-145px)] max-w-2xl flex-col px-5 py-6">
        <div className="mb-5 rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
          <label
            htmlFor="practice-language"
            className="mb-2 block text-sm font-bold text-slate-800"
          >
            🌍 Choose your practice language
          </label>

          <select
            id="practice-language"
            value={languageCode}
            disabled={isLoading || isListening}
            onChange={(event) => {
              const code = event.target.value;
              setLanguageCode(code);

              const selected = languages.find(
                (item) => item.code === code
              );

              if (selected) {
                setProfile((previous) => ({
                  ...previous,
                  targetLanguage: selected.name,
                }));
              }

              setMessages([]);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-800 outline-none focus:border-indigo-500"
          >
            {languages.map((language) => (
              <option key={language.code} value={language.code}>
                {language.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
            AI
          </div>

          <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-700">
              {selectedLanguage.greeting}
            </p>
          </div>
        </div>

        {messages.map((msg) => {
          if (msg.type === "user") {
            return (
              <div key={msg.id} className="mt-5 flex justify-end">
                <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-indigo-600 p-4 text-white shadow-sm">
                  <p className="text-sm">{msg.text}</p>
                </div>
              </div>
            );
          }

          if (msg.type === "ai") {
            return (
              <div key={msg.id} className="mt-5 flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
                  AI
                </div>

                <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-white p-4 text-slate-700 shadow-sm">
                  <p className="text-sm leading-6">{msg.text}</p>
                </div>
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className="mt-5 overflow-hidden rounded-2xl border border-green-200 bg-white shadow-sm"
            >
              <div
                className={`border-b px-5 py-4 ${
                  msg.hasGrammarError
                    ? "border-green-100 bg-green-50"
                    : "border-blue-100 bg-blue-50"
                }`}
              >
                <h2
                  className={`text-sm font-bold tracking-wide ${
                    msg.hasGrammarError
                      ? "text-green-700"
                      : "text-blue-700"
                  }`}
                >
                  {msg.hasGrammarError
                    ? "✅ GRAMMAR CORRECTION"
                    : "📝 SENTENCE REVIEW"}
                </h2>

                <p className="mt-1 text-xs text-slate-600">
                  Review your sentence and learn from the feedback.
                </p>
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Original Sentence
                  </p>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-sm text-slate-700">
                      {msg.original}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Corrected Sentence
                  </p>
                  <div className="rounded-xl bg-green-50 p-3">
                    <p className="text-sm font-semibold text-green-800">
                      {msg.corrected}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Explanation
                  </p>
                  <div className="rounded-xl bg-indigo-50 p-3">
                    <p className="text-sm leading-6 text-indigo-900">
                      {msg.explanation}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="mt-5 rounded-2xl bg-white p-4 text-sm text-slate-500 shadow-sm">
            🤖 Checking your sentence and preparing feedback...
          </div>
        )}

        <div className="flex-1" />

        <div className="mt-6 flex items-center gap-2 rounded-2xl border bg-white p-2 shadow-sm">
          <input
            type="text"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void sendMessage();
            }}
            placeholder={`Type in ${selectedLanguage.name}...`}
            disabled={isLoading}
            className="flex-1 bg-white px-3 py-3 text-sm text-blue-900 outline-none placeholder:text-slate-400"
          />

          <button
            onClick={() => void sendMessage()}
            disabled={isLoading || !message.trim()}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            ➤
          </button>
        </div>

        <button
          type="button"
          onClick={startVoiceInput}
          disabled={isLoading || isListening}
          className="mx-auto mt-4 flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
        >
          {isListening
            ? "🔴 Listening... Speak now"
            : "🎤 Practice Speaking"}
        </button>
      </section>
    </main>
  );
}