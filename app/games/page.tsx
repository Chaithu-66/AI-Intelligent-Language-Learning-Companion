
"use client";

import { useState, useRef } from "react";
import { supabase } from "@/lib/supabase";

const words = [
  { word: "Happy", meaning: "Feeling joy or pleasure" },
  { word: "Brave", meaning: "Ready to face danger" },
  { word: "Rapid", meaning: "Happening very quickly" },
  { word: "Tiny", meaning: "Very small in size" },
  { word: "Honest", meaning: "Always telling the truth" },
  { word: "Ancient", meaning: "Belonging to a very old time" },
];

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function GamesPage() {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState("");
  const [score, setScore] = useState(0);
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const activityRecordedRef = useRef(false);

  const options = [
    words[current].meaning,
    ...words
      .filter((item) => item.word !== words[current].word)
      .map((item) => item.meaning),
  ];

  const shuffledOptions = [...options].sort((a, b) => {
    const seedA = a.length * 7 + a.charCodeAt(0);
    const seedB = b.length * 7 + b.charCodeAt(0);
    return seedA - seedB;
  });

  async function saveProgress(finalScore: number) {
    if (activityRecordedRef.current) return;

    activityRecordedRef.current = true;
    setSaving(true);
    setSaveMessage("Saving your progress...");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData.user;
      if (!user) throw new Error("Please log in to save your progress.");

      const today = getDateKey(new Date());

      const { error: challengeError } = await supabase
        .from("learning_progress")
        .upsert(
          {
            user_id: user.id,
            challenge_date: today,
            challenge_name: "Vocabulary Challenge",
            completed: true,
            score: finalScore,
          },
          {
            onConflict: "user_id,challenge_date,challenge_name",
          }
        );

      if (challengeError) throw challengeError;

      const { data: existing, error: readError } = await supabase
        .from("user_progress")
        .select(
          "completed, points, sessions, current_streak, longest_streak, activity_dates"
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (readError) throw readError;

      const completed: string[] = existing?.completed ?? [];
      const activityDates: string[] = existing?.activity_dates ?? [];
      const alreadyCompleted = completed.includes("/games");

      const updatedCompleted = alreadyCompleted
        ? completed
        : [...completed, "/games"];

      const updatedDates = Array.from(
        new Set([...activityDates, today])
      ).sort();

      let currentStreak = 0;
      const dateSet = new Set(updatedDates);
      const cursor = new Date();
      cursor.setHours(0, 0, 0, 0);

      while (dateSet.has(getDateKey(cursor))) {
        currentStreak++;
        cursor.setDate(cursor.getDate() - 1);
      }

      const longestStreak = Math.max(
        existing?.longest_streak ?? 0,
        currentStreak
      );

      const { error: progressError } = await supabase
        .from("user_progress")
        .upsert(
          {
            user_id: user.id,
            completed: updatedCompleted,
            points: (existing?.points ?? 0) +
              (alreadyCompleted ? 0 : finalScore),
            sessions: (existing?.sessions ?? 0) +
              (alreadyCompleted ? 0 : 1),
            current_streak: currentStreak,
            longest_streak: longestStreak,
            activity_dates: updatedDates,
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
            activity_date: today,
            route: "/games",
          },
          {
            onConflict: "user_id,activity_date,route",
          }
        );

      if (activityError) throw activityError;

      window.dispatchEvent(
        new Event("learning-progress-updated")
      );

      setSaveMessage("Progress saved successfully! 🎉");
    } catch (error) {
      console.error("Vocabulary Challenge save error:", error);
      activityRecordedRef.current = false;
      setSaveMessage(
        error instanceof Error
          ? `Could not save progress: ${error.message}`
          : "Could not save progress. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  function checkAnswer() {
    if (!selected || checked) return;

    if (selected === words[current].meaning) {
      setScore((previous) => previous + 1);
    }

    setChecked(true);
  }

  function nextQuestion() {
    if (current === words.length - 1) {
      const finalScore =
        score + (selected === words[current].meaning ? 1 : 0);

      setFinished(true);
      void saveProgress(finalScore);
    } else {
      setCurrent((previous) => previous + 1);
      setSelected("");
      setChecked(false);
    }
  }

  function restartGame() {
    setCurrent(0);
    setSelected("");
    setScore(0);
    setChecked(false);
    setFinished(false);
    setSaveMessage("");
    activityRecordedRef.current = false;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-100 px-4 py-10 text-gray-900">
      <div className="mx-auto max-w-2xl">
        <a
          href="/ai-chat"
          className="mb-8 inline-block text-sm font-semibold text-indigo-700 hover:text-indigo-900"
        >
          ← Back to AI Language Companion
        </a>

        <header className="mb-8 text-center">
          <div className="mb-3 text-5xl">🎮</div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Vocabulary Challenge
          </h1>
          <p className="mt-3 text-gray-600">
            Learn new words and improve your English!
          </p>
        </header>

        <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-xl sm:p-9">
          {finished ? (
            <div className="py-8 text-center">
              <div className="text-6xl">
                {score >= 5 ? "🏆" : score >= 3 ? "🌟" : "💪"}
              </div>
              <h2 className="mt-5 text-2xl font-bold">
                Game completed!
              </h2>
              <p className="mt-3 text-lg text-gray-600">
                Your score:{" "}
                <span className="font-bold text-indigo-700">
                  {score}/{words.length}
                </span>
              </p>
              <p className="mt-2 text-gray-600">
                {score === words.length
                  ? "Perfect! You know these words very well."
                  : "Keep practising. You will improve with every game!"}
              </p>

              {saving && (
                <p className="mt-4 text-sm text-indigo-600" role="status">
                  Saving your progress...
                </p>
              )}

              {saveMessage && !saving && (
                <p className="mt-4 text-sm font-medium text-green-700" role="status">
                  {saveMessage}
                </p>
              )}

              <button
                onClick={restartGame}
                disabled={saving}
                className="mt-7 rounded-xl bg-indigo-600 px-7 py-3 font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                🔄 Play Again
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6 flex items-center justify-between gap-3">
                <span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
                  Question {current + 1} of {words.length}
                </span>
                <span className="rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700">
                  ⭐ Score: {score}
                </span>
              </div>

              <div className="mb-7 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{
                    width: `${((current + 1) / words.length) * 100}%`,
                  }}
                />
              </div>

              <p className="text-center text-sm font-medium uppercase tracking-widest text-gray-500">
                What does this word mean?
              </p>

              <div className="my-6 rounded-2xl bg-indigo-50 px-5 py-8 text-center">
                <h2 className="text-4xl font-extrabold text-indigo-700">
                  {words[current].word}
                </h2>
              </div>

              <div className="space-y-3">
                {shuffledOptions.map((option) => {
                  const isCorrect = option === words[current].meaning;
                  let style =
                    "w-full rounded-xl border-2 p-4 text-left transition ";

                  if (checked && isCorrect) {
                    style += "border-green-500 bg-green-50 text-green-800";
                  } else if (checked && selected === option && !isCorrect) {
                    style += "border-red-400 bg-red-50 text-red-800";
                  } else if (selected === option) {
                    style += "border-indigo-500 bg-indigo-50 text-indigo-800";
                  } else {
                    style +=
                      "border-gray-200 hover:border-indigo-300 hover:bg-gray-50";
                  }

                  return (
                    <button
                      key={option}
                      onClick={() => !checked && setSelected(option)}
                      disabled={checked}
                      className={style}
                    >
                      {option}
                      {checked && isCorrect && (
                        <span className="float-right">✓</span>
                      )}
                      {checked && selected === option && !isCorrect && (
                        <span className="float-right">✗</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {checked && (
                <p
                  className={`mt-5 rounded-xl p-4 font-medium ${
                    selected === words[current].meaning
                      ? "bg-green-50 text-green-800"
                      : "bg-amber-50 text-amber-800"
                  }`}
                  role="status"
                >
                  {selected === words[current].meaning
                    ? "🎉 Correct! Well done!"
                    : `Not quite! ${words[current].word} means: ${words[current].meaning}.`}
                </p>
              )}

              <button
                onClick={checked ? nextQuestion : checkAnswer}
                disabled={!selected && !checked}
                className="mt-6 w-full rounded-xl bg-indigo-600 px-6 py-4 font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {checked
                  ? current === words.length - 1
                    ? "See My Results →"
                    : "Next Question →"
                  : "Check Answer"}
              </button>
            </>
          )}
        </section>

        <p className="mt-6 text-center text-sm text-gray-500">
          Learn a little every day. Progress starts with practice! ✨
        </p>
      </div>
    </main>
  );
}
