import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => setRankings(data.leaderboard))
      .catch(() => setError('Unable to load leaderboard'))
      .finally(() => setLoading(false));
  }, []);

  let status;
  if (loading) status = <p role="status">Loading leaderboard...</p>;
  else if (error) status = <p role="alert">Unable to load leaderboard</p>;
  else if (!rankings.length) status = <p>No leaderboard rankings found.</p>;
  else status = <ol>{rankings.map((ranking) => <li key={ranking.rank}>{ranking.teamName}: {ranking.totalPoints}</li>)}</ol>;

  return <CapabilityCard title="Leaderboard" description="Compare team point totals." status={status} />;
}
