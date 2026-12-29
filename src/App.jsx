import React, { useState, useEffect, useCallback } from 'react';
import { Waves } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ReglamentoSection from './components/ReglamentoSection';
import ResultadosSection from './components/ResultadosSection';
import EquiposSection from './components/EquiposSection';
import CancheoSection from './components/CancheoSection';
import ProgramaSection from './components/ProgramaSection';
import FechasSection from './components/FechasSection';
import ClubesSection from './components/ClubesSection';
import FotosSection from './components/FotosSection';
import AdminPanel from './components/AdminPanel';

const PUBLIC_SECTIONS = [
  'inicio',
  'reglamento',
  'programa',
  'cancheo',
  'resultados',
  'equipos',
  'fechas',
  'clubes',
  'fotos',
];

function resolveSectionFromLocation() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (path === '/admin') return 'admin';

  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'admin') return 'admin';
  if (PUBLIC_SECTIONS.includes(hash)) return hash;
  return 'inicio';
}

export default function App() {
  const [activeSection, setActiveSection] = useState(resolveSectionFromLocation);
  const [selectedProgramDateId, setSelectedProgramDateId] = useState('');

  const [meetsSummary, setMeetsSummary] = useState([]);
  const [cancheoSummary, setCancheoSummary] = useState([]);
  const [dates, setDates] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [clubs, setClubs] = useState([]);

  const fetchAllData = useCallback(async () => {
    try {
      const [resR, canR, datR, phoR, cluR] = await Promise.all([
        fetch('/api/results'),
        fetch('/api/cancheo'),
        fetch('/api/dates'),
        fetch('/api/photos'),
        fetch('/api/clubs'),
      ]);
      if (resR.ok) setMeetsSummary(await resR.json());
      if (canR.ok) setCancheoSummary(await canR.json());
      if (datR.ok) setDates(await datR.json());
      if (phoR.ok) setPhotos(await phoR.json());
      if (cluR.ok) setClubs(await cluR.json());
    } catch (err) {
      console.error('Error sincronizando datos con el servidor:', err);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  useEffect(() => {
    const onPopState = () => setActiveSection(resolveSectionFromLocation());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const handleSelectSection = (sectionId) => {
    setActiveSection(sectionId);
    const nextUrl =
      sectionId === 'admin'
        ? '/admin'
        : sectionId === 'inicio'
          ? '/'
          : `/#${sectionId}`;
    window.history.pushState(null, '', nextUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProgram = (dateId) => {
    setSelectedProgramDateId(dateId || '');
    handleSelectSection('programa');
  };

  const nextDate = dates.find((d) => d.status !== 'Finalizada') || dates[0] || null;
  const hasCancheo = cancheoSummary.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar activeSection={activeSection} onSelectSection={handleSelectSection} />

      <main className="flex-1">
        {activeSection === 'inicio' && (
          <Hero
            nextDate={nextDate}
            hasCancheo={hasCancheo}
            onSelectSection={handleSelectSection}
            onOpenProgram={handleOpenProgram}
          />
        )}

        {activeSection === 'reglamento' && <ReglamentoSection />}
        {activeSection === 'programa' && (
          <ProgramaSection dates={dates} initialDateId={selectedProgramDateId} />
        )}
        {activeSection === 'cancheo' && <CancheoSection cancheoSummary={cancheoSummary} />}
        {activeSection === 'resultados' && <ResultadosSection meetsSummary={meetsSummary} />}
        {activeSection === 'equipos' && <EquiposSection meetsSummary={meetsSummary} />}
        {activeSection === 'fechas' && <FechasSection dates={dates} />}
        {activeSection === 'clubes' && <ClubesSection clubs={clubs} />}
        {activeSection === 'fotos' && <FotosSection photos={photos} />}
        {activeSection === 'admin' && (
          <AdminPanel
            meetsSummary={meetsSummary}
            cancheoSummary={cancheoSummary}
            dates={dates}
            photos={photos}
            clubs={clubs}
            onDataChanged={fetchAllData}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-navy-950 text-slate-300">
        <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-6 sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Waves className="h-4 w-4 text-aqua-400" />
            <span>GRAND PRIX DEL SUR — Natación Máster</span>
          </div>
          <span className="hidden text-xs text-slate-400 sm:inline">
            Torneo Oficial de Natación Máster
          </span>
        </div>
      </footer>
    </div>
  );
}
