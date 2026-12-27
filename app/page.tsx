
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Progress = {
  completed: string[];
  points: number;
  sessions: number;
  currentStreak: number;
  longestStreak: number;
  activityDates: string[];
};

type WeeklyDay = {
  key: string;
  day: string;
  count: number;
};

const DAILY_GOAL = 3;
const DAILY_GOAL_KEY = "language-companion-daily-goal";

const initialProgress: Progress = {
  completed: [],
  points: 0,
  sessions: 0,
  currentStreak: 0,
  longestStreak: 0,
  activityDates: [],
};

const games = [
  { title: "Daily Learning Challenge", route: "/daily-challenge", icon: "🎯" },
  { title: "AI Conversation Practice", route: "/conversation-practice", icon: "🗣️" },
  { title: "Pronunciation Practice", route: "/pronunciation-practice", icon: "🎤" },
  { title: "Smart Revision", route: "/smart-revision", icon: "🧠" },
  { title: "Vocabulary Challenge", route: "/games", icon: "📚" },
  { title: "Memory Challenge", route: "/memory-game", icon: "🧠" },
  { title: "Word Scramble", route: "/word-scramble", icon: "🔤" },
  { title: "Riddle Quest", route: "/riddle-quest", icon: "🧩" },
  { title: "Sentence Builder", route: "/sentence-builder", icon: "✍️" },
  { title: "Mystery Word Detective", route: "/mystery-word", icon: "🔎" },
  { title: "Dragon Speed Challenge", route: "/dragon-speed", icon: "🐉" },
];

function getTodayKey() {
  const date = new Date();

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function getLastSevenDays(): WeeklyDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));

    const key = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    return {
      key,
      day: date.toLocaleDateString("en-US", { weekday: "short" }),
      count: 0,
    };
  });
}

function createWeeklyActivity(dates: string[]): WeeklyDay[] {
  return getLastSevenDays().map((day) => ({
    ...day,
    count: dates.includes(day.key) ? 1 : 0,
  }));
}

