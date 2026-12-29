import React from 'react';
import { Calendar, Clock, MapPin, ExternalLink, Info } from 'lucide-react';

const STATUS_BADGE = {
  'Inscripción abierta': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Próxima: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  Finalizada: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function FechasSection({ dates }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h2 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
          Próximas Fechas
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Calendario de jornadas, sedes y horarios.
        </p>
      </div>

      {dates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Calendar className="mx-auto h-10 w-10 text-aqua-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-navy-900">
            Calendario en actualización
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Próximamente publicaremos las nuevas fechas del Grand Prix del Sur.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {dates.map((item) => {
            const badgeClass =
              STATUS_BADGE[item.status] || 'bg-cyan-100 text-cyan-800 border-cyan-200';
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-aqua-500/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-navy-900">{item.title}</h3>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeClass}`}
                    >
                      {item.status || 'Próxima'}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-slate-700">
                    <p className="flex items-center gap-2.5">
                      <Calendar className="h-4 w-4 shrink-0 text-ocean-600" />
                      <span className="font-semibold">{item.date}</span>
                    </p>
                    {item.time && (
                      <p className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 shrink-0 text-ocean-600" />
                        <span>{item.time}</span>
                      </p>
                    )}
                    {item.venue && (
                      <p className="flex items-center gap-2.5">
                        <MapPin className="h-4 w-4 shrink-0 text-ocean-600" />
                        <span>{item.venue}</span>
                      </p>
                    )}
                    {item.notes && (
                      <p className="flex items-start gap-2.5 pt-1 text-xs text-slate-500">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{item.notes}</span>
                      </p>
                    )}
                  </div>
                </div>

                {item.registrationUrl && (
                  <div className="mt-5 pt-3 border-t border-slate-100">
                    <a
                      href={item.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ocean-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-navy-900"
                    >
                      Ir a la inscripción
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
