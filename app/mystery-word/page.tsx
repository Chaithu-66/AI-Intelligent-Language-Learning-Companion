
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const puzzles = [
  {
    word: "HAPPY",
    clue: "I describe the feeling you have when something good happens.",
    options: ["Angry", "Happy", "Tired", "Afraid"],
    answer: "Happy",
    meaning: "Feeling pleased or joyful.",
  },
  {
    word: "BRAVE",
    clue: "I describe someone who faces danger without giving up.",
    options: ["Brave", "Lazy", "Shy", "Careless"],
    answer: "Brave",
    meaning: "Ready to face danger or difficulty.",
  },
  {
    word: "ANCIENT",
    clue: "I describe something that has existed for a very long time.",
    options: ["Modern", "Tiny", "Ancient", "Fresh"],
    answer: "Ancient",
    meaning: "Very old; belonging to the distant past.",
  },
  {
    word: "CURIOUS",
    clue: "I describe someone who wants to learn or know more.",
    options: ["Bored", "Curious", "Sleepy", "Cruel"],
    answer: "Curious",
    meaning: "Eager to know or learn something.",
  },
  {
    word: "WHISPER",
    clue: "You do this when you speak very quietly.",
    options: ["Shout", "Laugh", "Whisper", "Sing"],
    answer: "Whisper",
    meaning: "To speak very softly.",
  },
  {
    word: "GENEROUS",
    clue: "I describe someone who happily shares with others.",
    options: ["Selfish", "Generous", "Rude", "Nervous"],
    answer: "Generous",
    meaning: "Willing to give or share with others.",
  },
  {
    word: "EXHAUSTED",
    clue: "You may feel this after a very long and tiring day.",
    options: ["Excited", "Relaxed", "Exhausted", "Proud"],
    answer: "Exhausted",
    meaning: "Extremely tired.",
  },
  {
    word: "PREDICT",
    clue: "You do this when you say what you think will happen in the future.",
    options: ["Forget", "Predict", "Repeat", "Discover"],
    answer: "Predict",
    meaning: "To say what may happen in the future.",
  },
  {
    word: "FRAGILE",
    clue: "I describe something that can break easily.",
    options: ["Strong", "Heavy", "Fragile", "Huge"],
    answer: "Fragile",
    meaning: "Easily broken or damaged.",
  },
  {
    word: "CONFIDENT",
    clue: "I describe someone who believes in their own abilities.",
    options: ["Confident", "Confused", "Frightened", "Careless"],
    answer: "Confident",
    meaning: "Believing in yourself and your abilities.",
  },
];

type Puzzle = (typeof puzzles)[number];

