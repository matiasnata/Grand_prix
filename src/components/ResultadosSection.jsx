import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Trophy,
  Award,
  Filter,
  ChevronDown,
  ChevronUp,
  Users,
  X,
  AlertTriangle,
} from 'lucide-react';

function normalizeText(str = '') {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function ResultCard({ entry, isRelay }) {
  const [expanded, setExpanded] = useState(false);
  const hasDetails =
    (entry.splits && entry.splits.length > 0) ||
    (isRelay && entry.swimmers && entry.swimmers.length > 0) ||
    Boolean(entry.dqReason);

  const placeBadgeStyle = () => {
    if (entry.isDQ) return 'bg-rose-100 text-rose-700 border-rose-200';
    if (entry.place === '1') return 'bg-amber-400 text-navy-950 border-amber-500';
    if (entry.place === '2') return 'bg-slate-200 text-slate-900 border-slate-300';
    if (entry.place === '3') return 'bg-amber-700/20 text-amber-900 border-amber-700/30';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div
      className={`rounded-xl border bg-white p-3.5 transition ${entry.isRecord
        ? 'border-amber-300 ring-1 ring-amber-200/70'
        : 'border-slate-200 hover:border-aqua-500/50'
        }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold ${placeBadgeStyle()}`}
          >
            {entry.isDQ ? 'DQ' : entry.place ? `${entry.isTie ? '*' : ''}${entry.place}°` : '—'}
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate font-semibold text-navy-900">{entry.name}</p>
              {entry.age && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {entry.age} años
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-500">{entry.club}</p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="flex items-center justify-end gap-1.5">
            {entry.isExhibition && (
              <span
                title="No suma puntos (ya puntuaron 2 nadadores del mismo club)"
                className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700"
              >
                x
              </span>
            )}
            {entry.isRecord && (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-navy-950">
                <Award className="h-3 w-3" />R
              </span>
            )}
            <span
              className={`font-mono text-base font-extrabold ${entry.isDQ ? 'text-rose-600' : 'text-navy-900'
                }`}
            >
              {entry.finalTime}
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-end gap-2 text-[11px] text-slate-500">
            {entry.seedTime && <span>Semb: {entry.seedTime}</span>}
            {entry.points !== null && entry.points !== undefined && (
              <span className="font-bold text-ocean-600">{entry.points} pts</span>
            )}
          </div>
        </div>
      </div>

      {hasDetails && (
        <div className="mt-2.5 border-t border-slate-100 pt-2">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-semibold text-ocean-600 hover:text-navy-900"
          >
            <span>
              {isRelay ? 'Ver integrantes y parciales' : entry.isDQ ? 'Ver detalle DQ / parciales' : 'Ver parciales'}
            </span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {expanded && (
            <div className="mt-2 space-y-2 text-xs">
              {entry.dqReason && (
                <p className="flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-rose-700">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{entry.dqReason}</span>
                </p>
              )}

              {isRelay && entry.swimmers && entry.swimmers.length > 0 && (
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <p className="mb-1 flex items-center gap-1 font-semibold text-navy-900">
                    <Users className="h-3.5 w-3.5 text-ocean-600" />
                    Integrantes
                  </p>
                  <ol className="grid gap-1 sm:grid-cols-2">
                    {entry.swimmers.map((sw, idx) => (
                      <li key={idx} className="text-slate-700">
                        <span className="font-bold text-ocean-600">{idx + 1})</span> {sw}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {entry.splits && entry.splits.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {entry.splits.map((sp, i) => (
                    <span
                      key={i}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700"
                    >
                      {(i + 1) * 50}m: {sp}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ResultadosSection({ meetsSummary }) {
  const [selectedMeetId, setSelectedMeetId] = useState('');
  const [meetData, setMeetData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Filtros mobile-first
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('TODOS');
  const [eventFilter, setEventFilter] = useState('TODOS');
  const [clubFilter, setClubFilter] = useState('TODOS');
  const [onlyRecords, setOnlyRecords] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (meetsSummary.length > 0 && !selectedMeetId) {
      setSelectedMeetId(meetsSummary[0].id);
    } else if (
      meetsSummary.length > 0 &&
      !meetsSummary.some((m) => m.id === selectedMeetId)
    ) {
      setSelectedMeetId(meetsSummary[0].id);
    } else if (meetsSummary.length === 0) {
      setSelectedMeetId('');
      setMeetData(null);
    }
  }, [meetsSummary, selectedMeetId]);

  useEffect(() => {
    if (!selectedMeetId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    fetch(`/api/results/${selectedMeetId}`)
      .then((res) => {
        if (!res.ok) throw new Error('No se pudieron cargar los resultados.');
        return res.json();
      })
      .then((data) => {
        if (!cancelled) {
          setMeetData(data);
          setEventFilter('TODOS');
          setClubFilter('TODOS');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedMeetId]);

  const uniqueEvents = useMemo(() => {
    if (!meetData?.events) return [];
    const seen = new Map();
    for (const ev of meetData.events) {
      const key = `${ev.eventNumber} - ${ev.discipline}`;
      if (!seen.has(key)) {
        seen.set(key, { key, eventNumber: ev.eventNumber, discipline: ev.discipline });
      }
    }
    return Array.from(seen.values());
  }, [meetData]);

  const filteredEvents = useMemo(() => {
    if (!meetData?.events) return [];
    const q = normalizeText(search.trim());

    return meetData.events
      .filter((ev) => {
        if (genderFilter !== 'TODOS' && ev.gender.toLowerCase() !== genderFilter.toLowerCase()) {
          return false;
        }
        if (eventFilter !== 'TODOS' && `${ev.eventNumber} - ${ev.discipline}` !== eventFilter) {
          return false;
        }
        return true;
      })
      .map((ev) => {
        const matchingEntries = ev.entries.filter((entry) => {
          if (onlyRecords && !entry.isRecord) return false;
          if (clubFilter !== 'TODOS' && entry.club !== clubFilter) return false;
          if (!q) return true;

          const haystack = normalizeText(
            [
              entry.name,
              entry.club,
              ...(entry.swimmers || []),
              ev.discipline,
              ev.ageGroup,
              `evento ${ev.eventNumber}`,
            ].join(' ')
          );
          return haystack.includes(q);
        });
        return { ...ev, entries: matchingEntries };
      })
      .filter((ev) => ev.entries.length > 0);
  }, [meetData, search, genderFilter, eventFilter, clubFilter, onlyRecords]);

  const totalMatches = useMemo(
    () => filteredEvents.reduce((sum, ev) => sum + ev.entries.length, 0),
    [filteredEvents]
  );

  const hasActiveFilters =
    search.trim() !== '' ||
    genderFilter !== 'TODOS' ||
    eventFilter !== 'TODOS' ||
    clubFilter !== 'TODOS' ||
    onlyRecords;

  const clearFilters = () => {
    setSearch('');
    setGenderFilter('TODOS');
    setEventFilter('TODOS');
    setClubFilter('TODOS');
    setOnlyRecords(false);
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Resultados en Vivo
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Buscá tu nombre o club para ver tiempos, puestos, parciales y récords.
          </p>
        </div>

        {meetsSummary.length > 0 && (
          <div className="w-full sm:w-72">
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Jornada / Fecha
            </label>
            <select
              value={selectedMeetId}
              onChange={(e) => setSelectedMeetId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-900 shadow-sm focus:border-aqua-500 focus:outline-none"
            >
              {meetsSummary.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({m.date})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {meetsSummary.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Trophy className="mx-auto h-10 w-10 text-aqua-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-navy-900">
            Todavía no hay resultados publicados
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Se irán subiendo los resultados de las pruebas a medida que finalicen.
          </p>
        </div>
      ) : (
        <>
          {/* Barra de búsqueda sticky para usar en la pileta */}
          <div className="sticky top-16 z-30 -mx-4 mb-5 border-b border-slate-200/80 bg-slate-50/95 px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-2xl sm:border sm:bg-white sm:shadow-sm">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar nadador o club (ej. Opitz, Sol DE Mayo)..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-9 text-sm text-navy-900 placeholder:text-slate-400 focus:border-aqua-500 focus:outline-none focus:ring-2 focus:ring-aqua-500/20"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${showFilters || hasActiveFilters
                  ? 'border-ocean-600 bg-ocean-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-aqua-500'
                  }`}
              >
                <Filter className="h-4 w-4" />
                <span className="hidden sm:inline">Filtros</span>
              </button>
            </div>

            {showFilters && (
              <div className="mt-3 grid gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-4">
                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:border-aqua-500 focus:outline-none"
                >
                  <option value="TODOS">Todas las ramas</option>
                  <option value="Hombres">Hombres</option>
                  <option value="Mujeres">Mujeres</option>
                  <option value="Mixto">Mixto (Postas)</option>
                </select>

                <select
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:border-aqua-500 focus:outline-none"
                >
                  <option value="TODOS">Todas las pruebas</option>
                  {uniqueEvents.map((ev) => (
                    <option key={ev.key} value={ev.key}>
                      Ev. {ev.eventNumber} — {ev.discipline}
                    </option>
                  ))}
                </select>

                <select
                  value={clubFilter}
                  onChange={(e) => setClubFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:border-aqua-500 focus:outline-none"
                >
                  <option value="TODOS">Todos los clubes</option>
                  {(meetData?.clubs || []).map((club) => (
                    <option key={club} value={club}>
                      {club}
                    </option>
                  ))}
                </select>

                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                  <input
                    type="checkbox"
                    checked={onlyRecords}
                    onChange={(e) => setOnlyRecords(e.target.checked)}
                    className="h-4 w-4 rounded border-amber-400 text-amber-500 focus:ring-amber-400"
                  />
                  Solo Récords (R)
                </label>
              </div>
            )}

            {meetData && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Mostrando <strong className="text-navy-900">{totalMatches}</strong> resultados en{' '}
                  <strong className="text-navy-900">{filteredEvents.length}</strong> pruebas
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="font-semibold text-ocean-600 hover:underline"
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
            )}
          </div>

          {loading && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              Cargando resultados de la jornada...
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          )}

          {!loading && !error && meetData && (
            <div className="space-y-6">
              {filteredEvents.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                  No se encontraron resultados con esos filtros. Probá con otro apellido o limpiá
                  los filtros.
                </div>
              ) : (
                filteredEvents.map((ev) => (
                  <div key={ev.id} className="space-y-2.5">
                    <div className="rounded-xl bg-navy-900 px-4 py-3 text-white shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold sm:text-base">
                          <span className="mr-2 rounded bg-aqua-400/20 px-2 py-0.5 text-xs font-extrabold text-aqua-400">
                            Evento {ev.eventNumber}
                          </span>
                          {ev.gender} {ev.ageGroup} — {ev.discipline}
                        </h3>
                        <span className="text-xs text-slate-300">
                          {ev.entries.length} {ev.isRelay ? 'equipos' : 'nadadores'}
                        </span>
                      </div>
                      {ev.record && (
                        <p className="mt-1.5 text-xs text-amber-300">
                          <strong>RÉCORD:</strong> {ev.record.time}
                          {ev.record.holder ? ` — ${ev.record.holder}` : ''}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {ev.entries.map((entry, idx) => (
                        <ResultCard key={`${ev.id}-${idx}`} entry={entry} isRelay={ev.isRelay} />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
