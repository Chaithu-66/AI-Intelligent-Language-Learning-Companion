
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { recordActivity } from "@/lib/activity";

type Question = {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
};

const questions: Question[] = [
  {
    question: "Choose the correct sentence.",
    options: ["She are happy.", "She is happy.", "She am happy.", "She be happy."],
    answer: "She is happy.",
    explanation: '"She" takes "is" in the present tense.',
  },
  {
    question: 'What is the past tense of "go"?',
    options: ["Goed", "Going", "Went", "Goes"],
    answer: "Went",
    explanation: '"Went" is the simple past tense of "go".',
  },
  {
    question: "Choose the correct spelling.",
    options: ["Beautifull", "Beutiful", "Beautiful", "Beautyfull"],
    answer: "Beautiful",
    explanation: 'The correct spelling is "beautiful".',
  },
  {
    question: 'Complete the sentence: "They ___ cricket every Sunday."',
    options: ["plays", "playing", "play", "is play"],
    answer: "play",
    explanation: 'Use "play" with the plural subject "they".',
  },
  {
    question: 'Which word is closest in meaning to "quick"?',
    options: ["Slow", "Fast", "Late", "Weak"],
    answer: "Fast",
    explanation: '"Fast" is a synonym of "quick".',
  },
  {
    question: 'Choose the correct article: "I ate ___ apple."',
    options: ["a", "an", "thee", "no article"],
    answer: "an",
    explanation: 'Use "an" before a vowel sound, as in "apple".',
  },
  {
    question: 'What is the opposite of "ancient"?',
    options: ["Old", "Historic", "Modern", "Past"],
    answer: "Modern",
    explanation: '"Modern" means relating to the present or recent times.',
  },
  {
    question: "Choose the correct sentence.",
    options: [
      "He have a book.",
      "He has a book.",
      "He having a book.",
      "He haves a book.",
    ],
    answer: "He has a book.",
    explanation: 'Use "has" with "he", "she", and "it".',
  },
  {
    question: 'What is the plural of "child"?',
    options: ["Childs", "Childes", "Children", "Childrens"],
    answer: "Children",
    explanation: '"Children" is the plural form of "child".',
  },
  {
    question: 'Complete the sentence: "I ___ learning English."',
    options: ["am", "is", "are", "be"],
    answer: "am",
    explanation: 'Use "am" with the subject "I".',
  },
];

type SavedChallenge = {
  date: string;
  completed: boolean;
  score: number;
};

const STORAGE_KEY = "language-companion-daily-challenge";
const CHALLENGE_NAME = "Daily Learning Challenge";

