import React, { useState, useEffect } from 'react';
import { Trophy, Award, ChevronDown, ChevronUp, BarChart3 } from 'lucide-react';

function TeamRow({ item, rank, maxPoints, showBreakdown }) {
  const [expanded, setExpanded] = useState(false);
  const pct = maxPoints > 0 ? Math.max(4, Math.round((item.points / maxPoints) * 100)) : 0;
  const hasBreakdown = showBreakdown && item.breakdown && item.breakdown.length > 1;

  const badgeStyle =
    rank === 1
      ? 'bg-amber-400 text-navy-950 border-amber-500'
      : rank === 2
        ? 'bg-slate-200 text-slate-900 border-slate-300'
        : rank === 3
          ? 'bg-amber-700/20 text-amber-900 border-amber-700/30'
          : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-aqua-500/50">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-extrabold ${badgeStyle}`}
          >
            {rank}°
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold text-navy-900">
              {item.club}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{item.scoringEntries} pruebas puntuadas</span>
              {item.records > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                  <Award className="h-3 w-3" />
                  {item.records} {item.records === 1 ? 'récord' : 'récords'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <span className="block font-mono text-xl font-extrabold text-ocean-600">
            {item.points}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            puntos
          </span>
        </div>
      </div>

      {/* Barra proporcional al líder */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            rank === 1
              ? 'bg-gradient-to-r from-amber-400 to-amber-500'
              : 'bg-gradient-to-r from-aqua-500 to-ocean-600'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {hasBreakdown && (
        <div className="mt-3 border-t border-slate-100 pt-2">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-semibold text-ocean-600 hover:text-navy-900"
          >
            <span>Ver desglose por fecha ({item.breakdown.length})</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {expanded && (
            <ul className="mt-2 divide-y divide-slate-100 rounded-xl bg-slate-50 px-3 py-1 text-xs">
              {item.breakdown.map((b) => (
                <li key={b.meetId} className="flex items-center justify-between py-1.5">
                  <span className="truncate font-medium text-slate-700">
                    {b.title} <span className="text-slate-400">({b.date})</span>
                  </span>
                  <span className="shrink-0 font-mono font-bold text-navy-900">{b.points} pts</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function EquiposSection({ meetsSummary }) {
  const [selectedMeetId, setSelectedMeetId] = useState(''); // '' = general acumulado
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const url = selectedMeetId
      ? `/api/standings?meetId=${encodeURIComponent(selectedMeetId)}`
      : '/api/standings';

    fetch(url)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMeetId, meetsSummary]);

  const standings = data?.standings || [];
  const maxPoints = standings[0]?.points || 0;
  const topThree = standings.slice(0, 3);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Puntaje por Equipos
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Tabla de posiciones actualizada automáticamente con los resultados de cada jornada.
          </p>
        </div>

        {meetsSummary.length > 0 && (
          <div className="w-full sm:w-72">
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Mostrar tabla
            </label>
            <select
              value={selectedMeetId}
              onChange={(e) => setSelectedMeetId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-900 shadow-sm focus:border-aqua-500 focus:outline-none"
            >
              <option value="">Tabla General Acumulada ({meetsSummary.length} fechas)</option>
              {meetsSummary.map((m) => (
                <option key={m.id} value={m.id}>
                  Solo {m.title} ({m.date})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading && !data ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Calculando puntajes por equipo...
        </div>
      ) : standings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-aqua-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-navy-900">
            Todavía no hay puntajes cargados
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            A medida que se suban los archivos de resultados, los puntos de cada club se sumarán
            automáticamente acá.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Podio Top 3 */}
          {topThree.length >= 2 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {topThree.map((team, idx) => {
                const place = idx + 1;
                const cardStyle =
                  place === 1
                    ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-white ring-1 ring-amber-200'
                    : place === 2
                      ? 'border-slate-300 bg-gradient-to-br from-slate-50 to-white'
                      : 'border-orange-200 bg-gradient-to-br from-orange-50/60 to-white';
                return (
                  <div
                    key={team.club}
                    className={`rounded-2xl border p-4 shadow-sm ${cardStyle}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-navy-900">
                        <Trophy
                          className={`h-4 w-4 ${
                            place === 1
                              ? 'text-amber-500'
                              : place === 2
                                ? 'text-slate-400'
                                : 'text-amber-700'
                          }`}
                        />
                        {place}° Puesto
                      </span>
                      {team.records > 0 && (
                        <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                          {team.records} R
                        </span>
                      )}
                    </div>
                    <p className="mt-2 truncate font-display text-base font-extrabold text-navy-900">
                      {team.club}
                    </p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-ocean-600">
                      {team.points}{' '}
                      <span className="text-xs font-sans font-semibold text-slate-500">pts</span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Ranking completo */}
          <div className="space-y-3">
            {standings.map((item, idx) => (
              <TeamRow
                key={item.club}
                item={item}
                rank={idx + 1}
                maxPoints={maxPoints}
                showBreakdown={!selectedMeetId}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
