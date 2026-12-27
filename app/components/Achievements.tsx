
"use client";

import { useEffect, useState } from "react";

type Progress = {
  completed: string[];
  points: number;
  sessions: number;
  currentStreak: number;
  longestStreak: number;
};

const STORAGE_KEY = "language-companion-progress";

const achievements = [
  {
    id: "first-session",
    title: "First Steps",
    description: "Complete your first learning session.",
    icon: "🌱",
    unlocked: (p: Progress) => p.sessions >= 1,
  },
  {
    id: "first-game",
    title: "Game Starter",
    description: "Complete your first game.",
    icon: "🎮",
    unlocked: (p: Progress) => p.completed.length >= 1,
  },
  {
    id: "points-50",
    title: "Point Collector",
    description: "Earn 50 learning points.",
    icon: "⭐",
    unlocked: (p: Progress) => p.points >= 50,
  },
  {
    id: "points-100",
    title: "Rising Star",
    description: "Earn 100 learning points.",
    icon: "🌟",
    unlocked: (p: Progress) => p.points >= 100,
  },
  {
    id: "streak-3",
    title: "Consistency Champion",
    description: "Reach a 3-day learning streak.",
    icon: "🔥",
    unlocked: (p: Progress) => p.longestStreak >= 3,
  },
  {
    id: "sessions-10",
    title: "Dedicated Learner",
    description: "Complete 10 learning sessions.",
    icon: "🏆",
    unlocked: (p: Progress) => p.sessions >= 10,
  },
];

export default function Achievements() {
  const [progress, setProgress] = useState<Progress>({
    completed: [],
    points: 0,
    sessions: 0,
    currentStreak: 0,
    longestStreak: 0,
  });

  useEffect(() => {
    function loadProgress() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;

        const data = JSON.parse(saved);

        setProgress({
          completed: Array.isArray(data.completed) ? data.completed : [],
          points: Number(data.points) || 0,
          sessions: Number(data.sessions) || 0,
          currentStreak: Number(data.currentStreak) || 0,
          longestStreak: Number(data.longestStreak) || 0,
        });
      } catch (error) {
        console.error("Could not load achievements:", error);
      }
    }

    loadProgress();
    window.addEventListener("focus", loadProgress);
    window.addEventListener("learning-progress-updated", loadProgress);

    return () => {
      window.removeEventListener("focus", loadProgress);
      window.removeEventListener("learning-progress-updated", loadProgress);
    };
  }, []);

  const unlockedCount = achievements.filter((item) =>
    item.unlocked(progress)
  ).length;

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-10 text-gray-900 md:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="font-semibold text-indigo-600">Your rewards</p>
          <h1 className="mt-2 text-3xl font-bold md:text-4xl">
            🏆 Achievements & Badges
          </h1>
          <p className="mt-3 text-gray-600">
            Every practice session brings you closer to a new achievement.
          </p>
        </header>

        <section className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">Achievements unlocked</p>
              <p className="mt-2 text-3xl font-bold text-indigo-600">
                {unlockedCount} / {achievements.length}
              </p>
            </div>
            <span className="text-5xl">🎖️</span>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{
                width: `${(unlockedCount / achievements.length) * 100}%`,
              }}
            />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((achievement) => {
            const unlocked = achievement.unlocked(progress);

            return (
              <article
                key={achievement.id}
                className={`rounded-2xl border p-6 shadow-sm transition ${
                  unlocked
                    ? "border-indigo-200 bg-white"
                    : "border-gray-200 bg-gray-50 opacity-75"
                }`}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl text-4xl ${
                      unlocked ? "bg-indigo-50" : "bg-gray-200 grayscale"
                    }`}
                  >
                    {achievement.icon}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      unlocked
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {unlocked ? "Unlocked ✓" : "Locked"}
                  </span>
                </div>

                <h2 className="mt-5 text-lg font-bold">
                  {achievement.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  {achievement.description}
                </p>
              </article>
            );
          })}
        </section>

        <button
          onClick={() => (window.location.href = "/")}
          className="mt-8 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
        >
          ← Back to Dashboard
        </button>
      </div>
    </main>
  );
}
