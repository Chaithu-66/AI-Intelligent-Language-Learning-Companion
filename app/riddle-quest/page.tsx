
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const riddles = [
  {
    riddle: "I have pages but I am not a website. I contain stories but I cannot speak. What am I?",
    options: ["A book", "A clock", "A mirror", "A shoe"],
    answer: "A book",
    explanation: "A book has pages and contains written stories.",
  },
  {
    riddle: "I become shorter as I grow older. I give light while I disappear. What am I?",
    options: ["A mountain", "A candle", "A river", "A tree"],
    answer: "A candle",
    explanation: "A burning candle becomes shorter while giving light.",
  },
  {
    riddle: "I have keys but cannot open a door. I have space but no room. What am I?",
    options: ["A garden", "A keyboard", "A suitcase", "A window"],
    answer: "A keyboard",
    explanation: "A keyboard has keys and a space bar.",
  },
  {
    riddle: "I follow you during the day, but disappear in the darkness. What am I?",
    options: ["Your shadow", "Your voice", "A cloud", "A star"],
    answer: "Your shadow",
    explanation: "A shadow is formed when light is blocked by an object.",
  },
  {
    riddle: "The more you take away from me, the bigger I become. What am I?",
    options: ["A box", "A hole", "A mountain", "A book"],
    answer: "A hole",
    explanation: "Removing more material can make a hole larger.",
  },
  {
    riddle: "I have a face and two hands, but no arms or legs. What am I?",
    options: ["A robot", "A clock", "A doll", "A painting"],
    answer: "A clock",
    explanation: "A clock has a face and hands that show the time.",
  },
  {
    riddle: "I can travel around the world while staying in one corner. What am I?",
    options: ["A stamp", "A train", "A bird", "A mountain"],
    answer: "A stamp",
    explanation: "A stamp can travel on letters while remaining in a corner of an envelope.",
  },
  {
    riddle: "I have many teeth but cannot bite. What am I?",
    options: ["A tiger", "A comb", "A crocodile", "A wolf"],
    answer: "A comb",
    explanation: "The teeth of a comb help arrange your hair.",
  },
];

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function RiddleQuestPage() {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState("");
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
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
        const route = "/riddle-quest";

        // Save today's Riddle Quest result.
        const { error: learningError } = await supabase
          .from("learning_progress")
          .upsert(
            {
              user_id: user.id,
              challenge_date: today,
              challenge_name: "Riddle Quest",
              completed: true,
              score,
            },
            {
              onConflict: "user_id,challenge_date,challenge_name",
            }
          );

        if (learningError) throw learningError;

        // Read existing user progress.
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

        // Calculate the learning streak.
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

        // Record the activity date and game route.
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
          setSaveMessage("Your Riddle Quest progress was saved successfully!");
          window.dispatchEvent(new Event("learning-progress-updated"));
        }
      } catch (error) {
        console.error("Riddle Quest save error:", error);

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

  const riddle = riddles[current];

  function checkAnswer() {
    if (!selected || checked) return;

    const correct = selected === riddle.answer;
    setChecked(true);
    setResults((previous) => [...previous, correct]);

    if (correct) {
      setScore((previous) => previous + 1);
      setCoins((previous) => previous + 10);
      setFeedback("✨ Brilliant! You solved the riddle and earned 10 coins!");
    } else {
      setFeedback(`Not quite! The answer is "${riddle.answer}".`);
    }
  }

  function nextRiddle() {
    if (current === riddles.length - 1) {
      setFinished(true);
      return;
    }

    setCurrent((previous) => previous + 1);
    setSelected("");
    setChecked(false);
    setFeedback("");
  }

  function restart() {
    setCurrent(0);
    setSelected("");
    setChecked(false);
    setScore(0);
    setCoins(0);
    setResults([]);
    setFinished(false);
    setFeedback("");
    setSaveMessage("");
    activityRecordedRef.current = false;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-orange-100 px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/game-hub"
            className="rounded-xl px-3 py-2 font-medium text-slate-600 transition hover:bg-white hover:text-orange-700"
          >
            ← Back to Games Hub
          </Link>

          <span className="rounded-full bg-white px-4 py-2 font-bold text-amber-700 shadow-sm">
            🪙 {coins} coins
          </span>
        </header>

        <section className="mt-6 rounded-3xl bg-gradient-to-r from-amber-600 via-orange-500 to-rose-500 p-7 text-white shadow-xl sm:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-amber-100">
            Think carefully, adventurer
          </p>
          <h1 className="mt-3 text-4xl font-black sm:text-5xl">
            🔮 Riddle Quest
          </h1>
          <p className="mt-4 max-w-xl leading-7 text-orange-50">
            Enter the treasure chamber, solve mysterious riddles, practise
            your English, and collect golden coins with every correct answer.
          </p>
        </section>

        {!finished ? (
          <section className="mt-6 rounded-3xl border border-amber-100 bg-white p-6 shadow-sm sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800">
                Riddle {current + 1} of {riddles.length}
              </span>
              <span className="text-sm font-semibold text-slate-500">
                🏆 Score: {score}
              </span>
            </div>

            <div className="my-7 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 p-6 sm:p-8">
              <div className="text-center text-5xl">🗝️</div>
              <h2 className="mt-4 text-center text-xl font-bold leading-8 sm:text-2xl">
                {riddle.riddle}
              </h2>
            </div>

            <p className="mb-4 font-semibold text-slate-700">
              Choose the correct answer:
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              {riddle.options.map((option, index) => {
                const correct = option === riddle.answer;
                const isSelected = option === selected;

                let style =
                  "border-slate-200 bg-white hover:border-orange-300 hover:bg-orange-50";

                if (checked && correct) {
                  style = "border-emerald-400 bg-emerald-50 text-emerald-800";
                } else if (checked && isSelected) {
                  style = "border-red-300 bg-red-50 text-red-800";
                } else if (isSelected) {
                  style = "border-orange-400 bg-orange-50";
                }

                return (
                  <button
                    key={option}
                    disabled={checked}
                    onClick={() => setSelected(option)}
                    className={`rounded-xl border-2 p-4 text-left font-medium transition disabled:cursor-default ${style}`}
                  >
                    <span className="mr-3 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-sm">
                      {String.fromCharCode(65 + index)}
                    </span>
                    {option}
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div
                aria-live="polite"
                className="mt-5 rounded-xl bg-amber-50 p-4 leading-7 text-slate-800"
              >
                <p className="font-bold">{feedback}</p>
                {checked && (
                  <p className="mt-2 text-sm text-slate-600">
                    {riddle.explanation}
                  </p>
                )}
              </div>
            )}

            {!checked ? (
              <button
                onClick={checkAnswer}
                disabled={!selected}
                className="mt-6 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-4 font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Unlock the Answer ✨
              </button>
            ) : (
              <button
                onClick={nextRiddle}
                className="mt-6 w-full rounded-xl bg-slate-900 px-6 py-4 font-bold text-white transition hover:bg-slate-800"
              >
                {current === riddles.length - 1
                  ? "Reveal Final Results 🏆"
                  : "Next Riddle →"}
              </button>
            )}
          </section>
        ) : (
          <section className="mt-6 rounded-3xl border border-amber-100 bg-white p-8 text-center shadow-sm sm:p-12">
            <div className="text-7xl">🏆</div>
            <h2 className="mt-5 text-3xl font-black">Treasure Unlocked!</h2>
            <p className="mt-3 text-slate-600">
              You completed the Riddle Quest. Keep solving puzzles to
              strengthen your English and thinking skills.
            </p>
            <p className="mt-5 text-2xl font-bold text-orange-700">
              {score} / {riddles.length} correct
            </p>
            <p className="mt-2 text-lg font-semibold text-amber-700">
              Total coins earned: {coins} 🪙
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
              className="mt-7 rounded-xl bg-orange-600 px-7 py-3 font-bold text-white transition hover:bg-orange-700 disabled:opacity-50"
            >
              🔄 Play Again
            </button>
          </section>
        )}

        <footer className="py-8 text-center text-sm text-slate-500">
          Every riddle solved is another step toward better English. ✨
        </footer>
      </div>
    </main>
  );
}
