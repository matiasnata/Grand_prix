import React from 'react';
import {
  BookOpen,
  ListChecks,
  Trophy,
  Calendar,
  Camera,
  MapPin,
  Clock,
  ExternalLink,
  ArrowRight,
  BarChart3,
  ClipboardList,
} from 'lucide-react';

const QUICK_CARDS = [
  {
    id: 'resultados',
    title: 'Resultados',
    desc: 'Buscá tu nombre o club al instante desde el celular.',
    icon: Trophy,
    accent: 'from-amber-400 to-orange-500',
  },
  {
    id: 'equipos',
    title: 'Puntaje por equipos',
    desc: 'Tabla general acumulada y posiciones por jornada.',
    icon: BarChart3,
    accent: 'from-yellow-400 to-amber-500',
  },
  {
    id: 'cancheo',
    title: 'Cancheo',
    desc: 'Consultá tus series, horarios y andariveles.',
    icon: ListChecks,
    accent: 'from-aqua-400 to-ocean-500',
  },
  {
    id: 'programa',
    title: 'Programa de pruebas',
    desc: 'Orden de pruebas que se nadan en cada fecha.',
    icon: ClipboardList,
    accent: 'from-cyan-400 to-sky-500',
  },
  {
    id: 'reglamento',
    title: 'Reglamento',
    desc: 'Tiempos topes Nivel 1/2, categorías y puntajes.',
    icon: BookOpen,
    accent: 'from-sky-400 to-blue-600',
  },
  {
    id: 'fechas',
    title: 'Próximas fechas',
    desc: 'Calendario oficial, sedes y enlaces de inscripción.',
    icon: Calendar,
    accent: 'from-teal-400 to-cyan-600',
  },
  {
    id: 'clubes',
    title: 'Clubes y sedes',
    desc: 'Direcciones de cada club y acceso a Google Maps.',
    icon: MapPin,
    accent: 'from-emerald-400 to-teal-600',
  },
  {
    id: 'fotos',
    title: 'Fotos',
    desc: 'Álbumes fotográficos en Google Drive de cada jornada.',
    icon: Camera,
    accent: 'from-indigo-400 to-blue-600',
  },
];

export default function Hero({ nextDate, hasCancheo, onSelectSection, onOpenProgram }) {
  const hasProgram = Array.isArray(nextDate?.program) && nextDate.program.length > 0;

  return (
    <section className="pool-gradient relative overflow-hidden text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-aqua-400/30 bg-aqua-400/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-aqua-400">
              Torneo Oficial de Natación Máster
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              GRAND PRIX DEL SUR
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-200 sm:text-lg">
              Encontrá toda la información necesaria sobre el torneo.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onSelectSection('resultados')}
                className="inline-flex items-center gap-2 rounded-xl bg-aqua-400 px-5 py-3 text-sm font-bold text-navy-950 shadow-lg shadow-aqua-500/25 transition hover:bg-cyan-300"
              >
                <Trophy className="h-4 w-4" />
                Ver Resultados
              </button>
            </div>
          </div>

          {nextDate && (
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-navy-950/60 p-5 shadow-2xl backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-aqua-400">
                    Próxima Fecha
                  </span>
                  <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    {nextDate.status || 'Próxima'}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-white">
                  {nextDate.title}
                </h2>
                <div className="mt-3 space-y-2 text-sm text-slate-200">
                  <p className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 shrink-0 text-aqua-400" />
                    <span>{nextDate.date}</span>
                  </p>
                  {nextDate.time && (
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0 text-aqua-400" />
                      <span>{nextDate.time}</span>
                    </p>
                  )}
                  {nextDate.venue && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-aqua-400" />
                      <span>{nextDate.venue}</span>
                    </p>
                  )}
                </div>

                <div className="mt-5 space-y-2">
                  {nextDate.registrationUrl && (
                    <a
                      href={nextDate.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-navy-950 transition hover:bg-amber-300"
                    >
                      Inscribirme
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onOpenProgram(nextDate.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-aqua-400/35 bg-aqua-400/15 px-3 py-2 text-xs font-bold text-cyan-200 transition hover:bg-aqua-400/25 hover:text-white"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      {hasProgram ? `Programa (${nextDate.program.length})` : 'Programa de pruebas'}
                    </button>

                    {hasCancheo ? (
                      <button
                        type="button"
                        onClick={() => onSelectSection('cancheo')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/15 px-3 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-400/25 hover:text-white"
                      >
                        <ListChecks className="h-3.5 w-3.5" />
                        Ver cancheo
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectSection('fechas')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
                      >
                        Ver calendario
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {hasCancheo && (
                    <button
                      type="button"
                      onClick={() => onSelectSection('fechas')}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20 hover:text-white"
                    >
                      Ver calendario completo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Accesos rápidos */}
        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_CARDS.map(({ id, title, desc, icon: Icon, accent }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectSection(id)}
              className="group flex flex-col items-start rounded-2xl border border-white/10 bg-white/5 p-4 text-left backdrop-blur-sm transition hover:border-aqua-400/50 hover:bg-white/10"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-navy-950 shadow-md`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="mt-3 font-display text-base font-bold text-white group-hover:text-aqua-400">
                {title}
              </span>
              <span className="mt-1 text-xs leading-relaxed text-slate-300">{desc}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
