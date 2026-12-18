import { useMemo } from 'react';
import TaskManager from '../components/TaskManager.jsx';

export default function CompletedPage() {
  const fixedParams = useMemo(() => ({ status: 'completed' }), []);
  return (
    <TaskManager
      title="Completed"
      subtitle="Tasks you've finished — nicely done"
      fixedParams={fixedParams}
      showStatusFilter={false}
      emptyTitle="Nothing completed yet"
      emptyMessage="Completed tasks will appear here. Keep going!"
    />
  );
}
