
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const cards = [
  { id: 1, pair: "apple", content: "🍎" },
  { id: 2, pair: "apple", content: "🍎" },
  { id: 3, pair: "book", content: "📚" },
  { id: 4, pair: "book", content: "📚" },
  { id: 5, pair: "star", content: "⭐" },
  { id: 6, pair: "star", content: "⭐" },
  { id: 7, pair: "heart", content: "❤️" },
  { id: 8, pair: "heart", content: "❤️" },
  { id: 9, pair: "moon", content: "🌙" },
  { id: 10, pair: "moon", content: "🌙" },
  { id: 11, pair: "flower", content: "🌸" },
  { id: 12, pair: "flower", content: "🌸" },
];

function shuffleCards() {
  return [...cards].sort(() => Math.random() - 0.5);
}

function getTodayKey() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function MemoryGamePage() {
  const [deck, setDeck] = useState(shuffleCards);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (matched.length !== cards.length / 2 || saving) return;

    async function saveGame() {
      setSaving(true);
      setSaveMessage("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error("Please log in to save your game progress.");
        }

        const today = getTodayKey();

        // Check whether this game was already completed today.
        const { data: previousGame, error: checkError } = await supabase
          .from("learning_progress")
          .select("id, completed")
          .eq("user_id", user.id)
          .eq("challenge_date", today)
          .eq("challenge_name", "Memory Game")
          .maybeSingle();

        if (checkError) throw checkError;

        if (previousGame?.completed) {
          setSaveMessage("Your Memory Game progress is already saved today!");
          return;
        }

        // Save the completed game.
        const { error: gameError } = await supabase
          .from("learning_progress")
          .upsert(
            {
              user_id: user.id,
              challenge_date: today,
              challenge_name: "Memory Game",
              completed: true,
              score: 10,
            },
            {
              onConflict: "user_id,challenge_date,challenge_name",
            }
          );

        if (gameError) throw gameError;

        // Read the learner's existing progress.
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

        const alreadyCounted = completed.includes("/memory-game");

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

        let currentStreak = Number(oldProgress?.current_streak) || 0;

        if (!activityDates.includes(today)) {
          currentStreak =
            lastDate === yesterday ? currentStreak + 1 : 1;
        }

        const updatedProgress = {
          user_id: user.id,
          completed: alreadyCounted
            ? completed
            : [...completed, "/memory-game"],
          points: (Number(oldProgress?.points) || 0) + (alreadyCounted ? 0 : 10),
          sessions: (Number(oldProgress?.sessions) || 0) + (alreadyCounted ? 0 : 1),
          current_streak: currentStreak,
          longest_streak: Math.max(
            Number(oldProgress?.longest_streak) || 0,
            currentStreak
          ),
          activity_dates: Array.from(new Set([...activityDates, today])),
          updated_at: new Date().toISOString(),
        };

        const { error: progressError } = await supabase
          .from("user_progress")
          .upsert(updatedProgress, { onConflict: "user_id" });

        if (progressError) throw progressError;

        // Record the activity separately for learning history.
        const { error: activityError } = await supabase
          .from("activity_log")
          .upsert(
            {
              user_id: user.id,
              activity_date: today,
              route: "/memory-game",
            },
            {
              onConflict: "user_id,activity_date,route",
            }
          );

        if (activityError) throw activityError;

        window.dispatchEvent(new Event("learning-progress-updated"));
        setSaveMessage("🎉 Game completed! Your progress is saved.");
      } catch (error) {
        console.error("Memory Game save error:", error);
        setSaveMessage(
          error instanceof Error
            ? error.message
            : "Could not save your progress. Please try again."
        );
      } finally {
        setSaving(false);
      }
    }

    saveGame();
  }, [matched.length]);

  function flipCard(cardId: number) {
    if (locked || flipped.includes(cardId) || completed) return;

    const card = deck.find((item) => item.id === cardId);
    if (!card || matched.includes(card.pair)) return;

    const nextFlipped = [...flipped, cardId];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((previous) => previous + 1);
      setLocked(true);

      const firstCard = deck.find(
        (item) => item.id === nextFlipped[0]
      );
      const secondCard = deck.find(
        (item) => item.id === nextFlipped[1]
      );

      if (firstCard && secondCard && firstCard.pair === secondCard.pair) {
        setMatched((previous) => [...previous, firstCard.pair]);
        setFlipped([]);
        setLocked(false);
      } else {
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 900);
      }
    }
  }

  function restartGame() {
    setDeck(shuffleCards());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
    setSaveMessage("");
  }

  const completed = matched.length === cards.length / 2;

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-100 via-white to-indigo-100 px-4 py-8 text-gray-900 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <a
          href="/games"
          className="mb-7 inline-block font-semibold text-indigo-700 hover:text-indigo-900"
        >
          ← Back to Vocabulary Game
        </a>

        <header className="mb-8 text-center">
          <div className="mb-3 text-5xl">🧠</div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">
            Memory Challenge
          </h1>
          <p className="mt-3 text-gray-600">
            Flip the cards and find all matching pairs!
          </p>
        </header>

        <section className="rounded-3xl border border-purple-100 bg-white p-5 shadow-xl sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="rounded-xl bg-purple-50 px-4 py-3 text-center">
              <p className="text-sm text-gray-600">Moves</p>
              <p className="text-2xl font-extrabold text-purple-700">
                {moves}
              </p>
            </div>

            <div className="rounded-xl bg-green-50 px-4 py-3 text-center">
              <p className="text-sm text-gray-600">Pairs found</p>
              <p className="text-2xl font-extrabold text-green-700">
                {matched.length}/{cards.length / 2}
              </p>
            </div>

            <button
              onClick={restartGame}
              className="rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white hover:bg-indigo-700"
            >
              ↻ Restart
            </button>
          </div>

          {completed && (
            <div
              className="mb-6 rounded-2xl bg-green-50 p-5 text-center"
              role="status"
            >
              <div className="text-4xl">🏆</div>
              <h2 className="mt-2 text-xl font-bold text-green-800">
                Excellent! You matched every pair!
              </h2>
              <p className="mt-2 text-green-700">
                You completed the game in {moves} moves.
              </p>
              {saving && (
                <p className="mt-2 text-sm text-gray-600">
                  Saving your progress...
                </p>
              )}
              {saveMessage && (
                <p className="mt-2 text-sm font-semibold text-green-800">
                  {saveMessage}
                </p>
              )}
              <button
                onClick={restartGame}
                className="mt-4 rounded-xl bg-green-600 px-5 py-3 font-bold text-white hover:bg-green-700"
              >
                Play Again
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4">
            {deck.map((card) => {
              const isFlipped = flipped.includes(card.id);
              const isMatched = matched.includes(card.pair);
              const isVisible = isFlipped || isMatched;

              return (
                <button
                  key={card.id}
                  onClick={() => flipCard(card.id)}
                  disabled={isMatched || locked || completed}
                  aria-label={
                    isVisible ? `Card ${card.content}` : "Reveal hidden card"
                  }
                  className={`flex aspect-square items-center justify-center rounded-2xl border-2 text-4xl transition duration-200 sm:text-5xl ${
                    isMatched
                      ? "border-green-300 bg-green-100"
                      : isFlipped
                        ? "border-purple-300 bg-purple-50"
                        : "border-indigo-200 bg-indigo-600 text-white shadow-md hover:-translate-y-1 hover:bg-indigo-700"
                  }`}
                >
                  {isVisible ? card.content : "?"}
                </button>
              );
            })}
          </div>

          <p className="mt-6 text-center text-sm text-gray-500">
            Tip: Remember the positions of the symbols to find pairs in fewer
            moves.
          </p>
        </section>
      </div>
    </main>
  );
}
