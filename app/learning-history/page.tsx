
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Activity = {
  date: string;
  route: string;
};

type Progress = {
  points: number;
  sessions: number;
  activityLog: Activity[];
};

const initialProgress: Progress = {
  points: 0,
  sessions: 0,
  activityLog: [],
};

const activityDetails: Record<
  string,
  { title: string; icon: string; category: string }
> = {
  "/ai-chat": {
    title: "AI Conversation",
    icon: "💬",
    category: "Language Practice",
  },
  "/games": {
    title: "Vocabulary Challenge",
    icon: "📚",
    category: "Vocabulary",
  },
  "/word-scramble": {
    title: "Word Scramble",
    icon: "🔤",
    category: "Vocabulary",
  },
  "/riddle-quest": {
    title: "Riddle Quest",
    icon: "🧩",
    category: "Reasoning",
  },
  "/sentence-builder": {
    title: "Sentence Builder",
    icon: "✍️",
    category: "Grammar",
  },
  "/memory-game": {
    title: "Memory Challenge",
    icon: "🧠",
    category: "Memory Training",
  },
  "/mystery-word": {
    title: "Mystery Word Detective",
    icon: "🔎",
    category: "Vocabulary",
  },
  "/dragon-speed": {
    title: "Dragon Speed Challenge",
    icon: "🐉",
    category: "Speed Practice",
  },
  "/daily-challenge": {
    title: "Daily Learning Challenge",
    icon: "🎯",
    category: "Daily Practice",
  },
  "/mythical-adventure": {
    title: "Mythical Adventure",
    icon: "🏰",
    category: "Adventure Learning",
  },
};

function formatDate(dateKey: string): string {
  const parts = dateKey.split("-").map(Number);

  if (
    parts.length !== 3 ||
    parts.some((part) => !Number.isFinite(part))
  ) {
    return dateKey;
  }

  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);

  if (Number.isNaN(date.getTime())) return dateKey;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function LearningHistoryPage() {
  const router = useRouter();

  const [progress, setProgress] = useState<Progress>(initialProgress);
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState("all");
  const [errorMessage, setErrorMessage] = useState("");

  const loadHistory = useCallback(async () => {
    setReady(false);
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setProgress(initialProgress);
        setReady(true);
        return;
      }

      // Load statistics and activities directly from Supabase.
      const [progressResult, activityResult] = await Promise.all([
        supabase
          .from("user_progress")
          .select("points, sessions")
          .eq("user_id", user.id)
          .maybeSingle(),

        supabase
          .from("activity_log")
          .select("activity_date, route")
          .eq("user_id", user.id)
          .order("activity_date", { ascending: false }),
      ]);

      if (progressResult.error) throw progressResult.error;
      if (activityResult.error) throw activityResult.error;

      const activityLog: Activity[] = (activityResult.data ?? []).map(
        (item) => ({
          date: item.activity_date,
          route: item.route,
        })
      );

      setProgress({
        points: progressResult.data?.points ?? 0,
        sessions: progressResult.data?.sessions ?? 0,
        activityLog,
      });
    } catch (error) {
      console.error("Could not load learning history:", error);

      setProgress(initialProgress);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not load your learning history."
      );
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    loadHistory();

    window.addEventListener("focus", loadHistory);
    window.addEventListener("learning-progress-updated", loadHistory);

    return () => {
      window.removeEventListener("focus", loadHistory);
      window.removeEventListener(
        "learning-progress-updated",
        loadHistory
      );
    };
  }, [loadHistory]);

  const filteredActivities = progress.activityLog
    .filter((activity) => {
      if (filter === "all") return true;
      if (filter === "chat") return activity.route === "/ai-chat";
      return activity.route !== "/ai-chat";
    })
    .slice()
    .reverse();

  const uniqueDates = new Set(
    progress.activityLog.map((activity) => activity.date)
  );

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-8 text-gray-900 md:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-indigo-600">
              YOUR LEARNING JOURNEY
            </p>
            <h1 className="mt-2 text-3xl font-bold md:text-4xl">
              📅 Learning History
            </h1>
            <p className="mt-2 text-gray-600">
              Review the activities you've recorded while learning.
            </p>
          </div>

          <button
            onClick={() => router.push("/")}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 font-semibold hover:bg-gray-50"
          >
            ← Dashboard
          </button>
        </header>

        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Recorded Activities</p>
            <p className="mt-2 text-3xl font-bold text-indigo-600">
              {ready ? progress.activityLog.length : "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Learning Sessions</p>
            <p className="mt-2 text-3xl font-bold text-purple-600">
              {ready ? progress.sessions : "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Points Earned</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {ready ? progress.points : "—"}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">Activity Timeline</h2>
              <p className="mt-1 text-sm text-gray-500">
                {uniqueDates.size} different learning day
                {uniqueDates.size === 1 ? "" : "s"} recorded
              </p>
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800"
              aria-label="Filter learning activities"
            >
              <option value="all">All activities</option>
              <option value="chat">AI conversations</option>
              <option value="games">Learning games</option>
            </select>
          </div>

          {!ready ? (
            <p className="py-10 text-center text-gray-500">
              Loading your learning history...
            </p>
          ) : errorMessage ? (
            <div className="py-10 text-center">
              <p className="font-semibold text-red-600">
                Could not load your learning history.
              </p>
              <p className="mt-2 text-sm text-gray-500">
                {errorMessage}
              </p>
              <button
                onClick={loadHistory}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
              >
                Try Again
              </button>
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="py-12 text-center">
              <span className="text-5xl">🌱</span>
              <h3 className="mt-4 text-lg font-bold">
                No activities to show yet
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Start an AI conversation or complete a learning activity.
                Your recorded activities will appear here.
              </p>
              <button
                onClick={() => router.push("/ai-chat")}
                className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
              >
                Start AI Conversation
              </button>
            </div>
          ) : (
            <div className="mt-6">
              {filteredActivities.map((activity, index) => {
                const details = activityDetails[activity.route] ?? {
                  title: activity.route.startsWith("/")
                    ? activity.route.slice(1).replace(/-/g, " ")
                    : activity.route,
                  icon: "📖",
                  category: "Learning Activity",
                };

                return (
                  <article
                    key={`${activity.date}-${activity.route}-${index}`}
                    className="flex gap-4 border-b border-gray-100 py-5 last:border-b-0"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
                      {details.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold capitalize">
                        {details.title}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {details.category}
                      </p>
                      <p className="mt-2 text-sm text-indigo-600">
                        {formatDate(activity.date)}
                      </p>
                    </div>

                    <span className="self-center text-xs font-semibold text-green-700">
                      Recorded ✓
                    </span>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={() => router.push("/achievements")}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 font-semibold hover:bg-gray-50"
          >
            🏆 View Achievements
          </button>

          <button
            onClick={() => router.push("/ai-chat")}
            className="rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            💬 Practise with AI
          </button>
        </footer>
      </div>
    </main>
  );
}
