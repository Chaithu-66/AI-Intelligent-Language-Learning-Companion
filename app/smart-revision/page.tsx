
"use client";

import { useEffect, useState } from "react";

type Word = {
  word: string;
  meaning: string;
  example: string;
  translation: string;
};

const SAVED_WORDS_KEY = "language-companion-saved-words";
const REVISION_KEY = "language-companion-smart-revision";

const vocabulary: Word[] = [
  {
    word: "Achieve",
    meaning: "To successfully complete something.",
    example: "I want to achieve my goals.",
    translation: "To succeed in doing something.",
  },
  {
    word: "Confident",
    meaning: "Believing in your own abilities.",
    example: "She is confident during presentations.",
    translation: "Feeling sure about yourself.",
  },
  {
    word: "Improve",
    meaning: "To make something better.",
    example: "I practise daily to improve my English.",
    translation: "To become better.",
  },
  {
    word: "Curious",
    meaning: "Wanting to learn or know more.",
    example: "He is curious about artificial intelligence.",
    translation: "Eager to learn something.",
  },
  {
    word: "Opportunity",
    meaning: "A suitable chance to do something.",
    example: "This internship is a great opportunity.",
    translation: "A chance to do something.",
  },
  {
    word: "Communicate",
    meaning: "To share information or ideas with others.",
    example: "We communicate in English every day.",
    translation: "To exchange information.",
  },
  {
    word: "Patient",
    meaning: "Able to wait calmly without becoming upset.",
    example: "Be patient while learning a new language.",
    translation: "Able to wait calmly.",
  },
  {
    word: "Explore",
    meaning: "To discover or learn about something.",
    example: "I want to explore new ideas.",
    translation: "To discover something new.",
  },
  {
    word: "Grateful",
    meaning: "Feeling thankful for something.",
    example: "I am grateful for your help.",
    translation: "Feeling thankful.",
  },
  {
    word: "Reliable",
    meaning: "Able to be trusted or depended on.",
    example: "She is a reliable team member.",
    translation: "Someone or something you can trust.",
  },
];

type RevisionRecord = {
  known: string[];
  needsPractice: string[];
};