function getTodayKey() {
  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

export default function DailyChallengePage() {
  const [questionOrder, setQuestionOrder] = useState<number[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [savedChallenge, setSavedChallenge] =
    useState<SavedChallenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function initializeChallenge() {
      const today = getTodayKey();

      const dayNumber = Math.floor(
        new Date().setHours(0, 0, 0, 0) / 86400000
      );

      const start =
        ((dayNumber % questions.length) + questions.length) %
        questions.length;

      if (active) {
        setQuestionOrder(
          Array.from({ length: 5 }, (_, i) => (start + i) % questions.length)
        );
      }

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please log in.");

        const { data, error } = await supabase
          .from("learning_progress")
          .select("score, completed")
          .eq("user_id", user.id)
          .eq("challenge_date", today)
          .eq("challenge_name", CHALLENGE_NAME)
          .maybeSingle();

        if (error) throw error;

        if (active && data?.completed) {
          const result: SavedChallenge = {
            date: today,
            completed: true,
            score: data.score ?? 0,
          };

          setSavedChallenge(result);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
        }
      } catch (error) {
        console.error("Could not load challenge progress:", error);

        try {
          const saved = localStorage.getItem(STORAGE_KEY);

          if (saved) {
            const parsed: SavedChallenge = JSON.parse(saved);

            if (active && parsed.date === today && parsed.completed) {
              setSavedChallenge(parsed);
            }
          }
        } catch {
          localStorage.removeItem(STORAGE_KEY);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    initializeChallenge();

    return () => {
      active = false;
    };
  }, []);

  const currentQuestion =
    questionOrder.length > 0
      ? questions[questionOrder[currentIndex]]
      : null;

  function chooseAnswer(option: string) {
    if (selectedAnswer !== null || finished || !currentQuestion) return;

    setSelectedAnswer(option);

    if (option === currentQuestion.answer) {
      setScore((previous) => previous + 1);
    }
  }

  async function finishChallenge(finalScore: number) {
    if (saving) return;

    setSaving(true);
    setSaveMessage("");

    const today = getTodayKey();
    const bonusPoints = finalScore === 5 ? 10 : 0;
    const earnedPoints = finalScore * 5 + bonusPoints;

    const result: SavedChallenge = {
      date: today,
      completed: true,
      score: finalScore,
    };

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in again.");

      // Check whether today's challenge is already completed.
      const { data: previousChallenge, error: checkError } = await supabase
        .from("learning_progress")
        .select("completed")
        .eq("user_id", user.id)
        .eq("challenge_date", today)
        .eq("challenge_name", CHALLENGE_NAME)
        .maybeSingle();

      if (checkError) throw checkError;

      if (previousChallenge?.completed) {
        setSavedChallenge(result);
        setFinished(true);
        return;
      }

      // Save the challenge result.
      const { error: challengeError } = await supabase
        .from("learning_progress")
        .upsert(
          {
            user_id: user.id,
            challenge_date: today,
            challenge_name: CHALLENGE_NAME,
            completed: true,
            score: finalScore,
          },
          {
            onConflict: "user_id,challenge_date,challenge_name",
          }
        );

      if (challengeError) throw challengeError;

      // Read existing user progress.
      const { data: oldProgress, error: progressError } = await supabase
        .from("user_progress")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (progressError) throw progressError;

      const completed: string[] = Array.isArray(oldProgress?.completed)
        ? oldProgress.completed
        : [];

      const activityDates: string[] = Array.isArray(
        oldProgress?.activity_dates
      )
        ? oldProgress.activity_dates
        : [];

      if (!completed.includes("/daily-challenge")) {
        completed.push("/daily-challenge");
      }

      if (!activityDates.includes(today)) {
        activityDates.push(today);
      }

      activityDates.sort();

      const yesterdayDate = new Date();
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);

      const yesterday = `${yesterdayDate.getFullYear()}-${String(
        yesterdayDate.getMonth() + 1
      ).padStart(2, "0")}-${String(yesterdayDate.getDate()).padStart(2, "0")}`;

      const previousActivityDates = activityDates.filter(
        (date) => date !== today
      );

      const lastPreviousActivity =
        previousActivityDates.length > 0
          ? previousActivityDates[previousActivityDates.length - 1]
          : "";

      let currentStreak = oldProgress?.current_streak ?? 0;

      if (lastPreviousActivity === yesterday) {
        currentStreak += 1;
      } else if (lastPreviousActivity !== "") {
        currentStreak = 1;
      } else {
        currentStreak = 1;
      }

      const longestStreak = Math.max(
        oldProgress?.longest_streak ?? 0,
        currentStreak
      );

      const updatedProgress = {
        user_id: user.id,
        completed,
        points: (oldProgress?.points ?? 0) + earnedPoints,
        sessions: (oldProgress?.sessions ?? 0) + 1,
        current_streak: currentStreak,
        longest_streak: longestStreak,
        activity_dates: activityDates,
        updated_at: new Date().toISOString(),
      };

      const { error: updateError } = await supabase
        .from("user_progress")
        .upsert(updatedProgress, { onConflict: "user_id" });

      if (updateError) throw updateError;

      // Record the activity in the activity log.
      await recordActivity("/daily-challenge");

      localStorage.setItem(STORAGE_KEY, JSON.stringify(result));

      window.dispatchEvent(new Event("learning-progress-updated"));

      setSavedChallenge(result);
      setFinished(true);
    } catch (error) {
      console.error("Could not save challenge progress:", error);

      setSaveMessage(
        "Your result could not be synced. Please check your connection and try again."
      );
    } finally {
      setSaving(false);
    }
  }

  function nextQuestion() {
    if (selectedAnswer === null || saving) return;

    if (currentIndex === questionOrder.length - 1) {
      finishChallenge(score);
    } else {
      setCurrentIndex((previous) => previous + 1);
      setSelectedAnswer(null);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 p-8 text-white">
        Loading today's challenge...
      </main>
    );
  }

  if (savedChallenge && !finished) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
        <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-slate-900 p-8 text-center shadow-xl">
          <div className="text-5xl">🎯</div>
          <h1 className="mt-4 text-3xl font-bold">
            Daily Learning Challenge
          </h1>
          <p className="mt-3 text-slate-300">
            You have completed today's challenge!
          </p>
          <p className="mt-5 text-xl font-semibold">
            Your score: {savedChallenge.score}/5
          </p>
          <p className="mt-3 text-slate-400">
            Come back tomorrow for a new challenge.
          </p>
          <a
            href="/"
            className="mt-6 inline-block rounded-xl bg-indigo-500 px-5 py-3 font-semibold hover:bg-indigo-400"
          >
            Back to Dashboard
          </a>
        </div>
      </main>
    );
  }

  if (questionOrder.length === 0 || !currentQuestion) {
    return (
      <main className="min-h-screen bg-slate-950 p-8 text-white">
        Loading today's challenge...
      </main>
    );
  }

  if (finished) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
        <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-slate-900 p-8 text-center shadow-xl">
          <div className="text-5xl">🏆</div>
          <h1 className="mt-4 text-3xl font-bold">
            Challenge Complete!
          </h1>
          <p className="mt-3 text-xl">You scored {score}/5</p>
          <p className="mt-2 text-slate-300">
            You earned {score * 5 + (score === 5 ? 10 : 0)} points.
          </p>

          {saveMessage && (
            <p className="mt-4 text-sm text-amber-300">{saveMessage}</p>
          )}

          <a
            href="/"
            className="mt-6 inline-block rounded-xl bg-indigo-500 px-5 py-3 font-semibold hover:bg-indigo-400"
          >
            Back to Dashboard
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <a href="/" className="text-sm text-indigo-300 hover:text-indigo-200">
          ← Back to Dashboard
        </a>

        <header className="mt-6 rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-900 to-slate-900 p-7">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">
            Daily practice
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            🎯 Daily Learning Challenge
          </h1>
          <p className="mt-3 text-slate-300">
            Answer five questions, learn from your mistakes, and earn points.
          </p>

          <div className="mt-5 flex items-center justify-between text-sm">
            <span>
              Question {currentIndex + 1} of {questionOrder.length}
            </span>
            <span>Score: {score}/5</span>
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-indigo-400 transition-all"
              style={{
                width: `${
                  ((currentIndex + 1) / questionOrder.length) * 100
                }%`,
              }}
            />
          </div>
        </header>

        <section className="mt-6 rounded-3xl border border-white/10 bg-slate-900 p-6 sm:p-8">
          <h2 className="text-xl font-semibold">
            {currentQuestion.question}
          </h2>

          <div className="mt-5 grid gap-3">
            {currentQuestion.options.map((option) => {
              const isSelected = selectedAnswer === option;
              const isCorrect = option === currentQuestion.answer;

              let style =
                "border-white/10 bg-slate-800 hover:border-indigo-400 hover:bg-slate-700";

              if (selectedAnswer !== null && isCorrect) {
                style = "border-emerald-400 bg-emerald-950";
              } else if (isSelected) {
                style = "border-rose-400 bg-rose-950";
              }

              return (
                <button
                  key={option}
                  onClick={() => chooseAnswer(option)}
                  disabled={selectedAnswer !== null}
                  className={`rounded-xl border p-4 text-left transition ${style} disabled:cursor-default`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {selectedAnswer !== null && (
            <div className="mt-5 rounded-xl bg-slate-800 p-4">
              <p className="font-semibold">
                {selectedAnswer === currentQuestion.answer
                  ? "✅ Correct!"
                  : "❌ Not quite. Learn from this one!"}
              </p>
              <p className="mt-2 text-slate-300">
                {currentQuestion.explanation}
              </p>
            </div>
          )}

          <button
            onClick={nextQuestion}
            disabled={selectedAnswer === null || saving}
            className="mt-6 w-full rounded-xl bg-indigo-500 px-5 py-3 font-semibold hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving
              ? "Saving your result..."
              : currentIndex === questionOrder.length - 1
              ? "Finish Challenge"
              : "Next Question"}
          </button>
        </section>
      </div>
    </main>
  );
}
