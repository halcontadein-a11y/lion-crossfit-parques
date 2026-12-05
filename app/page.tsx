'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

// --- TIPOS DE DATOS ---
type Rol = 'admin' | 'coach' | 'atleta';

interface Usuario {
  id: string;
  nombre: string;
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

// --- DATOS INICIALES (TÚ COMO ÚNICO COACH/ADMIN INICIAL) ---
const USUARIOS_INICIALES: Usuario[] = [
  {
    id: 'admin-principal',
    nombre: 'Tadeo (Head Coach)',
    email: 'halcontadein@gmail.com',
    password: '123',
    rol: 'admin',
    avatar: '🦁',
    esquemaCoach: 'Programación General, Halterofilia & Gimnásticos',
    fraseCoach: 'La disciplina construye lo que la motivación empieza.',
  },
  {
    id: 'atleta-1',
    nombre: 'Sofía Martínez',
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
  { id: 'c1', hora: '06:00 AM', nombre: 'WOD Matutino', coach: 'Tadeo (Head Coach)', cupoMax: 14, inscritos: ['atleta-1'] },
  { id: 'c2', hora: '07:00 AM', nombre: 'WOD Matutino', coach: 'Tadeo (Head Coach)', cupoMax: 14, inscritos: [] },
  { id: 'c3', hora: '08:00 AM', nombre: 'WOD Matutino', coach: 'Tadeo (Head Coach)', cupoMax: 14, inscritos: [] },
  { id: 'c4', hora: '05:00 PM', nombre: 'WOD Vespertino', coach: 'Tadeo (Head Coach)', cupoMax: 16, inscritos: [] },
  { id: 'c5', hora: '06:00 PM', nombre: 'WOD Vespertino', coach: 'Tadeo (Head Coach)', cupoMax: 16, inscritos: ['atleta-1'] },
  { id: 'c6', hora: '07:00 PM', nombre: 'WOD Nocturno', coach: 'Tadeo (Head Coach)', cupoMax: 16, inscritos: [] },
];

const WOD_INICIAL: Wod = {
  fecha: new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }),
  titulo: 'LION PRIDE',
  tipo: 'FOR TIME · CAP 18 MIN',
  calentamiento: '3 Rondas:\n• 200m Run\n• 10 Air Squats\n• 8 Push-ups\n• 6 Pull-ups / Ring Rows',
  fuerza: 'Back Squat\n5 - 5 - 3 - 3 - 1\n(Subiendo peso progresivo, descanso 2 min)',
  metcon: '21 - 15 - 9 Reps For Time:\n• Thrusters (95/65 lb)\n• Pull-ups\n• Burpees Over the Bar',
  notasCoach: 'Mantén el core firme en los thrusters y parte los pull-ups desde la ronda de 21 para no quemar el agarre.',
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

// --- COMPONENTE DE AVATAR (FOTO O EMOJI) ---
function AvatarBadge({
  fotoUrl,
  emoji,
  size = 'md',
}: {
  fotoUrl?: string;
  emoji: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-base'
      : size === 'lg'
      ? 'w-20 h-20 text-4xl'
      : 'w-11 h-11 text-xl';

  if (fotoUrl) {
    return (
      <img
        src={fotoUrl}
        alt="Perfil"
        className={`${dims} rounded-full object-cover border-2 border-amber-500/70 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dims} rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0`}
    >
      {emoji}
    </div>
  );
}

export default function AppCrossFitBox() {
  // Estado principal sincronizado con Supabase
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [usuarios, setUsuarios] = useState<Usuario[]>(USUARIOS_INICIALES);
  const [clases, setClases] = useState<ClaseHorario[]>(CLASES_INICIALES);
  const [wod, setWod] = useState<Wod>(WOD_INICIAL);
  const [scores, setScores] = useState<Score[]>(SCORES_INICIALES);

  // Estado de sesión y navegación
  const [usuarioActual, setUsuarioActual] = useState<Usuario | null>(null);
  const [tabActiva, setTabActiva] = useState<'wod' | 'clases' | 'leaderboard' | 'coaches' | 'admin' | 'perfil'>('wod');
  const [modoTV, setModoTV] = useState(false);

  // Estado de Login / Registro
  const [esRegistro, setEsRegistro] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [nombreInput, setNombreInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('🦁');
  const [errorAuth, setErrorAuth] = useState('');

  // Estados de edición y formularios
  const [editandoWod, setEditandoWod] = useState(false);
  const [wodDraft, setWodDraft] = useState<Wod>(WOD_INICIAL);

  const [nuevoScore, setNuevoScore] = useState('');
  const [categoriaScore, setCategoriaScore] = useState<'RX' | 'Scaled' | 'Foundations'>('RX');
  const [notasScore, setNotasScore] = useState('');

  // Edición de perfil/esquema de coach en apartado Coaches
  const [editandoCoachId, setEditandoCoachId] = useState<string | null>(null);
  const [esquemaDraft, setEsquemaDraft] = useState('');
  const [fraseDraft, setFraseDraft] = useState('');

  // Estados de subida de imágenes y sincronización
  const [cargandoNube, setCargandoNube] = useState(true);
  const [guardandoNube, setGuardandoNube] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [mensajeToast, setMensajeToast] = useState('');

  const yaCargoInicial = useRef(false);

  const mostrarAviso = (msg: string) => {
    setMensajeToast(msg);
    setTimeout(() => setMensajeToast(''), 3500);
  };

  // --- CARGAR ESTADO DESDE SUPABASE AL INICIAR ---
  useEffect(() => {
    const cargarDesdeNube = async () => {
      if (!supabase) {
        setCargandoNube(false);
        yaCargoInicial.current = true;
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
          if (d.usuarios && d.usuarios.length > 0) setUsuarios(d.usuarios);
          if (d.clases && d.clases.length > 0) setClases(d.clases);
          if (d.wod) {
            setWod(d.wod);
            setWodDraft(d.wod);
          }
          if (d.scores) setScores(d.scores);
        } else if (!error && !data) {
          await supabase.from('box_state').upsert({
            id: 'main',
            data: {
              logoUrl: '',
              usuarios: USUARIOS_INICIALES,
              clases: CLASES_INICIALES,
              wod: WOD_INICIAL,
              scores: SCORES_INICIALES,
            },
            updated_at: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error('Error cargando de Supabase:', err);
      } finally {
        setCargandoNube(false);
        yaCargoInicial.current = true;
      }
    };

    cargarDesdeNube();
  }, []);

  // --- GUARDAR CAMBIOS EN SUPABASE ---
  const sincronizarNube = async (nuevoEstado: Partial<BoxStateData>) => {
    const payload: BoxStateData = {
      logoUrl: nuevoEstado.logoUrl !== undefined ? nuevoEstado.logoUrl : logoUrl,
      usuarios: nuevoEstado.usuarios ?? usuarios,
      clases: nuevoEstado.clases ?? clases,
      wod: nuevoEstado.wod ?? wod,
      scores: nuevoEstado.scores ?? scores,
    };

    if (!supabase) return;
    setGuardandoNube(true);
    try {
      await supabase.from('box_state').upsert({
        id: 'main',
        data: payload,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Error guardando en Supabase:', err);
    } finally {
      setGuardandoNube(false);
    }
  };

  // --- SUBIR IMAGEN A SUPABASE STORAGE ---
  const subirArchivoImagen = async (file: File, carpeta: 'logos' | 'perfiles'): Promise<string | null> => {
    if (!supabase) {
      mostrarAviso('Falta configurar Supabase en .env.local');
      return null;
    }
    setSubiendoImagen(true);
    try {
      const ext = file.name.split('.').pop() || 'png';
      const filePath = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('box-media')
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        console.error(uploadError);
        mostrarAviso('Error al subir imagen: ' + uploadError.message);
        return null;
      }

      const { data } = supabase.storage.from('box-media').getPublicUrl(filePath);
      return data.publicUrl;
    } finally {
      setSubiendoImagen(false);
    }
  };

  const handleSubirLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await subirArchivoImagen(file, 'logos');
    if (url) {
      setLogoUrl(url);
      await sincronizarNube({ logoUrl: url });
      mostrarAviso('Logo del box actualizado en todos los dispositivos');
    }
  };

  const handleSubirFotoPerfil = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !usuarioActual) return;
    const url = await subirArchivoImagen(file, 'perfiles');
    if (url) {
      const actualizados = usuarios.map((u) =>
        u.id === usuarioActual.id ? { ...u, fotoUrl: url } : u
      );
      const scoresActualizados = scores.map((s) =>
        s.usuarioId === usuarioActual.id ? { ...s, usuarioFoto: url } : s
      );
      setUsuarios(actualizados);
      setScores(scoresActualizados);
      setUsuarioActual({ ...usuarioActual, fotoUrl: url });
      await sincronizarNube({ usuarios: actualizados, scores: scoresActualizados });
      mostrarAviso('Foto de perfil actualizada');
    }
  };

  // --- AUTENTICACIÓN ---
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAuth('');

    if (esRegistro) {
      if (!nombreInput.trim() || !emailInput.trim() || !passInput.trim()) {
        setErrorAuth('Completa todos los campos.');
        return;
      }
      if (usuarios.some((u) => u.email.toLowerCase() === emailInput.trim().toLowerCase())) {
        setErrorAuth('Ese correo ya está registrado.');
        return;
      }
      const nuevo: Usuario = {
        id: 'atleta-' + Date.now(),
        nombre: nombreInput.trim(),
        email: emailInput.trim().toLowerCase(),
        password: passInput,
        rol: 'atleta',
        avatar: avatarInput,
        mensualidadPagada: false,
        fechaVencimiento: new Date().toISOString().split('T')[0],
        diasGracia: 3,
        lesiones: 'Ninguna',
      };
      const nuevosUsuarios = [...usuarios, nuevo];
      setUsuarios(nuevosUsuarios);
      setUsuarioActual(nuevo);
      await sincronizarNube({ usuarios: nuevosUsuarios });
      mostrarAviso('¡Bienvenido a Lion CrossFit Parques!');
    } else {
      const encontrado = usuarios.find(
        (u) =>
          u.email.toLowerCase() === emailInput.trim().toLowerCase() &&
          u.password === passInput
      );
      if (!encontrado) {
        setErrorAuth('Correo o contraseña incorrectos.');
        return;
      }
      setUsuarioActual(encontrado);
    }
  };

  // --- ACCIONES DE COACHES Y ADMIN ---
  const alternarCargoCoach = async (id: string) => {
    if (usuarioActual?.rol !== 'admin') return;
    if (id === usuarioActual.id) {
      mostrarAviso('No puedes quitarte tu propio cargo principal.');
      return;
    }

    const actualizados = usuarios.map((u) => {
      if (u.id !== id) return u;
      const seraCoach = u.rol !== 'coach';
      return {
        ...u,
        rol: seraCoach ? ('coach' as Rol) : ('atleta' as Rol),
        esquemaCoach: seraCoach
          ? u.esquemaCoach || 'Clases grupales & técnica'
          : u.esquemaCoach,
        fraseCoach: seraCoach
          ? u.fraseCoach || '¡Dalo todo en cada ronda!'
          : u.fraseCoach,
      };
    });

    setUsuarios(actualizados);
    await sincronizarNube({ usuarios: actualizados });
    mostrarAviso('Cargo actualizado en tiempo real');
  };

  const iniciarEdicionCoach = (coach: Usuario) => {
    setEditandoCoachId(coach.id);
    setEsquemaDraft(coach.esquemaCoach || '');
    setFraseDraft(coach.fraseCoach || '');
  };

  const guardarPerfilCoach = async (coachId: string) => {
    const actualizados = usuarios.map((u) =>
      u.id === coachId
        ? {
            ...u,
            esquemaCoach: esquemaDraft.trim() || 'Coaching & Técnica',
            fraseCoach: fraseDraft.trim() || '¡Vamos con todo!',
          }
        : u
    );
    setUsuarios(actualizados);
    if (usuarioActual?.id === coachId) {
      setUsuarioActual({
        ...usuarioActual,
        esquemaCoach: esquemaDraft.trim() || 'Coaching & Técnica',
        fraseCoach: fraseDraft.trim() || '¡Vamos con todo!',
      });
    }
    setEditandoCoachId(null);
    await sincronizarNube({ usuarios: actualizados });
    mostrarAviso('Esquema y frase del coach guardados');
  };

  // --- ACCIONES DE WOD, CLASES, SCORES Y PAGOS ---
  const guardarWod = async () => {
    setWod(wodDraft);
    setEditandoWod(false);
    await sincronizarNube({ wod: wodDraft });
    mostrarAviso('WOD publicado en tiempo real');
  };

  const toggleReserva = async (claseId: string) => {
    if (!usuarioActual) return;
    const nuevasClases = clases.map((c) => {
      if (c.id !== claseId) return c;
      const yaEsta = c.inscritos.includes(usuarioActual.id);
      if (yaEsta) {
        return { ...c, inscritos: c.inscritos.filter((id) => id !== usuarioActual.id) };
      }
      if (c.inscritos.length >= c.cupoMax) {
        mostrarAviso('Clase llena');
        return c;
      }
      return { ...c, inscritos: [...c.inscritos, usuarioActual.id] };
    });
    setClases(nuevasClases);
    await sincronizarNube({ clases: nuevasClases });
  };

  const registrarScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuarioActual || !nuevoScore.trim()) return;
    const item: Score = {
      id: 'score-' + Date.now(),
      usuarioId: usuarioActual.id,
      usuarioNombre: usuarioActual.nombre,
      usuarioAvatar: usuarioActual.avatar,
      usuarioFoto: usuarioActual.fotoUrl,
      fecha: 'Hoy',
      resultado: nuevoScore.trim(),
      categoria: categoriaScore,
      notas: notasScore.trim(),
    };
    const nuevosScores = [item, ...scores];
    setScores(nuevosScores);
    setNuevoScore('');
    setNotasScore('');
    await sincronizarNube({ scores: nuevosScores });
    mostrarAviso('Resultado guardado en el Leaderboard');
  };

  const togglePagoAtleta = async (id: string) => {
    const actualizados = usuarios.map((u) => {
      if (u.id !== id) return u;
      const pagado = !u.mensualidadPagada;
      const proxMes = new Date();
      proxMes.setMonth(proxMes.getMonth() + 1);
      return {
        ...u,
        mensualidadPagada: pagado,
        fechaVencimiento: pagado ? proxMes.toISOString().split('T')[0] : u.fechaVencimiento,
      };
    });
    setUsuarios(actualizados);
    await sincronizarNube({ usuarios: actualizados });
    mostrarAviso('Estado de mensualidad actualizado');
  };

  const actualizarLesion = async (id: string, lesiones: string) => {
    const actualizados = usuarios.map((u) => (u.id === id ? { ...u, lesiones } : u));
    setUsuarios(actualizados);
    if (usuarioActual?.id === id) {
      setUsuarioActual({ ...usuarioActual, lesiones });
    }
    await sincronizarNube({ usuarios: actualizados });
  };

  // --- PANTALLA DE CARGA INICIAL ---
  if (cargandoNube) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-zinc-400 text-sm">Conectando con Lion CrossFit Parques...</p>
      </div>
    );
  }

  // --- MODO PROYECCIÓN TV PARA EL BOX ---
  if (modoTV) {
    return (
      <div className="min-h-screen bg-black text-white p-8 flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-6">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <img src={logoUrl} alt="Logo" className="w-16 h-16 rounded-2xl object-cover border border-amber-500" />
            ) : (
              <span className="text-5xl">🦁</span>
            )}
            <div>
              <h1 className="text-3xl font-black tracking-wider text-amber-500">LION CROSSFIT PARQUES</h1>
              <p className="text-zinc-400 text-lg uppercase">{wod.fecha}</p>
            </div>
          </div>
          <button
            onClick={() => setModoTV(false)}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-semibold"
          >
            Salir de Modo TV
          </button>
        </div>

        <div className="my-auto py-8">
          <div className="flex items-baseline gap-4 mb-8">
            <h2 className="text-6xl font-black text-white">{wod.titulo}</h2>
            <span className="px-4 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded-full text-xl font-bold">
              {wod.tipo}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-zinc-900/90 border border-zinc-800 p-6 rounded-2xl">
              <h3 className="text-amber-400 font-bold text-xl mb-3">1. WARM UP</h3>
              <p className="text-2xl whitespace-pre-line leading-relaxed text-zinc-200">{wod.calentamiento}</p>
            </div>
            <div className="bg-zinc-900/90 border border-zinc-800 p-6 rounded-2xl">
              <h3 className="text-amber-400 font-bold text-xl mb-3">2. STRENGTH / SKILL</h3>
              <p className="text-2xl whitespace-pre-line leading-relaxed text-zinc-200">{wod.fuerza}</p>
            </div>
            <div className="bg-zinc-900/90 border border-amber-500/40 p-6 rounded-2xl">
              <h3 className="text-amber-400 font-bold text-xl mb-3">3. METCON</h3>
              <p className="text-2xl whitespace-pre-line leading-relaxed font-semibold text-white">{wod.metcon}</p>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl text-xl text-zinc-300">
          <span className="text-amber-500 font-bold">COACH NOTE: </span>
          {wod.notasCoach}
        </div>
      </div>
    );
  }

  // --- PANTALLA DE LOGIN / REGISTRO ---
  if (!usuarioActual) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center mb-8">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Lion CrossFit Parques"
                className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-500 mb-4 shadow-lg"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-5xl mb-4">
                🦁
              </div>
            )}
            <h1 className="text-2xl font-black tracking-wide text-white">LION CROSSFIT PARQUES</h1>
            <p className="text-zinc-400 text-sm mt-1">
              {esRegistro ? 'Crea tu cuenta de atleta' : 'Inicia sesión para reservar y ver el WOD'}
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
                    className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Elige un ícono inicial</label>
                  <div className="flex gap-2">
                    {['🦁', '🔥', '🏋️‍♂️', '🏋️‍♀️', '⚡', '🐺'].map((em) => (
                      <button
                        type="button"
                        key={em}
                        onClick={() => setAvatarInput(em)}
                        className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center border ${
                          avatarInput === em
                            ? 'bg-amber-500/20 border-amber-500'
                            : 'bg-zinc-950 border-zinc-800'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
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
                className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Contraseña</label>
              <input
                type="password"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            {errorAuth && (
              <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 p-3 rounded-xl">
                {errorAuth}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl transition"
            >
              {esRegistro ? 'Registrarme' : 'Entrar al Box'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setEsRegistro(!esRegistro);
                setErrorAuth('');
              }}
              className="text-sm text-amber-400 hover:underline"
            >
              {esRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿Nuevo atleta? Regístrate aquí'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- PANEL PRINCIPAL LOGUEADO ---
  const esAdmin = usuarioActual.rol === 'admin';
  const esStaff = usuarioActual.rol === 'admin' || usuarioActual.rol === 'coach';
  const listaCoaches = usuarios.filter((u) => u.rol === 'admin' || u.rol === 'coach');

  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-24">
      {mensajeToast && (
        <div className="fixed bottom-20 right-4 z-50 bg-amber-500 text-zinc-950 font-bold px-4 py-3 rounded-xl shadow-xl text-sm">
          {mensajeToast}
        </div>
      )}

      {/* Barra superior */}
      <header className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Logo Box"
                className="w-10 h-10 rounded-xl object-cover border border-amber-500"
              />
            ) : (
              <span className="text-3xl">🦁</span>
            )}
            <div>
              <h1 className="font-black text-base sm:text-lg tracking-wide text-amber-500 leading-tight">
                LION CROSSFIT PARQUES
              </h1>
              <p className="text-xs text-zinc-400 flex items-center gap-2">
                <span>Hola, {usuarioActual.nombre}</span>
                {guardandoNube && <span className="text-amber-400">· Guardando...</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {esStaff && (
              <button
                onClick={() => setModoTV(true)}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold"
              >
                📺 Modo TV
              </button>
            )}
            <button
              onClick={() => setUsuarioActual(null)}
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs text-zinc-400"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="max-w-5xl mx-auto p-4 space-y-6">
        {/* TAB 1: WOD DEL DÍA */}
        {tabActiva === 'wod' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-amber-500 font-bold">{wod.fecha}</p>
                <h2 className="text-2xl font-black">{wod.titulo}</h2>
              </div>
              {esStaff && !editandoWod && (
                <button
                  onClick={() => {
                    setWodDraft(wod);
                    setEditandoWod(true);
                  }}
                  className="px-4 py-2 bg-amber-500 text-zinc-950 font-bold rounded-xl text-sm"
                >
                  Editar WOD
                </button>
              )}
            </div>

            {editandoWod ? (
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-zinc-400">Título del WOD</label>
                    <input
                      value={wodDraft.titulo}
                      onChange={(e) => setWodDraft({ ...wodDraft, titulo: e.target.value })}
                      className="w-full mt-1 p-3 bg-zinc-950 border border-zinc-800 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400">Formato / Time Cap</label>
                    <input
                      value={wodDraft.tipo}
                      onChange={(e) => setWodDraft({ ...wodDraft, tipo: e.target.value })}
                      className="w-full mt-1 p-3 bg-zinc-950 border border-zinc-800 rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-zinc-400">Calentamiento</label>
                  <textarea
                    rows={3}
                    value={wodDraft.calentamiento}
                    onChange={(e) => setWodDraft({ ...wodDraft, calentamiento: e.target.value })}
                    className="w-full mt-1 p-3 bg-zinc-950 border border-zinc-800 rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">Fuerza / Gimnásticos</label>
                  <textarea
                    rows={3}
                    value={wodDraft.fuerza}
                    onChange={(e) => setWodDraft({ ...wodDraft, fuerza: e.target.value })}
                    className="w-full mt-1 p-3 bg-zinc-950 border border-zinc-800 rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">Metcon</label>
                  <textarea
                    rows={4}
                    value={wodDraft.metcon}
                    onChange={(e) => setWodDraft({ ...wodDraft, metcon: e.target.value })}
                    className="w-full mt-1 p-3 bg-zinc-950 border border-zinc-800 rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">Notas del Coach</label>
                  <input
                    value={wodDraft.notasCoach}
                    onChange={(e) => setWodDraft({ ...wodDraft, notasCoach: e.target.value })}
                    className="w-full mt-1 p-3 bg-zinc-950 border border-zinc-800 rounded-xl"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={guardarWod}
                    className="px-5 py-2.5 bg-amber-500 text-zinc-950 font-black rounded-xl"
                  >
                    Guardar y Publicar
                  </button>
                  <button
                    onClick={() => setEditandoWod(false)}
                    className="px-5 py-2.5 bg-zinc-800 rounded-xl"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                  <span className="text-xs font-bold text-amber-400 uppercase">1. Warm Up</span>
                  <p className="mt-2 text-sm whitespace-pre-line text-zinc-200 leading-relaxed">
                    {wod.calentamiento}
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl">
                  <span className="text-xs font-bold text-amber-400 uppercase">2. Strength / Skill</span>
                  <p className="mt-2 text-sm whitespace-pre-line text-zinc-200 leading-relaxed">
                    {wod.fuerza}
                  </p>
                </div>
                <div className="bg-zinc-900 border border-amber-500/40 p-5 rounded-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 uppercase">3. Metcon</span>
                    <span className="text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full">
                      {wod.tipo}
                    </span>
                  </div>
                  <p className="mt-2 text-sm whitespace-pre-line text-white font-medium leading-relaxed">
                    {wod.metcon}
                  </p>
                </div>
              </div>
            )}

            <div className="bg-zinc-900/70 border border-zinc-800 p-4 rounded-2xl text-sm text-zinc-300">
              <strong className="text-amber-400">Tip del Coach:</strong> {wod.notasCoach}
            </div>
          </div>
        )}

        {/* TAB 2: RESERVAR CLASES */}
        {tabActiva === 'clases' && (
          <div className="space-y-4">
            <h2 className="text-xl font-black">Horarios de Hoy</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {clases.map((clase) => {
                const inscrito = clase.inscritos.includes(usuarioActual.id);
                const lleno = clase.inscritos.length >= clase.cupoMax;
                return (
                  <div
                    key={clase.id}
                    className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl flex items-center justify-between"
                  >
                    <div>
                      <span className="text-amber-400 font-black text-lg">{clase.hora}</span>
                      <h3 className="font-bold text-white">{clase.nombre}</h3>
                      <p className="text-xs text-zinc-400">
                        {clase.coach} · {clase.inscritos.length}/{clase.cupoMax} lugares
                      </p>
                    </div>
                    <button
                      onClick={() => toggleReserva(clase.id)}
                      disabled={!inscrito && lleno}
                      className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
                        inscrito
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : lleno
                          ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                          : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                      }`}
                    >
                      {inscrito ? '✓ Reservado' : lleno ? 'Lleno' : 'Reservar'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: LEADERBOARD */}
        {tabActiva === 'leaderboard' && (
          <div className="space-y-6">
            <form
              onSubmit={registrarScore}
              className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4"
            >
              <h2 className="font-black text-lg">Registrar mi Resultado del WOD</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={nuevoScore}
                  onChange={(e) => setNuevoScore(e.target.value)}
                  placeholder="Tiempo o Reps (ej. 12:35)"
                  className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                />
                <select
                  value={categoriaScore}
                  onChange={(e) => setCategoriaScore(e.target.value as 'RX' | 'Scaled' | 'Foundations')}
                  className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                >
                  <option value="RX">RX</option>
                  <option value="Scaled">Scaled</option>
                  <option value="Foundations">Foundations</option>
                </select>
                <input
                  value={notasScore}
                  onChange={(e) => setNotasScore(e.target.value)}
                  placeholder="Notas / Peso usado"
                  className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-amber-500 text-zinc-950 font-black rounded-xl text-sm"
              >
                Subir Score
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="font-bold text-zinc-300">Pizarra de Resultados</h3>
              {scores.map((s) => (
                <div
                  key={s.id}
                  className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <AvatarBadge fotoUrl={s.usuarioFoto} emoji={s.usuarioAvatar} size="md" />
                    <div>
                      <p className="font-bold text-white">{s.usuarioNombre}</p>
                      <p className="text-xs text-zinc-400">{s.notas || 'Sin notas'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black text-amber-400">{s.resultado}</span>
                    <span className="block text-xs text-zinc-400">{s.categoria}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: APARTADO DE COACHES */}
        {tabActiva === 'coaches' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-black">Equipo de Coaches</h2>
              <p className="text-xs text-zinc-400">
                Cada coach puede personalizar su esquema de trabajo y su frase.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {listaCoaches.map((coach) => {
                const puedeEditar = usuarioActual.id === coach.id || esAdmin;
                const estaEditando = editandoCoachId === coach.id;

                return (
                  <div
                    key={coach.id}
                    className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <AvatarBadge fotoUrl={coach.fotoUrl} emoji={coach.avatar} size="md" />
                        <div>
                          <h3 className="font-black text-white">{coach.nombre}</h3>
                          <span className="text-xs font-bold text-amber-400 uppercase">
                            {coach.rol === 'admin' ? 'Head Coach / Admin' : 'Coach'}
                          </span>
                        </div>
                      </div>

                      {puedeEditar && !estaEditando && (
                        <button
                          onClick={() => iniciarEdicionCoach(coach)}
                          className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-xl text-xs font-bold text-amber-400"
                        >
                          Personalizar
                        </button>
                      )}
                    </div>

                    {estaEditando ? (
                      <div className="space-y-3 pt-2 border-t border-zinc-800">
                        <div>
                          <label className="block text-xs text-zinc-400 mb-1">
                            Esquema / Especialidad del Coach
                          </label>
                          <input
                            value={esquemaDraft}
                            onChange={(e) => setEsquemaDraft(e.target.value)}
                            placeholder="Ej. Halterofilia, Gimnásticos, Clases 6am-9am"
                            className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-zinc-400 mb-1">
                            Frase personal del Coach
                          </label>
                          <input
                            value={fraseDraft}
                            onChange={(e) => setFraseDraft(e.target.value)}
                            placeholder="Escribe tu frase..."
                            className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => guardarPerfilCoach(coach.id)}
                            className="px-4 py-2 bg-amber-500 text-zinc-950 font-black rounded-xl text-xs"
                          >
                            Guardar cambios
                          </button>
                          <button
                            onClick={() => setEditandoCoachId(null)}
                            className="px-4 py-2 bg-zinc-800 rounded-xl text-xs"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-bold">
                            Esquema
                          </span>
                          <p className="text-sm text-zinc-200 font-medium">
                            {coach.esquemaCoach || 'Esquema por asignar'}
                          </p>
                        </div>
                        <blockquote className="text-sm italic text-amber-300/90 bg-zinc-950/70 border-l-2 border-amber-500 pl-3 py-1.5 rounded-r-lg">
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

        {/* TAB 5: ADMINISTRACIÓN (SOLO ADMIN / COACH) */}
        {tabActiva === 'admin' && esStaff && (
          <div className="space-y-6">
            {/* Subir Logo Oficial del Box */}
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Logo oficial"
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-zinc-800 flex items-center justify-center text-3xl">
                    🦁
                  </div>
                )}
                <div>
                  <h3 className="font-black text-lg">Logo Oficial del CrossFit</h3>
                  <p className="text-xs text-zinc-400">
                    Aparece en el inicio de sesión, barra superior y Modo TV.
                  </p>
                </div>
              </div>
              <label className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl text-sm cursor-pointer">
                {subiendoImagen ? 'Subiendo...' : 'Subir Logo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSubirLogo}
                  disabled={subiendoImagen}
                  className="hidden"
                />
              </label>
            </div>

            {/* Gestión de Cargos de Coach y Mensualidades */}
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
              <div>
                <h3 className="font-black text-lg">Usuarios, Cargos de Coach y Mensualidades</h3>
                <p className="text-xs text-zinc-400">
                  {esAdmin
                    ? 'Asigna o quita el cargo de Coach a cualquier cuenta registrada sin editar código.'
                    : 'Consulta el estado de los miembros del box.'}
                </p>
              </div>

              <div className="space-y-3">
                {usuarios.map((persona) => (
                  <div
                    key={persona.id}
                    className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <AvatarBadge fotoUrl={persona.fotoUrl} emoji={persona.avatar} size="md" />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold">{persona.nombre}</p>
                          <span
                            className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full ${
                              persona.rol === 'admin'
                                ? 'bg-amber-500/20 text-amber-400'
                                : persona.rol === 'coach'
                                ? 'bg-sky-500/20 text-sky-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {persona.rol}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400">{persona.email}</p>
                        {persona.rol === 'atleta' && (
                          <p className="text-xs text-amber-400/90 mt-0.5">
                            Lesiones: {persona.lesiones || 'Ninguna'}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {esAdmin && persona.id !== usuarioActual.id && (
                        <button
                          onClick={() => alternarCargoCoach(persona.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                            persona.rol === 'coach'
                              ? 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'
                              : 'bg-sky-500/20 text-sky-300 border-sky-500/40 hover:bg-sky-500/30'
                          }`}
                        >
                          {persona.rol === 'coach' ? 'Quitar Coach' : 'Hacer Coach'}
                        </button>
                      )}

                      {persona.rol === 'atleta' && (
                        <button
                          onClick={() => togglePagoAtleta(persona.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                            persona.mensualidadPagada
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                              : 'bg-red-500/20 text-red-400 border border-red-500/40'
                          }`}
                        >
                          {persona.mensualidadPagada ? 'Pagado ✓' : 'Pendiente Pago'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: MI PERFIL Y FOTO */}
        {tabActiva === 'perfil' && (
          <div className="max-w-lg mx-auto bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-6">
            <div className="flex flex-col items-center text-center gap-3">
              <AvatarBadge
                fotoUrl={usuarioActual.fotoUrl}
                emoji={usuarioActual.avatar}
                size="lg"
              />
              <div>
                <h2 className="text-xl font-black">{usuarioActual.nombre}</h2>
                <p className="text-xs text-zinc-400">{usuarioActual.email}</p>
              </div>
              <label className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl text-xs cursor-pointer">
                {subiendoImagen ? 'Subiendo foto...' : 'Cambiar Foto de Perfil'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSubirFotoPerfil}
                  disabled={subiendoImagen}
                  className="hidden"
                />
              </label>
            </div>

            {usuarioActual.rol === 'atleta' && (
              <>
                <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center justify-between">
                  <span className="text-sm text-zinc-400">Estado de Mensualidad</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      usuarioActual.mensualidadPagada
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {usuarioActual.mensualidadPagada ? 'Activa ✓' : 'Pendiente'}
                  </span>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Historial de Lesiones / Molestias (visible para los coaches)
                  </label>
                  <input
                    value={usuarioActual.lesiones || ''}
                    onChange={(e) => actualizarLesion(usuarioActual.id, e.target.value)}
                    placeholder="Ej. Molestia en hombro derecho"
                    className="w-full p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-sm"
                  />
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* Navegación inferior fija */}
      <nav className="fixed bottom-0 inset-x-0 bg-zinc-900/95 backdrop-blur border-t border-zinc-800 px-2 py-2 z-30">
        <div className="max-w-2xl mx-auto flex justify-around">
          <button
            onClick={() => setTabActiva('wod')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              tabActiva === 'wod' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
            }`}
          >
            🔥 WOD
          </button>
          <button
            onClick={() => setTabActiva('clases')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              tabActiva === 'clases' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
            }`}
          >
            📅 Clases
          </button>
          <button
            onClick={() => setTabActiva('leaderboard')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              tabActiva === 'leaderboard' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
            }`}
          >
            🏆 Scores
          </button>
          <button
            onClick={() => setTabActiva('coaches')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              tabActiva === 'coaches' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
            }`}
          >
            🦁 Coaches
          </button>
          {esStaff && (
            <button
              onClick={() => setTabActiva('admin')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                tabActiva === 'admin' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
              }`}
            >
              ⚙️ Admin
            </button>
          )}
          <button
            onClick={() => setTabActiva('perfil')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              tabActiva === 'perfil' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
            }`}
          >
            👤 Perfil
          </button>
        </div>
      </nav>
    </div>
  );
}