
const STORAGE_KEY = "language-companion-progress";
const DAILY_GOAL_KEY = "language-companion-daily-goal";
const DAILY_GOAL = 3;

type ActivityLogItem = {
  date: string;
  route: string;
};

type Progress = {
  completed: string[];
  points: number;
  sessions: number;
  lastActiveDate?: string;
  currentStreak?: number;
  longestStreak?: number;
  activityDates?: string[];
  activityLog?: ActivityLogItem[];
};

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getSavedProgress(): Progress {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : {};

    return {
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      points: Number(parsed.points) || 0,
      sessions: Number(parsed.sessions) || 0,
      lastActiveDate: parsed.lastActiveDate,
      currentStreak: Number(parsed.currentStreak) || 0,
      longestStreak: Number(parsed.longestStreak) || 0,
      activityDates: Array.isArray(parsed.activityDates)
        ? parsed.activityDates
        : [],
      activityLog: Array.isArray(parsed.activityLog)
        ? parsed.activityLog
        : [],
    };
  } catch {
    return {
      completed: [],
      points: 0,
      sessions: 0,
      currentStreak: 0,
      longestStreak: 0,
      activityDates: [],
      activityLog: [],
    };
  }
}

function updateDailyGoal(todayKey: string): void {
  try {
    const saved = localStorage.getItem(DAILY_GOAL_KEY);
    let goalData = saved ? JSON.parse(saved) : {};

    if (goalData.date !== todayKey) {
      goalData = { date: todayKey, count: 0 };
    }

    goalData.count = Math.min(
      DAILY_GOAL,
      Math.max(0, Number(goalData.count) || 0) + 1
    );

    localStorage.setItem(DAILY_GOAL_KEY, JSON.stringify(goalData));
  } catch (error) {
    console.error("Could not update daily goal:", error);
  }
}

function updateLearningProgress(
  route: string,
  score: number,
  countSession: boolean
): void {
  try {
    const progress = getSavedProgress();
    const today = new Date();
    const todayKey = getLocalDateKey(today);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = getLocalDateKey(yesterday);

    let currentStreak = progress.currentStreak || 0;

    if (progress.lastActiveDate !== todayKey) {
      currentStreak =
        progress.lastActiveDate === yesterdayKey
          ? currentStreak + 1
          : 1;
    }

    const updatedProgress: Progress = {
      ...progress,
      points: progress.points + score,
      sessions: progress.sessions + (countSession ? 1 : 0),
      lastActiveDate: todayKey,
      currentStreak,
      longestStreak: Math.max(
        progress.longestStreak || 0,
        currentStreak
      ),
      activityDates: Array.from(
        new Set([...(progress.activityDates || []), todayKey])
      ),
      activityLog: [
        ...(progress.activityLog || []),
        { date: todayKey, route },
      ],
    };

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedProgress)
    );

    updateDailyGoal(todayKey);

    window.dispatchEvent(new Event("learning-progress-updated"));
  } catch (error) {
    console.error("Could not save learning progress:", error);
  }
}

// Call when a learner completes a game or learning activity.
export function recordLearningActivity(
  route: string,
  score: number
): void {
  const progress = getSavedProgress();
  const alreadyCompleted = progress.completed.includes(route);

  updateLearningProgress(route, score, !alreadyCompleted);

  if (!alreadyCompleted) {
    try {
      const latest = getSavedProgress();

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...latest,
          completed: [...latest.completed, route],
        })
      );

      window.dispatchEvent(new Event("learning-progress-updated"));
    } catch (error) {
      console.error("Could not save completed activity:", error);
    }
  }
}

// Call after each successful AI chat exchange.
export function recordChatActivity(score: number = 5): void {
  updateLearningProgress("/ai-chat", score, true);
}
