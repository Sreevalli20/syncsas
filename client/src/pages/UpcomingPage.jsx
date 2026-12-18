import { useMemo } from 'react';
import TaskManager from '../components/TaskManager.jsx';

export default function UpcomingPage() {
  const fixedParams = useMemo(() => ({ due: 'upcoming' }), []);
  return (
    <TaskManager
      title="Upcoming"
      subtitle="Tasks with future deadlines"
      fixedParams={fixedParams}
      showStatusFilter={false}
      emptyTitle="No upcoming deadlines"
      emptyMessage="Tasks with future due dates will show up here."
    />
  );
}
