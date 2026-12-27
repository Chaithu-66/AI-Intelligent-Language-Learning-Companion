
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const challenges = [
  {
    words: ["every", "plays", "cricket", "Sunday", "brother", "My"],
    answer: "My brother plays cricket every Sunday.",
    explanation: "Use subject + verb + object, followed by the time expression.",
  },
  {
    words: ["is", "beautiful", "The", "garden"],
    answer: "The garden is beautiful.",
    explanation: "The subject 'The garden' is followed by 'is' and its description.",
  },
  {
    words: ["are", "They", "English", "learning"],
    answer: "They are learning English.",
    explanation: "Use subject + are + verb ending in -ing + object.",
  },
  {
    words: ["yesterday", "visited", "We", "museum", "the"],
    answer: "We visited the museum yesterday.",
    explanation: "Use the subject, past-tense verb, object, and time expression.",
  },
  {
    words: ["morning", "early", "wakes", "She", "up", "every"],
    answer: "She wakes up early every morning.",
    explanation: "With 'she', use 'wakes' in the simple present tense.",
  },
  {
    words: ["happy", "I", "today", "feel"],
    answer: "I feel happy today.",
    explanation: "The sentence uses subject + verb + adjective + time expression.",
  },
  {
    words: ["books", "reading", "enjoy", "I"],
    answer: "I enjoy reading books.",
    explanation: "After 'enjoy', use a verb ending in -ing.",
  },
  {
    words: ["help", "should", "others", "We"],
    answer: "We should help others.",
    explanation: "Use subject + should + base verb + object.",
  },
  {
    words: ["the", "will", "tomorrow", "exam", "write", "I"],
    answer: "I will write the exam tomorrow.",
    explanation: "Use subject + will + base verb, followed by the object and time.",
  },
  {
    words: ["hard", "success", "work", "for", "We"],
    answer: "We work hard for success.",
    explanation: "The subject comes first, followed by the verb and the remaining phrase.",
  },
];

