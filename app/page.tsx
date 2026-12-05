'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

type Rol = 'admin' | 'coach' | 'atleta';

interface Usuario {
  id: string;
  nombre: string;
  nickname?: string;
  email: string;
  password: string;
  rol: Rol;
  avatar: string;
  fotoUrl?: string;
  esquemaCoach?: string;
  fraseCoach?: string;
  mensualidadPagada?: boolean;
  fechaVencimiento?: string;
  diasGracia?: number;
  lesiones?: string;
}

interface ClaseHorario {
  id: string;
  hora: string;
  nombre: string;
  coach: string;
  cupoMax: number;
  inscritos: string[];
}

interface Wod {
  fecha: string;
  titulo: string;
  tipo: string;
  calentamiento: string;
  fuerza: string;
  metcon: string;
  notasCoach: string;
}

interface Score {
  id: string;
  usuarioId: string;
  usuarioNombre: string;
  usuarioAvatar: string;
  usuarioFoto?: string;
  fecha: string;
  resultado: string;
  categoria: 'RX' | 'Scaled' | 'Foundations';
  notas: string;
}

interface BoxStateData {
  logoUrl: string;
  usuarios: Usuario[];
  clases: ClaseHorario[];
  wod: Wod;
  scores: Score[];
}

const USUARIOS_INICIALES: Usuario[] = [
  {
    id: 'admin-principal',
    nombre: 'Tadeo',
    nickname: 'Coach Tadeo',
    email: 'halcontadein@gmail.com',
    password: '123',
    rol: 'admin',
    avatar: '🦁',
    esquemaCoach: 'Programación General, Halterofilia & Gimnásticos',
    fraseCoach: 'La constancia vence al talento cuando el talento no entrena.',
  },
  {
    id: 'atleta-1',
    nombre: 'Sofía Martínez',
    nickname: 'Sofi',
    email: 'sofia@gmail.com',
    password: '123',
    rol: 'atleta',
    avatar: '🔥',
    mensualidadPagada: true,
    fechaVencimiento: '2026-12-30',
    diasGracia: 0,
    lesiones: 'Ninguna',
  },
];

const CLASES_INICIALES: ClaseHorario[] = [
  { id: 'c1', hora: '06:00 AM', nombre: 'WOD Matutino', coach: 'Coach Tadeo', cupoMax: 14, inscritos: ['atleta-1'] },
  { id: 'c2', hora: '07:00 AM', nombre: 'WOD Matutino', coach: 'Coach Tadeo', cupoMax: 14, inscritos: [] },
  { id: 'c3', hora: '08:00 AM', nombre: 'WOD Matutino', coach: 'Coach Tadeo', cupoMax: 14, inscritos: [] },
  { id: 'c4', hora: '05:00 PM', nombre: 'WOD Vespertino', coach: 'Coach Tadeo', cupoMax: 16, inscritos: [] },
  { id: 'c5', hora: '06:00 PM', nombre: 'WOD Vespertino', coach: 'Coach Tadeo', cupoMax: 16, inscritos: ['atleta-1'] },
  { id: 'c6', hora: '07:00 PM', nombre: 'WOD Nocturno', coach: 'Coach Tadeo', cupoMax: 16, inscritos: [] },
];

const WOD_INICIAL: Wod = {
  fecha: new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }),
  titulo: 'LION PRIDE',
  tipo: 'FOR TIME · CAP 18 MIN',
  calentamiento: '3 Rondas:\n• 200m Run\n• 10 Air Squats\n• 8 Push-ups\n• 6 Pull-ups / Ring Rows',
  fuerza: 'Back Squat\n5 - 5 - 3 - 3 - 1\n(Subiendo peso progresivo, descanso 2 min)',
  metcon: '21 - 15 - 9 Reps For Time:\n• Thrusters (95/65 lb)\n• Pull-ups\n• Burpees Over the Bar',
  notasCoach: 'Mantén el core firme en los thrusters y parte los pull-ups desde la ronda de 21.',
};

const SCORES_INICIALES: Score[] = [
  {
    id: 's1',
    usuarioId: 'atleta-1',
    usuarioNombre: 'Sofía Martínez',
    usuarioAvatar: '🔥',
    fecha: 'Hoy',
    resultado: '11:42',
    categoria: 'RX',
    notas: 'Unbroken en la ronda de 9',
  },
];