export default function SmartRevisionPage() {
  const [words, setWords] = useState<Word[]>([]);
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [record, setRecord] = useState<RevisionRecord>({
    known: [],
    needsPractice: [],
  });
  const [loaded, setLoaded] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(SAVED_WORDS_KEY);
      const savedNames: string[] = savedRaw
        ? JSON.parse(savedRaw)
        : [];

      const savedVocabulary = vocabulary.filter((item) =>
        savedNames.some(
          (name) =>
            name.toLowerCase() === item.word.toLowerCase()
        )
      );

      const previousRaw = localStorage.getItem(REVISION_KEY);
      const previous: RevisionRecord = previousRaw
        ? JSON.parse(previousRaw)
        : { known: [], needsPractice: [] };

      setWords(savedVocabulary);
      setRecord({
        known: Array.isArray(previous.known) ? previous.known : [],
        needsPractice: Array.isArray(previous.needsPractice)
          ? previous.needsPractice
          : [],
      });
    } catch {
      setWords([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  const currentWord = words[index];

  function saveRecord(updated: RevisionRecord) {
    setRecord(updated);
    try {
      localStorage.setItem(REVISION_KEY, JSON.stringify(updated));
    } catch {
      // Revision can continue even if browser storage is unavailable.
    }
  }

  function answer(remembered: boolean) {
    if (!currentWord) return;

    const word = currentWord.word;
    const updated: RevisionRecord = {
      known: record.known.filter((item) => item !== word),
      needsPractice: record.needsPractice.filter(
        (item) => item !== word
      ),
    };

    if (remembered) {
      updated.known.push(word);
    } else {
      updated.needsPractice.push(word);
    }

    saveRecord(updated);
    setShowAnswer(false);

    if (index + 1 < words.length) {
      setIndex(index + 1);
    } else {
      setFinished(true);
    }
  }

  function restartRevision() {
    const practiceWords = words.filter((word) =>
      record.needsPractice.includes(word.word)
    );

    const nextSession = practiceWords.length > 0 ? practiceWords : words;

    setWords([...nextSession]);
    setIndex(0);
    setShowAnswer(false);
    setFinished(false);
  }

  if (!loaded) {
    return (
      <main className="min-h-screen bg-slate-50 p-8 text-slate-800">
        Loading Smart Revision...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-800 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <a
          href="/"
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Dashboard
        </a>

        <header className="mb-8 mt-5">
          <p className="text-sm font-semibold uppercase tracking-wider text-violet-700">
            Learn • Remember • Improve
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            🧠 Smart Revision
          </h1>
          <p className="mt-3 text-slate-600">
            Test your memory, review meanings, and practise words
            you have saved in your Vocabulary section.
          </p>
        </header>

        <div className="mb-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">Remembered</p>
            <p className="mt-1 text-2xl font-bold text-green-700">
              {record.known.length}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">Needs practice</p>
            <p className="mt-1 text-2xl font-bold text-orange-600">
              {record.needsPractice.length}
            </p>
          </div>
        </div>

        {words.length === 0 ? (
          <section className="rounded-2xl border bg-white p-8 text-center shadow-sm">
            <div className="text-5xl">📚</div>
            <h2 className="mt-4 text-xl font-bold">
              No saved words to revise yet
            </h2>
            <p className="mt-3 text-slate-600">
              Open Vocabulary, save some words, and return here
              to test your memory.
            </p>
            <a
              href="/vocabulary"
              className="mt-6 inline-block rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
            >
              Go to Vocabulary
            </a>
          </section>
        ) : finished ? (
          <section className="rounded-2xl border bg-white p-8 text-center shadow-sm">
            <div className="text-5xl">🎉</div>
            <h2 className="mt-4 text-2xl font-bold">
              Revision session complete!
            </h2>
            <p className="mt-3 text-slate-600">
              You remembered {record.known.filter((word) =>
                words.some((item) => item.word === word)
              ).length} word(s) in your saved revision record.
            </p>
            <p className="mt-2 text-slate-600">
              Keep practising the words that are difficult to remember.
            </p>
            <button
              onClick={restartRevision}
              className="mt-6 rounded-xl bg-violet-700 px-5 py-3 font-semibold text-white hover:bg-violet-800"
            >
              Revise Again
            </button>
          </section>
        ) : currentWord ? (
          <section className="rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-violet-800">
                Flashcard Revision
              </span>
              <span className="text-sm text-slate-500">
                Word {index + 1} of {words.length}
              </span>
            </div>

            <div
              className="mb-6 h-2 overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-valuenow={index + 1}
              aria-valuemin={0}
              aria-valuemax={words.length}
            >
              <div
                className="h-full rounded-full bg-violet-600 transition-all"
                style={{
                  width: `${((index + 1) / words.length) * 100}%`,
                }}
              />
            </div>

            <div className="rounded-2xl bg-violet-50 px-4 py-10 text-center sm:px-8">
              <p className="text-sm text-violet-700">
                What does this word mean?
              </p>
              <h2 className="mt-4 text-4xl font-bold text-slate-900">
                {currentWord.word}
              </h2>

              {showAnswer ? (
                <div className="mt-6 text-left">
                  <p className="font-semibold text-slate-800">
                    Meaning
                  </p>
                  <p className="mt-1 text-slate-700">
                    {currentWord.meaning}
                  </p>
                  <p className="mt-5 font-semibold text-slate-800">
                    Example
                  </p>
                  <p className="mt-1 italic text-slate-700">
                    “{currentWord.example}”
                  </p>
                  <p className="mt-3 text-sm text-slate-600">
                    {currentWord.translation}
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-slate-600">
                  Try to remember the meaning before revealing it.
                </p>
              )}
            </div>

            {!showAnswer ? (
              <button
                onClick={() => setShowAnswer(true)}
                className="mt-6 w-full rounded-xl bg-violet-700 px-5 py-3 font-semibold text-white hover:bg-violet-800"
              >
                Show Meaning
              </button>
            ) : (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => answer(false)}
                  className="rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 font-semibold text-orange-800 hover:bg-orange-100"
                >
                  ↻ Need More Practice
                </button>
                <button
                  onClick={() => answer(true)}
                  className="rounded-xl border border-green-300 bg-green-50 px-4 py-3 font-semibold text-green-800 hover:bg-green-100"
                >
                  ✓ I Remembered
                </button>
              </div>
            )}

            <p className="mt-5 text-center text-sm text-slate-500">
              Be honest with yourself. Mark a word as remembered only
              if you recalled its meaning before revealing the answer.
            </p>
          </section>
        ) : null}
      </div>
    </main>
  );
}