function shuffle<T,>(items: T[], seed: number): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = (i * 7 + seed * 3 + 2) % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function SentenceBuilderPage() {
  const [round, setRound] = useState(0);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const activityRecordedRef = useRef(false);

  useEffect(() => {
    if (!finished || activityRecordedRef.current) return;

    let cancelled = false;

    async function saveProgress() {
      activityRecordedRef.current = true;
      setSaving(true);
      setSaveMessage("");

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!user) throw new Error("Please log in to save your progress.");

        const today = getDateKey(new Date());
        const route = "/sentence-builder";

        // Save today's challenge result.
        const { error: learningError } = await supabase
          .from("learning_progress")
          .upsert(
            {
              user_id: user.id,
              challenge_date: today,
              challenge_name: "Sentence Builder",
              completed: true,
              score,
            },
            {
              onConflict: "user_id,challenge_date,challenge_name",
            }
          );

        if (learningError) throw learningError;

        // Get existing user progress.
        const { data: existing, error: readError } = await supabase
          .from("user_progress")
          .select(
            "completed, points, sessions, current_streak, longest_streak, activity_dates"
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (readError) throw readError;

        const completed: string[] = Array.isArray(existing?.completed)
          ? existing.completed
          : [];

        const activityDates: string[] = Array.isArray(existing?.activity_dates)
          ? existing.activity_dates
          : [];

        const isFirstCompletion = !completed.includes(route);

        const updatedDates = Array.from(
          new Set([...activityDates, today])
        ).sort();

        // Calculate current learning streak.
        let currentStreak = 0;
        const dateSet = new Set(updatedDates);
        const cursor = new Date(`${today}T12:00:00`);

        while (dateSet.has(getDateKey(cursor))) {
          currentStreak++;
          cursor.setDate(cursor.getDate() - 1);
        }

        const longestStreak = Math.max(
          existing?.longest_streak ?? 0,
          currentStreak
        );

        const { error: updateError } = await supabase
          .from("user_progress")
          .upsert(
            {
              user_id: user.id,
              completed: isFirstCompletion
                ? [...completed, route]
                : completed,
              points:
                (existing?.points ?? 0) +
                (isFirstCompletion ? score : 0),
              sessions:
                (existing?.sessions ?? 0) +
                (isFirstCompletion ? 1 : 0),
              current_streak: currentStreak,
              longest_streak: longestStreak,
              activity_dates: updatedDates,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );

        if (updateError) throw updateError;

        // Record activity in activity_log.
        const { error: activityError } = await supabase
          .from("activity_log")
          .upsert(
            {
              user_id: user.id,
              activity_date: today,
              route,
            },
            {
              onConflict: "user_id,activity_date,route",
            }
          );

        if (activityError) throw activityError;

        if (!cancelled) {
          setSaveMessage(
            "Your Sentence Builder progress was saved successfully!"
          );
          window.dispatchEvent(new Event("learning-progress-updated"));
        }
      } catch (error) {
        console.error("Sentence Builder save error:", error);

        if (!cancelled) {
          setSaveMessage(
            error instanceof Error
              ? `Could not save progress: ${error.message}`
              : "Could not save your progress. Please try again."
          );
          activityRecordedRef.current = false;
        }
      } finally {
        if (!cancelled) setSaving(false);
      }
    }

    saveProgress();

    return () => {
      cancelled = true;
    };
  }, [finished, score]);

  const challenge = challenges[round];
  const scrambledWords = shuffle(challenge.words, round + 3);

  function addWord(word: string, index: number) {
    if (checked) return;

    setSelectedWords((previous) => [...previous, `${index}:${word}`]);
  }

  function removeWord(key: string) {
    if (checked) return;

    setSelectedWords((previous) => previous.filter((item) => item !== key));
  }

  function checkSentence() {
    if (selectedWords.length === 0 || checked) return;

    const sentence = selectedWords
      .map((item) => item.substring(item.indexOf(":") + 1))
      .join(" ");

    const normalized = (value: string) =>
      value.replace(/[.!?]+$/, "").trim().toLowerCase();

    const correct = normalized(sentence) === normalized(challenge.answer);

    setChecked(true);

    if (correct) {
      setScore((previous) => previous + 10);
      setFeedback("🎉 Excellent! Your sentence is correct. You earned 10 points!");
    } else {
      setFeedback("💡 Good try! Check the correct sentence and learn its structure below.");
    }
  }

  function nextChallenge() {
    if (round === challenges.length - 1) {
      setFinished(true);
      return;
    }

    setRound((previous) => previous + 1);
    setSelectedWords([]);
    setChecked(false);
    setFeedback("");
  }

  function restart() {
    setRound(0);
    setSelectedWords([]);
    setChecked(false);
    setScore(0);
    setFinished(false);
    setFeedback("");
    setSaveMessage("");
    activityRecordedRef.current = false;
  }

  const builtSentence = selectedWords
    .map((item) => item.substring(item.indexOf(":") + 1))
    .join(" ");

  return (
    <main className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-100 px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/game-hub"
          className="inline-flex rounded-xl px-3 py-2 font-medium text-slate-600 transition hover:bg-white hover:text-indigo-700"
        >
          ← Back to Games Hub
        </Link>

        <section className="mt-6 rounded-3xl bg-gradient-to-r from-sky-700 to-indigo-700 p-7 text-white shadow-xl sm:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-100">
            Grammar and sentence practice
          </p>
          <h1 className="mt-3 text-4xl font-black sm:text-5xl">
            ✍️ Sentence Builder
          </h1>
          <p className="mt-4 max-w-xl leading-7 text-sky-50">
            Put scrambled words in the right order, build meaningful
            sentences, and strengthen your English grammar.
          </p>
        </section>

        <section className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Your score</p>
            <p className="mt-1 text-3xl font-extrabold text-indigo-700">
              {score}
            </p>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Challenge</p>
            <p className="mt-1 text-3xl font-extrabold">
              {finished ? challenges.length : round + 1}/{challenges.length}
            </p>
          </div>
        </section>

        {finished ? (
          <section className="mt-6 rounded-3xl border border-sky-100 bg-white p-8 text-center shadow-sm sm:p-12">
            <div className="text-7xl">🏆</div>
            <h2 className="mt-5 text-3xl font-black">Grammar Champion!</h2>
            <p className="mt-3 leading-7 text-slate-600">
              You completed all the sentence challenges. Keep practising
              to improve your grammar and sentence construction.
            </p>
            <p className="mt-5 text-2xl font-bold text-indigo-700">
              Final score: {score}/{challenges.length * 10}
            </p>

            {saving && (
              <p className="mt-4 text-sm text-slate-500">
                Saving your progress...
              </p>
            )}

            {saveMessage && (
              <p aria-live="polite" className="mt-4 text-sm font-semibold text-emerald-700">
                {saveMessage}
              </p>
            )}

            <button
              onClick={restart}
              disabled={saving}
              className="mt-7 rounded-xl bg-indigo-600 px-7 py-3 font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              🔄 Play Again
            </button>
          </section>
        ) : (
          <section className="mt-6 rounded-3xl border border-sky-100 bg-white p-6 shadow-sm sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full bg-sky-50 px-4 py-2 text-sm font-bold text-sky-800">
                Sentence {round + 1}
              </span>
              <span className="text-sm font-semibold text-slate-500">
                10 points per correct answer
              </span>
            </div>

            <h2 className="mt-7 text-xl font-bold">
              Arrange the words into a meaningful sentence.
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Tap each word to add it to your sentence. Tap a selected word
              below to remove it.
            </p>

            <div className="mt-5 flex min-h-24 flex-wrap content-start gap-2 rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/70 p-4">
              {selectedWords.length === 0 ? (
                <p className="self-center text-sm text-slate-400">
                  Your sentence will appear here...
                </p>
              ) : (
                selectedWords.map((item) => (
                  <button
                    key={item}
                    disabled={checked}
                    onClick={() => removeWord(item)}
                    className="rounded-lg bg-indigo-600 px-3 py-2 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-default"
                  >
                    {item.substring(item.indexOf(":") + 1)} ×
                  </button>
                ))
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {scrambledWords.map((word, index) => {
                const key = `${index}:${word}`;
                const used = selectedWords.includes(key);

                return (
                  <button
                    key={key}
                    disabled={used || checked}
                    onClick={() => addWord(word, index)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {!checked ? (
                <>
                  <button
                    onClick={checkSentence}
                    disabled={selectedWords.length === 0}
                    className="flex-1 rounded-xl bg-indigo-600 px-5 py-4 font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Check Sentence ✓
                  </button>
                  <button
                    onClick={() => setSelectedWords([])}
                    disabled={selectedWords.length === 0}
                    className="rounded-xl border border-slate-200 px-5 py-4 font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    Clear
                  </button>
                </>
              ) : (
                <button
                  onClick={nextChallenge}
                  className="w-full rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-5 py-4 font-bold text-white transition hover:brightness-110"
                >
                  {round === challenges.length - 1
                    ? "See Final Score 🏆"
                    : "Next Sentence →"}
                </button>
              )}
            </div>

            {feedback && (
              <div
                aria-live="polite"
                className="mt-5 rounded-xl border border-sky-100 bg-sky-50 p-4 leading-7"
              >
                <p className="font-semibold text-slate-800">{feedback}</p>
                {checked && (
                  <>
                    <p className="mt-3 font-bold text-indigo-800">
                      Correct sentence:
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {challenge.answer}
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                      {challenge.explanation}
                    </p>
                  </>
                )}
              </div>
            )}

            <p className="mt-5 text-center text-xs text-slate-400">
              Sentence preview: {builtSentence || "Start selecting words"}
            </p>
          </section>
        )}

        <footer className="py-8 text-center text-sm text-slate-500">
          Build better sentences, one word at a time. 🌱
        </footer>
      </div>
    </main>
  );
}
