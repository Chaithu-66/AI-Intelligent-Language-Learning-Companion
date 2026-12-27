
"use client";

import Link from "next/link";

const games = [
  {
    title: "Vocabulary Challenge",
    description:
      "Discover word meanings, test your English vocabulary, and improve your language skills.",
    icon: "📚",
    level: "Beginner friendly",
    duration: "5–10 minutes",
    href: "/games",
    color: "from-indigo-500 to-blue-600",
    light: "bg-indigo-50",
    text: "text-indigo-700",
  },
  {
    title: "Memory Challenge",
    description:
      "Flip cards, find matching pairs, and strengthen your memory and concentration.",
    icon: "🧠",
    level: "Fun for everyone",
    duration: "3–5 minutes",
    href: "/memory-game",
    color: "from-purple-500 to-pink-500",
    light: "bg-purple-50",
    text: "text-purple-700",
  },
  {
    title: "Mythical Adventure",
    description:
      "Explore an enchanted kingdom, solve magical English quests, defeat riddles, and collect treasure.",
    icon: "🐉",
    level: "Fantasy adventure",
    duration: "10–15 minutes",
    href: "/mythical-adventure",
    color: "from-violet-600 to-fuchsia-600",
    light: "bg-violet-50",
    text: "text-violet-700",
  },
  {
    title: "Word Scramble",
    description:
      "Unscramble mixed-up letters, discover hidden words, and improve spelling skills.",
    icon: "🧩",
    level: "Word puzzle",
    duration: "5–10 minutes",
    href: "/word-scramble",
    color: "from-emerald-500 to-teal-600",
    light: "bg-emerald-50",
    text: "text-emerald-700",
  },
  {
    title: "Riddle Quest",
    description:
      "Solve clever English riddles, unlock clues, and discover hidden treasures.",
    icon: "🔮",
    level: "Think and solve",
    duration: "5–10 minutes",
    href: "/riddle-quest",
    color: "from-amber-500 to-orange-600",
    light: "bg-amber-50",
    text: "text-amber-700",
  },
  {
    title: "Sentence Builder",
    description:
      "Put words in the correct order and practise English grammar by building sentences.",
    icon: "✍️",
    level: "Grammar practice",
    duration: "5–10 minutes",
    href: "/sentence-builder",
    color: "from-sky-500 to-blue-600",
    light: "bg-sky-50",
    text: "text-sky-700",
  },
  {
    title: "Mystery Word Detective",
    description:
      "Follow hints, guess secret words, and sharpen your vocabulary and logical thinking.",
    icon: "🕵️",
    level: "Word detective",
    duration: "5–10 minutes",
    href: "/mystery-word",
    color: "from-rose-500 to-pink-600",
    light: "bg-rose-50",
    text: "text-rose-700",
  },
  {
    title: "Dragon Speed Challenge",
    description:
      "Race against the clock to answer English questions and earn points for correct answers.",
    icon: "⚡",
    level: "Timed challenge",
    duration: "1–3 minutes",
    href: "/dragon-speed",
    color: "from-red-500 to-orange-600",
    light: "bg-red-50",
    text: "text-red-700",
  },
];

export default function GameHubPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-100 px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/ai-chat"
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 font-medium text-slate-600 transition hover:bg-white hover:text-indigo-700"
        >
          <span>←</span> Back to AI Language Companion
        </Link>

        <section className="relative mt-6 overflow-hidden rounded-3xl bg-slate-900 px-6 py-10 text-white shadow-xl sm:px-12 sm:py-14">
          <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-indigo-500/30 blur-3xl" />
          <div className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-purple-500/20 blur-3xl" />

          <div className="relative max-w-2xl">
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium">
              ✨ Learn • Play • Improve
            </span>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl">
              Welcome to
              <span className="mt-2 block text-indigo-300">
                Learning Games
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              Explore magical adventures, solve puzzles, build vocabulary,
              train your memory, and improve your English through fun,
              interactive challenges.
            </p>

            <a
              href="#choose-game"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-slate-900 transition hover:bg-indigo-100"
            >
              Explore Games <span>↓</span>
            </a>
          </div>
        </section>

        <section id="choose-game" className="py-12 sm:py-16">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">
                Your learning playground
              </p>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                Choose Your Game
              </h2>
              <p className="mt-3 text-slate-600">
                Pick a challenge and start learning today.
              </p>
            </div>

            <span className="w-fit rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm">
              🎯 {games.length} games available
            </span>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              <article
                key={game.title}
                className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div
                  className={`flex h-40 items-center justify-center bg-gradient-to-br ${game.color}`}
                >
                  <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/30 bg-white/20 text-6xl shadow-lg backdrop-blur-sm transition duration-300 group-hover:scale-110">
                    {game.icon}
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${game.light} ${game.text}`}
                    >
                      {game.level}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      ⏱ {game.duration}
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-bold">{game.title}</h3>
                  <p className="mt-3 min-h-20 leading-7 text-slate-600">
                    {game.description}
                  </p>

                  <Link
                    href={game.href}
                    className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${game.color} px-5 py-3 font-bold text-white transition hover:brightness-110`}
                  >
                    Play Now <span>→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-indigo-100 bg-white/80 p-6 text-center sm:p-10">
          <div className="text-4xl">🌱</div>
          <h2 className="mt-4 text-2xl font-bold">
            Small steps. Better English.
          </h2>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-slate-600">
            Practise regularly, learn from mistakes, and celebrate every
            improvement. Your language-learning journey starts with one game.
          </p>
          <Link
            href="/ai-chat"
            className="mt-6 inline-flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-6 py-3 font-bold text-indigo-700 transition hover:bg-indigo-100"
          >
            💬 Chat with Your AI Companion
          </Link>
        </section>

        <footer className="py-8 text-center text-sm text-slate-500">
          AI Intelligent Language Learning Companion · Learn at your own pace ✨
        </footer>
      </div>
    </main>
  );
}
