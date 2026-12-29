import React, { useState, useEffect } from 'react';
import { ClipboardList, Calendar, Clock, MapPin } from 'lucide-react';

export default function ProgramaSection({ dates, initialDateId }) {
  const [selectedId, setSelectedId] = useState(initialDateId || '');

  useEffect(() => {
    if (initialDateId && dates.some((d) => d.id === initialDateId)) {
      setSelectedId(initialDateId);
    } else if (dates.length > 0 && !dates.some((d) => d.id === selectedId)) {
      const next = dates.find((d) => d.status !== 'Finalizada') || dates[0];
      setSelectedId(next.id);
    }
  }, [initialDateId, dates, selectedId]);

  const currentDate = dates.find((d) => d.id === selectedId) || dates[0] || null;
  const program = Array.isArray(currentDate?.program) ? currentDate.program : [];

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Programa de Pruebas
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Consultá el orden de pruebas que se nadan en cada fecha del torneo.
          </p>
        </div>

        {dates.length > 0 && (
          <div className="w-full sm:w-72">
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Fecha
            </label>
            <select
              value={currentDate?.id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-900 shadow-sm focus:border-aqua-500 focus:outline-none"
            >
              {dates.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.date})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!currentDate ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-aqua-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-navy-900">
            Todavía no hay fechas cargadas
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Próximamente publicaremos el programa de pruebas de cada jornada.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-navy-900 px-5 py-4 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold">{currentDate.title}</h3>
              <span className="rounded-full bg-aqua-400/20 px-3 py-0.5 text-xs font-bold text-aqua-400">
                {program.length} {program.length === 1 ? 'prueba' : 'pruebas'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-aqua-400" />
                {currentDate.date}
              </span>
              {currentDate.time && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-aqua-400" />
                  {currentDate.time}
                </span>
              )}
              {currentDate.venue && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-aqua-400" />
                  {currentDate.venue}
                </span>
              )}
            </div>
          </div>

          {program.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Todavía no se publicó el listado de pruebas para esta fecha.
            </div>
          ) : (
            <ol className="divide-y divide-slate-100">
              {program.map((prueba, idx) => {
                const isRelay = /relevo|posta/i.test(prueba);
                return (
                  <li
                    key={`${currentDate.id}-p-${idx}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-cyan-50/40"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-50 font-display text-sm font-extrabold text-ocean-600 border border-cyan-200">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-navy-900 text-sm sm:text-base">
                        {prueba}
                      </span>
                    </div>
                    {isRelay && (
                      <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        Posta
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
