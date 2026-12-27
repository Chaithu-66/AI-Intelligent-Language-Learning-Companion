
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const words = [
  { word: "APPLE", hint: "A fruit that can be red or green." },
  { word: "PLANET", hint: "Earth is one of these." },
  { word: "GARDEN", hint: "A place where flowers and plants grow." },
  { word: "BRAVE", hint: "A person who shows courage is this." },
  { word: "CASTLE", hint: "A large fortified building where kings may live." },
  { word: "FRIEND", hint: "Someone you like and trust." },
  { word: "JOURNEY", hint: "A trip from one place to another." },
  { word: "RAINBOW", hint: "A colorful arc sometimes seen after rain." },
  { word: "MYSTERY", hint: "Something strange that is difficult to explain." },
  { word: "TREASURE", hint: "Valuable gold, jewels, or other precious things." },
];

function shuffleWord(word: string, seed: number) {
  const letters = word.split("");

  for (let i = letters.length - 1; i > 0; i--) {
    const j = (i * 7 + seed * 3 + 2) % (i + 1);
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }

  if (letters.join("") === word) {
    letters.push(letters.shift()!);
  }

  return letters;
}

function getLocalDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function WordScramblePage() {
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [checked, setChecked] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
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

        const today = getLocalDateKey();
        const route = "/word-scramble";

        // Save today's game score.
        const { error: learningError } = await supabase
          .from("learning_progress")
          .upsert(
            {
              user_id: user.id,
              challenge_date: today,
              challenge_name: "Word Scramble",
              completed: true,
              score,
            },
            {
              onConflict: "user_id,challenge_date,challenge_name",
            }
          );

        if (learningError) throw learningError;

        // Read the user's existing progress.
        const { data: existingProgress, error: progressError } =
          await supabase
            .from("user_progress")
            .select(
              "completed, points, sessions, current_streak, longest_streak, activity_dates"
            )
            .eq("user_id", user.id)
            .maybeSingle();

        if (progressError) throw progressError;

        const completed: string[] = Array.isArray(
          existingProgress?.completed
        )
          ? existingProgress.completed
          : [];

        const activityDates: string[] = Array.isArray(
          existingProgress?.activity_dates
        )
          ? existingProgress.activity_dates
          : [];

        const isFirstCompletion = !completed.includes(route);

        const updatedDates = Array.from(
          new Set([...activityDates, today])
        ).sort();

        // Calculate the current learning streak.
        let currentStreak = 0;
        const dateSet = new Set(updatedDates);
        const cursor = new Date(`${today}T12:00:00`);

        while (dateSet.has(getDateKeyFromDate(cursor))) {
          currentStreak++;
          cursor.setDate(cursor.getDate() - 1);
        }

        const longestStreak = Math.max(
          existingProgress?.longest_streak ?? 0,
          currentStreak
        );

        const updatedCompleted = isFirstCompletion
          ? [...completed, route]
          : completed;

        const { error: updateError } = await supabase
          .from("user_progress")
          .upsert(
            {
              user_id: user.id,
              completed: updatedCompleted,
              points: (existingProgress?.points ?? 0) +
                (isFirstCompletion ? score : 0),
              sessions: (existingProgress?.sessions ?? 0) +
                (isFirstCompletion ? 1 : 0),
              current_streak: currentStreak,
              longest_streak: longestStreak,
              activity_dates: updatedDates,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );

        if (updateError) throw updateError;

        // Record the game activity.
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
          setSaveMessage("Your Word Scramble progress was saved successfully!");
          window.dispatchEvent(
            new Event("learning-progress-updated")
          );
        }
      } catch (error) {
        console.error("Word Scramble progress save error:", error);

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

  function getDateKeyFromDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const puzzle = words[round];
  const scrambled = shuffleWord(puzzle.word, round + 1);

  function checkAnswer() {
    if (!answer.trim() || checked) return;

    setChecked(true);

    if (answer.trim().toUpperCase() === puzzle.word) {
      setScore((previous) => previous + (hintUsed ? 5 : 10));
      setFeedback(
        hintUsed
          ? "✨ Correct! You earned 5 points because you used the hint."
          : "🎉 Excellent! You earned 10 points!"
      );
    } else {
      setFeedback(`Not quite! The correct word is ${puzzle.word}.`);
    }
  }

  function nextRound() {
    if (round === words.length - 1) {
      setFinished(true);
      return;
    }

    setRound((previous) => previous + 1);
    setAnswer("");
    setChecked(false);
    setHintUsed(false);
    setFeedback("");
  }

  function restart() {
    setRound(0);
    setAnswer("");
    setScore(0);
    setChecked(false);
    setHintUsed(false);
    setFinished(false);
    setFeedback("");
    setSaveMessage("");
    activityRecordedRef.current = false;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-100 px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/game-hub"
          className="inline-flex rounded-xl px-3 py-2 font-medium text-slate-600 transition hover:bg-white hover:text-emerald-700"
        >
          ← Back to Games Hub
        </Link>

        <section className="mt-6 overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-600 p-7 text-white shadow-xl sm:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-100">
            English puzzle challenge
          </p>
          <h1 className="mt-3 text-4xl font-black sm:text-5xl">
            🧩 Word Scramble
          </h1>
          <p className="mt-4 max-w-xl leading-7 text-emerald-50">
            Unscramble the letters, use the hints, and discover hidden English
            words. The fewer hints you use, the more points you can earn!
          </p>
        </section>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Your score</p>
            <p className="mt-1 text-3xl font-extrabold text-emerald-700">
              {score}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Puzzle</p>
            <p className="mt-1 text-3xl font-extrabold text-slate-800">
              {finished ? words.length : round + 1}/{words.length}
            </p>
          </div>
        </div>

        {finished ? (
          <section className="mt-6 rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-sm sm:p-12">
            <div className="text-7xl">🏆</div>
            <h2 className="mt-5 text-3xl font-black">Challenge Complete!</h2>
            <p className="mt-3 text-slate-600">
              You've finished all {words.length} word puzzles. Keep practising
              to improve your English vocabulary!
            </p>
            <p className="mt-5 text-2xl font-bold text-emerald-700">
              Final score: {score}/{words.length * 10}
            </p>

            {saving && (
              <p className="mt-4 text-sm font-medium text-slate-500">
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
              className="mt-7 rounded-xl bg-emerald-600 px-7 py-3 font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              🔄 Play Again
            </button>
          </section>
        ) : (
          <section className="mt-6 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-9">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                Word {round + 1}
              </span>
              <span className="text-sm text-slate-500">Up to 10 points</span>
            </div>

            <h2 className="mt-7 text-center text-lg font-semibold text-slate-600">
              Rearrange these letters
            </h2>

            <div className="my-7 flex flex-wrap justify-center gap-2 sm:gap-3">
              {scrambled.map((letter, index) => (
                <div
                  key={`${round}-${index}`}
                  className="flex h-12 w-11 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-xl font-black text-emerald-800 shadow-sm sm:h-14 sm:w-14 sm:text-2xl"
                >
                  {letter}
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-semibold text-slate-700">💡 Hint</p>
              <p className="mt-1 leading-6 text-slate-600">
                {hintUsed
                  ? puzzle.hint
                  : "Need help? Reveal a hint to help solve the word."}
              </p>
              {!hintUsed && !checked && (
                <button
                  onClick={() => setHintUsed(true)}
                  className="mt-3 text-sm font-bold text-emerald-700 underline underline-offset-4"
                >
                  Reveal Hint (5-point maximum)
                </button>
              )}
            </div>

            <form
              className="mt-6"
              onSubmit={(event) => {
                event.preventDefault();
                checkAnswer();
              }}
            >
              <label
                htmlFor="word-answer"
                className="mb-2 block font-semibold text-slate-700"
              >
                Your answer
              </label>
              <input
                id="word-answer"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                disabled={checked}
                autoComplete="off"
                placeholder="Type the correct word..."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-4 text-lg font-semibold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />

              {!checked ? (
                <button
                  type="submit"
                  disabled={!answer.trim()}
                  className="mt-4 w-full rounded-xl bg-emerald-600 px-6 py-4 font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Check Answer ✓
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextRound}
                  className="mt-4 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4 font-bold text-white transition hover:brightness-110"
                >
                  {round === words.length - 1
                    ? "See Final Score 🏆"
                    : "Next Word →"}
                </button>
              )}
            </form>

            {feedback && (
              <div
                aria-live="polite"
                className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 font-medium leading-6 text-slate-800"
              >
                {feedback}
              </div>
            )}
          </section>
        )}

        <p className="mt-7 text-center text-sm text-slate-500">
          Learn new words, one puzzle at a time 🌱
        </p>
      </div>
    </main>
  );
}
