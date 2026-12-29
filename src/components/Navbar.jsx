import React, { useState, useRef, useEffect } from 'react';
import {
  Waves,
  ChevronDown,
  BookOpen,
  ListChecks,
  Trophy,
  Calendar,
  Camera,
  Menu,
  X,
  BarChart3,
  MapPin,
  ClipboardList,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'reglamento', label: 'Reglamento', icon: BookOpen },
  { id: 'programa', label: 'Programa de pruebas', icon: ClipboardList },
  { id: 'cancheo', label: 'Cancheo', icon: ListChecks },
  { id: 'resultados', label: 'Resultados', icon: Trophy },
  { id: 'equipos', label: 'Puntaje por equipos', icon: BarChart3 },
  { id: 'fechas', label: 'Próximas fechas', icon: Calendar },
  { id: 'clubes', label: 'Clubes y sedes', icon: MapPin },
  { id: 'fotos', label: 'Fotos', icon: Camera },
];

export default function Navbar({ activeSection, onSelectSection }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelect = (id) => {
    onSelectSection(id);
    setMenuOpen(false);
  };

  const activeItem = NAV_ITEMS.find((item) => item.id === activeSection);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <button
          type="button"
          onClick={() => handleSelect('inicio')}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-aqua-400 to-ocean-500 text-navy-950 shadow-md shadow-aqua-500/20">
            <Waves className="h-5 w-5" />
          </span>
          <div>
            <span className="block font-display text-base font-extrabold tracking-wide text-white sm:text-lg">
              GRAND PRIX DEL SUR
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-widest text-aqua-400">
              Natación Máster
            </span>
          </div>
        </button>

        {/* Menú desplegable principal (disponible en celular y escritorio) */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-2 rounded-xl border border-aqua-400/35 bg-navy-800 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:border-aqua-400 hover:bg-navy-700"
          >
            {menuOpen ? (
              <X className="h-4 w-4 text-aqua-400" />
            ) : (
              <Menu className="h-4 w-4 text-aqua-400" />
            )}
            <span>{activeItem ? activeItem.label : 'Menú'}</span>
            <ChevronDown
              className={`h-4 w-4 text-aqua-400 transition-transform duration-200 ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <nav
              role="menu"
              className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl shadow-navy-950/25"
            >
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const isActive = activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelect(id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                      isActive
                        ? 'bg-navy-900 text-white'
                        : 'text-slate-700 hover:bg-cyan-50 hover:text-navy-900'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${isActive ? 'text-aqua-400' : 'text-ocean-600'}`}
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
