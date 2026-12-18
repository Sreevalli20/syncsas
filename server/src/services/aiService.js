/**
 * SyncFlow AI Service — LOCAL RULE-BASED / MOCK IMPLEMENTATION
 * ------------------------------------------------------------------
 * This service does NOT call any external AI API. It uses deterministic
 * keyword/heuristic rules to produce helpful suggestions.
 *
 * The module exposes a clean async interface so it can be swapped for a
 * real provider (OpenAI, Anthropic, etc.) later without changing the
 * controllers or routes — see `providers/` for the intended extension
 * point.
 *
 * Disclosure: "The AI productivity assistant currently uses a locally
 * implemented rule-based/mock AI service. No external AI API key is
 * required. The service is modular and can be integrated with a real AI
 * provider in the future."
 */

const URGENT_WORDS = ['asap', 'urgent', 'immediately', 'critical', 'emergency', 'deadline', 'today', 'right now', 'hotfix', 'outage', 'production down'];
const HIGH_WORDS = ['important', 'priority', 'client', 'meeting', 'presentation', 'interview', 'exam', 'submission', 'report', 'launch', 'review', 'deliver'];
const LOW_WORDS = ['someday', 'maybe', 'idea', 'optional', 'when i have time', 'backlog', 'nice to have', 'explore', 'research later'];

const CATEGORY_HINTS = [
  { keywords: ['meeting', 'call', 'sync', 'standup', 'interview', 'presentation'], category: 'Work' },
  { keywords: ['gym', 'workout', 'run', 'doctor', 'dentist', 'medicine', 'sleep', 'health'], category: 'Health' },
  { keywords: ['study', 'course', 'learn', 'read', 'book', 'exam', 'class', 'tutorial'], category: 'Study' },
  { keywords: ['buy', 'groceries', 'cook', 'clean', 'laundry', 'home', 'repair'], category: 'Personal' },
];

function delay(ms = 600) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(text = '') {
  return text.toLowerCase();
}

function containsAny(text, words) {
  return words.some((w) => text.includes(w));
}

/** A. Generate a meaningful task description from a title. */
export async function generateDescription({ title }) {
  await delay();
  const t = title.trim();
  const lower = normalize(t);

  const hint = CATEGORY_HINTS.find((h) => containsAny(lower, h.keywords));
  const domain = hint ? hint.category.toLowerCase() : 'general';

  const templates = [
    `Complete "${t}". Break the work into small steps, gather any required materials or information first, then execute and verify the result before marking this task done.`,
    `Work on "${t}". Clarify the expected outcome, estimate how long it will take, and schedule a focused block of time to finish it. Track progress as you go.`,
    `Handle "${t}" as part of your ${domain} responsibilities. Prepare what you need in advance, complete the core action, and do a quick review to make sure nothing was missed.`,
  ];

  // Deterministic pick based on title length so results feel varied but stable
  const idx = t.length % templates.length;
  const description = templates[idx];

  return {
    success: true,
    provider: 'local-mock',
    result: {
      title: t,
      description,
      suggestedCategory: hint ? hint.category : null,
      tips: [
        'Add a due date to keep this task on track',
        'Consider adding tags for easier filtering later',
      ],
    },
  };
}

