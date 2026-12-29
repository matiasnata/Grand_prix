import React from 'react';
import { Camera, ExternalLink, Calendar } from 'lucide-react';

export default function FotosSection({ photos }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h2 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
          Fotos del Torneo
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Accedé a los álbumes oficiales en Google Drive de cada jornada.
        </p>
      </div>

      {photos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Camera className="mx-auto h-10 w-10 text-aqua-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-navy-900">
            Todavía no hay álbumes publicados
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Los enlaces a las galerías de fotos se irán sumando acá después de cada fecha.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((album) => (
            <a
              key={album.id}
              href={album.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-aqua-500 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-ocean-600 group-hover:bg-navy-900 group-hover:text-aqua-400 transition">
                    <Camera className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {album.platform || 'Álbum'}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-lg font-bold text-navy-900 group-hover:text-ocean-600">
                  {album.title}
                </h3>

                {album.date && (
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5 text-aqua-600" />
                    {album.date}
                  </p>
                )}

                {album.description && (
                  <p className="mt-2 text-sm text-slate-600">{album.description}</p>
                )}
              </div>

              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-ocean-600 group-hover:text-navy-900">
                <span>Abrir álbum</span>
                <ExternalLink className="h-4 w-4" />
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