export default function Dashboard() {
  const router = useRouter();

  const [progress, setProgress] = useState<Progress>(initialProgress);
  const [weeklyActivity, setWeeklyActivity] = useState<WeeklyDay[]>([]);
  const [ready, setReady] = useState(false);
  const [dailyGoalProgress, setDailyGoalProgress] = useState(0);
  const [dailyChallengeCompleted, setDailyChallengeCompleted] = useState(false);
  const [dailyChallengeScore, setDailyChallengeScore] = useState<number | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  const refreshProgress = useCallback(async () => {
    setErrorMessage("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      router.replace("/login");
      return;
    }

    const userId = authData.user.id;

    let { data, error } = await supabase
      .from("user_progress")
      .select(
        "completed, points, sessions, current_streak, longest_streak, activity_dates"
      )
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      setErrorMessage(error.message);
      setReady(true);
      return;
    }

    if (!data) {
      const { data: insertedData, error: insertError } = await supabase
        .from("user_progress")
        .insert({
          user_id: userId,
          completed: [],
          points: 0,
          sessions: 0,
          current_streak: 0,
          longest_streak: 0,
          activity_dates: [],
        })
        .select(
          "completed, points, sessions, current_streak, longest_streak, activity_dates"
        )
        .single();

      if (insertError) {
        // Another simultaneous dashboard load may have created the row.
        if (insertError.code === "23505") {
          const retry = await supabase
            .from("user_progress")
            .select(
              "completed, points, sessions, current_streak, longest_streak, activity_dates"
            )
            .eq("user_id", userId)
            .single();

          data = retry.data;
          error = retry.error;
        } else {
          setErrorMessage(insertError.message);
          setReady(true);
          return;
        }
      } else {
        data = insertedData;
      }
    }

    if (error || !data) {
      setErrorMessage(error?.message || "Could not load your progress.");
      setReady(true);
      return;
    }

    const loadedProgress: Progress = {
      completed: Array.isArray(data.completed) ? data.completed : [],
      points: Number(data.points) || 0,
      sessions: Number(data.sessions) || 0,
      currentStreak: Number(data.current_streak) || 0,
      longestStreak: Number(data.longest_streak) || 0,
      activityDates: Array.isArray(data.activity_dates)
        ? data.activity_dates
        : [],
    };

    setProgress(loadedProgress);
    setWeeklyActivity(createWeeklyActivity(loadedProgress.activityDates));

    try {
      const savedGoal = localStorage.getItem(DAILY_GOAL_KEY);
      const goalData = savedGoal ? JSON.parse(savedGoal) : null;

      setDailyGoalProgress(
        goalData?.date === getTodayKey()
          ? Math.min(DAILY_GOAL, Math.max(0, Number(goalData.count) || 0))
          : 0
      );
    } catch {
      setDailyGoalProgress(0);
    }

    try {
      const savedChallenge = localStorage.getItem(
        "language-companion-daily-challenge"
      );
      const challengeData = savedChallenge ? JSON.parse(savedChallenge) : null;

      const completedToday =
        challengeData?.date === getTodayKey() &&
        challengeData?.completed === true;

      setDailyChallengeCompleted(completedToday);
      setDailyChallengeScore(
        completedToday && Number.isFinite(Number(challengeData?.score))
          ? Number(challengeData.score)
          : null
      );
    } catch {
      setDailyChallengeCompleted(false);
      setDailyChallengeScore(null);
    }

    setReady(true);
  }, [router]);

  useEffect(() => {
    refreshProgress();

    const handleFocus = () => refreshProgress();
    const handleProgressUpdate = () => refreshProgress();

    window.addEventListener("focus", handleFocus);
    window.addEventListener("learning-progress-updated", handleProgressUpdate);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(
        "learning-progress-updated",
        handleProgressUpdate
      );
    };
  }, [refreshProgress]);

  async function resetProgress() {
    const confirmed = window.confirm(
      "Are you sure you want to reset all your learning progress?"
    );

    if (!confirmed) return;

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      router.replace("/login");
      return;
    }

    const { error } = await supabase
      .from("user_progress")
      .update({
        completed: [],
        points: 0,
        sessions: 0,
        current_streak: 0,
        longest_streak: 0,
        activity_dates: [],
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", authData.user.id);

    if (error) {
      alert("Could not reset progress: " + error.message);
      return;
    }

    localStorage.removeItem("language-companion-daily-challenge");
    localStorage.removeItem(DAILY_GOAL_KEY);

    window.dispatchEvent(new Event("learning-progress-updated"));
    await refreshProgress();

    alert("Your learning progress has been reset!");
  }

  const maxActivity = Math.max(
    1,
    ...weeklyActivity.map((day) => day.count)
  );

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-8 text-gray-900 md:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-medium text-indigo-600">
              Your learning journey
            </p>
            <h1 className="mt-1 text-3xl font-bold md:text-4xl">
              Welcome back 👋
            </h1>
            <p className="mt-2 text-gray-600">
              Keep learning, practising, and improving every day.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => router.push("/ai-chat")}
              className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-md transition hover:bg-indigo-700"
            >
              💬 AI Conversation
            </button>

            <button
              onClick={handleLogout}
              className="rounded-xl border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50"
            >
              Logout
            </button>
          </div>
        </header>

        {errorMessage && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            Could not load progress: {errorMessage}
          </div>
        )}

        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Points</p>
            <p className="mt-2 text-3xl font-bold text-indigo-600">
              {ready ? progress.points : 0}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Earn points as you learn
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Games Completed</p>
            <p className="mt-2 text-3xl font-bold text-purple-600">
              {ready ? progress.completed.length : 0}
            </p>
            <p className="mt-1 text-sm text-gray-500">Keep practising</p>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Current Streak</p>
            <p className="mt-2 text-3xl font-bold text-orange-600">
              {ready ? progress.currentStreak : 0} 🔥
            </p>
            <p className="mt-1 text-sm text-gray-500">Days in a row</p>
          </div>

          <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Learning Sessions</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {ready ? progress.sessions : 0}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Every session counts
            </p>
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-indigo-600">
                DAILY LEARNING GOAL
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                🎯 Learn something new today
              </h2>
              <p className="mt-2 text-gray-600">
                {dailyGoalProgress >= DAILY_GOAL
                  ? "Amazing! You completed today's goal! 🎉"
                  : `${dailyGoalProgress} of ${DAILY_GOAL} learning activities completed`}
              </p>
            </div>
            <span className="text-4xl">🏅</span>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{
                width: `${(dailyGoalProgress / DAILY_GOAL) * 100}%`,
              }}
            />
          </div>

          <p className="mt-2 text-right text-sm font-medium text-gray-500">
            {Math.round((dailyGoalProgress / DAILY_GOAL) * 100)}%
          </p>
        </section>

        <section className="mb-8 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-indigo-100">
                DAILY LEARNING CHALLENGE
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                {dailyChallengeCompleted
                  ? "🎉 Today's challenge is complete!"
                  : "🎯 Make today count!"}
              </h2>
              <p className="mt-2 text-indigo-100">
                {dailyChallengeCompleted
                  ? `You scored ${dailyChallengeScore ?? 0} out of 5. Come back tomorrow for a new challenge.`
                  : "Answer five questions on grammar, vocabulary, and spelling. Earn points and a bonus for a perfect score."}
              </p>
            </div>

            <button
              onClick={() => router.push("/daily-challenge")}
              className="rounded-xl bg-white px-5 py-3 font-semibold text-indigo-700 transition hover:bg-indigo-50"
            >
              {dailyChallengeCompleted ? "View Results →" : "Start Daily Challenge →"}
            </button>
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <p className="font-semibold text-indigo-600">
              PERSONALIZED FOR YOU
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              🎯 Recommended for You
            </h2>
            <p className="mt-2 text-gray-600">
              Choose your next activity based on your learning progress.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {!progress.completed.includes("/games") && (
              <article className="rounded-xl border border-gray-200 p-5">
                <span className="text-3xl">📚</span>
                <h3 className="mt-3 text-lg font-bold">Build Your Vocabulary</h3>
                <p className="mt-2 text-sm text-gray-600">
                  Practise new words and strengthen your vocabulary.
                </p>
                <p className="mt-3 text-xs font-semibold text-indigo-600">
                  RECOMMENDED: VOCABULARY
                </p>
                <button
                  onClick={() => router.push("/games")}
                  className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                >
                  Start Practice →
                </button>
              </article>
            )}

            <article className="rounded-xl border border-gray-200 p-5">
              <span className="text-3xl">💬</span>
              <h3 className="mt-3 text-lg font-bold">Improve Your Grammar</h3>
              <p className="mt-2 text-sm text-gray-600">
                Chat with your AI companion and practise writing correct sentences.
              </p>
              <p className="mt-3 text-xs font-semibold text-indigo-600">
                RECOMMENDED: CONVERSATION
              </p>
              <button
                onClick={() => router.push("/ai-chat")}
                className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
              >
                Chat with AI →
              </button>
            </article>

            {!progress.completed.includes("/memory-game") && (
              <article className="rounded-xl border border-gray-200 p-5">
                <span className="text-3xl">🧠</span>
                <h3 className="mt-3 text-lg font-bold">Train Your Memory</h3>
                <p className="mt-2 text-sm text-gray-600">
                  Challenge yourself to remember information and improve recall.
                </p>
                <p className="mt-3 text-xs font-semibold text-indigo-600">
                  RECOMMENDED: MEMORY
                </p>
                <button
                  onClick={() => router.push("/memory-game")}
                  className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                >
                  Play Memory Game →
                </button>
              </article>
            )}

            {progress.points >= 50 && (
              <article className="rounded-xl border border-gray-200 p-5">
                <span className="text-3xl">🐉</span>
                <h3 className="mt-3 text-lg font-bold">
                  Take the Next Challenge
                </h3>
                <p className="mt-2 text-sm text-gray-600">
                  You've earned at least 50 points. Try a speed-based language challenge.
                </p>
                <p className="mt-3 text-xs font-semibold text-indigo-600">
                  RECOMMENDED: ADVANCED PRACTICE
                </p>
                <button
                  onClick={() => router.push("/dragon-speed")}
                  className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                >
                  Try Speed Challenge →
                </button>
              </article>
            )}

            {progress.completed.includes("/games") &&
              progress.completed.includes("/memory-game") &&
              progress.sessions >= 3 && (
                <article className="rounded-xl border border-green-200 bg-green-50 p-5">
                  <span className="text-3xl">🏆</span>
                  <h3 className="mt-3 text-lg font-bold">Keep Your Momentum</h3>
                  <p className="mt-2 text-sm text-gray-600">
                    You've explored multiple activities. Continue practising to strengthen your skills.
                  </p>
                  <button
                    onClick={() => router.push("/ai-chat")}
                    className="mt-4 w-full rounded-lg bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800"
                  >
                    Continue Learning →
                  </button>
                </article>
              )}
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Weekly Activity</h2>
              <p className="mt-1 text-sm text-gray-500">
                Your learning activity over the last seven days
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
              Last 7 days
            </span>
          </div>

          <div className="grid grid-cols-7 items-end gap-2 sm:gap-4">
            {weeklyActivity.map((day) => (
              <div key={day.key} className="flex flex-col items-center gap-2">
                <span className="text-xs text-gray-500">{day.count}</span>
                <div className="flex h-32 w-full items-end justify-center rounded-lg bg-gray-50 p-1">
                  <div
                    className="w-full max-w-12 rounded-t-md bg-indigo-500 transition-all"
                    style={{
                      height: `${Math.max(
                        day.count > 0 ? 12 : 4,
                        (day.count / maxActivity) * 100
                      )}%`,
                    }}
                  />
                </div>
                <span className="text-xs text-gray-500">{day.day}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <div className="mb-5">
            <h2 className="text-2xl font-bold">Choose Your Challenge</h2>
            <p className="mt-1 text-gray-600">
              Improve your vocabulary, memory, and language skills.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => {
              const completed = progress.completed.includes(game.route);

              return (
                <button
                  key={game.route}
                  onClick={() => router.push(game.route)}
                  className="rounded-2xl border border-gray-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{game.icon}</span>
                    {completed && (
                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                        Completed ✓
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{game.title}</h3>
                  <p className="mt-2 text-sm text-gray-500">
                    Open this challenge and practise your skills.
                  </p>
                  <p className="mt-4 font-semibold text-indigo-600">
                    Start challenge →
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 py-6">
          <div>
            <h3 className="font-semibold">Reset learning progress</h3>
            <p className="text-sm text-gray-500">
              Clear your saved points, streaks, and activity history.
            </p>
          </div>
          <button
            onClick={resetProgress}
            className="rounded-xl border border-red-200 px-4 py-2 font-medium text-red-600 transition hover:bg-red-50"
          >
            Reset Progress
          </button>
        </div>

        <nav className="mt-4 flex flex-wrap justify-center gap-6 border-t border-gray-200 py-6 text-sm font-medium text-gray-600">
          <button onClick={() => router.push("/")} className="hover:text-indigo-600">
            🏠 Dashboard
          </button>
          <button onClick={() => router.push("/ai-chat")} className="hover:text-indigo-600">
            💬 AI Chat
          </button>
          <button onClick={() => router.push("/games")} className="hover:text-indigo-600">
            🎮 Games
          </button>
          <button onClick={() => router.push("/daily-challenge")} className="hover:text-indigo-600">
            🎯 Daily Challenge
          </button>
          <button onClick={() => router.push("/achievements")} className="hover:text-indigo-600">
            🏆 Achievements
          </button>
          <button onClick={() => router.push("/learning-history")} className="hover:text-indigo-600">
            📅 Learning History
          </button>
          <button onClick={() => router.push("/profile")} className="hover:text-indigo-600">
            👤 Profile & Settings
          </button>
        </nav>
      </div>
    </main>
  );
}
