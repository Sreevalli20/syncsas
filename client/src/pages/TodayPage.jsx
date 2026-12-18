import { useMemo } from 'react';
import TaskManager from '../components/TaskManager.jsx';

export default function TodayPage() {
  const fixedParams = useMemo(() => ({ due: 'today' }), []);
  return (
    <TaskManager
      title="Today"
      subtitle="Tasks due today or overdue"
      fixedParams={fixedParams}
      showStatusFilter={false}
      emptyTitle="Nothing due today"
      emptyMessage="You're all caught up. Check Upcoming for what's next."
    />
  );
}
