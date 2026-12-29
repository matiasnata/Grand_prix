import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Upload,
  Trash2,
  Trophy,
  ListChecks,
  Calendar,
  Camera,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Plus,
  Pencil,
  X,
  FilePlus2,
  FileText,
  MapPin,
} from 'lucide-react';

const ADMIN_TABS = [
  { id: 'resultados', label: 'Resultados PDF', icon: Trophy },
  { id: 'cancheo', label: 'Cancheo PDF', icon: ListChecks },
  { id: 'fechas', label: 'Próximas fechas', icon: Calendar },
  { id: 'clubes', label: 'Clubes y sedes', icon: MapPin },
  { id: 'fotos', label: 'Fotos', icon: Camera },
];

const EMPTY_DATE_FORM = {
  title: '',
  date: '',
  time: '',
  venue: '',
  status: 'Inscripción abierta',
  registrationUrl: '',
  notes: '',
  programText: '',
};

const EMPTY_CLUB_FORM = {
  name: '',
  address: '',
  city: '',
  poolInfo: '',
  mapsUrl: '',
  notes: '',
};

function isGoogleDriveUrl(value) {
  try {
    const parsed = new URL(value.trim());
    const host = parsed.hostname.toLowerCase();
    return host === 'drive.google.com' || host.endsWith('.drive.google.com');
  } catch {
    return false;
  }
}

