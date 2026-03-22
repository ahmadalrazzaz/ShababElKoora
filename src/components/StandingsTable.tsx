import type { Standing, Team } from '../types'

interface StandingsTableProps {
  standings: Standing[]
  teams: Team[]
}

export default function StandingsTable({ standings, teams }: StandingsTableProps) {
  const teamMap = new Map(teams.map(t => [t.id, t.name]))

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full text-sm" role="table" aria-label="Standings">
        <thead>
          <tr className="border-b border-border text-muted text-xs">
            <th className="text-left px-4 py-3 font-medium">Team</th>
            <th className="text-center px-2 py-3 font-medium w-8">MP</th>
            <th className="text-center px-2 py-3 font-medium w-8">W</th>
            <th className="text-center px-2 py-3 font-medium w-8">D</th>
            <th className="text-center px-2 py-3 font-medium w-8">L</th>
            <th className="text-center px-2 py-3 font-medium w-10">GF</th>
            <th className="text-center px-2 py-3 font-medium w-10">GA</th>
            <th className="text-center px-2 py-3 font-medium w-10">GD</th>
            <th className="text-center px-2 py-3 font-medium w-10 text-primary">Pts</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, idx) => (
            <tr
              key={s.teamId}
              className={idx < standings.length - 1 ? 'border-b border-border' : ''}
            >
              <td className="px-4 py-3 font-medium truncate max-w-[120px]">
                {teamMap.get(s.teamId) ?? s.teamId}
              </td>
              <td className="text-center px-2 py-3 tabular-nums">{s.played}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.wins}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.draws}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.losses}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.goalsFor}</td>
              <td className="text-center px-2 py-3 tabular-nums">{s.goalsAgainst}</td>
              <td className="text-center px-2 py-3 tabular-nums">
                {s.goalDifference > 0 ? `+${s.goalDifference}` : s.goalDifference}
              </td>
              <td className="text-center px-2 py-3 tabular-nums font-bold text-primary">{s.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