function shufflePuzzles(): Puzzle[] {
  const shuffled = [...puzzles];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

export default function MysteryWordPage() {
  const [gamePuzzles, setGamePuzzles] = useState<Puzzle[]>(puzzles);
  const [current, setCurrent] = useState(0);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [selected, setSelected] = useState("");
  const [checked, setChecked] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const saveStartedRef = useRef(false);

  useEffect(() => {
    setGamePuzzles(shufflePuzzles());
  }, []);

  // Save completed game progress to Supabase.
  useEffect(() => {
    if (!finished || saveStartedRef.current) return;

    saveStartedRef.current = true;

    async function saveProgress() {
      setSaving(true);
      setSaveMessage("");

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        if (!user) {
          throw new Error("Please log in to save your game progress.");
        }

        const today = new Date();
        const dateKey = [
          today.getFullYear(),
          String(today.getMonth() + 1).padStart(2, "0"),
          String(today.getDate()).padStart(2, "0"),
        ].join("-");

        // Save today's Mystery Word result.
        const { error: learningError } = await supabase
          .from("learning_progress")
          .upsert(
            {
              user_id: user.id,
              challenge_date: dateKey,
              challenge_name: "Mystery Word",
              completed: true,
              score,
            },
            {
              onConflict: "user_id,challenge_date,challenge_name",
            }
          );

        if (learningError) throw learningError;

        // Read the user's existing progress.
        const { data: oldProgress, error: readError } = await supabase
          .from("user_progress")
          .select(
            "completed, points, sessions, current_streak, longest_streak, activity_dates"
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (readError) throw readError;

        const completed: string[] = Array.isArray(oldProgress?.completed)
          ? oldProgress.completed
          : [];

        const activityDates: string[] = Array.isArray(
          oldProgress?.activity_dates
        )
          ? oldProgress.activity_dates
          : [];

        const alreadyCompleted = completed.includes("/mystery-word");

        const updatedCompleted = alreadyCompleted
          ? completed
          : [...completed, "/mystery-word"];

        const updatedActivityDates = activityDates.includes(dateKey)
          ? activityDates
          : [...activityDates, dateKey];

        let currentStreak = oldProgress?.current_streak ?? 0;
        let longestStreak = oldProgress?.longest_streak ?? 0;

        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const yesterdayKey = [
          yesterday.getFullYear(),
          String(yesterday.getMonth() + 1).padStart(2, "0"),
          String(yesterday.getDate()).padStart(2, "0"),
        ].join("-");

        if (!activityDates.includes(dateKey)) {
          currentStreak = activityDates.includes(yesterdayKey)
            ? currentStreak + 1
            : 1;
        }

        longestStreak = Math.max(longestStreak, currentStreak);

        const { error: progressError } = await supabase
          .from("user_progress")
          .upsert(
            {
              user_id: user.id,
              completed: updatedCompleted,
              points: (oldProgress?.points ?? 0) + (alreadyCompleted ? 0 : score),
              sessions: (oldProgress?.sessions ?? 0) + (alreadyCompleted ? 0 : 1),
              current_streak: currentStreak,
              longest_streak: longestStreak,
              activity_dates: updatedActivityDates,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );

        if (progressError) throw progressError;

        // Record the game activity for today.
        const { error: activityError } = await supabase
          .from("activity_log")
          .upsert(
            {
              user_id: user.id,
              activity_date: dateKey,
              route: "/mystery-word",
            },
            {
              onConflict: "user_id,activity_date,route",
            }
          );

        if (activityError) throw activityError;

        setSaveMessage("Your Mystery Word progress has been saved!");
        window.dispatchEvent(new Event("learning-progress-updated"));
      } catch (error) {
        console.error("Mystery Word save error:", error);
        setSaveMessage(
          error instanceof Error
            ? `Could not save progress: ${error.message}`
            : "Could not save your progress. Please try again."
        );
        saveStartedRef.current = false;
      } finally {
        setSaving(false);
      }
    }

    saveProgress();
  }, [finished, score]);

  const puzzle = gamePuzzles[current];

  function checkAnswer() {
    if (!selected || checked) return;

    setChecked(true);

    if (selected.toLowerCase() === puzzle.answer.toLowerCase()) {
      setScore((previous) => previous + 10);
      setCoins((previous) => previous + 5);
    }
  }

  function nextPuzzle() {
    if (current === gamePuzzles.length - 1) {
      setFinished(true);
      return;
    }

    setCurrent((previous) => previous + 1);
    setSelected("");
    setChecked(false);
    setShowHint(false);
  }

  function restartGame() {
    saveStartedRef.current = false;
    setGamePuzzles(shufflePuzzles());
    setCurrent(0);
    setScore(0);
    setCoins(0);
    setSelected("");
    setChecked(false);
    setShowHint(false);
    setFinished(false);
    setSaveMessage("");
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/game-hub"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-indigo-100 transition hover:bg-white/10"
        >
          ← Back to Games Hub
        </Link>

        <header className="mb-8 mt-8 text-center">
          <div className="mb-3 text-6xl">🔍</div>

          <h1 className="text-3xl font-extrabold sm:text-5xl">
            Mystery Word Detective
          </h1>

          <p className="mt-3 text-indigo-200">
            Crack the clues, discover new words, and earn detective coins!
          </p>
        </header>

        <div className="mb-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center">
            <p className="text-sm text-indigo-200">Progress</p>
            <p className="mt-1 text-xl font-bold">
              {finished ? gamePuzzles.length : current + 1}/
              {gamePuzzles.length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center">
            <p className="text-sm text-indigo-200">Score</p>
            <p className="mt-1 text-xl font-bold text-emerald-300">
              {score}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center">
            <p className="text-sm text-indigo-200">Coins</p>
            <p className="mt-1 text-xl font-bold text-amber-300">
              🪙 {coins}
            </p>
          </div>
        </div>

        {!finished ? (
          <section className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <span className="rounded-full bg-indigo-500/30 px-3 py-1 text-sm font-semibold text-indigo-100">
                Detective Case #{current + 1}
              </span>

              <span className="text-sm text-indigo-200">
                +10 points per correct answer
              </span>
            </div>

            <div className="rounded-2xl border border-indigo-300/20 bg-indigo-500/10 p-6 text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-indigo-200">
                Mystery Word
              </p>

              <h2 className="mt-3 text-3xl font-black tracking-[0.2em] sm:text-4xl">
                {"_ ".repeat(puzzle.word.length).trim()}
              </h2>

              <p className="mt-4 text-indigo-100">
                Read the clue and identify the correct meaning.
              </p>
            </div>

            <div className="mt-6">
              <h3 className="text-lg font-bold">🕵️ Your Clue</h3>
              <p className="mt-2 leading-7 text-slate-200">
                {puzzle.clue}
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {puzzle.options.map((option) => {
                const isSelected = selected === option;

                const isCorrect =
                  checked &&
                  option.toLowerCase() === puzzle.answer.toLowerCase();

                let optionStyle =
                  "border-white/15 bg-white/5 hover:bg-white/10";

                if (isSelected && !checked) {
                  optionStyle = "border-indigo-300 bg-indigo-500/30";
                }

                if (isCorrect) {
                  optionStyle = "border-emerald-400 bg-emerald-500/20";
                } else if (checked && isSelected) {
                  optionStyle = "border-red-400 bg-red-500/20";
                }

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(option)}
                    className={`rounded-xl border p-4 text-left font-semibold transition disabled:cursor-default ${optionStyle}`}
                  >
                    {option}

                    {isCorrect && (
                      <span className="float-right">✓</span>
                    )}

                    {checked && isSelected && !isCorrect && (
                      <span className="float-right">✗</span>
                    )}
                  </button>
                );
              })}
            </div>

            {showHint && (
              <div className="mt-5 rounded-xl border border-amber-300/20 bg-amber-400/10 p-4 text-amber-100">
                <strong>💡 Detective Hint:</strong> {puzzle.meaning}
              </div>
            )}

            {checked && (
              <div className="mt-5 rounded-xl border border-white/10 bg-slate-950/40 p-4">
                <p
                  className={`font-bold ${
                    selected.toLowerCase() === puzzle.answer.toLowerCase()
                      ? "text-emerald-300"
                      : "text-amber-300"
                  }`}
                >
                  {selected.toLowerCase() === puzzle.answer.toLowerCase()
                    ? "🎉 Case solved! You earned 10 points and 5 coins."
                    : `Not quite! The correct answer is ${puzzle.answer}.`}
                </p>

                <p className="mt-2 text-sm leading-6 text-slate-200">
                  {puzzle.answer}: {puzzle.meaning}
                </p>
              </div>
            )}

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              {!checked ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowHint((previous) => !previous)}
                    className="rounded-xl border border-amber-300/30 bg-amber-400/10 px-5 py-3 font-bold text-amber-100 transition hover:bg-amber-400/20"
                  >
                    {showHint ? "Hide Hint" : "💡 Get a Hint"}
                  </button>

                  <button
                    type="button"
                    onClick={checkAnswer}
                    disabled={!selected}
                    className="flex-1 rounded-xl bg-indigo-500 px-5 py-3 font-bold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Check Answer →
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={nextPuzzle}
                  className="w-full rounded-xl bg-emerald-500 px-5 py-3 font-bold text-white transition hover:bg-emerald-400"
                >
                  {current === gamePuzzles.length - 1
                    ? "Finish Mystery Quest 🏆"
                    : "Next Mystery →"}
                </button>
              )}
            </div>
          </section>
        ) : (
          <section className="rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl">
            <div className="text-6xl">🏆</div>

            <h2 className="mt-5 text-3xl font-extrabold">
              Mystery Quest Complete!
            </h2>

            <p className="mt-3 text-indigo-100">
              You completed all {gamePuzzles.length} detective cases.
            </p>

            <div className="my-7 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/10 p-5">
                <p className="text-sm text-indigo-200">Final Score</p>
                <p className="mt-2 text-3xl font-black text-emerald-300">
                  {score}/{gamePuzzles.length * 10}
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 p-5">
                <p className="text-sm text-indigo-200">Coins Earned</p>
                <p className="mt-2 text-3xl font-black text-amber-300">
                  🪙 {coins}
                </p>
              </div>
            </div>

            {saving && (
              <p className="mb-4 text-sm text-indigo-200">
                Saving your progress...
              </p>
            )}

            {saveMessage && (
              <p className="mb-4 text-sm text-emerald-300">
                {saveMessage}
              </p>
            )}

            <button
              type="button"
              onClick={restartGame}
              className="w-full rounded-xl bg-indigo-500 px-5 py-3 font-bold transition hover:bg-indigo-400"
            >
              🔄 Play Again
            </button>

            <Link
              href="/game-hub"
              className="mt-3 block rounded-xl border border-white/20 px-5 py-3 font-bold transition hover:bg-white/10"
            >
              Return to Games Hub
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
