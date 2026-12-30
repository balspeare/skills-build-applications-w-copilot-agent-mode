import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch(() => setError('Unable to load teams'))
      .finally(() => setLoading(false));
  }, []);

  let status;
  if (loading) status = <p role="status">Loading teams...</p>;
  else if (error) status = <p role="alert">Unable to load teams</p>;
  else if (!teams.length) status = <p>No teams found.</p>;
  else status = <ul>{teams.map((team, index) => <li key={index}>{team.name} ({team.members.length} members)</li>)}</ul>;

  return <CapabilityCard title="Teams" description="Manage teams and members." status={status} />;
}
