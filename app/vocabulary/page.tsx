
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { recordLearningActivity } from "@/lib/progress";
import { recordActivity } from "@/lib/activity";

type Word = {
  word: string;
  meaning: string;
  example: string;
  translation: string;
};

const vocabulary: Word[] = [
  {
    word: "Achieve",
    meaning: "To successfully reach a goal.",
    example: "I want to achieve my goals.",
    translation: "ಸಾಧಿಸು",
  },
  {
    word: "Confident",
    meaning: "Feeling sure about yourself or your abilities.",
    example: "She feels confident when speaking English.",
    translation: "ಆತ್ಮವಿಶ್ವಾಸಿ",
  },
  {
    word: "Improve",
    meaning: "To make something better.",
    example: "I practise every day to improve my English.",
    translation: "ಸುಧಾರಿಸು",
  },
  {
    word: "Curious",
    meaning: "Wanting to learn or know more about something.",
    example: "The curious student asked many questions.",
    translation: "ಕುತೂಹಲವುಳ್ಳ",
  },
  {
    word: "Opportunity",
    meaning: "A suitable chance to do something.",
    example: "Learning English can create new opportunities.",
    translation: "ಅವಕಾಶ",
  },
  {
    word: "Communicate",
    meaning: "To share information, thoughts, or feelings.",
    example: "We communicate with each other every day.",
    translation: "ಸಂವಹನ ಮಾಡು",
  },
  {
    word: "Patient",
    meaning: "Able to wait calmly without becoming upset.",
    example: "Be patient while learning a new language.",
    translation: "ತಾಳ್ಮೆಯುಳ್ಳ",
  },
  {
    word: "Explore",
    meaning: "To learn about or discover something.",
    example: "I like to explore new ideas.",
    translation: "ಅನ್ವೇಷಿಸು",
  },
  {
    word: "Grateful",
    meaning: "Feeling thankful for something.",
    example: "I am grateful for your help.",
    translation: "ಕೃತಜ್ಞ",
  },
  {
    word: "Reliable",
    meaning: "Able to be trusted or depended on.",
    example: "She is a reliable friend.",
    translation: "ವಿಶ್ವಾಸಾರ್ಹ",
  },
];

const SAVED_WORDS_KEY = "language-companion-saved-words";

const quizQuestions = [
  {
    question: 'What does "Achieve" mean?',
    options: [
      "To forget something",
      "To successfully reach a goal",
      "To wait for someone",
      "To explain a problem",
    ],
    answer: "To successfully reach a goal",
  },
  {
    question: 'What does "Curious" mean?',
    options: [
      "Wanting to learn or know more",
      "Feeling tired",
      "Being very angry",
      "Moving very quickly",
    ],
    answer: "Wanting to learn or know more",
  },
  {
    question: 'Which word means "to make something better"?',
    options: ["Explore", "Patient", "Improve", "Reliable"],
    answer: "Improve",
  },
  {
    question: 'What does "Grateful" mean?',
    options: [
      "Feeling thankful",
      "Feeling confused",
      "Feeling impatient",
      "Feeling nervous",
    ],
    answer: "Feeling thankful",
  },
  {
    question: 'Which word describes someone you can depend on?',
    options: ["Curious", "Reliable", "Confident", "Grateful"],
    answer: "Reliable",
  },
];

