import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason: string };

export default function Workouts() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com')
      .then((data) => setWorkouts(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'))
      .finally(() => setLoading(false));
  }, []);

  let status;
  if (loading) status = <p role="status">Loading workout suggestions...</p>;
  else if (error) status = <p role="alert">Unable to load workout suggestions</p>;
  else if (!workouts.length) status = <p>No workout suggestions found.</p>;
  else status = <ul>{workouts.map((workout, index) => <li key={index}>{workout.title}: {workout.reason}</li>)}</ul>;

  return <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." status={status} />;
}
