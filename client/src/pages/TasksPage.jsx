import { useMemo } from 'react';
import TaskManager from '../components/TaskManager.jsx';

export default function TasksPage() {
  const fixedParams = useMemo(() => ({}), []);
  return (
    <TaskManager
      title="My Tasks"
      subtitle="All your tasks in one place"
      fixedParams={fixedParams}
      emptyTitle="No tasks yet"
      emptyMessage="Create your first task to start being productive."
    />
  );
}
