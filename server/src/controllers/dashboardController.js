import { getDb } from '../storage/db.js';
import { asyncHandler } from '../utils/errors.js';

const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };

export const getStats = asyncHandler(async (req, res) => {
  const db = getDb();
  const tasks = await db.tasks.find({ userId: req.user.id }, { limit: 10000 });

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay()); // Sunday

  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed');
  const pending = tasks.filter((t) => t.status === 'todo');
  const inProgress = tasks.filter((t) => t.status === 'in_progress');
  const overdue = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'completed'
  );

  // Completion percentage (of all tasks)
  const completionRate = total === 0 ? 0 : Math.round((completed.length / total) * 100);

  // Weekly productivity: completed count per day for last 7 days
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - i);
    days.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      completed: 0,
      created: 0,
    });
  }
  const dayIndex = Object.fromEntries(days.map((d, i) => [d.date, i]));
  for (const t of tasks) {
    const createdIdx = dayIndex[new Date(t.createdAt).toISOString().slice(0, 10)];
    if (createdIdx !== undefined) days[createdIdx].created += 1;
    if (t.status === 'completed' && t.updatedAt) {
      const doneIdx = dayIndex[new Date(t.updatedAt).toISOString().slice(0, 10)];
      if (doneIdx !== undefined) days[doneIdx].completed += 1;
    }
  }

  // Distribution by priority (open tasks only)
  const openTasks = tasks.filter((t) => t.status !== 'completed');
  const byPriority = { low: 0, medium: 0, high: 0, urgent: 0 };
  for (const t of openTasks) byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;

  // Distribution by status
  const byStatus = { todo: pending.length, in_progress: inProgress.length, completed: completed.length };

  // Category distribution
  const byCategory = {};
  for (const t of tasks) {
    byCategory[t.category || 'General'] = (byCategory[t.category || 'General'] || 0) + 1;
  }

  // Upcoming deadlines (next 7 days, not completed), sorted
  const weekEnd = new Date(startOfToday);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const upcoming = tasks
    .filter((t) => t.dueDate && new Date(t.dueDate) >= startOfToday && new Date(t.dueDate) <= weekEnd && t.status !== 'completed')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 10)
    .map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate,
      category: t.category,
    }));

  // Recent tasks
  const recent = [...tasks]
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
    .slice(0, 8)
    .map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate,
      category: t.category,
      updatedAt: t.updatedAt,
    }));

  // Productivity insights (computed, not hardcoded)
  const insights = [];
  if (total === 0) {
    insights.push({ type: 'info', text: 'Create your first task to start tracking productivity.' });
  } else {
    if (overdue.length > 0) {
      insights.push({
        type: 'warning',
        text: `You have ${overdue.length} overdue task${overdue.length > 1 ? 's' : ''}. Consider rescheduling or completing them today.`,
      });
    }
    if (inProgress.length > 3) {
      insights.push({
        type: 'info',
        text: `You have ${inProgress.length} tasks in progress. Focusing on fewer tasks at once can improve completion rates.`,
      });
    }
    const urgentOpen = openTasks.filter((t) => t.priority === 'urgent' || t.priority === 'high').length;
    if (urgentOpen > openTasks.length * 0.4 && openTasks.length > 0) {
      insights.push({
        type: 'warning',
        text: 'A large share of your open tasks are high priority. Review and deprioritize what is not truly urgent.',
      });
    }
    const completedThisWeek = completed.filter((t) => new Date(t.updatedAt) >= startOfWeek).length;
    insights.push({
      type: 'success',
      text: `You completed ${completedThisWeek} task${completedThisWeek === 1 ? '' : 's'} this week. Keep the momentum going!`,
    });
    if (completionRate >= 80 && total >= 5) {
      insights.push({ type: 'success', text: 'Excellent completion rate! Your task hygiene is strong.' });
    } else if (completionRate < 30 && total >= 5) {
      insights.push({
        type: 'info',
        text: 'Your completion rate is below 30%. Try breaking large tasks into smaller steps.',
      });
    }
  }

  res.json({
    success: true,
    stats: {
      total,
      completed: completed.length,
      pending: pending.length,
      inProgress: inProgress.length,
      overdue: overdue.length,
      completionRate,
      weekly: days,
      byPriority,
      byStatus,
      byCategory,
      upcoming,
      recent,
      insights,
    },
  });
});