export default function VocabularyPage() {
  const router = useRouter();

  const [index, setIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [savedWords, setSavedWords] = useState<string[]>([]);
  const [mode, setMode] = useState<"learn" | "flashcards" | "quiz">("learn");
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [notice, setNotice] = useState("");
  const [isLoadingWords, setIsLoadingWords] = useState(true);
  const [isSavingWord, setIsSavingWord] = useState(false);

  // Load saved words from Supabase for logged-in users.
  // Otherwise, load them from localStorage.
  useEffect(() => {
    let cancelled = false;

    async function loadSavedWords() {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          throw userError;
        }

        if (user) {
          const { data, error } = await supabase
            .from("vocabulary")
            .select("word")
            .eq("user_id", user.id);

          if (error) {
            throw error;
          }

          if (!cancelled) {
            const words = (data ?? [])
              .map((item) => item.word)
              .filter(
                (word): word is string =>
                  typeof word === "string" &&
                  vocabulary.some((item) => item.word === word)
              );

            setSavedWords([...new Set(words)]);
          }
        } else {
          const saved = localStorage.getItem(SAVED_WORDS_KEY);

          if (saved) {
            const parsed: unknown = JSON.parse(saved);

            if (Array.isArray(parsed) && !cancelled) {
              setSavedWords(
                [...new Set(
                  parsed.filter(
                    (word): word is string =>
                      typeof word === "string" &&
                      vocabulary.some((item) => item.word === word)
                  )
                )]
              );
            }
          }
        }
      } catch (error) {
        console.error("Could not load saved vocabulary:", error);

        if (!cancelled) {
          setNotice(
            "Could not load saved words. Please refresh and try again."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingWords(false);
        }
      }
    }

    loadSavedWords();

    return () => {
      cancelled = true;
    };
  }, []);

  const currentWord = vocabulary[index];

  const savedVocabulary = vocabulary.filter((word) =>
    savedWords.includes(word.word)
  );

  const flashcardWord =
    savedVocabulary.length > 0
      ? savedVocabulary[index % savedVocabulary.length]
      : undefined;

  async function toggleSaved(word: string) {
    if (isSavingWord) return;

    setIsSavingWord(true);
    setNotice("");

    const alreadySaved = savedWords.includes(word);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (user) {
        if (alreadySaved) {
          const { error } = await supabase
            .from("vocabulary")
            .delete()
            .eq("user_id", user.id)
            .eq("word", word);

          if (error) throw error;
        } else {
          const vocabularyItem = vocabulary.find(
            (item) => item.word === word
          );

          if (!vocabularyItem) {
            throw new Error("Vocabulary word not found.");
          }

          const { error } = await supabase
            .from("vocabulary")
            .insert({
              user_id: user.id,
              word: vocabularyItem.word,
              meaning: vocabularyItem.meaning,
              example: vocabularyItem.example,
            });

          if (error) throw error;
        }
      } else {
        const updated = alreadySaved
          ? savedWords.filter((item) => item !== word)
          : [...savedWords, word];

        localStorage.setItem(
          SAVED_WORDS_KEY,
          JSON.stringify(updated)
        );
      }

      const updated = alreadySaved
        ? savedWords.filter((item) => item !== word)
        : [...savedWords, word];

      setSavedWords(updated);

      // Keep the flashcard index within the available saved words.
      if (updated.length === 0) {
        setIndex(0);
        setShowMeaning(false);
      } else if (index >= updated.length) {
        setIndex(updated.length - 1);
      }

      setNotice(
        alreadySaved
          ? "Word removed from favourites."
          : "Word saved to favourites!"
      );
    } catch (error) {
      console.error("Could not save vocabulary:", error);
      setNotice(
        "Could not update your saved word. Please check your connection and try again."
      );
    } finally {
      setIsSavingWord(false);
    }
  }

  async function finishLearning() {
  recordLearningActivity("/vocabulary", 5);
  await recordActivity("/vocabulary");
  setNotice("Great work! You earned 5 learning points.");
}

  function startQuiz() {
    setQuizIndex(0);
    setSelectedAnswer("");
    setQuizScore(0);
    setQuizFinished(false);
    setMode("quiz");
    setNotice("");
  }

  async function answerQuiz() {
    if (!selectedAnswer) return;

    const correct =
      selectedAnswer === quizQuestions[quizIndex].answer;
    const newScore = quizScore + (correct ? 1 : 0);

    setQuizScore(newScore);
    setSelectedAnswer("");

    if (quizIndex === quizQuestions.length - 1) {
      setQuizFinished(true);
recordLearningActivity("/vocabulary-quiz", newScore * 5);
await recordActivity("/vocabulary");
    } else {
      setQuizIndex((previous) => previous + 1);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-8 text-slate-900 md:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-indigo-600">
              GROW YOUR WORD POWER
            </p>
            <h1 className="mt-2 text-3xl font-bold md:text-4xl">
              📚 Vocabulary Builder
            </h1>
            <p className="mt-2 text-slate-600">
              Learn words, save favourites, and test your knowledge.
            </p>
          </div>

          <button
            onClick={() => router.push("/")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold hover:bg-slate-50"
          >
            ← Dashboard
          </button>
        </header>

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            onClick={() => {
              setMode("learn");
              setShowMeaning(false);
              setNotice("");
            }}
            className={`rounded-xl p-4 font-semibold ${
              mode === "learn"
                ? "bg-indigo-600 text-white"
                : "border bg-white text-slate-700"
            }`}
          >
            📖 Learn Words
          </button>

          <button
            onClick={() => {
              setMode("flashcards");
              setIndex(0);
              setShowMeaning(false);
              setNotice("");
            }}
            className={`rounded-xl p-4 font-semibold ${
              mode === "flashcards"
                ? "bg-indigo-600 text-white"
                : "border bg-white text-slate-700"
            }`}
          >
            🃏 Flashcards ({savedWords.length})
          </button>

          <button
            onClick={startQuiz}
            className={`rounded-xl p-4 font-semibold ${
              mode === "quiz"
                ? "bg-indigo-600 text-white"
                : "border bg-white text-slate-700"
            }`}
          >
            🧠 Take Quiz
          </button>
        </div>

        {mode === "learn" && (
          <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm md:p-8">
            <div className="mb-5 flex items-center justify-between">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
                Word {index + 1} of {vocabulary.length}
              </span>

              <button
                disabled={isSavingWord || isLoadingWords}
                onClick={() => toggleSaved(currentWord.word)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
              >
                {savedWords.includes(currentWord.word)
                  ? "⭐ Saved"
                  : "☆ Save Word"}
              </button>
            </div>

            <div className="py-8 text-center">
              <h2 className="text-4xl font-bold text-indigo-700">
                {currentWord.word}
              </h2>

              <p className="mt-3 text-slate-500">
                Kannada meaning: {currentWord.translation}
              </p>

              <div className="mt-6 rounded-xl bg-indigo-50 p-5 text-left">
                <p className="text-xs font-bold uppercase tracking-wide text-indigo-500">
                  Meaning
                </p>
                <p className="mt-2 text-lg text-slate-800">
                  {currentWord.meaning}
                </p>

                <p className="mt-5 text-xs font-bold uppercase tracking-wide text-indigo-500">
                  Example Sentence
                </p>
                <p className="mt-2 text-slate-800">
                  {currentWord.example}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3">
              <button
                disabled={index === 0}
                onClick={() => {
                  setIndex((previous) => previous - 1);
                  setShowMeaning(false);
                }}
                className="rounded-xl border px-5 py-3 font-semibold disabled:opacity-40"
              >
                ← Previous
              </button>

              <button
                onClick={finishLearning}
                className="rounded-xl bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700"
              >
                ✓ Practised Word
              </button>

              <button
                onClick={() => {
                  setIndex((previous) => (previous + 1) % vocabulary.length);
                  setShowMeaning(false);
                }}
                className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
              >
                Next Word →
              </button>
            </div>
          </section>
        )}

        {mode === "flashcards" && (
          <section className="rounded-2xl border border-purple-100 bg-white p-6 text-center shadow-sm md:p-8">
            <p className="text-sm font-semibold text-purple-600">
              SAVED WORDS REVIEW
            </p>

            {isLoadingWords ? (
              <p className="py-12 text-slate-600">
                Loading your saved words...
              </p>
            ) : savedWords.length === 0 ? (
              <div className="py-12">
                <p className="text-2xl">⭐</p>
                <h2 className="mt-3 text-xl font-bold">
                  No saved words yet
                </h2>
                <p className="mt-2 text-slate-600">
                  Save words in Learn Words mode to review them here.
                </p>
                <button
                  onClick={() => setMode("learn")}
                  className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white"
                >
                  Start Learning
                </button>
              </div>
            ) : (
              <>
                <p className="mt-3 text-sm text-slate-500">
                  Card {index + 1} of {savedVocabulary.length}
                </p>

                <button
                  onClick={() => setShowMeaning((previous) => !previous)}
                  className="mt-6 flex min-h-64 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50 p-6"
                >
                  <span className="text-3xl font-bold text-purple-700">
                    {flashcardWord?.word}
                  </span>

                  {showMeaning ? (
                    <>
                      <p className="mt-4 text-slate-800">
                        {flashcardWord?.meaning}
                      </p>
                      <p className="mt-3 text-sm text-slate-600">
                        {flashcardWord?.example}
                      </p>
                      <p className="mt-3 text-sm text-slate-600">
                        Kannada: {flashcardWord?.translation}
                      </p>
                    </>
                  ) : (
                    <p className="mt-4 text-sm text-purple-600">
                      Tap to reveal the meaning
                    </p>
                  )}
                </button>

                <div className="mt-5 flex justify-between gap-3">
                  <button
                    onClick={() => {
                      setIndex(
                        (previous) =>
                          (previous - 1 + savedVocabulary.length) %
                          savedVocabulary.length
                      );
                      setShowMeaning(false);
                    }}
                    className="rounded-xl border px-5 py-3 font-semibold"
                  >
                    ← Previous
                  </button>

                  <button
                    onClick={() => {
                      setIndex(
                        (previous) =>
                          (previous + 1) % savedVocabulary.length
                      );
                      setShowMeaning(false);
                    }}
                    className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white"
                  >
                    Next →
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {mode === "quiz" && (
          <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm md:p-8">
            {quizFinished ? (
              <div className="py-10 text-center">
                <p className="text-5xl">🏆</p>
                <h2 className="mt-4 text-2xl font-bold">
                  Quiz Completed!
                </h2>
                <p className="mt-3 text-lg text-indigo-700">
                  Your score: {quizScore} / {quizQuestions.length}
                </p>
                <p className="mt-2 text-slate-600">
                  You earned {quizScore * 5} points based on correct answers.
                </p>

                <button
                  onClick={startQuiz}
                  className="mt-6 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <>
                <p className="text-sm font-semibold text-indigo-600">
                  QUESTION {quizIndex + 1} OF {quizQuestions.length}
                </p>

                <h2 className="mt-4 text-xl font-bold">
                  {quizQuestions[quizIndex].question}
                </h2>

                <div className="mt-6 space-y-3">
                  {quizQuestions[quizIndex].options.map((option) => (
                    <button
                      key={option}
                      onClick={() => setSelectedAnswer(option)}
                      className={`w-full rounded-xl border p-4 text-left text-sm font-medium ${
                        selectedAnswer === option
                          ? "border-indigo-500 bg-indigo-50 text-indigo-800"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>

                <button
                  onClick={answerQuiz}
                  disabled={!selectedAnswer}
                  className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-40"
                >
                  {quizIndex === quizQuestions.length - 1
                    ? "Finish Quiz"
                    : "Next Question →"}
                </button>
              </>
            )}
          </section>
        )}

        {notice && (
          <p
            role="status"
            className="mt-5 rounded-xl bg-green-50 p-4 text-sm font-medium text-green-800"
          >
            {notice}
          </p>
        )}

        <footer className="mt-8 flex flex-wrap gap-3">
          <button
            onClick={() => router.push("/learning-history")}
            className="rounded-xl border bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-50"
          >
            📅 Learning History
          </button>

          <button
            onClick={() => router.push("/achievements")}
            className="rounded-xl border bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-50"
          >
            🏆 Achievements
          </button>
        </footer>
      </div>
    </main>
  );
}
