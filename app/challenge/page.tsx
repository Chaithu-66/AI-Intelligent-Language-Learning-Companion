
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { recordLearningActivity } from "@/lib/progress";

type Question = {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
  category: string;
};

const questions: Question[] = [
  {
    question: 'Choose the correct sentence.',
    options: [
      "She are happy.",
      "She is happy.",
      "She am happy.",
      "She be happy.",
    ],
    answer: "She is happy.",
    explanation: 'Use "is" with he, she, and it.',
    category: "Grammar",
  },
  {
    question: 'What is the meaning of "curious"?',
    options: [
      "Eager to learn or know",
      "Feeling sleepy",
      "Being angry",
      "Feeling hungry",
    ],
    answer: "Eager to learn or know",
    explanation: '"Curious" means wanting to learn or discover something.',
    category: "Vocabulary",
  },
  {
    question: "Choose the correct past-tense sentence.",
    options: [
      "I go to school yesterday.",
      "I gone to school yesterday.",
      "I went to school yesterday.",
      "I going to school yesterday.",
    ],
    answer: "I went to school yesterday.",
    explanation: 'The past tense of "go" is "went".',
    category: "Grammar",
  },
  {
    question: 'Choose the correct spelling.',
    options: ["Beautifull", "Beutiful", "Beautiful", "Beautifal"],
    answer: "Beautiful",
    explanation: '"Beautiful" is the correct spelling.',
    category: "Spelling",
  },
  {
    question: 'Complete the sentence: "They ___ playing cricket."',
    options: ["is", "am", "are", "was"],
    answer: "are",
    explanation: 'Use "are" with the subject "they".',
    category: "Grammar",
  },
  {
    question: 'What does "reliable" mean?',
    options: [
      "Easy to forget",
      "Able to be trusted",
      "Always late",
      "Difficult to understand",
    ],
    answer: "Able to be trusted",
    explanation: '"Reliable" means someone or something can be trusted.',
    category: "Vocabulary",
  },
  {
    question: "Choose the grammatically correct sentence.",
    options: [
      "He play football every day.",
      "He plays football every day.",
      "He playing football every day.",
      "He are playing football every day.",
    ],
    answer: "He plays football every day.",
    explanation: 'In the simple present, use "plays" with "he".',
    category: "Grammar",
  },
  {
    question: 'What is the opposite of "confident"?',
    options: ["Unsure", "Brave", "Certain", "Positive"],
    answer: "Unsure",
    explanation: '"Unsure" can express a lack of confidence.',
    category: "Vocabulary",
  },
  {
    question: 'Complete the sentence: "I have ___ apple."',
    options: ["a", "an", "thee", "no"],
    answer: "an",
    explanation: 'Use "an" before a vowel sound, as in "apple".',
    category: "Grammar",
  },
  {
    question: 'What does "improve" mean?',
    options: [
      "To become better",
      "To become lost",
      "To stop learning",
      "To forget something",
    ],
    answer: "To become better",
    explanation: '"Improve" means to make or become better.',
    category: "Vocabulary",
  },
];

const TOTAL_QUESTIONS = 5;
const DAILY_KEY = "language-companion-daily-challenge";

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

