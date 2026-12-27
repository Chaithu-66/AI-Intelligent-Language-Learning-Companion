
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const adventures = [
  {
    title: "The Enchanted Forest",
    story: "A magical forest blocks your path. The guardian asks you to choose the correct meaning of 'Enchanted'.",
    question: "What does 'Enchanted' mean?",
    options: ["Magical", "Dangerous", "Empty", "Ordinary"],
    answer: "Magical",
    explanation: "Enchanted means filled with magic or delight.",
  },
  {
    title: "The Dragon's Bridge",
    story: "A friendly dragon guards an ancient bridge. It will let you cross if you answer correctly.",
    question: "Choose the correct past tense of 'Fly'.",
    options: ["Flyed", "Flied", "Flew", "Flying"],
    answer: "Flew",
    explanation: "'Flew' is the simple past tense of 'Fly'.",
  },
  {
    title: "The Lost Treasure",
    story: "You discover a treasure map. One final clue stands between you and the treasure.",
    question: "What is the opposite of 'Generous'?",
    options: ["Kind", "Selfish", "Helpful", "Friendly"],
    answer: "Selfish",
    explanation: "Generous means willing to share. Selfish means unwilling to share.",
  },
  {
    title: "The Wizard's Tower",
    story: "A wise wizard gives you a grammar challenge before allowing you into the tower.",
    question: "Choose the grammatically correct sentence.",
    options: [
      "She go to school.",
      "She going to school.",
      "She goes to school.",
      "She gone to school.",
    ],
    answer: "She goes to school.",
    explanation: "We use 'goes' with he, she, and it in the simple present tense.",
  },
  {
    title: "The Final Kingdom",
    story: "You have reached the final kingdom. Solve the last challenge to become the Language Hero!",
    question: "What does 'Courage' mean?",
    options: ["Fear", "Bravery", "Anger", "Sadness"],
    answer: "Bravery",
    explanation: "Courage means the ability to face fear, danger, or difficulty.",
  },
];