function PdfDropzone({ file, onFileChange, label, onInvalidFile }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const acceptPdf = (candidate) => {
    if (!candidate) return;
    const isPdf =
      candidate.type === 'application/pdf' ||
      candidate.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      if (onInvalidFile) onInvalidFile('Solo se permiten archivos PDF (.pdf).');
      return;
    }
    onFileChange(candidate);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    acceptPdf(dropped);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onFileChange(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div>
      {label && <label className="mb-1 block text-xs font-bold text-slate-600">{label}</label>}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${dragging
          ? 'border-aqua-500 bg-cyan-50'
          : file
            ? 'border-emerald-300 bg-emerald-50/50'
            : 'border-slate-300 bg-slate-50 hover:border-aqua-500 hover:bg-cyan-50/40'
          }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => acceptPdf(e.target.files?.[0] || null)}
        />

        {file ? (
          <div className="flex w-full items-center justify-between gap-2 text-left">
            <div className="flex min-w-0 items-center gap-2.5">
              <FileText className="h-5 w-5 shrink-0 text-emerald-600" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-navy-900">{file.name}</p>
                <p className="text-[11px] text-slate-500">
                  {(file.size / 1024).toFixed(0)} KB · Listo para subir
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Quitar archivo"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-rose-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <Upload
              className={`h-6 w-6 ${dragging ? 'text-ocean-600' : 'text-slate-400'}`}
            />
            <p className="mt-2 text-xs font-semibold text-navy-900">
              {dragging
                ? 'Soltá el archivo PDF acá'
                : 'Arrastrá el PDF acá o hacé clic para elegir'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Solo formato .pdf (máx. 20 MB)</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminPanel({
  meetsSummary,
  cancheoSummary,
  dates,
  photos,
  clubs = [],
  onDataChanged,
}) {
  const [token, setToken] = useState(() => sessionStorage.getItem('gp_admin_token') || '');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('resultados');
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [busy, setBusy] = useState(false);

  // Form Resultados PDF (nueva fecha o agregar a fecha existente)
  const [uploadMode, setUploadMode] = useState('new'); // 'new' | 'append'
  const [targetMeetId, setTargetMeetId] = useState('');
  const [resTitle, setResTitle] = useState('');
  const [resDate, setResDate] = useState('');
  const [resVenue, setResVenue] = useState('');
  const [resFile, setResFile] = useState(null);

  // Form Cancheo PDF (archivo único vigente)
  const [canTitle, setCanTitle] = useState('');
  const [canDate, setCanDate] = useState('');
  const [canFile, setCanFile] = useState(null);

  // Form Próximas Fechas (alta y edición)
  const [dateForm, setDateForm] = useState(EMPTY_DATE_FORM);
  const [editingDateId, setEditingDateId] = useState(null);

  // Form Clubes y Sedes (alta y edición)
  const [clubForm, setClubForm] = useState(EMPTY_CLUB_FORM);
  const [editingClubId, setEditingClubId] = useState(null);

  // Form Fotos (solo Google Drive)
  const [photoForm, setPhotoForm] = useState({
    title: '',
    date: '',
    url: '',
    description: '',
  });

  useEffect(() => {
    if (!token) return;
    fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${token}` },
    }).then((res) => {
      if (!res.ok) {
        sessionStorage.removeItem('gp_admin_token');
        setToken('');
      }
    });
  }, [token]);

  useEffect(() => {
    if (meetsSummary.length > 0 && !targetMeetId) {
      setTargetMeetId(meetsSummary[0].id);
    } else if (meetsSummary.length === 0) {
      setTargetMeetId('');
      setUploadMode('new');
    }
  }, [meetsSummary, targetMeetId]);

  const showMsg = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: '', message: '' }), 7000);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error de autenticación');
      sessionStorage.setItem('gp_admin_token', data.token);
      setToken(data.token);
      setPassword('');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('gp_admin_token');
    setToken('');
  };

  const handleUploadResults = async (e) => {
    e.preventDefault();
    if (!resFile) return showMsg('error', 'Arrastrá o seleccioná un archivo PDF de HY-TEK.');
    if (uploadMode === 'append' && !targetMeetId) {
      return showMsg('error', 'Seleccioná a qué fecha querés agregar esta prueba.');
    }

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('pdf', resFile);

      let url = '/api/admin/results';
      if (uploadMode === 'append') {
        url = `/api/admin/results/${targetMeetId}/append`;
      } else {
        if (resTitle) fd.append('title', resTitle);
        if (resDate) fd.append('date', resDate);
        if (resVenue) fd.append('venue', resVenue);
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al procesar el PDF.');

      setResTitle('');
      setResDate('');
      setResVenue('');
      setResFile(null);
      await onDataChanged();

      if (uploadMode === 'append' && data.mergeInfo) {
        showMsg(
          'success',
          `Se sumaron a "${data.title}": ${data.mergeInfo.addedEvents} pruebas nuevas, ${data.mergeInfo.updatedEvents} actualizadas (${data.stats.entriesCount} registros totales).`
        );
      } else {
        setTargetMeetId(data.id);
        showMsg(
          'success',
          `Fecha creada: ${data.stats.eventsCount} pruebas, ${data.stats.entriesCount} registros y ${data.stats.recordsCount} récords.`
        );
      }
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickAppendSelect = (meetId) => {
    setUploadMode('append');
    setTargetMeetId(meetId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteResult = async (id) => {
    if (!window.confirm('¿Eliminar esta jornada completa de resultados?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/results/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('No se pudo eliminar.');
      await onDataChanged();
      showMsg('success', 'Jornada eliminada.');
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadCancheo = async (e) => {
    e.preventDefault();
    if (!canFile) return showMsg('error', 'Arrastrá o seleccioná un archivo PDF de cancheo.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('pdf', canFile);
      if (canTitle) fd.append('title', canTitle);
      if (canDate) fd.append('date', canDate);

      const res = await fetch('/api/admin/cancheo', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al procesar el PDF.');

      setCanTitle('');
      setCanDate('');
      setCanFile(null);
      await onDataChanged();
      showMsg(
        'success',
        `Cancheo publicado: ${data.stats?.entriesCount || data.totalLines} inscripciones en ${data.stats?.eventsCount || data.sectionsCount} pruebas.`
      );
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCancheo = async (id) => {
    if (!window.confirm('¿Eliminar el cancheo vigente?')) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/cancheo/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await onDataChanged();
      showMsg('success', 'Cancheo eliminado.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const isEditing = Boolean(editingDateId);
      const url = isEditing ? `/api/admin/dates/${editingDateId}` : '/api/admin/dates';
      const method = isEditing ? 'PUT' : 'POST';

      const { programText, ...restDate } = dateForm;
      const payload = {
        ...restDate,
        program: programText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean),
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al guardar la fecha.');

      setDateForm(EMPTY_DATE_FORM);
      setEditingDateId(null);
      await onDataChanged();
      showMsg(
        'success',
        isEditing ? 'Fecha actualizada correctamente.' : 'Fecha agregada al calendario.'
      );
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStartEditDate = (item) => {
    setEditingDateId(item.id);
    setDateForm({
      title: item.title || '',
      date: item.date || '',
      time: item.time || '',
      venue: item.venue || '',
      status: item.status || 'Próxima',
      registrationUrl: item.registrationUrl || '',
      notes: item.notes || '',
      programText: Array.isArray(item.program) ? item.program.join('\n') : '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditDate = () => {
    setEditingDateId(null);
    setDateForm(EMPTY_DATE_FORM);
  };

  const handleDeleteDate = async (id) => {
    if (!window.confirm('¿Eliminar esta fecha?')) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/dates/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (editingDateId === id) handleCancelEditDate();
      await onDataChanged();
      showMsg('success', 'Fecha eliminada.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveClub = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const isEditing = Boolean(editingClubId);
      const url = isEditing ? `/api/admin/clubs/${editingClubId}` : '/api/admin/clubs';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(clubForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al guardar el club.');

      setClubForm(EMPTY_CLUB_FORM);
      setEditingClubId(null);
      await onDataChanged();
      showMsg('success', isEditing ? 'Club actualizado.' : 'Club agregado correctamente.');
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStartEditClub = (club) => {
    setEditingClubId(club.id);
    setClubForm({
      name: club.name || '',
      address: club.address || '',
      city: club.city || '',
      poolInfo: club.poolInfo || '',
      mapsUrl: club.mapsUrl || '',
      notes: club.notes || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditClub = () => {
    setEditingClubId(null);
    setClubForm(EMPTY_CLUB_FORM);
  };

  const handleDeleteClub = async (id) => {
    if (!window.confirm('¿Eliminar este club?')) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/clubs/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (editingClubId === id) handleCancelEditClub();
      await onDataChanged();
      showMsg('success', 'Club eliminado.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    if (!isGoogleDriveUrl(photoForm.url)) {
      return showMsg(
        'error',
        'Solo se permiten enlaces de Google Drive (https://drive.google.com/...).'
      );
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/photos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...photoForm, platform: 'Google Drive' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al guardar el álbum.');
      setPhotoForm({
        title: '',
        date: '',
        url: '',
        description: '',
      });
      await onDataChanged();
      showMsg('success', 'Carpeta de Google Drive publicada.');
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePhoto = async (id) => {
    if (!window.confirm('¿Eliminar este enlace de álbum?')) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/photos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await onDataChanged();
      showMsg('success', 'Álbum eliminado.');
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <section className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-aqua-400">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold text-navy-900">Panel Admin</h2>
              <p className="text-xs text-slate-500">Acceso exclusivo para organizadores</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Contraseña de administrador
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresá la contraseña..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-aqua-500 focus:outline-none"
              />
            </div>

            {authError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-navy-900 py-2.5 text-sm font-bold text-white transition hover:bg-ocean-600 disabled:opacity-50"
            >
              {authLoading ? 'Verificando...' : 'Ingresar'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const activeCancheo = cancheoSummary[0] || null;

  return (
    <section className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-navy-900">
            Panel de Administración
          </h2>
          <p className="text-sm text-slate-600">
            Subí PDFs en vivo durante el torneo y gestioná fechas y carpetas de fotos.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>

      {feedback.message && (
        <div
          className={`mb-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${feedback.type === 'success'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Pestañas Admin */}
      <div className="mb-6 flex flex-wrap gap-2">
        {ADMIN_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${activeTab === id
              ? 'bg-navy-900 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-aqua-500'
              }`}
          >
            <Icon className={`h-4 w-4 ${activeTab === id ? 'text-aqua-400' : 'text-ocean-600'}`} />
            {label}
          </button>
        ))}
      </div>

      {/* 1. RESULTADOS PDF */}
      {activeTab === 'resultados' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleUploadResults}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
          >
            <h3 className="font-display text-base font-bold text-navy-900">
              Subir PDF de Resultados (HY-TEK)
            </h3>

            {/* Selector de modo: Nueva fecha vs Agregar a existente */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setUploadMode('new')}
                className={`rounded-lg py-2 text-xs font-bold transition ${uploadMode === 'new'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
                  }`}
              >
                Nueva fecha
              </button>
              <button
                type="button"
                disabled={meetsSummary.length === 0}
                onClick={() => setUploadMode('append')}
                className={`rounded-lg py-2 text-xs font-bold transition disabled:opacity-40 ${uploadMode === 'append'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
                  }`}
              >
                Agregar a fecha
              </button>
            </div>

            {uploadMode === 'append' ? (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Fecha destino *
                </label>
                <select
                  value={targetMeetId}
                  onChange={(e) => setTargetMeetId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-navy-900"
                >
                  {meetsSummary.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.date})
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-slate-500">
                  Las pruebas nuevas se suman a esta fecha. Si subís una prueba ya cargada, se
                  actualiza automáticamente sin duplicarse.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Título de la jornada (opcional)
                  </label>
                  <input
                    type="text"
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="Ej: Fecha 6 — Grand Prix 2026"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Fecha (opcional)
                    </label>
                    <input
                      type="text"
                      value={resDate}
                      onChange={(e) => setResDate(e.target.value)}
                      placeholder="Ej: 02/08/2026"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Sede (opcional)
                    </label>
                    <input
                      type="text"
                      value={resVenue}
                      onChange={(e) => setResVenue(e.target.value)}
                      placeholder="Ej: Club CIDENA"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <PdfDropzone
              file={resFile}
              onFileChange={setResFile}
              onInvalidFile={(msg) => showMsg('error', msg)}
            />

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ocean-600 py-2.5 text-sm font-bold text-white hover:bg-navy-900 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {busy
                ? 'Procesando PDF...'
                : uploadMode === 'append'
                  ? 'Sumar pruebas a esta fecha'
                  : 'Crear fecha y publicar'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <h3 className="mb-3 font-display text-base font-bold text-navy-900">
              Jornadas acumuladas ({meetsSummary.length})
            </h3>
            {meetsSummary.length === 0 ? (
              <p className="text-sm text-slate-500">Todavía no se cargaron resultados.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {meetsSummary.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy-900">{m.title}</p>
                      <p className="text-xs text-slate-500">
                        {m.date} · {m.stats?.eventsCount || 0} pruebas · {m.stats?.entriesCount || 0}{' '}
                        resultados · {m.stats?.recordsCount || 0} récords
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickAppendSelect(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1.5 text-xs font-bold text-ocean-600 hover:bg-cyan-100"
                        title="Sumar otro PDF a esta fecha"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Sumar PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteResult(m.id)}
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                        title="Eliminar jornada"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* 2. CANCHEO PDF (ARCHIVO VIGENTE ÚNICO) */}
      {activeTab === 'cancheo' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleUploadCancheo}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
          >
            <h3 className="font-display text-base font-bold text-navy-900">
              Subir PDF de Cancheo (Programa de Competencias)
            </h3>
            <p className="text-xs text-slate-500">
              Al subir un nuevo archivo de cancheo, reemplaza automáticamente al de la fecha
              anterior.
            </p>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Título (opcional)
              </label>
              <input
                type="text"
                value={canTitle}
                onChange={(e) => setCanTitle(e.target.value)}
                placeholder="Ej: Cancheo Fecha 3"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Fecha (opcional)
              </label>
              <input
                type="text"
                value={canDate}
                onChange={(e) => setCanDate(e.target.value)}
                placeholder="Ej: 14/06/2026"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <PdfDropzone
              file={canFile}
              onFileChange={setCanFile}
              onInvalidFile={(msg) => showMsg('error', msg)}
            />

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ocean-600 py-2.5 text-sm font-bold text-white hover:bg-navy-900 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {busy
                ? 'Procesando PDF...'
                : activeCancheo
                  ? 'Reemplazar Cancheo Vigente'
                  : 'Publicar Cancheo'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7 self-start">
            <h3 className="mb-3 font-display text-base font-bold text-navy-900">
              Cancheo vigente en la web
            </h3>
            {!activeCancheo ? (
              <p className="text-sm text-slate-500">Todavía no hay ningún cancheo cargado.</p>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/50 p-4">
                <div>
                  <p className="font-semibold text-navy-900">{activeCancheo.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {activeCancheo.date} · {activeCancheo.stats?.eventsCount || activeCancheo.sectionsCount} pruebas
                    {activeCancheo.stats?.heatsCount ? ` · ${activeCancheo.stats.heatsCount} series` : ''} ·{' '}
                    {activeCancheo.stats?.entriesCount || activeCancheo.totalLines} inscripciones
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCancheo(activeCancheo.id)}
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                  title="Eliminar cancheo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. PRÓXIMAS FECHAS (ALTA Y EDICIÓN) */}
      {activeTab === 'fechas' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveDate}
            className={`space-y-3 rounded-2xl border bg-white p-5 shadow-sm lg:col-span-5 ${editingDateId ? 'border-aqua-500 ring-2 ring-aqua-500/20' : 'border-slate-200'
              }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-navy-900">
                {editingDateId ? 'Editar Fecha' : 'Agregar Próxima Fecha'}
              </h3>
              {editingDateId && (
                <button
                  type="button"
                  onClick={handleCancelEditDate}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy-900"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancelar
                </button>
              )}
            </div>

            <input
              type="text"
              required
              value={dateForm.title}
              onChange={(e) => setDateForm({ ...dateForm, title: e.target.value })}
              placeholder="Título (ej: 2ª Fecha — Grand Prix del Sur)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                required
                value={dateForm.date}
                onChange={(e) => setDateForm({ ...dateForm, date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={dateForm.status}
                onChange={(e) => setDateForm({ ...dateForm, status: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Inscripción abierta">Inscripción abierta</option>
                <option value="Próxima">Próxima</option>
                <option value="Finalizada">Finalizada</option>
              </select>
            </div>
            <input
              type="text"
              value={dateForm.time}
              onChange={(e) => setDateForm({ ...dateForm, time: e.target.value })}
              placeholder="Horario (ej: 09:00 hs)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={dateForm.venue}
              onChange={(e) => setDateForm({ ...dateForm, venue: e.target.value })}
              placeholder="Sede / Club"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              value={dateForm.registrationUrl}
              onChange={(e) => setDateForm({ ...dateForm, registrationUrl: e.target.value })}
              placeholder="Enlace de inscripción (https://...)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={dateForm.notes}
              onChange={(e) => setDateForm({ ...dateForm, notes: e.target.value })}
              placeholder="Notas adicionales (opcional)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Programa de pruebas (una por línea, opcional)
              </label>
              <textarea
                rows={5}
                value={dateForm.programText}
                onChange={(e) => setDateForm({ ...dateForm, programText: e.target.value })}
                placeholder={'50m Libre\n100m Espalda\n200m Pecho\nPosta 4x50m Libre'}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-ocean-600 py-2.5 text-sm font-bold text-white hover:bg-navy-900 disabled:opacity-50"
              >
                {editingDateId ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Guardar cambios
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Guardar Fecha
                  </>
                )}
              </button>
              {editingDateId && (
                <button
                  type="button"
                  onClick={handleCancelEditDate}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <h3 className="mb-3 font-display text-base font-bold text-navy-900">
              Fechas cargadas ({dates.length})
            </h3>
            <ul className="divide-y divide-slate-100">
              {dates.map((d) => (
                <li
                  key={d.id}
                  className={`flex items-center justify-between gap-3 py-3 ${editingDateId === d.id ? '-mx-2 rounded-lg bg-cyan-50/70 px-2' : ''
                    }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy-900">{d.title}</p>
                    <p className="text-xs text-slate-500">
                      {d.date} · {d.venue || 'Sede a confirmar'} ·{' '}
                      <span className="font-semibold text-ocean-600">{d.status}</span>
                      {Array.isArray(d.program) && d.program.length > 0 && (
                        <> · {d.program.length} pruebas</>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleStartEditDate(d)}
                      className="rounded-lg p-2 text-ocean-600 hover:bg-cyan-50"
                      title="Editar fecha"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDate(d.id)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      title="Eliminar fecha"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 4. CLUBES Y SEDES */}
      {activeTab === 'clubes' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveClub}
            className={`space-y-3 rounded-2xl border bg-white p-5 shadow-sm lg:col-span-5 ${
              editingClubId ? 'border-aqua-500 ring-2 ring-aqua-500/20' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-navy-900">
                {editingClubId ? 'Editar Club' : 'Agregar Club / Sede'}
              </h3>
              {editingClubId && (
                <button
                  type="button"
                  onClick={handleCancelEditClub}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy-900"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancelar
                </button>
              )}
            </div>

            <input
              type="text"
              required
              value={clubForm.name}
              onChange={(e) => setClubForm({ ...clubForm, name: e.target.value })}
              placeholder="Nombre del club (ej: Club Alemán de Quilmes)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={clubForm.address}
              onChange={(e) => setClubForm({ ...clubForm, address: e.target.value })}
              placeholder="Dirección (ej: Av. Hipólito Yrigoyen 1400)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={clubForm.city}
                onChange={(e) => setClubForm({ ...clubForm, city: e.target.value })}
                placeholder="Localidad (ej: Quilmes)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={clubForm.poolInfo}
                onChange={(e) => setClubForm({ ...clubForm, poolInfo: e.target.value })}
                placeholder="Pileta (ej: 25m · 6 carriles)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="url"
              value={clubForm.mapsUrl}
              onChange={(e) => setClubForm({ ...clubForm, mapsUrl: e.target.value })}
              placeholder="Link de Google Maps (opcional, si no se genera solo)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={clubForm.notes}
              onChange={(e) => setClubForm({ ...clubForm, notes: e.target.value })}
              placeholder="Notas (ej: Estacionamiento por calle lateral)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-ocean-600 py-2.5 text-sm font-bold text-white hover:bg-navy-900 disabled:opacity-50"
              >
                {editingClubId ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Guardar cambios
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Guardar Club
                  </>
                )}
              </button>
              {editingClubId && (
                <button
                  type="button"
                  onClick={handleCancelEditClub}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <h3 className="mb-3 font-display text-base font-bold text-navy-900">
              Clubes cargados ({clubs.length})
            </h3>
            {clubs.length === 0 ? (
              <p className="text-sm text-slate-500">Todavía no hay clubes cargados.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {clubs.map((c) => (
                  <li
                    key={c.id}
                    className={`flex items-center justify-between gap-3 py-3 ${
                      editingClubId === c.id ? '-mx-2 rounded-lg bg-cyan-50/70 px-2' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy-900">{c.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {c.address}
                        {c.city ? ` · ${c.city}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEditClub(c)}
                        className="rounded-lg p-2 text-ocean-600 hover:bg-cyan-50"
                        title="Editar club"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteClub(c.id)}
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                        title="Eliminar club"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* 5. ÁLBUMES DE FOTOS (SOLO GOOGLE DRIVE) */}
      {activeTab === 'fotos' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddPhoto}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
          >
            <h3 className="font-display text-base font-bold text-navy-900">
              Agregar Carpeta de Google Drive
            </h3>
            <input
              type="text"
              required
              value={photoForm.title}
              onChange={(e) => setPhotoForm({ ...photoForm, title: e.target.value })}
              placeholder="Título (ej: Fotos Fecha 1 — Club CIDENA)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={photoForm.date}
              onChange={(e) => setPhotoForm({ ...photoForm, date: e.target.value })}
              placeholder="Fecha (ej: 02/08/2026)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              required
              value={photoForm.url}
              onChange={(e) => setPhotoForm({ ...photoForm, url: e.target.value })}
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={photoForm.description}
              onChange={(e) => setPhotoForm({ ...photoForm, description: e.target.value })}
              placeholder="Descripción breve (opcional)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ocean-600 py-2.5 text-sm font-bold text-white hover:bg-navy-900 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Publicar Álbum de Drive
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <h3 className="mb-3 font-display text-base font-bold text-navy-900">
              Carpetas publicadas ({photos.length})
            </h3>
            {photos.length === 0 ? (
              <p className="text-sm text-slate-500">Todavía no hay álbumes cargados.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {photos.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy-900">{p.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        Google Drive · {p.url}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(p.id)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