function AvatarFoto({
  fotoUrl,
  fallback,
  size = 'md',
}: {
  fotoUrl?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-sm'
      : size === 'lg'
      ? 'w-24 h-24 text-3xl'
      : 'w-11 h-11 text-base';

  if (fotoUrl) {
    return (
      <img
        src={fotoUrl}
        alt="Foto de perfil"
        className={`${dims} rounded-full object-cover border-2 border-amber-500 shrink-0 bg-zinc-800`}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-full bg-zinc-800 border border-zinc-700 text-amber-400 font-black flex items-center justify-center shrink-0`}
    >
      {fallback || '🦁'}
    </div>
  );
}

export default function AppCrossFitBox() {
  const [logoUrl, setLogoUrl] = useState('');
  const [usuarios, setUsuarios] = useState<Usuario[]>(USUARIOS_INICIALES);
  const [clases, setClases] = useState<ClaseHorario[]>(CLASES_INICIALES);
  const [wod, setWod] = useState<Wod>(WOD_INICIAL);
  const [scores, setScores] = useState<Score[]>(SCORES_INICIALES);

  const [usuarioActual, setUsuarioActual] = useState<Usuario | null>(null);
  const [tabActiva, setTabActiva] = useState<'wod' | 'clases' | 'leaderboard' | 'coaches' | 'admin' | 'perfil'>('perfil');
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [modoTV, setModoTV] = useState(false);

  const [esRegistro, setEsRegistro] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [nombreInput, setNombreInput] = useState('');
  const [fotoRegistroUrl, setFotoRegistroUrl] = useState('');
  const [errorAuth, setErrorAuth] = useState('');

  // Campos de Mi Perfil
  const [nombrePerfil, setNombrePerfil] = useState('');
  const [nicknamePerfil, setNicknamePerfil] = useState('');
  const [frasePerfil, setFrasePerfil] = useState('');
  const [lesionesPerfil, setLesionesPerfil] = useState('');

  const [editandoWod, setEditandoWod] = useState(false);
  const [wodDraft, setWodDraft] = useState<Wod>(WOD_INICIAL);
  const [nuevoScore, setNuevoScore] = useState('');
  const [categoriaScore, setCategoriaScore] = useState<'RX' | 'Scaled' | 'Foundations'>('RX');
  const [notasScore, setNotasScore] = useState('');

  const [editandoCoachId, setEditandoCoachId] = useState<string | null>(null);
  const [esquemaDraft, setEsquemaDraft] = useState('');
  const [fraseCoachDraft, setFraseCoachDraft] = useState('');
  const [clasesCoachDraft, setClasesCoachDraft] = useState<string[]>([]);

  const [cargandoNube, setCargandoNube] = useState(true);
  const [guardandoNube, setGuardandoNube] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [mensajeToast, setMensajeToast] = useState('');

  const inicializado = useRef(false);

  const mostrarAviso = (msg: string) => {
    setMensajeToast(msg);
    setTimeout(() => setMensajeToast(''), 3200);
  };

  useEffect(() => {
    if (usuarioActual) {
      setNombrePerfil(usuarioActual.nombre || '');
      setNicknamePerfil(usuarioActual.nickname || '');
      setFrasePerfil(usuarioActual.fraseCoach || '');
      setLesionesPerfil(usuarioActual.lesiones || '');
    }
  }, [usuarioActual]);

  useEffect(() => {
    const cargar = async () => {
      if (!supabase) {
        setCargandoNube(false);
        inicializado.current = true;
        return;
      }
      try {
        const { data, error } = await supabase
          .from('box_state')
          .select('data')
          .eq('id', 'main')
          .maybeSingle();

        if (!error && data?.data) {
          const d = data.data as Partial<BoxStateData>;
          if (d.logoUrl !== undefined) setLogoUrl(d.logoUrl);
          if (d.usuarios?.length) setUsuarios(d.usuarios);
          if (d.clases?.length) setClases(d.clases);
          if (d.wod) {
            setWod(d.wod);
            setWodDraft(d.wod);
          }
          if (d.scores) setScores(d.scores);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setCargandoNube(false);
        inicializado.current = true;
      }
    };
    cargar();
  }, []);

  const sincronizarNube = async (cambios: Partial<BoxStateData>) => {
    const payload: BoxStateData = {
      logoUrl: cambios.logoUrl !== undefined ? cambios.logoUrl : logoUrl,
      usuarios: cambios.usuarios ?? usuarios,
      clases: cambios.clases ?? clases,
      wod: cambios.wod ?? wod,
      scores: cambios.scores ?? scores,
    };
    if (!supabase) return;
    setGuardandoNube(true);
    try {
      await supabase.from('box_state').upsert({
        id: 'main',
        data: payload,
        updated_at: new Date().toISOString(),
      });
    } finally {
      setGuardandoNube(false);
    }
  };

  const subirArchivo = async (file: File, carpeta: 'logos' | 'perfiles'): Promise<string | null> => {
    if (!supabase) {
      mostrarAviso('Configura Supabase en .env.local y Vercel');
      return null;
    }
    setSubiendoImagen(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const ruta = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('box-media').upload(ruta, file, { upsert: true });
      if (error) {
        mostrarAviso('No se pudo subir: ' + error.message);
        return null;
      }
      const { data } = supabase.storage.from('box-media').getPublicUrl(ruta);
      return data.publicUrl;
    } finally {
      setSubiendoImagen(false);
    }
  };

  const handleSubirFotoPerfil = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !usuarioActual) return;
    const url = await subirArchivo(file, 'perfiles');
    if (!url) return;

    const actualizados = usuarios.map((u) => (u.id === usuarioActual.id ? { ...u, fotoUrl: url } : u));
    const scoresAct = scores.map((s) => (s.usuarioId === usuarioActual.id ? { ...s, usuarioFoto: url } : s));
    const userAct = { ...usuarioActual, fotoUrl: url };

    setUsuarios(actualizados);
    setScores(scoresAct);
    setUsuarioActual(userAct);
    await sincronizarNube({ usuarios: actualizados, scores: scoresAct });
    mostrarAviso('Foto de perfil guardada');
  };

  const handleSubirFotoRegistro = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await subirArchivo(file, 'perfiles');
    if (url) {
      setFotoRegistroUrl(url);
      mostrarAviso('Foto lista para tu cuenta');
    }
  };

  const handleSubirLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await subirArchivo(file, 'logos');
    if (url) {
      setLogoUrl(url);
      await sincronizarNube({ logoUrl: url });
      mostrarAviso('Logo del box actualizado');
    }
  };

  const guardarDatosPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuarioActual) return;

    const nombreLimpio = nombrePerfil.trim() || usuarioActual.nombre;
    const nickLimpio = nicknamePerfil.trim() || nombreLimpio;
    const fraseLimpia = frasePerfil.trim();
    const lesionesLimpia = lesionesPerfil.trim();

    const actualizados = usuarios.map((u) =>
      u.id === usuarioActual.id
        ? {
            ...u,
            nombre: nombreLimpio,
            nickname: nickLimpio,
            fraseCoach: fraseLimpia,
            lesiones: lesionesLimpia,
          }
        : u
    );

    const userAct: Usuario = {
      ...usuarioActual,
      nombre: nombreLimpio,
      nickname: nickLimpio,
      fraseCoach: fraseLimpia,
      lesiones: lesionesLimpia,
    };

    setUsuarios(actualizados);
    setUsuarioActual(userAct);
    await sincronizarNube({ usuarios: actualizados });
    mostrarAviso('Perfil guardado');
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAuth('');
    if (esRegistro) {
      if (!nombreInput.trim() || !emailInput.trim() || !passInput.trim()) {
        setErrorAuth('Completa todos los campos.');
        return;
      }
      if (usuarios.some((u) => u.email.toLowerCase() === emailInput.trim().toLowerCase())) {
        setErrorAuth('Ese correo ya existe.');
        return;
      }
      const nuevo: Usuario = {
        id: 'atleta-' + Date.now(),
        nombre: nombreInput.trim(),
        nickname: nombreInput.trim(),
        email: emailInput.trim().toLowerCase(),
        password: passInput,
        rol: 'atleta',
        avatar: '🔥',
        fotoUrl: fotoRegistroUrl || undefined,
        mensualidadPagada: false,
        fechaVencimiento: new Date().toISOString().split('T')[0],
        diasGracia: 3,
        lesiones: 'Ninguna',
      };
      const nuevos = [...usuarios, nuevo];
      setUsuarios(nuevos);
      setUsuarioActual(nuevo);
      setFotoRegistroUrl('');
      await sincronizarNube({ usuarios: nuevos });
    } else {
      const encontrado = usuarios.find(
        (u) => u.email.toLowerCase() === emailInput.trim().toLowerCase() && u.password === passInput
      );
      if (!encontrado) {
        setErrorAuth('Correo o contraseña incorrectos.');
        return;
      }
      setUsuarioActual(encontrado);
    }
  };

  const alternarCargoCoach = async (id: string) => {
    if (usuarioActual?.rol !== 'admin' || id === usuarioActual.id) return;
    const actualizados = usuarios.map((u) => {
      if (u.id !== id) return u;
      const seraCoach = u.rol !== 'coach';
      return {
        ...u,
        rol: seraCoach ? ('coach' as Rol) : ('atleta' as Rol),
        esquemaCoach: seraCoach ? u.esquemaCoach || 'Clases grupales & técnica' : u.esquemaCoach,
        fraseCoach: seraCoach ? u.fraseCoach || '¡Dalo todo en cada ronda!' : u.fraseCoach,
      };
    });
    setUsuarios(actualizados);
    await sincronizarNube({ usuarios: actualizados });
    mostrarAviso('Cargo actualizado');
  };

  const iniciarEdicionCoach = (coach: Usuario) => {
    setEditandoCoachId(coach.id);
    setEsquemaDraft(coach.esquemaCoach || '');
    setFraseCoachDraft(coach.fraseCoach || '');
    const etiquetaCoach = coach.nickname || coach.nombre;
    setClasesCoachDraft(clases.filter((c) => c.coach === etiquetaCoach || c.coach === coach.nombre).map((c) => c.id));
  };

  const toggleClaseCoach = (id: string) => {
    setClasesCoachDraft((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const guardarCoach = async (coach: Usuario) => {
    const etiqueta = coach.nickname || coach.nombre;
    const actualizados = usuarios.map((u) =>
      u.id === coach.id
        ? {
            ...u,
            esquemaCoach: esquemaDraft.trim() || 'Coaching & Técnica',
            fraseCoach: fraseCoachDraft.trim() || '¡Vamos con todo!',
          }
        : u
    );
    const clasesAct = clases.map((c) => {
      if (clasesCoachDraft.includes(c.id)) return { ...c, coach: etiqueta };
      if (c.coach === etiqueta || c.coach === coach.nombre) return { ...c, coach: 'Coach Tadeo' };
      return c;
    });
    setUsuarios(actualizados);
    setClases(clasesAct);
    if (usuarioActual?.id === coach.id) {
      setUsuarioActual({
        ...usuarioActual,
        esquemaCoach: esquemaDraft.trim() || 'Coaching & Técnica',
        fraseCoach: fraseCoachDraft.trim() || '¡Vamos con todo!',
      });
    }
    setEditandoCoachId(null);
    await sincronizarNube({ usuarios: actualizados, clases: clasesAct });
    mostrarAviso('Coach y horarios actualizados');
  };

  const guardarWod = async () => {
    setWod(wodDraft);
    setEditandoWod(false);
    await sincronizarNube({ wod: wodDraft });
    mostrarAviso('WOD guardado');
  };

  const toggleReserva = async (claseId: string) => {
    if (!usuarioActual) return;
    const nuevas = clases.map((c) => {
      if (c.id !== claseId) return c;
      const esta = c.inscritos.includes(usuarioActual.id);
      if (esta) return { ...c, inscritos: c.inscritos.filter((id) => id !== usuarioActual.id) };
      if (c.inscritos.length >= c.cupoMax) {
        mostrarAviso('Clase llena');
        return c;
      }
      return { ...c, inscritos: [...c.inscritos, usuarioActual.id] };
    });
    setClases(nuevas);
    await sincronizarNube({ clases: nuevas });
  };

  const registrarScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuarioActual || !nuevoScore.trim()) return;
    const item: Score = {
      id: 'score-' + Date.now(),
      usuarioId: usuarioActual.id,
      usuarioNombre: usuarioActual.nickname || usuarioActual.nombre,
      usuarioAvatar: usuarioActual.avatar,
      usuarioFoto: usuarioActual.fotoUrl,
      fecha: 'Hoy',
      resultado: nuevoScore.trim(),
      categoria: categoriaScore,
      notas: notasScore.trim(),
    };
    const nuevos = [item, ...scores];
    setScores(nuevos);
    setNuevoScore('');
    setNotasScore('');
    await sincronizarNube({ scores: nuevos });
    mostrarAviso('Resultado guardado');
  };

  const togglePago = async (id: string) => {
    const actualizados = usuarios.map((u) => {
      if (u.id !== id) return u;
      const pagado = !u.mensualidadPagada;
      const prox = new Date();
      prox.setMonth(prox.getMonth() + 1);
      return { ...u, mensualidadPagada: pagado, fechaVencimiento: pagado ? prox.toISOString().split('T')[0] : u.fechaVencimiento };
    });
    setUsuarios(actualizados);
    await sincronizarNube({ usuarios: actualizados });
    mostrarAviso('Mensualidad actualizada');
  };

  if (cargandoNube) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-zinc-950 text-white flex flex-col items-center justify-center gap-3 p-4">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-zinc-400">Cargando Lion CrossFit Parques...</p>
      </div>
    );
  }

  if (modoTV) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-black text-white p-5 sm:p-8 flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarFoto fotoUrl={logoUrl || undefined} fallback="🦁" size="md" />
            <div className="min-w-0">
              <h1 className="text-xl sm:text-3xl font-black text-amber-500 truncate">LION CROSSFIT PARQUES</h1>
              <p className="text-xs sm:text-base text-zinc-400 uppercase truncate">{wod.fecha}</p>
            </div>
          </div>
          <button
            onClick={() => setModoTV(false)}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-bold shrink-0"
          >
            Salir de Modo TV
          </button>
        </div>

        <div className="my-auto py-6 space-y-6">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="text-3xl sm:text-5xl font-black break-words">{wod.titulo}</h2>
            <span className="px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded-full text-sm sm:text-lg font-bold">
              {wod.tipo}
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl min-w-0">
              <h3 className="text-amber-400 font-bold mb-2">1. WARM UP</h3>
              <p className="text-base sm:text-xl whitespace-pre-line break-words">{wod.calentamiento}</p>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl min-w-0">
              <h3 className="text-amber-400 font-bold mb-2">2. STRENGTH / SKILL</h3>
              <p className="text-base sm:text-xl whitespace-pre-line break-words">{wod.fuerza}</p>
            </div>
            <div className="bg-zinc-900 border border-amber-500/40 p-5 rounded-2xl min-w-0">
              <h3 className="text-amber-400 font-bold mb-2">3. METCON</h3>
              <p className="text-base sm:text-xl whitespace-pre-line font-semibold break-words">{wod.metcon}</p>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl text-sm sm:text-lg text-zinc-300 break-words">
          <strong className="text-amber-500">COACH NOTE:</strong> {wod.notasCoach}
        </div>
      </div>
    );
  }

  if (!usuarioActual) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-zinc-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md min-w-0 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col items-center text-center mb-6">
            <AvatarFoto fotoUrl={logoUrl || undefined} fallback="🦁" size="lg" />
            <h1 className="text-xl sm:text-2xl font-black text-white mt-4">LION CROSSFIT PARQUES</h1>
            <p className="text-zinc-400 text-xs sm:text-sm mt-1">
              {esRegistro ? 'Crea tu cuenta de atleta' : 'Inicia sesión para entrar al box'}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {esRegistro && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Nombre completo</label>
                  <input
                    type="text"
                    value={nombreInput}
                    onChange={(e) => setNombreInput(e.target.value)}
                    placeholder="Ej. Ana López"
                    className="w-full min-w-0 px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <AvatarFoto fotoUrl={fotoRegistroUrl || undefined} fallback={nombreInput?.[0]?.toUpperCase() || 'A'} size="md" />
                  <label className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-xl text-xs font-bold text-amber-400 cursor-pointer">
                    {subiendoImagen ? 'Subiendo...' : 'Subir foto de perfil'}
                    <input type="file" accept="image/*" onChange={handleSubirFotoRegistro} disabled={subiendoImagen} className="hidden" />
                  </label>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Correo electrónico</label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full min-w-0 px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Contraseña</label>
              <input
                type="password"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="••••••••"
                className="w-full min-w-0 px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white"
              />
            </div>

            {errorAuth && (
              <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 p-3 rounded-xl">
                {errorAuth}
              </p>
            )}

            <button type="submit" className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl">
              {esRegistro ? 'Registrarme' : 'Entrar'}
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              onClick={() => {
                setEsRegistro(!esRegistro);
                setErrorAuth('');
              }}
              className="text-xs sm:text-sm text-amber-400 hover:underline"
            >
              {esRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿Nuevo atleta? Regístrate aquí'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const esAdmin = usuarioActual.rol === 'admin';
  const esStaff = usuarioActual.rol === 'admin' || usuarioActual.rol === 'coach';
  const coaches = usuarios.filter((u) => u.rol === 'admin' || u.rol === 'coach');
  const etiquetaUsuario = usuarioActual.nickname || usuarioActual.nombre;

  const menuItems: { id: 'wod' | 'clases' | 'leaderboard' | 'coaches' | 'admin' | 'perfil'; label: string; icon: string; soloStaff?: boolean }[] = [
    { id: 'wod', label: 'WOD del Día', icon: '🔥' },
    { id: 'clases', label: 'Horarios y Clases', icon: '📅' },
    { id: 'leaderboard', label: 'Leaderboard', icon: '🏆' },
    { id: 'coaches', label: 'Coaches', icon: '🦁' },
    { id: 'admin', label: 'Administración', icon: '⚙️', soloStaff: true },
    { id: 'perfil', label: 'Mi Perfil', icon: '👤' },
  ];

  const irA = (tab: 'wod' | 'clases' | 'leaderboard' | 'coaches' | 'admin' | 'perfil') => {
    setTabActiva(tab);
    setMenuAbierto(false);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-zinc-950 text-white flex flex-col">
      {mensajeToast && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 bg-amber-500 text-zinc-950 font-bold px-4 py-3 rounded-xl shadow-lg text-xs sm:text-sm text-center">
          {mensajeToast}
        </div>
      )}

      {/* Encabezado limpio en móvil y escritorio */}
      <header className="sticky top-0 z-30 w-full max-w-full bg-zinc-950/95 backdrop-blur border-b border-zinc-800 px-3 sm:px-5 py-2.5">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMenuAbierto((v) => !v)}
              className="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs sm:text-sm font-bold text-amber-400 shrink-0"
            >
              {menuAbierto ? '✕' : '≡ Menú'}
            </button>

            <AvatarFoto fotoUrl={logoUrl || undefined} fallback="🦁" size="sm" />

            <div className="min-w-0">
              <h1 className="font-black text-xs sm:text-base text-amber-500 truncate">
                Lion CrossFit Parques
              </h1>
              <p className="text-[11px] text-zinc-400 truncate">
                {etiquetaUsuario} · <span className="uppercase text-amber-300/90">{usuarioActual.rol}</span>
                {guardandoNube && <span className="text-amber-400"> · Guardando</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {esStaff && (
              <button
                onClick={() => setModoTV(true)}
                className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold shrink-0"
              >
                📺 <span className="hidden sm:inline">TV</span>
              </button>
            )}
            <button
              onClick={() => setUsuarioActual(null)}
              className="px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs text-zinc-300 shrink-0"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex w-full max-w-full overflow-x-hidden relative">
        {menuAbierto && (
          <div
            onClick={() => setMenuAbierto(false)}
            className="fixed inset-0 top-[57px] bg-black/60 z-20 md:hidden"
          />
        )}

        <aside
          className={`${
            menuAbierto
              ? 'fixed md:sticky top-[57px] left-0 z-30 w-64 max-w-[82vw] h-[calc(100vh-57px)] flex'
              : 'hidden'
          } bg-zinc-900 border-r border-zinc-800 p-4 flex-col justify-between shrink-0`}
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-zinc-800">
              <span className="text-[11px] font-bold uppercase text-zinc-500">Secciones</span>
              <button
                onClick={() => setMenuAbierto(false)}
                className="text-xs text-zinc-400 hover:text-white px-2 py-1 rounded-lg hover:bg-zinc-800"
              >
                Ocultar
              </button>
            </div>

            {menuItems
              .filter((m) => !m.soloStaff || esStaff)
              .map((m) => (
                <button
                  key={m.id}
                  onClick={() => irA(m.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-left ${
                    tabActiva === m.id
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  <span>{m.icon}</span>
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
          </div>

          <div className="pt-3 border-t border-zinc-800 flex items-center gap-2.5 min-w-0">
            <AvatarFoto fotoUrl={usuarioActual.fotoUrl} fallback={etiquetaUsuario[0]?.toUpperCase()} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">{etiquetaUsuario}</p>
              <p className="text-[11px] text-zinc-400 truncate">{usuarioActual.email}</p>
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0 w-full max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
          {/* MI PERFIL DE USUARIO (CON SUBIDA DE FOTO REAL) */}
          {tabActiva === 'perfil' && (
            <div className="w-full max-w-xl mx-auto bg-zinc-900 border border-zinc-800 rounded-3xl p-5 sm:p-7 space-y-6 min-w-0">
              <div className="flex flex-col items-center text-center gap-3">
                <h2 className="text-xl sm:text-2xl font-black">Mi Perfil de Usuario</h2>
                <p className="text-xs text-zinc-400">
                  Personaliza tu foto de perfil, nombre, apodo y frase
                </p>

                <AvatarFoto
                  fotoUrl={usuarioActual.fotoUrl}
                  fallback={etiquetaUsuario[0]?.toUpperCase() || '🦁'}
                  size="lg"
                />

                <label className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl text-xs sm:text-sm cursor-pointer">
                  {subiendoImagen ? 'Subiendo foto...' : 'Subir Foto de Perfil'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSubirFotoPerfil}
                    disabled={subiendoImagen}
                    className="hidden"
                  />
                </label>
              </div>

              <form onSubmit={guardarDatosPerfil} className="space-y-4 min-w-0">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                    Correo electrónico (no editable)
                  </label>
                  <input
                    type="email"
                    value={usuarioActual.email}
                    disabled
                    className="w-full min-w-0 px-4 py-2.5 bg-zinc-950/70 border border-zinc-800 rounded-xl text-sm text-zinc-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    value={nombrePerfil}
                    onChange={(e) => setNombrePerfil(e.target.value)}
                    className="w-full min-w-0 px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                    Nickname (apodo en el box)
                  </label>
                  <input
                    type="text"
                    value={nicknamePerfil}
                    onChange={(e) => setNicknamePerfil(e.target.value)}
                    placeholder="Ej. Coach Tadeo"
                    className="w-full min-w-0 px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white"
                  />
                </div>

                {esStaff ? (
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                      Frase del coach
                    </label>
                    <input
                      type="text"
                      value={frasePerfil}
                      onChange={(e) => setFrasePerfil(e.target.value)}
                      placeholder="Escribe tu frase..."
                      className="w-full min-w-0 px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                      Lesiones o molestias
                    </label>
                    <input
                      type="text"
                      value={lesionesPerfil}
                      onChange={(e) => setLesionesPerfil(e.target.value)}
                      placeholder="Ej. Ninguna"
                      className="w-full min-w-0 px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl text-sm"
                >
                  Guardar Cambios
                </button>
              </form>
            </div>
          )}

          {/* WOD */}
          {tabActiva === 'wod' && (
            <div className="space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase font-bold text-amber-500">{wod.fecha}</p>
                  <h2 className="text-2xl sm:text-3xl font-black break-words">{wod.titulo}</h2>
                </div>
                {esStaff && !editandoWod && (
                  <button
                    onClick={() => {
                      setWodDraft(wod);
                      setEditandoWod(true);
                    }}
                    className="px-4 py-2 bg-amber-500 text-zinc-950 font-bold rounded-xl text-sm shrink-0"
                  >
                    Editar WOD
                  </button>
                )}
              </div>

              {editandoWod ? (
                <div className="bg-zinc-900 border border-zinc-800 p-4 sm:p-6 rounded-2xl space-y-4 min-w-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      value={wodDraft.titulo}
                      onChange={(e) => setWodDraft({ ...wodDraft, titulo: e.target.value })}
                      placeholder="Título"
                      className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                    />
                    <input
                      value={wodDraft.tipo}
                      onChange={(e) => setWodDraft({ ...wodDraft, tipo: e.target.value })}
                      placeholder="Formato"
                      className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={wodDraft.calentamiento}
                    onChange={(e) => setWodDraft({ ...wodDraft, calentamiento: e.target.value })}
                    className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                  />
                  <textarea
                    rows={3}
                    value={wodDraft.fuerza}
                    onChange={(e) => setWodDraft({ ...wodDraft, fuerza: e.target.value })}
                    className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                  />
                  <textarea
                    rows={4}
                    value={wodDraft.metcon}
                    onChange={(e) => setWodDraft({ ...wodDraft, metcon: e.target.value })}
                    className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                  />
                  <input
                    value={wodDraft.notasCoach}
                    onChange={(e) => setWodDraft({ ...wodDraft, notasCoach: e.target.value })}
                    placeholder="Notas del coach"
                    className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                  />
                  <div className="flex gap-3">
                    <button onClick={guardarWod} className="px-5 py-2.5 bg-amber-500 text-zinc-950 font-black rounded-xl text-sm">
                      Guardar
                    </button>
                    <button onClick={() => setEditandoWod(false)} className="px-5 py-2.5 bg-zinc-800 rounded-xl text-sm">
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl min-w-0">
                    <span className="text-xs font-bold text-amber-400 uppercase">1. Warm Up</span>
                    <p className="mt-2 text-sm whitespace-pre-line break-words">{wod.calentamiento}</p>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl min-w-0">
                    <span className="text-xs font-bold text-amber-400 uppercase">2. Strength / Skill</span>
                    <p className="mt-2 text-sm whitespace-pre-line break-words">{wod.fuerza}</p>
                  </div>
                  <div className="bg-zinc-900 border border-amber-500/40 p-5 rounded-2xl min-w-0">
                    <span className="text-xs font-bold text-amber-400 uppercase">3. Metcon</span>
                    <p className="mt-2 text-sm whitespace-pre-line font-semibold break-words">{wod.metcon}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CLASES */}
          {tabActiva === 'clases' && (
            <div className="space-y-4 min-w-0">
              <h2 className="text-xl font-black">Horarios de Hoy</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {clases.map((c) => {
                  const esta = c.inscritos.includes(usuarioActual.id);
                  const lleno = c.inscritos.length >= c.cupoMax;
                  return (
                    <div key={c.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between gap-3 min-w-0">
                      <div className="min-w-0">
                        <span className="text-amber-400 font-black">{c.hora}</span>
                        <h3 className="font-bold truncate">{c.nombre}</h3>
                        <p className="text-xs text-zinc-400 truncate">
                          {c.coach} · {c.inscritos.length}/{c.cupoMax}
                        </p>
                      </div>
                      <button
                        onClick={() => toggleReserva(c.id)}
                        disabled={!esta && lleno}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 ${
                          esta
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                            : lleno
                            ? 'bg-zinc-800 text-zinc-500'
                            : 'bg-amber-500 text-zinc-950'
                        }`}
                      >
                        {esta ? '✓ Listo' : lleno ? 'Lleno' : 'Reservar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* LEADERBOARD */}
          {tabActiva === 'leaderboard' && (
            <div className="space-y-5 min-w-0">
              <form onSubmit={registrarScore} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl space-y-3 min-w-0">
                <h2 className="font-black text-lg">Registrar Score</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    value={nuevoScore}
                    onChange={(e) => setNuevoScore(e.target.value)}
                    placeholder="Tiempo o Reps"
                    className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                  />
                  <select
                    value={categoriaScore}
                    onChange={(e) => setCategoriaScore(e.target.value as 'RX' | 'Scaled' | 'Foundations')}
                    className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                  >
                    <option value="RX">RX</option>
                    <option value="Scaled">Scaled</option>
                    <option value="Foundations">Foundations</option>
                  </select>
                  <input
                    value={notasScore}
                    onChange={(e) => setNotasScore(e.target.value)}
                    placeholder="Notas"
                    className="w-full min-w-0 p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                  />
                </div>
                <button type="submit" className="px-5 py-2.5 bg-amber-500 text-zinc-950 font-black rounded-xl text-sm">
                  Subir
                </button>
              </form>

              <div className="space-y-3">
                {scores.map((s) => (
                  <div key={s.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between gap-3 min-w-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarFoto fotoUrl={s.usuarioFoto} fallback={s.usuarioNombre[0]?.toUpperCase()} size="md" />
                      <div className="min-w-0">
                        <p className="font-bold truncate">{s.usuarioNombre}</p>
                        <p className="text-xs text-zinc-400 truncate">{s.notas || 'Sin notas'}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-black text-amber-400">{s.resultado}</span>
                      <span className="block text-xs text-zinc-400">{s.categoria}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COACHES */}
          {tabActiva === 'coaches' && (
            <div className="space-y-4 min-w-0">
              <h2 className="text-xl font-black">Coaches y Horarios Asignados</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {coaches.map((coach) => {
                  const etiqueta = coach.nickname || coach.nombre;
                  const asignadas = clases.filter((c) => c.coach === etiqueta || c.coach === coach.nombre);
                  const editando = editandoCoachId === coach.id;
                  const puede = usuarioActual.id === coach.id || esAdmin;

                  return (
                    <div key={coach.id} className="bg-zinc-900 border border-zinc-800 p-4 sm:p-5 rounded-2xl space-y-3 min-w-0">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarFoto fotoUrl={coach.fotoUrl} fallback={etiqueta[0]?.toUpperCase()} size="md" />
                          <div className="min-w-0">
                            <h3 className="font-black truncate">{etiqueta}</h3>
                            <span className="text-xs text-amber-400 uppercase font-bold">{coach.rol}</span>
                          </div>
                        </div>
                        {puede && !editando && (
                          <button
                            onClick={() => iniciarEdicionCoach(coach)}
                            className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 rounded-xl text-xs font-bold text-amber-400 shrink-0"
                          >
                            Editar / Clases
                          </button>
                        )}
                      </div>

                      {editando ? (
                        <div className="space-y-3 pt-2 border-t border-zinc-800 min-w-0">
                          <input
                            value={esquemaDraft}
                            onChange={(e) => setEsquemaDraft(e.target.value)}
                            placeholder="Esquema / Especialidad"
                            className="w-full min-w-0 p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                          />
                          <input
                            value={fraseCoachDraft}
                            onChange={(e) => setFraseCoachDraft(e.target.value)}
                            placeholder="Frase del coach"
                            className="w-full min-w-0 p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            {clases.map((c) => {
                              const sel = clasesCoachDraft.includes(c.id);
                              return (
                                <button
                                  type="button"
                                  key={c.id}
                                  onClick={() => toggleClaseCoach(c.id)}
                                  className={`p-2 rounded-xl border text-left text-xs min-w-0 ${
                                    sel ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                  }`}
                                >
                                  <div className="font-bold">{c.hora}</div>
                                  <div className="truncate">{c.nombre}</div>
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => guardarCoach(coach)} className="px-4 py-2 bg-amber-500 text-zinc-950 font-black rounded-xl text-xs">
                              Guardar
                            </button>
                            <button onClick={() => setEditandoCoachId(null)} className="px-4 py-2 bg-zinc-800 rounded-xl text-xs">
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 pt-2 border-t border-zinc-800/80 min-w-0">
                          <p className="text-sm text-zinc-200 break-words">{coach.esquemaCoach || 'Esquema general'}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {asignadas.map((c) => (
                              <span key={c.id} className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-amber-300">
                                {c.hora}
                              </span>
                            ))}
                          </div>
                          <blockquote className="text-xs sm:text-sm italic text-amber-300/90 bg-zinc-950/70 border-l-2 border-amber-500 pl-3 py-1.5 break-words">
                            “{coach.fraseCoach || '¡A darlo todo hoy!'}”
                          </blockquote>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ADMIN */}
          {tabActiva === 'admin' && esStaff && (
            <div className="space-y-5 min-w-0">
              <div className="bg-zinc-900 border border-zinc-800 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarFoto fotoUrl={logoUrl || undefined} fallback="🦁" size="md" />
                  <div className="min-w-0">
                    <h3 className="font-black">Logo Oficial del Box</h3>
                    <p className="text-xs text-zinc-400">Visible en login, menú y Modo TV</p>
                  </div>
                </div>
                <label className="px-4 py-2 bg-amber-500 text-zinc-950 font-black rounded-xl text-xs cursor-pointer shrink-0">
                  {subiendoImagen ? 'Subiendo...' : 'Subir Logo'}
                  <input type="file" accept="image/*" onChange={handleSubirLogo} disabled={subiendoImagen} className="hidden" />
                </label>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-4 sm:p-5 rounded-2xl space-y-3 min-w-0">
                <h3 className="font-black">Usuarios, Cargos de Coach y Mensualidades</h3>
                {usuarios.map((u) => (
                  <div key={u.id} className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarFoto fotoUrl={u.fotoUrl} fallback={(u.nickname || u.nombre)[0]?.toUpperCase()} size="md" />
                      <div className="min-w-0">
                        <p className="font-bold truncate">{u.nickname || u.nombre}</p>
                        <p className="text-xs text-zinc-400 truncate">{u.email} · {u.rol}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {esAdmin && u.id !== usuarioActual.id && (
                        <button
                          onClick={() => alternarCargoCoach(u.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40"
                        >
                          {u.rol === 'coach' ? 'Quitar Coach' : 'Hacer Coach'}
                        </button>
                      )}
                      {u.rol === 'atleta' && (
                        <button
                          onClick={() => togglePago(u.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                            u.mensualidadPagada
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          {u.mensualidadPagada ? 'Pagado ✓' : 'Pendiente'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}