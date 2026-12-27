
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const questions = [
  { word: "Enormous", options: ["Very small", "Very large", "Very weak", "Very short"], answer: "Very large" },
  { word: "Rapid", options: ["Slow", "Quiet", "Fast", "Careful"], answer: "Fast" },
  { word: "Ancient", options: ["Very old", "Very new", "Very bright", "Very soft"], answer: "Very old" },
  { word: "Generous", options: ["Willing to share", "Always angry", "Very lazy", "Easily scared"], answer: "Willing to share" },
  { word: "Fragile", options: ["Hard to move", "Easily broken", "Very expensive", "Extremely heavy"], answer: "Easily broken" },
  { word: "Observe", options: ["To ignore", "To forget", "To watch carefully", "To run quickly"], answer: "To watch carefully" },
  { word: "Reluctant", options: ["Very excited", "Unwilling", "Very hungry", "Extremely brave"], answer: "Unwilling" },
  { word: "Accurate", options: ["Correct", "Confusing", "Incomplete", "Unusual"], answer: "Correct" },
  { word: "Concentrate", options: ["To celebrate", "To focus attention", "To speak loudly", "To fall asleep"], answer: "To focus attention" },
  { word: "Abundant", options: ["Very rare", "Not enough", "Available in large quantities", "Completely empty"], answer: "Available in large quantities" },
  { word: "Benevolent", options: ["Kind and helpful", "Rude and careless", "Nervous and shy", "Loud and impatient"], answer: "Kind and helpful" },
  { word: "Predict", options: ["To describe the past", "To guess what will happen", "To copy a sentence", "To change a word"], answer: "To guess what will happen" },
  { word: "Resilient", options: ["Easily confused", "Able to recover from difficulties", "Always tired", "Afraid of change"], answer: "Able to recover from difficulties" },
  { word: "Meticulous", options: ["Careless", "Very noisy", "Extremely careful about details", "Quick to anger"], answer: "Extremely careful about details" },
  { word: "Optimistic", options: ["Expecting good things", "Expecting failure", "Feeling sleepy", "Avoiding people"], answer: "Expecting good things" },
];

const ROUND_SECONDS = 60;

