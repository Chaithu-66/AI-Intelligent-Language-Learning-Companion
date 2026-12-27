
"use client";

import { useEffect, useState } from "react";

type Language = "English" | "Kannada" | "Hindi" | "Telugu" | "Tamil";

const languageSettings: Record<
  Language,
  { code: string; sentences: { text: string; level: string }[] }
> = {
  English: {
    code: "en-IN",
    sentences: [
      { text: "Hello, how are you?", level: "Beginner" },
      { text: "I am learning English every day.", level: "Beginner" },
      { text: "Could you please help me?", level: "Beginner" },
      { text: "I would like to improve my communication skills.", level: "Intermediate" },
      { text: "Practice makes progress, even when learning feels difficult.", level: "Intermediate" },
      { text: "I am confident that consistent practice will improve my fluency.", level: "Advanced" },
    ],
  },
  Kannada: {
    code: "kn-IN",
    sentences: [
      { text: "ನಮಸ್ಕಾರ, ನೀವು ಹೇಗಿದ್ದೀರಿ?", level: "Beginner" },
      { text: "ನಾನು ಪ್ರತಿದಿನ ಕನ್ನಡ ಕಲಿಯುತ್ತಿದ್ದೇನೆ.", level: "Beginner" },
      { text: "ದಯವಿಟ್ಟು ನನಗೆ ಸಹಾಯ ಮಾಡುತ್ತೀರಾ?", level: "Beginner" },
      { text: "ನನ್ನ ಸಂವಹನ ಕೌಶಲ್ಯಗಳನ್ನು ಸುಧಾರಿಸಲು ನಾನು ಬಯಸುತ್ತೇನೆ.", level: "Intermediate" },
      { text: "ನಿರಂತರ ಅಭ್ಯಾಸವು ನಮ್ಮ ಜ್ಞಾನವನ್ನು ಹೆಚ್ಚಿಸುತ್ತದೆ.", level: "Intermediate" },
      { text: "ನಾನು ಪ್ರತಿದಿನ ಅಭ್ಯಾಸ ಮಾಡುವ ಮೂಲಕ ಉತ್ತಮವಾಗಿ ಮಾತನಾಡಲು ಬಯಸುತ್ತೇನೆ.", level: "Advanced" },
    ],
  },
  Hindi: {
    code: "hi-IN",
    sentences: [
      { text: "नमस्ते, आप कैसे हैं?", level: "Beginner" },
      { text: "मैं हर दिन हिंदी सीख रही हूँ।", level: "Beginner" },
      { text: "क्या आप कृपया मेरी मदद कर सकते हैं?", level: "Beginner" },
      { text: "मैं अपने बातचीत के कौशल को बेहतर बनाना चाहती हूँ।", level: "Intermediate" },
      { text: "नियमित अभ्यास से हमारी भाषा बेहतर होती है।", level: "Intermediate" },
      { text: "मुझे विश्वास है कि लगातार अभ्यास से मेरा आत्मविश्वास बढ़ेगा।", level: "Advanced" },
    ],
  },
  Telugu: {
    code: "te-IN",
    sentences: [
      { text: "నమస్కారం, మీరు ఎలా ఉన్నారు?", level: "Beginner" },
      { text: "నేను ప్రతిరోజూ తెలుగు నేర్చుకుంటున్నాను.", level: "Beginner" },
      { text: "దయచేసి నాకు సహాయం చేయగలరా?", level: "Beginner" },
      { text: "నా సంభాషణ నైపుణ్యాలను మెరుగుపరచుకోవాలనుకుంటున్నాను.", level: "Intermediate" },
      { text: "నిరంతర సాధన మన భాషా నైపుణ్యాలను పెంచుతుంది.", level: "Intermediate" },
      { text: "ప్రతిరోజూ సాధన చేయడం ద్వారా నేను ధైర్యంగా మాట్లాడగలను.", level: "Advanced" },
    ],
  },
  Tamil: {
    code: "ta-IN",
    sentences: [
      { text: "வணக்கம், நீங்கள் எப்படி இருக்கிறீர்கள்?", level: "Beginner" },
      { text: "நான் ஒவ்வொரு நாளும் தமிழ் கற்கிறேன்.", level: "Beginner" },
      { text: "தயவுசெய்து எனக்கு உதவ முடியுமா?", level: "Beginner" },
      { text: "எனது தொடர்புத் திறன்களை மேம்படுத்த விரும்புகிறேன்.", level: "Intermediate" },
      { text: "தொடர்ந்து பயிற்சி செய்வது நமது திறனை மேம்படுத்தும்.", level: "Intermediate" },
      { text: "தினமும் பயிற்சி செய்வதால் நான் நம்பிக்கையுடன் பேச முடியும்.", level: "Advanced" },
    ],
  },
};

