import React, { useState } from 'react';
import { Award, Users, Timer, Info, AlertCircle } from 'lucide-react';
import {
  CATEGORIAS_INDIVIDUALES,
  CATEGORIAS_POSTAS,
  TIEMPOS_LIBRE,
  TIEMPOS_OTROS_ESTILOS,
  SISTEMA_PUNTAJE,
} from '../data/reglamentoData';

const TABS = [
  { id: 'tiempos', label: 'Tiempos Topes', icon: Timer },
  { id: 'categorias', label: 'Categorías', icon: Users },
  { id: 'puntajes', label: 'Puntajes', icon: Award },
];

export default function ReglamentoSection() {
  const [activeTab, setActiveTab] = useState('tiempos');
  const [styleGroup, setStyleGroup] = useState('libre'); // 'libre' | 'otros'
  const [genderFilter, setGenderFilter] = useState('mujeres'); // 'mujeres' | 'hombres'

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h2 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
          Reglamento Oficial
        </h2>
        <p className="mt-1 text-sm text-slate-600">
        </p>
      </div>

      {/* Selector de subsecciones */}
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${active
                ? 'bg-navy-900 text-white shadow-md shadow-navy-900/15'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-aqua-500 hover:text-navy-900'
                }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-aqua-400' : 'text-ocean-600'}`} />
              {label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: TIEMPOS TOPES */}
      {activeTab === 'tiempos' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-cyan-200 bg-cyan-50/70 p-4 text-sm text-navy-900">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-ocean-600" />
              <div className="space-y-1">
                <p className="font-bold">Pruebas con Nivel 1 y Nivel 2:</p>
                <p>
                  Las pruebas de <strong>200 libre</strong> y <strong>100 de todos los estilos</strong> (libre,
                  mariposa, pecho, espalda) se dividen en nivel 1 y nivel 2.
                </p>
                <p className="text-slate-700">
                  Si el tiempo <strong>FINAL</strong> es superior al tiempo de la tabla, pertenecerán
                  al <strong>Nivel 2</strong>; si está por debajo será <strong>Nivel 1</strong>. En
                  caso de igualar el tiempo, se considera de <strong>Nivel 1</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* Controles de filtro rápidos */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStyleGroup('libre')}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold uppercase tracking-wide transition ${styleGroup === 'libre'
                  ? 'bg-ocean-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
              >
                Libre
              </button>
              <button
                type="button"
                onClick={() => setStyleGroup('otros')}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold uppercase tracking-wide transition ${styleGroup === 'otros'
                  ? 'bg-ocean-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
              >
                Estilo (Mariposa - Pecho - Espalda)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg bg-slate-100 p-1">
                {[
                  { id: 'mujeres', label: 'Mujeres' },
                  { id: 'hombres', label: 'Hombres' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGenderFilter(opt.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${genderFilter === opt.id
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-600 hover:text-navy-900'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tabla LIBRE */}
          {styleGroup === 'libre' ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[360px] text-center text-sm">
                  <thead className="bg-navy-900 text-xs uppercase tracking-wider text-white">
                    <tr>
                      <th className="bg-navy-800 px-4 py-3.5 text-white">LIBRE</th>
                      {genderFilter === 'mujeres' ? (
                        <>
                          <th className="px-3 py-3.5 text-cyan-300">Mujeres (100)</th>
                          <th className="px-3 py-3.5 text-cyan-300">Mujeres (200)</th>
                        </>
                      ) : (
                        <>
                          <th className="px-3 py-3.5 text-sky-300">Hombres (100)</th>
                          <th className="px-3 py-3.5 text-sky-300">Hombres (200)</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {TIEMPOS_LIBRE.map((row) => (
                      <tr key={row.categoria} className="hover:bg-cyan-50/50">
                        <td className="bg-slate-50 px-4 py-3 font-display font-bold text-navy-900">
                          {row.categoria}
                        </td>
                        {genderFilter === 'mujeres' ? (
                          <>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.mujeres100}
                            </td>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.mujeres200}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.varones100}
                            </td>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.varones200}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Tabla OTROS ESTILOS 100mts */
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[440px] text-center text-sm">
                  <thead className="bg-navy-900 text-xs uppercase tracking-wider text-white">
                    <tr>
                      <th className="bg-navy-800 px-4 py-3.5 text-white">100 mts</th>
                      {genderFilter === 'mujeres' ? (
                        <>
                          <th className="px-3 py-3.5 text-cyan-300">Espalda (Mujeres)</th>
                          <th className="px-3 py-3.5 text-cyan-300">Pecho (Mujeres)</th>
                          <th className="px-3 py-3.5 text-cyan-300">Mariposa (Mujeres)</th>
                        </>
                      ) : (
                        <>
                          <th className="px-3 py-3.5 text-sky-300">Espalda (Hombres)</th>
                          <th className="px-3 py-3.5 text-sky-300">Pecho (Hombres)</th>
                          <th className="px-3 py-3.5 text-sky-300">Mariposa (Hombres)</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {TIEMPOS_OTROS_ESTILOS.map((row) => (
                      <tr key={row.categoria} className="hover:bg-cyan-50/50">
                        <td className="bg-slate-50 px-4 py-3 font-display font-bold text-navy-900">
                          {row.categoria}
                        </td>
                        {genderFilter === 'mujeres' ? (
                          <>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.mujeres.espalda}
                            </td>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.mujeres.pecho}
                            </td>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.mujeres.mariposa}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.varones.espalda}
                            </td>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.varones.pecho}
                            </td>
                            <td className="px-3 py-3 font-mono font-semibold text-slate-800">
                              {row.varones.mariposa}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CATEGORÍAS */}
      {activeTab === 'categorias' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-navy-900 px-5 py-3.5 text-white">
              <h3 className="font-display text-base font-bold">Pruebas Individuales</h3>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Categoría</th>
                  <th className="px-5 py-3">Edades</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CATEGORIAS_INDIVIDUALES.map((item) => (
                  <tr key={item.categoria} className="hover:bg-cyan-50/40">
                    <td className="px-5 py-2.5 font-semibold text-navy-900">{item.categoria}</td>
                    <td className="px-5 py-2.5 text-slate-700">{item.edades}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm self-start">
            <div className="border-b border-slate-100 bg-navy-900 px-5 py-3.5 text-white">
              <h3 className="font-display text-base font-bold">Categorías de Postas (Relevos)</h3>
              <p className="mt-0.5 text-xs text-slate-300">

              </p>
            </div>
            <ul className="divide-y divide-slate-100">
              {CATEGORIAS_POSTAS.map((posta) => (
                <li
                  key={posta.nombre}
                  className="flex items-center justify-between px-5 py-3.5 text-sm font-semibold text-navy-900 hover:bg-cyan-50/40"
                >
                  <span>{posta.nombre}</span>
                  <span className="rounded-lg bg-cyan-50 px-3 py-1 font-mono text-ocean-600">
                    {posta.rango}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: PUNTAJES */}
      {activeTab === 'puntajes' && (
        <div className="grid gap-6 md:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:col-span-6">
            <div className="bg-navy-900 px-5 py-3.5 text-white">
              <h3 className="font-display text-base font-bold">
                Tabla de Puntajes (Individual y Postas)
              </h3>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Puesto</th>
                  <th className="px-5 py-3 text-right">Puntaje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SISTEMA_PUNTAJE.map((row, idx) => (
                  <tr key={row.puesto} className="hover:bg-cyan-50/40">
                    <td className="px-5 py-3 font-semibold text-navy-900">
                      <span
                        className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${idx === 0
                          ? 'bg-amber-400'
                          : idx === 1
                            ? 'bg-slate-400'
                            : idx === 2
                              ? 'bg-amber-700'
                              : 'bg-aqua-500/40'
                          }`}
                      />
                      {row.puesto}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-base font-bold text-ocean-600">
                      {row.puntaje} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 md:col-span-6">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-start gap-3">
                <Award className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <h4 className="font-display text-base font-bold text-amber-950">
                    RÉCORD (40 pts)
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-amber-900">
                    Si un nadador realiza <strong>RECORD</strong>, su puntaje pasa a ser{' '}
                    <strong>40 en vez de 20</strong>. Únicamente cuenta el mejor récord: si dos
                    nadadores bajan la barrera del récord, únicamente se contabiliza como récord el
                    mejor de los dos.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-5">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ocean-600" />
                <div>
                  <h4 className="font-display text-base font-bold text-navy-900">
                    Límite de nadadores puntuables por club
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    Si hay dos nadadores del mismo club que ya suman puntajes, el tercero no sumará puntos para el club
                    (por eso figura una <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-navy-900">x</code> al lado del tiempo final).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