function shuffleQuestions() {
  const shuffled = [...questions];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function getTodayKey() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function DragonSpeedPage() {
  const [roundQuestions, setRoundQuestions] = useState(shuffleQuestions);
  const [current, setCurrent] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [selected, setSelected] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const answerTimeoutRef = useRef<number | null>(null);
  const activityRecordedRef = useRef(false);
  const gameActiveRef = useRef(false);

  // Save completed Dragon Speed challenge to Supabase.
  useEffect(() => {
    if (!finished || activityRecordedRef.current) return;

    activityRecordedRef.current = true;

    async function saveDragonProgress() {
      setSaving(true);
      setSaveMessage("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error("Please log in to save your progress.");
        }

        const today = getTodayKey();

        // Check whether this challenge was already completed today.
        const { data: previousGame, error: checkError } = await supabase
          .from("learning_progress")
          .select("id, completed")
          .eq("user_id", user.id)
          .eq("challenge_date", today)
          .eq("challenge_name", "Dragon Speed")
          .maybeSingle();

        if (checkError) throw checkError;

        if (previousGame?.completed) {
          setSaveMessage("Your Dragon Speed result is already saved today!");
          return;
        }

        // Save the challenge result.
        const { error: gameError } = await supabase
          .from("learning_progress")
          .upsert(
            {
              user_id: user.id,
              challenge_date: today,
              challenge_name: "Dragon Speed",
              completed: true,
              score: score,
            },
            {
              onConflict: "user_id,challenge_date,challenge_name",
            }
          );

        if (gameError) throw gameError;

        // Read existing user progress.
        const { data: oldProgress, error: readError } = await supabase
          .from("user_progress")
          .select(
            "completed, points, sessions, current_streak, longest_streak, activity_dates"
          )
          .eq("user_id", user.id)
          .maybeSingle();

        if (readError) throw readError;

        const completed = Array.isArray(oldProgress?.completed)
          ? oldProgress.completed
          : [];

        const activityDates = Array.isArray(oldProgress?.activity_dates)
          ? oldProgress.activity_dates
          : [];

        const alreadyCounted = completed.includes("/dragon-speed");

        const previousDates = activityDates.filter(
          (date: string) => date !== today
        );

        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);

        const yesterday = [
          yesterdayDate.getFullYear(),
          String(yesterdayDate.getMonth() + 1).padStart(2, "0"),
          String(yesterdayDate.getDate()).padStart(2, "0"),
        ].join("-");

        const lastDate = [...previousDates].sort().at(-1);

        let currentStreak =
          Number(oldProgress?.current_streak) || 0;

        if (!activityDates.includes(today)) {
          currentStreak =
            lastDate === yesterday ? currentStreak + 1 : 1;
        }

        // Update points, sessions, and streak.
        const { error: progressError } = await supabase
          .from("user_progress")
          .upsert(
            {
              user_id: user.id,
              completed: alreadyCounted
                ? completed
                : [...completed, "/dragon-speed"],
              points:
                (Number(oldProgress?.points) || 0) +
                (alreadyCounted ? 0 : score),
              sessions:
                (Number(oldProgress?.sessions) || 0) +
                (alreadyCounted ? 0 : 1),
              current_streak: currentStreak,
              longest_streak: Math.max(
                Number(oldProgress?.longest_streak) || 0,
                currentStreak
              ),
              activity_dates: Array.from(
                new Set([...activityDates, today])
              ),
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );

        if (progressError) throw progressError;

        // Save activity for Learning History.
        const { error: activityError } = await supabase
          .from("activity_log")
          .upsert(
            {
              user_id: user.id,
              activity_date: today,
              route: "/dragon-speed",
            },
            {
              onConflict: "user_id,activity_date,route",
            }
          );

        if (activityError) throw activityError;

        window.dispatchEvent(
          new Event("learning-progress-updated")
        );

        setSaveMessage("🎉 Your Dragon Speed progress is saved!");
      } catch (error) {
        console.error("Dragon Speed save error:", error);

        setSaveMessage(
          error instanceof Error
            ? error.message
            : "Could not save your progress."
        );

        activityRecordedRef.current = false;
      } finally {
        setSaving(false);
      }
    }

    saveDragonProgress();
  }, [finished, score]);

  const finishGame = useCallback(() => {
    gameActiveRef.current = false;
    setFinished(true);
    setStarted(false);
    setSelected("");
  }, []);

  // Countdown timer.
  useEffect(() => {
    if (!started || finished) return;

    if (timeLeft <= 0) {
      finishGame();
      return;
    }

    const timer = window.setTimeout(() => {
      setTimeLeft((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [started, finished, timeLeft, finishGame]);

  // Clear pending timers when leaving the page.
  useEffect(() => {
    return () => {
      if (answerTimeoutRef.current !== null) {
        window.clearTimeout(answerTimeoutRef.current);
      }

      gameActiveRef.current = false;
    };
  }, []);

  function startGame() {
    if (answerTimeoutRef.current !== null) {
      window.clearTimeout(answerTimeoutRef.current);
      answerTimeoutRef.current = null;
    }

    activityRecordedRef.current = false;
    gameActiveRef.current = true;

    setRoundQuestions(shuffleQuestions());
    setCurrent(0);
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setSelected("");
    setFeedback("");
    setFinished(false);
    setStarted(true);
    setSaveMessage("");
  }

  function chooseAnswer(option: string) {
    if (
      selected ||
      finished ||
      !started ||
      !gameActiveRef.current
    ) {
      return;
    }

    setSelected(option);

    if (option === roundQuestions[current].answer) {
      setScore((previous) => previous + 10);
      setFeedback("🔥 Correct! +10 points");
    } else {
      setFeedback(
        `Not quite! Correct answer: ${roundQuestions[current].answer}`
      );
    }

    answerTimeoutRef.current = window.setTimeout(() => {
      answerTimeoutRef.current = null;

      if (!gameActiveRef.current) return;

      setTimeLeft((remaining) => {
        if (remaining <= 0) {
          finishGame();
        }
        return remaining;
      });

      setCurrent((previous) => {
        if (previous + 1 >= roundQuestions.length) {
          finishGame();
          return previous;
        }

        return previous + 1;
      });

      setSelected("");
      setFeedback("");
    }, 650);
  }

  const question = roundQuestions[current];

  const progress = finished
    ? 100
    : (current / roundQuestions.length) * 100;

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-red-950 to-orange-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/game-hub"
          className="inline-flex rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-orange-100 transition hover:bg-white/10"
        >
          ← Back to Games Hub
        </Link>

        <header className="mb-8 mt-8 text-center">
          <div className="mb-3 text-6xl">🐉</div>

          <h1 className="text-3xl font-black sm:text-5xl">
            Dragon Speed Challenge
          </h1>

          <p className="mt-3 text-orange-100">
            Beat the clock, master vocabulary, and earn your dragon title!
          </p>
        </header>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center">
            <p className="text-sm text-orange-200">Time Left</p>
            <p
              className={`mt-1 text-2xl font-black ${
                timeLeft <= 10 ? "text-red-300" : "text-white"
              }`}
            >
              ⏱️ {timeLeft}s
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center">
            <p className="text-sm text-orange-200">Score</p>
            <p className="mt-1 text-2xl font-black text-emerald-300">
              {score}
            </p>
          </div>

          <div className="col-span-2 rounded-2xl border border-white/10 bg-white/10 p-4 text-center sm:col-span-1">
            <p className="text-sm text-orange-200">Question</p>
            <p className="mt-1 text-2xl font-black">
              {finished ? roundQuestions.length : current + 1}
              /{roundQuestions.length}
            </p>
          </div>
        </div>

        <div className="mb-6 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-400 to-red-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {!started && !finished && (
          <section className="rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl">
            <div className="text-5xl">⚡</div>

            <h2 className="mt-4 text-2xl font-bold">
              Ready, Dragon Rider?
            </h2>

            <p className="mx-auto mt-3 max-w-lg leading-7 text-orange-100">
              You have 60 seconds to answer as many vocabulary questions as
              possible. Every correct answer earns 10 points. Questions
              appear one at a time, and each round is shuffled.
            </p>

            <button
              type="button"
              onClick={startGame}
              className="mt-7 w-full rounded-xl bg-orange-500 px-6 py-4 text-lg font-black transition hover:bg-orange-400"
            >
              🐉 Start Challenge
            </button>
          </section>
        )}

        {started && !finished && question && (
          <section className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-2xl sm:p-8">
            <span className="rounded-full bg-orange-500/20 px-3 py-1 text-sm font-bold text-orange-200">
              Vocabulary Challenge
            </span>

            <p className="mt-6 text-center text-sm uppercase tracking-widest text-orange-200">
              What does this word mean?
            </p>

            <h2 className="mt-3 text-center text-4xl font-black sm:text-5xl">
              {question.word}
            </h2>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {question.options.map((option) => {
                const isCorrect = option === question.answer;
                const isChosen = option === selected;

                let style =
                  "border-white/15 bg-white/5 hover:bg-white/10";

                if (selected && isCorrect) {
                  style = "border-emerald-400 bg-emerald-500/20";
                } else if (isChosen) {
                  style = "border-red-400 bg-red-500/20";
                }

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={Boolean(selected)}
                    onClick={() => chooseAnswer(option)}
                    className={`rounded-xl border p-4 text-left font-semibold transition disabled:cursor-default ${style}`}
                  >
                    {option}

                    {selected && isCorrect && (
                      <span className="float-right">✓</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div
              aria-live="polite"
              className="mt-5 min-h-7 text-center font-bold text-orange-100"
            >
              {feedback}
            </div>
          </section>
        )}

        {finished && (
          <section className="rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl">
            <div className="text-6xl">
              {score >= 100 ? "🏆" : score >= 50 ? "🐉" : "🔥"}
            </div>

            <h2 className="mt-5 text-3xl font-black">
              Challenge Complete!
            </h2>

            <p className="mt-3 text-orange-100">
              {score >= 100
                ? "Incredible! You are a Dragon Master!"
                : score >= 50
                  ? "Great work! Your vocabulary is getting stronger."
                  : "Keep practising. Every round helps you improve!"}
            </p>

            <div className="my-7 rounded-2xl bg-white/10 p-6">
              <p className="text-sm text-orange-200">Final Score</p>

              <p className="mt-2 text-5xl font-black text-emerald-300">
                {score}
              </p>

              <p className="mt-2 text-sm text-orange-100">
                points earned
              </p>
            </div>

            {saving && (
              <p className="mb-3 text-orange-200">
                Saving your progress...
              </p>
            )}

            {saveMessage && (
              <p className="mb-4 font-semibold text-emerald-300">
                {saveMessage}
              </p>
            )}

            <button
              type="button"
              onClick={startGame}
              className="w-full rounded-xl bg-orange-500 px-6 py-4 font-black transition hover:bg-orange-400"
            >
              🔄 Play Again
            </button>

            <Link
              href="/game-hub"
              className="mt-3 block rounded-xl border border-white/20 px-6 py-4 font-bold transition hover:bg-white/10"
            >
              Return to Games Hub
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