type RecognitionResult = {
  transcript: string;
  isFinal: boolean;
};

type RecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<ArrayLike<RecognitionResult>>;
};

type RecognitionErrorEvent = {
  error: string;
};

type RecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecognitionConstructor = new () => RecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

function normalize(text: string) {
  return text
    .toLocaleLowerCase()
    .normalize("NFC")
    .replace(/[.,!?;:'"()[\]{}।॥،؛؟]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function compareSpeech(target: string, spoken: string) {
  const targetWords = normalize(target).split(" ").filter(Boolean);
  const spokenWords = normalize(spoken).split(" ").filter(Boolean);

  if (!targetWords.length || !spokenWords.length) {
    return { percentage: 0, missing: targetWords };
  }

  const dp = Array.from(
    { length: targetWords.length + 1 },
    () => Array<number>(spokenWords.length + 1).fill(0)
  );

  for (let i = 1; i <= targetWords.length; i++) {
    for (let j = 1; j <= spokenWords.length; j++) {
      dp[i][j] =
        targetWords[i - 1] === spokenWords[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  const matched = dp[targetWords.length][spokenWords.length];
  const percentage = Math.round((matched / targetWords.length) * 100);
  const missing = targetWords.filter((word) => !spokenWords.includes(word));

  return { percentage, missing };
}

export default function PronunciationPracticePage() {
  const [language, setLanguage] = useState<Language>("English");
  const [index, setIndex] = useState(0);
  const [spoken, setSpoken] = useState("");
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    percentage: number;
    missing: string[];
  } | null>(null);

  const current = languageSettings[language].sentences[index];
  const languageCode = languageSettings[language].code;

  useEffect(() => {
    const speechWindow = window as SpeechWindow;
    setSupported(
      Boolean(
        speechWindow.SpeechRecognition ||
        speechWindow.webkitSpeechRecognition
      )
    );
  }, []);

  function changeLanguage(value: Language) {
    if (listening) return;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setLanguage(value);
    setIndex(0);
    setSpoken("");
    setResult(null);
    setError("");
  }

  function listenToExample() {
    if (!("speechSynthesis" in window)) {
      setError("Speech playback is not supported by this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(current.text);
    utterance.lang = languageCode;
    utterance.rate = 0.85;

    utterance.onerror = () => {
      setError("Could not play the example. Check whether a voice is available for this language.");
    };

    window.speechSynthesis.speak(utterance);
    setError("");
  }

  function startListening() {
    const speechWindow = window as SpeechWindow;
    const Recognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setSupported(false);
      setError("Speech recognition is not supported. Please use an updated version of Google Chrome.");
      return;
    }

    setError("");
    setSpoken("");
    setResult(null);

    const recognition = new Recognition();
    recognition.lang = languageCode;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((item) => item[0]?.transcript || "")
        .join(" ")
        .trim();

      setSpoken(transcript);
      setResult(compareSpeech(current.text, transcript));
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed") {
        setError("Microphone permission was denied. Allow microphone access in browser settings.");
      } else if (event.error === "no-speech") {
        setError("No speech was detected. Please try again.");
      } else {
        setError(`Speech recognition error: ${event.error}. Please try again.`);
      }
    };

    recognition.onend = () => setListening(false);

    try {
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setError("Could not start the microphone. Please try again.");
    }
  }

  function nextPractice() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setIndex((previous) => (previous + 1) % languageSettings[language].sentences.length);
    setSpoken("");
    setResult(null);
    setError("");
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <a href="/" className="text-sm text-indigo-300 hover:text-indigo-200">
          ← Back to Dashboard
        </a>

        <header className="mt-5 rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-900 to-slate-900 p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">
            Listen • Speak • Improve
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            🎤 Pronunciation Practice
          </h1>
          <p className="mt-3 text-slate-300">
            Choose a language, listen to the example, speak the sentence, and compare the recognized words.
          </p>
        </header>

        <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900 p-5 sm:p-7">
          <label htmlFor="practice-language" className="mb-2 block text-sm font-semibold text-slate-300">
            Choose your practice language
          </label>

          <select
            id="practice-language"
            value={language}
            onChange={(e) => changeLanguage(e.target.value as Language)}
            disabled={listening}
            className="w-full rounded-xl border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none focus:border-indigo-400"
          >
            {Object.keys(languageSettings).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-full bg-indigo-950 px-3 py-1 text-sm text-indigo-200">
              {current.level}
            </span>
            <span className="text-sm text-slate-400">
              Practice {index + 1} of {languageSettings[language].sentences.length}
            </span>
          </div>

          <h2 className="mt-6 text-2xl font-semibold leading-relaxed sm:text-3xl">
            {current.text}
          </h2>

          <p className="mt-3 text-sm text-slate-400">
            Listen to the sentence first. Then repeat it using your own voice.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              onClick={listenToExample}
              className="rounded-xl border border-indigo-400/40 bg-indigo-950 px-5 py-3 font-semibold hover:bg-indigo-900"
            >
              🔊 Listen to Example
            </button>

            <button
              onClick={startListening}
              disabled={listening}
              className="rounded-xl bg-indigo-500 px-5 py-3 font-semibold hover:bg-indigo-400 disabled:opacity-50"
            >
              {listening ? "🎙️ Listening... Speak now" : "🎤 Start Speaking"}
            </button>
          </div>

          <div className="mt-5 rounded-xl border border-white/10 bg-slate-800 p-4">
            <p className="text-sm font-semibold text-slate-300">
              What we heard
            </p>
            <p className="mt-2 min-h-7 text-lg">
              {spoken || "Your recognized speech will appear here."}
            </p>
          </div>

          {result && (
            <div className="mt-5 rounded-xl border border-white/10 bg-slate-800 p-5">
              <p className="text-sm text-slate-400">
                Word-match score (not a true pronunciation score)
              </p>

              <div className="mt-2 flex items-center gap-4">
                <span className="text-4xl font-bold text-indigo-300">
                  {result.percentage}%
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-700">
                  <div
                    className="h-full rounded-full bg-indigo-400 transition-all"
                    style={{ width: `${result.percentage}%` }}
                  />
                </div>
              </div>

              <p className="mt-4 font-medium">
                {result.percentage === 100
                  ? "🎉 All target words were recognized in order!"
                  : result.percentage >= 70
                    ? "👍 Good effort! Practise again to improve."
                    : "💪 Listen to the example and try again."}
              </p>

              {result.missing.length > 0 && (
                <p className="mt-2 text-sm text-amber-200">
                  Words to practise: {result.missing.join(", ")}
                </p>
              )}

              <p className="mt-3 text-xs text-slate-400">
                This score compares recognized words and their order. Browser speech recognition may mishear words. It does not directly measure accent or pronunciation accuracy.
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-950/40 p-4 text-sm text-rose-200">
              {error}
            </div>
          )}

          {!supported && (
            <p className="mt-4 text-sm text-amber-200">
              Use an updated Chrome browser for speech recognition.
            </p>
          )}

          <button
            onClick={nextPractice}
            disabled={listening}
            className="mt-6 w-full rounded-xl border border-white/10 px-5 py-3 font-semibold hover:bg-slate-800 disabled:opacity-50"
          >
            Next Practice →
          </button>
        </section>

        <p className="mt-5 text-center text-sm text-slate-500">
          Tip: Speak clearly in a quiet place. Voice availability depends on your browser and device.
        </p>
      </div>
    </main>
  );
}