/** B. Break a large task into 4-8 actionable subtasks. */
export async function breakdownTask({ title, description = '' }) {
  await delay(800);
  const t = title.trim();
  const lower = normalize(`${t} ${description}`);

  const subtasks = [
    `Clarify the goal and requirements for "${t}"`,
    `Gather all needed materials, information, and resources`,
    `Plan the approach and estimate time needed`,
  ];

  if (containsAny(lower, ['report', 'presentation', 'deck', 'write', 'document', 'blog', 'email'])) {
    subtasks.push(
      'Draft the first version of the content',
      'Review and refine for clarity and completeness',
      'Proofread, format, and finalize'
    );
  } else if (containsAny(lower, ['code', 'build', 'develop', 'implement', 'fix', 'bug', 'feature', 'app'])) {
    subtasks.push(
      'Set up the environment and review existing code',
      'Implement the core functionality',
      'Write or update tests',
      'Test edge cases and fix issues',
      'Review, document, and deploy'
    );
  } else if (containsAny(lower, ['meeting', 'call', 'interview', 'sync'])) {
    subtasks.push(
      'Prepare an agenda and any materials needed',
      'Schedule the session and send invites',
      'Run the meeting and take notes',
      'Send a summary with action items'
    );
  } else if (containsAny(lower, ['clean', 'organize', 'move', 'pack', 'declutter'])) {
    subtasks.push(
      'Sort items into keep, donate, and discard piles',
      'Clean the area thoroughly',
      'Organize remaining items into their proper places',
      'Do a final walkthrough'
    );
  } else if (containsAny(lower, ['event', 'party', 'wedding', 'trip', 'travel', 'vacation'])) {
    subtasks.push(
      'Set a date and create a guest/attendee list',
      'Book venue, travel, or suppliers',
      'Send invitations and collect RSVPs',
      'Confirm all bookings 1-2 days before',
      'Prepare a day-of checklist'
    );
  } else {
    subtasks.push(
      'Complete the main action for "' + t + '"',
      'Review the result and fix any issues',
      'Document or record what was done',
      'Mark the task complete and reflect on lessons learned'
    );
  }

  // Cap at 8, floor at 4
  const trimmed = subtasks.slice(0, 8);
  while (trimmed.length < 4) trimmed.push(`Follow-up step ${trimmed.length + 1} for "${t}"`);

  return {
    success: true,
    provider: 'local-mock',
    result: {
      parentTask: t,
      subtasks: trimmed.map((s, i) => ({ order: i + 1, title: s })),
      estimatedEffort: trimmed.length <= 4 ? 'Small (under 2 hours)' : trimmed.length <= 6 ? 'Medium (half a day)' : 'Large (1+ days)',
    },
  };
}

/** C. Suggest priority based on title, description, and deadline. */
export async function suggestPriority({ title, description = '', dueDate = null }) {
  await delay(400);
  const text = normalize(`${title} ${description}`);
  const reasons = [];

  let priority = 'medium';
  let score = 0;

  if (containsAny(text, URGENT_WORDS)) {
    priority = 'urgent';
    score += 3;
    reasons.push('Task language indicates urgency or a deadline-critical item');
  } else if (containsAny(text, HIGH_WORDS)) {
    priority = 'high';
    score += 2;
    reasons.push('Task appears important to stakeholders or time-sensitive deliverables');
  } else if (containsAny(text, LOW_WORDS)) {
    priority = 'low';
    score -= 2;
    reasons.push('Task appears optional or exploratory');
  }

  if (dueDate) {
    const daysUntil = Math.ceil((new Date(dueDate) - Date.now()) / 86400000);
    if (daysUntil < 0) {
      priority = 'urgent';
      reasons.push('Due date has already passed');
    } else if (daysUntil <= 1) {
      priority = priority === 'low' ? 'medium' : 'urgent';
      reasons.push('Due within 24 hours');
    } else if (daysUntil <= 3 && priority === 'medium') {
      priority = 'high';
      reasons.push('Due within 3 days');
    } else if (daysUntil > 14 && priority === 'high') {
      priority = 'medium';
      reasons.push('Due date is far away; urgency is lower');
    }
  } else {
    reasons.push('No due date provided — defaulting to medium priority');
  }

  const priorityScores = { urgent: 3, high: 2, medium: 1, low: 0 };
  const labels = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low' };

  return {
    success: true,
    provider: 'local-mock',
    result: {
      priority,
      priorityLabel: labels[priority],
      confidence: Math.min(0.95, 0.55 + Math.abs(score) * 0.1),
      reasons,
    },
  };
}