function getDailyQuestions() {
  const today = getTodayKey();

  // Select the same five questions for the whole day.
  const seed = today.split("-").join("");
  let value = Number(seed);

  const pool = [...questions];

  for (let i = pool.length - 1; i > 0; i--) {
    value = (value * 9301 + 49297) % 233280;
    const j = Math.floor((value / 233280) * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, TOTAL_QUESTIONS);
}

export default function DailyChallengePage() {
  const [dailyQuestions, setDailyQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [finished, setFinished] = useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDailyQuestions(getDailyQuestions());

    try {
      const saved = localStorage.getItem(DAILY_KEY);
      const data = saved ? JSON.parse(saved) : null;

      if (data?.date === getTodayKey() && data?.completed) {
        setAlreadyCompleted(true);
        setFinished(true);
        setScore(Number(data.score) || 0);
      }
    } catch {
      // Start a new challenge if saved data cannot be read.
    }

    setReady(true);
  }, []);

  const currentQuestion = dailyQuestions[currentIndex];

  function chooseAnswer(option: string) {
    if (answered || !currentQuestion) return;

    setSelectedAnswer(option);
    setAnswered(true);

    if (option === currentQuestion.answer) {
      setScore((previous) => previous + 1);
    }
  }

  function nextQuestion() {
    if (currentIndex < dailyQuestions.length - 1) {
      setCurrentIndex((previous) => previous + 1);
      setSelectedAnswer("");
      setAnswered(false);
    } else {
      finishChallenge();
    }
  }

  function finishChallenge() {
    const finalScore =
      score +
      (selectedAnswer === currentQuestion?.answer ? 0 : 0);

    const completedScore = Math.max(
      0,
      Math.min(TOTAL_QUESTIONS, finalScore)
    );

    const bonusPoints = completedScore === TOTAL_QUESTIONS ? 10 : 0;

    try {
      localStorage.setItem(
        DAILY_KEY,
        JSON.stringify({
          date: getTodayKey(),
          completed: true,
          score: completedScore,
        })
      );

      // Record the daily challenge only once.
      recordLearningActivity(
        "/daily-challenge",
        completedScore * 5 + bonusPoints
      );

      setScore(completedScore);
      setAlreadyCompleted(true);
      setFinished(true);
    } catch (error) {
      console.error("Could not save daily challenge:", error);
      setFinished(true);
    }
  }

  if (!ready) {
    return <main className="min-h-screen p-8">Loading your challenge...</main>;
  }

  const finalBonus = score === TOTAL_QUESTIONS ? 10 : 0;

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="mb-6 inline-block text-sm text-cyan-300 hover:text-cyan-200"
        >
          ← Back to Dashboard
        </Link>

        <div className="mb-6 rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-900 to-slate-900 p-6 sm:p-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-cyan-300">
            Daily Practice
          </p>
          <h1 className="text-3xl font-bold sm:text-4xl">
            Daily Learning Challenge
          </h1>
          <p className="mt-3 text-slate-300">
            Practise grammar, vocabulary, and spelling. Complete five questions
            to build your learning habit.
          </p>

          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <span className="rounded-full bg-white/10 px-4 py-2">
              5 Questions
            </span>
            <span className="rounded-full bg-white/10 px-4 py-2">
              5 points per correct answer
            </span>
            <span className="rounded-full bg-white/10 px-4 py-2">
              +10 perfect-score bonus
            </span>
          </div>
        </div>

        {finished ? (
          <section className="rounded-3xl border border-white/10 bg-slate-900 p-6 text-center sm:p-10">
            <div className="mb-4 text-5xl">
              {score === TOTAL_QUESTIONS ? "🏆" : "🎉"}
            </div>
            <h2 className="text-2xl font-bold">
              {alreadyCompleted
                ? "Today's Challenge Complete!"
                : "Challenge Finished!"}
            </h2>
            <p className="mt-3 text-slate-300">
              You scored {score} out of {TOTAL_QUESTIONS}.
            </p>

            <div className="mt-6 rounded-2xl bg-slate-800 p-5">
              <p className="text-sm text-slate-400">Challenge points</p>
              <p className="mt-1 text-3xl font-bold text-cyan-300">
                {score * 5 + finalBonus}
              </p>
              {finalBonus > 0 && (
                <p className="mt-2 text-sm text-emerald-300">
                  Perfect score! You earned 10 bonus points.
                </p>
              )}
            </div>

            <p className="mt-5 text-sm text-slate-400">
              {alreadyCompleted
                ? "Come back tomorrow for a new daily challenge."
                : "Great effort! Keep practising to improve your skills."}
            </p>

            <Link
              href="/"
              className="mt-6 inline-block rounded-xl bg-cyan-400 px-6 py-3 font-semibold text-slate-950 hover:bg-cyan-300"
            >
              Return to Dashboard
            </Link>
          </section>
        ) : currentQuestion ? (
          <section className="rounded-3xl border border-white/10 bg-slate-900 p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <span className="rounded-full bg-indigo-500/20 px-3 py-2 text-sm text-indigo-200">
                {currentQuestion.category}
              </span>
              <span className="text-sm text-slate-400">
                Question {currentIndex + 1} of {TOTAL_QUESTIONS}
              </span>
            </div>

            <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all"
                style={{
                  width: `${((currentIndex + 1) / TOTAL_QUESTIONS) * 100}%`,
                }}
              />
            </div>

            <h2 className="text-xl font-semibold sm:text-2xl">
              {currentQuestion.question}
            </h2>

            <div className="mt-6 grid gap-3">
              {currentQuestion.options.map((option) => {
                const isCorrect = option === currentQuestion.answer;
                const isSelected = option === selectedAnswer;

                let optionStyle =
                  "border-white/10 bg-slate-800 hover:border-cyan-400";

                if (answered && isCorrect) {
                  optionStyle =
                    "border-emerald-400 bg-emerald-400/10 text-emerald-200";
                } else if (answered && isSelected) {
                  optionStyle =
                    "border-red-400 bg-red-400/10 text-red-200";
                }

                return (
                  <button
                    key={option}
                    onClick={() => chooseAnswer(option)}
                    disabled={answered}
                    className={`rounded-xl border p-4 text-left transition ${optionStyle} disabled:cursor-default`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="mt-5 rounded-xl bg-slate-800 p-4">
                <p
                  className={`font-semibold ${
                    selectedAnswer === currentQuestion.answer
                      ? "text-emerald-300"
                      : "text-amber-300"
                  }`}
                >
                  {selectedAnswer === currentQuestion.answer
                    ? "Correct! +5 points"
                    : "Not quite. Keep learning!"}
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  {currentQuestion.explanation}
                </p>
              </div>
            )}

            <div className="mt-7 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-400">
                Score: {score}/{currentIndex + (answered ? 1 : 0)}
              </p>
              <button
                onClick={nextQuestion}
                disabled={!answered}
                className="rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {currentIndex === TOTAL_QUESTIONS - 1
                  ? "Finish Challenge"
                  : "Next Question →"}
              </button>
            </div>
          </section>
        ) : (
          <p>Preparing your questions...</p>
        )}
      </div>
    </main>
  );
}
