import React, { useState, useEffect, useMemo } from 'react';
import { ListChecks, Search, X, Filter, Clock, Users, ChevronDown, ChevronUp } from 'lucide-react';

function normalizeText(str = '') {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function HeatCard({ heat, isFilteredView, eventId }) {
  const [showFullHeat, setShowFullHeat] = useState(false);

  // Al cambiar la búsqueda, volver al modo compacto si está filtrado
  const hiddenCount = heat.allEntries.length - heat.matchedEntries.length;
  const canToggleFull = isFilteredView && hiddenCount > 0;
  const visibleEntries = showFullHeat || !isFilteredView ? heat.allEntries : heat.matchedEntries;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-extrabold text-navy-900">
            Serie {heat.heatNumber}
            {heat.totalHeats ? ` de ${heat.totalHeats}` : ''}
          </span>
          {heat.startTime && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-ocean-600 shadow-sm">
              <Clock className="h-3 w-3" />
              {heat.startTime}
            </span>
          )}
        </div>

        {canToggleFull && (
          <button
            type="button"
            onClick={() => setShowFullHeat((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-xs font-bold text-ocean-600 transition hover:bg-cyan-100"
          >
            <Users className="h-3.5 w-3.5" />
            <span>{showFullHeat ? 'Ver solo coincidencia' : 'Ver serie completa'}</span>
            {showFullHeat ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      <ul className="divide-y divide-slate-100">
        {visibleEntries.map((entry) => {
          const highlight = isFilteredView && entry._matched;
          return (
            <li
              key={`${eventId}-h${heat.heatNumber}-l${entry.lane}-${entry.name}`}
              className={`flex items-center justify-between gap-3 px-4 py-2.5 transition ${
                highlight ? 'bg-cyan-50/85' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  title={`Carril ${entry.lane}`}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-extrabold ${
                    highlight
                      ? 'bg-ocean-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-100 text-navy-900'
                  }`}
                >
                  {entry.lane}
                </span>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-navy-900">{entry.name}</p>
                    {entry.age !== null && entry.age !== undefined && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {entry.age} años
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-500">{entry.club}</p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Sembrado
                </span>
                <span className="font-mono text-xs font-bold text-slate-800 sm:text-sm">
                  {entry.seedTime}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function CancheoSection({ cancheoSummary }) {
  const currentCancheo = cancheoSummary[0] || null;
  const [cancheoData, setCancheoData] = useState(null);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [clubFilter, setClubFilter] = useState('TODOS');
  const [eventFilter, setEventFilter] = useState('TODOS');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (!currentCancheo?.id) {
      setCancheoData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/cancheo/${currentCancheo.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setCancheoData(data);
          setClubFilter('TODOS');
          setEventFilter('TODOS');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentCancheo?.id]);

  const isPrograma =
    cancheoData?.format === 'hytek_programa' && Array.isArray(cancheoData.events);

  const filteredEvents = useMemo(() => {
    if (!isPrograma) return [];
    const q = normalizeText(search.trim());
    const hasClubFilter = clubFilter !== 'TODOS';

    return cancheoData.events
      .filter((ev) => eventFilter === 'TODOS' || ev.id === eventFilter)
      .map((ev) => {
        const eventTitleMatches =
          q !== '' && normalizeText(`evento ${ev.eventNumber} ${ev.title}`).includes(q);

        const heats = ev.heats
          .map((heat) => {
            const taggedEntries = heat.entries.map((entry) => {
              const clubOk = !hasClubFilter || entry.club === clubFilter;
              const textOk =
                !q ||
                eventTitleMatches ||
                normalizeText(`${entry.name} ${entry.club}`).includes(q);
              return { ...entry, _matched: clubOk && textOk };
            });

            const matchedEntries = taggedEntries.filter((e) => e._matched);
            // Solo filtramos las filas internas si la búsqueda/filtro apuntó a nadador o club (no al título de la prueba)
            const isNarrowedHeat = hasClubFilter || (q !== '' && !eventTitleMatches);

            return {
              ...heat,
              allEntries: taggedEntries,
              matchedEntries,
              isNarrowedHeat,
            };
          })
          .filter((heat) => heat.matchedEntries.length > 0);

        return { ...ev, heats };
      })
      .filter((ev) => ev.heats.length > 0);
  }, [isPrograma, cancheoData, search, clubFilter, eventFilter]);

  const totalHeatsShown = useMemo(
    () => filteredEvents.reduce((acc, ev) => acc + ev.heats.length, 0),
    [filteredEvents]
  );

  // Fallback genérico
  const filteredGenericSections = useMemo(() => {
    if (isPrograma || !cancheoData?.sections) return [];
    const q = normalizeText(search.trim());
    if (!q) return cancheoData.sections;

    return cancheoData.sections
      .map((sec) => {
        const titleMatches = normalizeText(sec.title).includes(q);
        const lines = titleMatches
          ? sec.lines
          : sec.lines.filter((line) => normalizeText(line).includes(q));
        return { ...sec, lines };
      })
      .filter((sec) => sec.lines.length > 0);
  }, [isPrograma, cancheoData, search]);

  const hasActiveFilters =
    search.trim() !== '' || clubFilter !== 'TODOS' || eventFilter !== 'TODOS';

  const clearFilters = () => {
    setSearch('');
    setClubFilter('TODOS');
    setEventFilter('TODOS');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-5">
        <h2 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
          Cancheo y Series
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {currentCancheo
            ? `${currentCancheo.title}${currentCancheo.date ? ` (${currentCancheo.date})` : ''} — Buscá por nombre, club o prueba.`
            : 'Buscá tu nombre, club o prueba para ver tu serie y carril.'}
        </p>
      </div>

      {!currentCancheo ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ListChecks className="mx-auto h-10 w-10 text-aqua-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-navy-900">
            Todavía no hay un cancheo cargado
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Cuando se publique el programa de competencias, vas a poder consultar todas las pruebas,
            series y carriles acá.
          </p>
        </div>
      ) : (
        <>
          <div className="sticky top-16 z-30 -mx-4 mb-5 border-b border-slate-200/80 bg-slate-50/95 px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-2xl sm:border sm:bg-white sm:shadow-sm">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nombre, club o prueba (ej. Ledesma, Espalda)..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-9 text-sm text-navy-900 placeholder:text-slate-400 focus:border-aqua-500 focus:outline-none focus:ring-2 focus:ring-aqua-500/20"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {isPrograma && (
                <button
                  type="button"
                  onClick={() => setShowFilters((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                    showFilters || clubFilter !== 'TODOS' || eventFilter !== 'TODOS'
                      ? 'border-ocean-600 bg-ocean-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-aqua-500'
                  }`}
                >
                  <Filter className="h-4 w-4" />
                  <span className="hidden sm:inline">Filtros</span>
                </button>
              )}
            </div>

            {isPrograma && showFilters && (
              <div className="mt-3 grid gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-2">
                <select
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:border-aqua-500 focus:outline-none"
                >
                  <option value="TODOS">Todas las pruebas</option>
                  {(cancheoData.events || []).map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.label}
                    </option>
                  ))}
                </select>

                <select
                  value={clubFilter}
                  onChange={(e) => setClubFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 focus:border-aqua-500 focus:outline-none"
                >
                  <option value="TODOS">Todos los clubes</option>
                  {(cancheoData.clubs || []).map((club) => (
                    <option key={club} value={club}>
                      {club}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isPrograma && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Mostrando <strong className="text-navy-900">{filteredEvents.length}</strong>{' '}
                  pruebas · <strong className="text-navy-900">{totalHeatsShown}</strong> series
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

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              Cargando programa de competencias...
            </div>
          ) : isPrograma ? (
            filteredEvents.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                No se encontraron coincidencias con esos filtros.
              </div>
            ) : (
              <div className="space-y-8">
                {filteredEvents.map((ev) => (
                  <div key={ev.id} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-navy-900 px-4 py-3 text-white shadow-sm">
                      <h3 className="font-display text-sm font-bold sm:text-base">
                        <span className="mr-2 rounded bg-aqua-400/20 px-2 py-0.5 text-xs font-extrabold text-aqua-400">
                          Evento {ev.eventNumber}
                        </span>
                        {ev.title}
                      </h3>
                      <span className="text-xs text-slate-300">
                        {ev.heats.length} {ev.heats.length === 1 ? 'serie' : 'series'}
                      </span>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      {ev.heats.map((heat) => (
                        <HeatCard
                          key={`${ev.id}-h${heat.heatNumber}-${search}-${clubFilter}`}
                          heat={heat}
                          isFilteredView={heat.isNarrowedHeat}
                          eventId={ev.id}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : filteredGenericSections.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No se encontraron coincidencias en el cancheo.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredGenericSections.map((sec, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="bg-navy-900 px-4 py-2.5 font-display text-sm font-bold text-white">
                    {sec.title}
                  </div>
                  <div className="divide-y divide-slate-100 px-4 py-2 font-mono text-xs sm:text-sm">
                    {sec.lines.map((line, i) => (
                      <p key={i} className="break-words py-1.5 text-slate-800">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