export default function MythicalAdventurePage() {
  const [current, setCurrent] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState("");
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const saveStartedRef = useRef(false);

  const adventure = adventures[current];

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
        if (!user) throw new Error("Please log in to save your progress.");

        const today = new Date();
        const dateKey = [
          today.getFullYear(),
          String(today.getMonth() + 1).padStart(2, "0"),
          String(today.getDate()).padStart(2, "0"),
        ].join("-");

        const { error: learningError } = await supabase
          .from("learning_progress")
          .upsert(
            {
              user_id: user.id,
              challenge_date: dateKey,
              challenge_name: "Mythical Adventure",
              completed: true,
              score,
            },
            {
              onConflict: "user_id,challenge_date,challenge_name",
            }
          );

        if (learningError) throw learningError;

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

        const alreadyCompleted = completed.includes("/mythical-adventure");

        const updatedCompleted = alreadyCompleted
          ? completed
          : [...completed, "/mythical-adventure"];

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
              sessions:
                (oldProgress?.sessions ?? 0) + (alreadyCompleted ? 0 : 1),
              current_streak: currentStreak,
              longest_streak: longestStreak,
              activity_dates: updatedActivityDates,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );

        if (progressError) throw progressError;

        const { error: activityError } = await supabase
          .from("activity_log")
          .upsert(
            {
              user_id: user.id,
              activity_date: dateKey,
              route: "/mythical-adventure",
            },
            {
              onConflict: "user_id,activity_date,route",
            }
          );

        if (activityError) throw activityError;

        setSaveMessage("Your adventure progress has been saved!");
        window.dispatchEvent(new Event("learning-progress-updated"));
      } catch (error) {
        console.error("Mythical Adventure save error:", error);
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

  function checkAnswer() {
    if (!selected || checked) return;

    setChecked(true);

    if (selected === adventure.answer) {
      setScore((previous) => previous + 10);
    }
  }

  function nextAdventure() {
    if (current === adventures.length - 1) {
      setFinished(true);
      return;
    }

    setCurrent((previous) => previous + 1);
    setSelected("");
    setChecked(false);
  }

  function restartAdventure() {
    saveStartedRef.current = false;
    setCurrent(0);
    setScore(0);
    setSelected("");
    setChecked(false);
    setFinished(false);
    setSaveMessage("");
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-indigo-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/game-hub"
          className="inline-flex rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-purple-100 hover:bg-white/10"
        >
          ← Back to Games Hub
        </Link>

        <header className="mb-8 mt-8 text-center">
          <div className="mb-3 text-6xl">🐉</div>
          <h1 className="text-3xl font-extrabold sm:text-5xl">
            Mythical Adventure
          </h1>
          <p className="mt-3 text-purple-200">
            Explore magical lands, solve English challenges, and become a Language Hero!
          </p>
        </header>

        {!finished ? (
          <section className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <span className="rounded-full bg-purple-500/30 px-3 py-2 text-sm font-semibold">
                Level {current + 1} of {adventures.length}
              </span>
              <span className="font-bold text-amber-300">
                ⭐ Score: {score}
              </span>
            </div>

            <div className="mb-6 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-purple-400 transition-all"
                style={{
                  width: `${((current + 1) / adventures.length) * 100}%`,
                }}
              />
            </div>

            <div className="rounded-2xl border border-purple-300/20 bg-purple-500/10 p-6">
              <h2 className="text-2xl font-extrabold text-purple-200">
                🏰 {adventure.title}
              </h2>
              <p className="mt-4 leading-7 text-slate-200">
                {adventure.story}
              </p>
            </div>

            <div className="mt-7">
              <h3 className="text-lg font-bold">
                🧩 Your Challenge
              </h3>
              <p className="mt-3 text-xl font-semibold">
                {adventure.question}
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {adventure.options.map((option) => {
                const isSelected = selected === option;
                const isCorrect = checked && option === adventure.answer;

                let style =
                  "border-white/15 bg-white/5 hover:bg-white/10";

                if (isSelected && !checked) {
                  style = "border-purple-300 bg-purple-500/30";
                }

                if (isCorrect) {
                  style = "border-emerald-400 bg-emerald-500/20";
                } else if (checked && isSelected) {
                  style = "border-red-400 bg-red-500/20";
                }

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(option)}
                    className={`rounded-xl border p-4 text-left font-semibold transition disabled:cursor-default ${style}`}
                  >
                    {option}
                    {isCorrect && <span className="float-right">✓</span>}
                    {checked && isSelected && !isCorrect && (
                      <span className="float-right">✗</span>
                    )}
                  </button>
                );
              })}
            </div>

            {checked && (
              <div className="mt-5 rounded-xl border border-white/10 bg-slate-950/40 p-4">
                <p
                  className={`font-bold ${
                    selected === adventure.answer
                      ? "text-emerald-300"
                      : "text-amber-300"
                  }`}
                >
                  {selected === adventure.answer
                    ? "🎉 Correct! You earned 10 points."
                    : `Not quite! The correct answer is ${adventure.answer}.`}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-200">
                  {adventure.explanation}
                </p>
              </div>
            )}

            <div className="mt-7">
              {!checked ? (
                <button
                  type="button"
                  onClick={checkAnswer}
                  disabled={!selected}
                  className="w-full rounded-xl bg-purple-500 px-5 py-3 font-bold transition hover:bg-purple-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Check Answer →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextAdventure}
                  className="w-full rounded-xl bg-emerald-500 px-5 py-3 font-bold transition hover:bg-emerald-400"
                >
                  {current === adventures.length - 1
                    ? "Complete Adventure 🏆"
                    : "Next Level →"}
                </button>
              )}
            </div>
          </section>
        ) : (
          <section className="rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl">
            <div className="text-6xl">👑</div>
            <h2 className="mt-5 text-3xl font-extrabold">
              Language Hero!
            </h2>
            <p className="mt-3 text-purple-100">
              You completed all {adventures.length} adventure levels!
            </p>

            <div className="my-7 rounded-2xl bg-white/10 p-6">
              <p className="text-sm text-purple-200">Final Score</p>
              <p className="mt-2 text-4xl font-black text-emerald-300">
                {score}/{adventures.length * 10}
              </p>
            </div>

            {saving && (
              <p className="mb-4 text-sm text-purple-200">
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
              onClick={restartAdventure}
              className="w-full rounded-xl bg-purple-500 px-5 py-3 font-bold hover:bg-purple-400"
            >
              🔄 Play Again
            </button>

            <Link
              href="/game-hub"
              className="mt-3 block rounded-xl border border-white/20 px-5 py-3 font-bold hover:bg-white/10"
            >
              Return to Games Hub
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