/** D. Productivity recommendations based on actual user stats. */
export async function getInsights(stats) {
  await delay(500);
  const recommendations = [];

  const open = stats.total - stats.completed;
  if (stats.total === 0) {
    recommendations.push('Start by adding a few tasks — even small ones build momentum.');
  }
  if (stats.overdue > 0) {
    recommendations.push(`Triage your ${stats.overdue} overdue task${stats.overdue > 1 ? 's' : ''} first: reschedule, delegate, or break them into smaller steps.`);
  }
  if (stats.inProgress > 3) {
    recommendations.push('Limit work-in-progress to 2–3 tasks. Finish or pause the rest to reduce context switching.');
  }
  const urgentOpen = (stats.byPriority?.urgent || 0) + (stats.byPriority?.high || 0);
  if (open > 0 && urgentOpen / open > 0.4) {
    recommendations.push('Too many high-priority tasks dilute focus. Reserve Urgent/High for truly time-critical work.');
  }
  if (stats.completionRate < 40 && stats.total >= 5) {
    recommendations.push('Your completion rate is low. Try the task-breakdown feature to turn big tasks into 15–30 minute steps.');
  }
  if (stats.completionRate >= 80 && stats.total >= 5) {
    recommendations.push('Great completion rate! Consider planning your week on Mondays to keep this consistency.');
  }
  if ((stats.byPriority?.low || 0) > open * 0.5 && open > 4) {
    recommendations.push('Many low-priority tasks are open. Batch them into a single "cleanup" session rather than letting them linger.');
  }
  const weekTotal = (stats.weekly || []).reduce((s, d) => s + d.completed, 0);
  if (weekTotal === 0 && stats.total > 0) {
    recommendations.push('No tasks completed in the last 7 days. Pick the single most important open task and finish it today.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Your workload looks balanced. Keep reviewing priorities weekly and you are on track.');
  }

  return {
    success: true,
    provider: 'local-mock',
    result: {
      recommendations: recommendations.slice(0, 6),
      summary: {
        openTasks: open,
        completionRate: stats.completionRate,
        overdue: stats.overdue,
      },
    },
  };
}

/** E. Daily plan generated from pending tasks and deadlines. */
export async function dailyPlan(tasks, { date } = {}) {
  await delay(700);
  const now = new Date();
  const todayStr = (date ? new Date(date) : now).toISOString().slice(0, 10);
  const todayEnd = new Date(todayStr + 'T23:59:59.999');

  const open = tasks
    .filter((t) => t.status !== 'completed')
    .map((t) => ({ ...t, due: t.dueDate ? new Date(t.dueDate) : null }));

  const overdue = open.filter((t) => t.due && t.due < now).sort((a, b) => a.due - b.due);
  const dueToday = open.filter((t) => t.due && t.due >= now && t.due <= todayEnd);
  const dueSoon = open
    .filter((t) => t.due && t.due > todayEnd && t.due <= new Date(todayEnd.getTime() + 3 * 86400000))
    .sort((a, b) => a.due - b.due);
  const noDate = open.filter((t) => !t.due);

  const rank = { urgent: 0, high: 1, medium: 2, low: 3 };
  const pick = (arr, n) =>
    [...arr].sort((a, b) => (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9)).slice(0, n);

  const plan = {
    date: todayStr,
    focus: [],
    laterThisWeek: [],
    backlog: [],
    tips: [],
  };

  plan.focus = [
    ...pick(overdue, 2).map((t) => ({ id: t.id, title: t.title, reason: 'Overdue', priority: t.priority })),
    ...pick(dueToday, 3).map((t) => ({ id: t.id, title: t.title, reason: 'Due today', priority: t.priority })),
    ...pick(noDate.filter((t) => ['urgent', 'high'].includes(t.priority)), 2).map((t) => ({
      id: t.id, title: t.title, reason: 'High priority, no deadline', priority: t.priority,
    })),
  ].slice(0, 5);

  plan.laterThisWeek = pick(dueSoon, 4).map((t) => ({
    id: t.id, title: t.title, reason: `Due ${t.due.toISOString().slice(0, 10)}`, priority: t.priority,
  }));

  plan.backlog = pick(noDate.filter((t) => !plan.focus.some((f) => f.id === t.id)), 4).map((t) => ({
    id: t.id, title: t.title, reason: 'No deadline set', priority: t.priority,
  }));

  if (plan.focus.length === 0) {
    plan.tips.push('No urgent items found — great time to make progress on backlog tasks or plan ahead.');
  } else {
    plan.tips.push(`Start with "${plan.focus[0].title}" — it has the highest urgency.`);
    plan.tips.push('Block focused time chunks of 50–90 minutes for deep work.');
  }
  if (overdue.length > 0) plan.tips.push(`${overdue.length} overdue task(s) included — reschedule them realistically to avoid repeat slippage.`);
  plan.tips.push('Review tomorrow\'s plan at the end of today.');

  return {
    success: true,
    provider: 'local-mock',
    result: plan,
  };
}
