import React from 'react';
import { MapPin, Navigation, Waves, Info } from 'lucide-react';

function buildMapsHref(club) {
  if (club.mapsUrl) return club.mapsUrl;
  const query = [club.name, club.address, club.city].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export default function ClubesSection({ clubs }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h2 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
          Clubes y Sedes
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Direcciones de los clubes participantes y acceso directo en Google Maps.
        </p>
      </div>

      {clubs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <MapPin className="mx-auto h-10 w-10 text-aqua-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-navy-900">
            Todavía no hay clubes cargados
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Próximamente publicaremos las direcciones de todas las sedes del torneo.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clubs.map((club) => (
            <article
              key={club.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-aqua-500 hover:shadow-md"
            >
              <div>
                <div className="bg-gradient-to-r from-navy-900 to-ocean-600 px-5 py-4 text-white">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold leading-snug">{club.name}</h3>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-aqua-400">
                      <MapPin className="h-4 w-4" />
                    </span>
                  </div>
                  {club.city && (
                    <p className="mt-1 text-xs font-medium text-cyan-200">{club.city}</p>
                  )}
                </div>

                <div className="space-y-2.5 p-5 text-sm text-slate-700">
                  <p className="font-semibold text-navy-900">{club.address}</p>

                  {club.poolInfo && (
                    <p className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-ocean-600">
                      <Waves className="h-3.5 w-3.5" />
                      {club.poolInfo}
                    </p>
                  )}

                  {club.notes && (
                    <p className="flex items-start gap-2 text-xs text-slate-500">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{club.notes}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 px-5 py-3.5">
                <a
                  href={buildMapsHref(club)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ocean-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-navy-900"
                >
                  <Navigation className="h-4 w-4" />
                  Abrir en Google Maps
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
