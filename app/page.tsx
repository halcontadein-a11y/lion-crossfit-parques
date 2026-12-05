'use client';
import React, { useState, useEffect, useRef } from 'react';

interface User {
  email: string;
  name: string;
  nickname: string;
  role: 'coach' | 'atleta';
  password?: string;
  avatar?: string;
  coachQuote?: string;
}

interface CoachProfile {
  email: string;
  name: string;
  nickname: string;
  avatar: string;
  quote: string;
  active: boolean;
}

interface AthleteMember {
  id: number;
  name: string;
  nickname: string;
  email: string;
  lastPaymentDate: string;
  membershipDays: number;
  paymentStatus: 'Al día' | 'Pendiente' | 'Gracia' | 'Adeudo' | 'No inscrito';
  amountDue: number;
  paymentMethod?: 'Efectivo' | 'Transferencia';
}

interface ClassSlot {
  id: number;
  day: 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado';
  time: string;
  hour24: number;
  coach: string;
  registered: string[];
  title?: string;
}

interface NewsItem {
  id: number;
  title: string;
  content: string;
  author: string;
  date: string;
}

type ModalityType = 'For Time' | 'AMRAP' | 'EMOM' | 'Peso Máximo';

interface ScoreItem {
  id: number;
  name: string;
  modality1: ModalityType;
  score1: string;
  modality2?: ModalityType;
  score2?: string;
  honorable: boolean;
}

interface InvoiceItem {
  id: number;
  folio: string;
  athleteName: string;
  athleteNickname: string;
  daysPaid: number;
  amountPaid: number;
  method: 'Efectivo' | 'Transferencia';
  date: string;
  registeredBy: string;
}

interface HealthConditionItem {
  id: number;
  userEmail: string;
  userName: string;
  userNickname: string;
  description: string;
  chronicity: 'Crónico' | 'Agudo';
  category: 'Lesión' | 'Enfermedad';
  createdAt: string;
}

const safeLower = (value?: string | null): string =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

const parseLocalDate = (dateStr: string): Date => {
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  const fallback = new Date(dateStr);
  return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
};

const formatLocalDateISO = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Calcula tamaño de fuente fluido en pantalla completa según la longitud del WOD
const getFullscreenWodFontSize = (wodText: string): string => {
  const length = wodText.length;
  const lineCount = wodText.split('\n').length;
  const effectiveWeight = Math.max(length, lineCount * 28);

  if (effectiveWeight <= 220) {
    return 'clamp(1.35rem, 3.2vw, 3.1rem)';
  }
  if (effectiveWeight <= 450) {
    return 'clamp(1.1rem, 2.3vw, 2.25rem)';
  }
  if (effectiveWeight <= 800) {
    return 'clamp(0.95rem, 1.75vw, 1.65rem)';
  }
  if (effectiveWeight <= 1300) {
    return 'clamp(0.8rem, 1.35vw, 1.25rem)';
  }
  return 'clamp(0.7rem, 1.05vw, 1rem)';
};

export default function AppCrossFitBox() {
  const COACH_EMAILS = ['halcontadein@gmail.com'];

  const initialCoaches: CoachProfile[] = [
    {
      email: 'halcontadein@gmail.com',
      name: 'Tadeo',
      nickname: 'Coach Tadeo',
      avatar: '🦁',
      quote: 'La constancia vence al talento cuando el talento no entrena.',
      active: true,
    },
    {
      email: 'coach.roman@lioncrossfit.local',
      name: 'Román',
      nickname: 'Coach Román',
      avatar: '🏋️‍♂️',
      quote: 'Buena técnica primero, intensidad después, sin excusas.',
      active: true,
    },
    {
      email: 'coach.dulce@lioncrossfit.local',
      name: 'Dulce',
      nickname: 'Coach Dulce',
      avatar: '🔥',
      quote: 'Cada ronda es una oportunidad de superar lo que ayer parecía difícil.',
      active: true,
    },
  ];

  const sanitizeCoaches = (raw: unknown): CoachProfile[] => {
    if (!Array.isArray(raw)) return initialCoaches;
    const cleaned = raw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item, idx): CoachProfile | null => {
        const email = typeof item.email === 'string' ? item.email.trim().toLowerCase() : '';
        if (!email) return null;
        return {
          email,
          name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : `Coach ${idx + 1}`,
          nickname:
            typeof item.nickname === 'string' && item.nickname.trim()
              ? item.nickname.trim()
              : typeof item.name === 'string' && item.name.trim()
              ? item.name.trim()
              : `Coach ${idx + 1}`,
          avatar: typeof item.avatar === 'string' && item.avatar.trim() ? item.avatar : '🦁',
          quote:
            typeof item.quote === 'string' && item.quote.trim()
              ? item.quote
              : '¡A darle con todo en el box!',
          active: item.active !== false,
        };
      })
      .filter((item): item is CoachProfile => item !== null);

    return cleaned.length > 0 ? cleaned : initialCoaches;
  };

  const [coachesList, setCoachesList] = useState<CoachProfile[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('lion_coaches_v1');
        return saved ? sanitizeCoaches(JSON.parse(saved)) : initialCoaches;
      } catch (e) {
        return initialCoaches;
      }
    }
    return initialCoaches;
  });

  useEffect(() => {
    try {
      localStorage.setItem('lion_coaches_v1', JSON.stringify(sanitizeCoaches(coachesList)));
    } catch (e) {}
  }, [coachesList]);

  const [user, setUser] = useState<User | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const activeEmail = safeLower(localStorage.getItem('lion_active_user_email'));
        if (activeEmail) {
          const savedUser = localStorage.getItem(`lion_user_${activeEmail}`);
          if (savedUser) {
            const parsed = JSON.parse(savedUser);
            if (parsed && typeof parsed.email === 'string' && parsed.email.trim()) {
              return {
                ...parsed,
                email: parsed.email.trim().toLowerCase(),
                name: parsed.name || 'Usuario',
                nickname: parsed.nickname || parsed.name || 'Atleta',
                role: parsed.role === 'coach' ? 'coach' : 'atleta',
              };
            }
          }
        }
      } catch (e) {}
    }
    return null;
  });

  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [nicknameInput, setNicknameInput] = useState('');

  const [activeTab, setActiveTab] = useState<
    'inicio' | 'wod' | 'noticias' | 'reservaciones' | 'coaches' | 'pagos' | 'facturas' | 'leaderboard' | 'atletas_lista' | 'lesiones' | 'perfil'
  >('inicio');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [editName, setEditName] = useState('');
  const [editNickname, setEditNickname] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editCoachQuote, setEditCoachQuote] = useState('');
  const [isEditingOwnCoachCard, setIsEditingOwnCoachCard] = useState(false);

  const [athleteSearchQuery, setAthleteSearchQuery] = useState('');
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');
  const [coachConditionsSearch, setCoachConditionsSearch] = useState('');

  const [customDaysMap, setCustomDaysMap] = useState<Record<number, string>>({});
  const [customAmountMap, setCustomAmountMap] = useState<Record<number, string>>({});

  const [healthConditions, setHealthConditions] = useState<HealthConditionItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('lion_health_conditions_v1');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('lion_health_conditions_v1', JSON.stringify(healthConditions));
    } catch (e) {}
  }, [healthConditions]);

  const [conditionDescription, setConditionDescription] = useState('');
  const [conditionChronicity, setConditionChronicity] = useState<'Crónico' | 'Agudo'>('Agudo');
  const [conditionCategory, setConditionCategory] = useState<'Lesión' | 'Enfermedad'>('Lesión');

  const [athletes, setAthletes] = useState<AthleteMember[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('lion_athletes_v13');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('lion_athletes_v13', JSON.stringify(athletes));
    } catch (e) {}
  }, [athletes]);

  // Sincronizar sesión activa en localStorage, ficha de coach y registro de atleta
  useEffect(() => {
    try {
      if (user) {
        const cleanEmail = safeLower(user.email);
        if (!cleanEmail) return;

        localStorage.setItem('lion_active_user_email', cleanEmail);
        localStorage.setItem(`lion_user_${cleanEmail}`, JSON.stringify(user));

        const matchedCoach = coachesList.find(c => safeLower(c.email) === cleanEmail);
        setEditName(user.name);
        setEditNickname(user.nickname);
        setEditAvatar(user.avatar || matchedCoach?.avatar || '🦁');
        setEditCoachQuote(user.coachQuote ?? matchedCoach?.quote ?? '¡A darle con todo en el box!');

        if (user.role === 'coach') {
          setCoachesList(prev => {
            const safePrev = sanitizeCoaches(prev);
            const exists = safePrev.some(c => safeLower(c.email) === cleanEmail);
            if (!exists) {
              return [
                ...safePrev,
                {
                  email: cleanEmail,
                  name: user.name,
                  nickname: user.nickname,
                  avatar: user.avatar || '🦁',
                  quote: user.coachQuote || '¡A darle con todo en el box!',
                  active: true,
                },
              ];
            }
            return safePrev;
          });
        }

        if (user.role === 'atleta') {
          setAthletes(prev => {
            const exists = prev.some(a => safeLower(a.email) === cleanEmail);
            if (exists) return prev;
            const todayStr = formatLocalDateISO(new Date());
            const newAthleteRecord: AthleteMember = {
              id: Date.now(),
              name: user.name,
              nickname: user.nickname,
              email: cleanEmail,
              lastPaymentDate: todayStr,
              membershipDays: 30,
              paymentStatus: 'No inscrito',
              amountDue: 550,
            };
            return [...prev, newAthleteRecord];
          });
        }
      } else {
        localStorage.removeItem('lion_active_user_email');
        setIsEditingOwnCoachCard(false);
      }
    } catch (e) {}
  }, [user]);

  const [newsList, setNewsList] = useState<NewsItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('lion_news_v1');
        return saved ? JSON.parse(saved) : [
          {
            id: 1,
            title: '🎉 ¡Bienvenidos a Lion CrossFit Parques!',
            content: 'Nos da mucho gusto arrancar con esta gran comunidad. Recuerden consultar su WOD diario y apartar sus horarios a tiempo.',
            author: 'Coach Tadeo',
            date: '2026-06-01',
          },
        ];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const [newsTitleInput, setNewsTitleInput] = useState('');
  const [newsContentInput, setNewsContentInput] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('lion_news_v1', JSON.stringify(newsList));
    } catch (e) {}
  }, [newsList]);

  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const getTodaySpanish = (d: Date | null): string => {
    if (!d) return 'Lunes';
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    return days[d.getDay()];
  };

  const currentDay = getTodaySpanish(now);
  const [activeDayDropdown, setActiveDayDropdown] = useState<string | null>(null);

  const [invoices, setInvoices] = useState<InvoiceItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('lion_invoices_v1');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('lion_invoices_v1', JSON.stringify(invoices));
    } catch (e) {}
  }, [invoices]);

  const [classes, setClasses] = useState<ClassSlot[]>(() => {
    const initialClasses: ClassSlot[] = [
      // LUNES
      { id: 1, day: 'Lunes', time: '06:00 AM', hour24: 6, coach: 'Coach Tadeo', registered: [] },
      { id: 2, day: 'Lunes', time: '07:00 AM', hour24: 7, coach: 'Coach Tadeo', registered: [] },
      { id: 3, day: 'Lunes', time: '08:00 AM', hour24: 8, coach: 'Coach Tadeo', registered: [] },
      { id: 4, day: 'Lunes', time: '09:00 AM', hour24: 9, coach: 'Coach Tadeo', registered: [] },
      { id: 5, day: 'Lunes', time: '05:00 PM', hour24: 17, coach: 'Coach Román', registered: [] },
      { id: 6, day: 'Lunes', time: '06:00 PM', hour24: 18, coach: 'Coach Román', registered: [] },
      { id: 7, day: 'Lunes', time: '07:00 PM', hour24: 19, coach: 'Coach Román', registered: [] },
      { id: 8, day: 'Lunes', time: '08:00 PM', hour24: 20, coach: 'Coach Román', registered: [] },

      // MARTES
      { id: 9, day: 'Martes', time: '06:00 AM', hour24: 6, coach: 'Coach Román', registered: [] },
      { id: 10, day: 'Martes', time: '07:00 AM', hour24: 7, coach: 'Coach Román', registered: [] },
      { id: 11, day: 'Martes', time: '08:00 AM', hour24: 8, coach: 'Coach Román', registered: [] },
      { id: 12, day: 'Martes', time: '09:00 AM', hour24: 9, coach: 'Coach Román', registered: [] },
      { id: 13, day: 'Martes', time: '05:00 PM', hour24: 17, coach: 'Coach Tadeo', registered: [] },
      { id: 14, day: 'Martes', time: '06:00 PM', hour24: 18, coach: 'Coach Tadeo', registered: [] },
      { id: 15, day: 'Martes', time: '07:00 PM', hour24: 19, coach: 'Coach Tadeo', registered: [] },
      { id: 16, day: 'Martes', time: '08:00 PM', hour24: 20, coach: 'Coach Tadeo', registered: [] },

      // MIÉRCOLES
      { id: 17, day: 'Miércoles', time: '06:00 AM', hour24: 6, coach: 'Coach Tadeo', registered: [] },
      { id: 18, day: 'Miércoles', time: '07:00 AM', hour24: 7, coach: 'Coach Tadeo', registered: [] },
      { id: 19, day: 'Miércoles', time: '08:00 AM', hour24: 8, coach: 'Coach Tadeo', registered: [] },
      { id: 20, day: 'Miércoles', time: '09:00 AM', hour24: 9, coach: 'Coach Tadeo', registered: [] },
      { id: 21, day: 'Miércoles', time: '05:00 PM', hour24: 17, coach: 'Coach Román', registered: [] },
      { id: 22, day: 'Miércoles', time: '06:00 PM', hour24: 18, coach: 'Coach Román', registered: [] },
      { id: 23, day: 'Miércoles', time: '07:00 PM', hour24: 19, coach: 'Coach Román', registered: [] },
      { id: 24, day: 'Miércoles', time: '08:00 PM', hour24: 20, coach: 'Coach Román', registered: [] },

      // JUEVES
      { id: 25, day: 'Jueves', time: '06:00 AM', hour24: 6, coach: 'Coach Román', registered: [] },
      { id: 26, day: 'Jueves', time: '07:00 AM', hour24: 7, coach: 'Coach Román', registered: [] },
      { id: 27, day: 'Jueves', time: '08:00 AM', hour24: 8, coach: 'Coach Román', registered: [] },
      { id: 28, day: 'Jueves', time: '09:00 AM', hour24: 9, coach: 'Coach Román', registered: [] },
      { id: 29, day: 'Jueves', time: '05:00 PM', hour24: 17, coach: 'Coach Dulce', registered: [] },
      { id: 30, day: 'Jueves', time: '06:00 PM', hour24: 18, coach: 'Coach Dulce', registered: [] },
      { id: 31, day: 'Jueves', time: '07:00 PM', hour24: 19, coach: 'Coach Dulce', registered: [] },
      { id: 32, day: 'Jueves', time: '08:00 PM', hour24: 20, coach: 'Coach Dulce', registered: [] },

      // VIERNES
      { id: 33, day: 'Viernes', time: '06:00 AM', hour24: 6, coach: 'Coach Tadeo', registered: [] },
      { id: 34, day: 'Viernes', time: '07:00 AM', hour24: 7, coach: 'Coach Tadeo', registered: [] },
      { id: 35, day: 'Viernes', time: '08:00 AM', hour24: 8, coach: 'Coach Tadeo', registered: [] },
      { id: 36, day: 'Viernes', time: '09:00 AM', hour24: 9, coach: 'Coach Tadeo', registered: [] },
      { id: 37, day: 'Viernes', time: '05:00 PM', hour24: 17, coach: 'Coach Dulce', registered: [] },
      { id: 38, day: 'Viernes', time: '06:00 PM', hour24: 18, coach: 'Coach Dulce', registered: [] },
      { id: 39, day: 'Viernes', time: '07:00 PM', hour24: 19, coach: 'Coach Dulce', registered: [] },
      { id: 40, day: 'Viernes', time: '08:00 PM', hour24: 20, coach: 'Coach Dulce', registered: [] },

      // SÁBADO
      { id: 41, day: 'Sábado', time: '08:30 AM', hour24: 8.5, coach: 'Coach Sorpresa', registered: [], title: '🔥 Masterclass Simulación Hyrox' },
    ];

    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('lion_classes_v13');
        return saved ? JSON.parse(saved) : initialClasses;
      } catch (e) {
        return initialClasses;
      }
    }
    return initialClasses;
  });

  useEffect(() => {
    try {
      localStorage.setItem('lion_classes_v13', JSON.stringify(classes));
    } catch (e) {}
  }, [classes]);

  const [wodName, setWodName] = useState(() => {
    const defaultWod =
      "🔥 WOD PRINCIPAL - HERO WORKOUT\n\nWARM UP:\n• 3 Rondas:\n  - 200m Run\n  - 10 Air Squats\n  - 5 Push-ups\n\nSTRENGTH / SKILL:\n• Back Squat 5x5 @ 75% 1RM\n\nMETCON (AMRAP 20 MIN):\n• 5 Pull-ups\n• 10 Push-ups\n• 15 Air Squats\n\nCOOLDOWN:\n• 5 min Foam Rolling & Stretching";
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem('lion_wod_v13') || defaultWod;
      } catch (e) {
        return defaultWod;
      }
    }
    return defaultWod;
  });

  useEffect(() => {
    try {
      localStorage.setItem('lion_wod_v13', wodName);
    } catch (e) {}
  }, [wodName]);

  // Pantalla completa para proyectar la pizarra del WOD en TV mediante HDMI
  const wodBoardRef = useRef<HTMLDivElement | null>(null);
  const [isWodFullscreen, setIsWodFullscreen] = useState(false);
  const [isWodEditingFullscreen, setIsWodEditingFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsWodFullscreen(document.fullscreenElement === wodBoardRef.current);
      if (document.fullscreenElement !== wodBoardRef.current) {
        setIsWodEditingFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleWodFullscreen = async () => {
    try {
      if (document.fullscreenElement === wodBoardRef.current) {
        await document.exitFullscreen();
      } else if (wodBoardRef.current?.requestFullscreen) {
        await wodBoardRef.current.requestFullscreen();
        setIsWodEditingFullscreen(false);
      } else {
        alert('Tu navegador no permite activar la pantalla completa. Intenta con otro navegador.');
      }
    } catch (error) {
      alert('No se pudo activar la pantalla completa. Intenta nuevamente.');
    }
  };

  // Estados para Leaderboard dinámico con modalidad y validación estricta
  const [scores, setScores] = useState<ScoreItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('lion_scores_v13');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('lion_scores_v13', JSON.stringify(scores));
    } catch (e) {}
  }, [scores]);

  const [leaderboardAthleteInput, setLeaderboardAthleteInput] = useState('');

  // Score 1
  const [modality1, setModality1] = useState<ModalityType>('For Time');
  const [forTimeStatus1, setForTimeStatus1] = useState<'finished' | 'cap'>('finished');
  const [score1Input, setScore1Input] = useState('');

  // Score 2 (opcional)
  const [hasSecondScore, setHasSecondScore] = useState(false);
  const [modality2, setModality2] = useState<ModalityType>('Peso Máximo');
  const [forTimeStatus2, setForTimeStatus2] = useState<'finished' | 'cap'>('finished');
  const [score2Input, setScore2Input] = useState('');

  const checkUserMembership = (): boolean => {
    if (!user) return false;
    if (user.role === 'coach') return true;
    const athleteRecord = athletes.find(a => safeLower(a.email) === safeLower(user.email));
    if (!athleteRecord) return false;
    return athleteRecord.paymentStatus === 'Al día' || athleteRecord.paymentStatus === 'Gracia';
  };

  const isMemberActive = checkUserMembership();

  const getConditionsByNickname = (nickname: string): HealthConditionItem[] => {
    const cleanNick = safeLower(nickname);
    return healthConditions.filter(item => safeLower(item.userNickname) === cleanNick);
  };

  const handleAddCondition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!conditionDescription.trim()) {
      alert('⚠️ Escribe qué lesión o enfermedad presentas.');
      return;
    }

    const newItem: HealthConditionItem = {
      id: Date.now(),
      userEmail: safeLower(user.email),
      userName: user.name,
      userNickname: user.nickname,
      description: conditionDescription.trim(),
      chronicity: conditionChronicity,
      category: conditionCategory,
      createdAt: formatLocalDateISO(new Date()),
    };

    setHealthConditions(prev => [newItem, ...prev]);
    setConditionDescription('');
  };

  const handleDeleteCondition = (conditionId: number) => {
    setHealthConditions(prev => prev.filter(item => item.id !== conditionId));
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailClean = safeLower(emailInput);
    if (!emailClean) return;

    const safeCoaches = sanitizeCoaches(coachesList);
    const isCoachByEmail =
      COACH_EMAILS.some(coachMail => safeLower(coachMail) === emailClean) ||
      safeCoaches.some(c => safeLower(c.email) === emailClean);
    const assignedRole: 'coach' | 'atleta' = isCoachByEmail ? 'coach' : 'atleta';

    if (authMode === 'register') {
      const cleanName = nameInput.trim();
      const cleanNickname = nicknameInput.trim();
      if (!passwordInput || !cleanName || !cleanNickname) {
        alert('⚠️ Completa tu contraseña, nombre y nickname para registrarte.');
        return;
      }

      const newUser: User = {
        email: emailClean,
        password: passwordInput,
        name: cleanName,
        nickname: cleanNickname,
        role: assignedRole,
        avatar: '🦁',
        coachQuote: assignedRole === 'coach' ? '¡A darle con todo en el box!' : undefined,
      };

      try {
        localStorage.setItem(`lion_user_${emailClean}`, JSON.stringify(newUser));
      } catch (e) {}

      setUser(newUser);
      setActiveTab('inicio');

      if (assignedRole === 'atleta') {
        const todayStr = formatLocalDateISO(new Date());
        setAthletes(prev => {
          const exists = prev.some(a => safeLower(a.email) === emailClean);
          if (exists) return prev;
          return [
            ...prev,
            {
              id: Date.now(),
              name: cleanName,
              nickname: cleanNickname,
              email: emailClean,
              lastPaymentDate: todayStr,
              membershipDays: 30,
              paymentStatus: 'No inscrito',
              amountDue: 550,
            },
          ];
        });
      }
    } else if (authMode === 'login') {
      try {
        const savedUserData = localStorage.getItem(`lion_user_${emailClean}`);
        if (savedUserData) {
          const parsedUser: User = JSON.parse(savedUserData);
          if (parsedUser.password === passwordInput) {
            const normalizedUser: User = {
              ...parsedUser,
              email: emailClean,
              name: parsedUser.name || 'Atleta',
              nickname: parsedUser.nickname || parsedUser.name || 'Atleta',
              role: parsedUser.role || assignedRole,
            };
            setUser(normalizedUser);
            setActiveTab('inicio');
          } else {
            alert('Contraseña incorrecta. Inténtalo de nuevo.');
          }
        } else {
          if (assignedRole === 'coach') {
            const existingCoach = safeCoaches.find(c => safeLower(c.email) === emailClean);
            const coachUser: User = {
              email: emailClean,
              password: passwordInput,
              name: existingCoach?.name || 'Coach Principal',
              nickname: existingCoach?.nickname || 'Coach Tadeo',
              role: 'coach',
              avatar: existingCoach?.avatar || '🦁',
              coachQuote: existingCoach?.quote || 'La constancia vence al talento cuando el talento no entrena.',
            };
            localStorage.setItem(`lion_user_${emailClean}`, JSON.stringify(coachUser));
            setUser(coachUser);
            setActiveTab('inicio');
          } else {
            alert('Usuario no encontrado o no registrado en este equipo. Por favor regístrate primero.');
          }
        }
      } catch (e) {
        alert('Error al acceder al registro. Inténtalo de nuevo.');
      }
    } else if (authMode === 'forgot') {
      try {
        const savedUserData = localStorage.getItem(`lion_user_${emailClean}`);
        if (savedUserData) {
          const parsedUser: User = JSON.parse(savedUserData);
          if (safeLower(parsedUser.nickname) === safeLower(nicknameInput)) {
            parsedUser.password = newPasswordInput;
            localStorage.setItem(`lion_user_${emailClean}`, JSON.stringify(parsedUser));
            alert('¡Contraseña actualizada con éxito! Ahora puedes iniciar sesión.');
            setAuthMode('login');
            setPasswordInput('');
          } else {
            alert('El Nickname no coincide con el registrado.');
          }
        } else {
          alert('No existe una cuenta registrada con este correo.');
        }
      } catch (e) {
        alert('Ocurrió un error al intentar restablecer.');
      }
    }
  };

  const saveOwnProfile = (
    nextName: string,
    nextNicknameRaw: string,
    nextAvatar: string,
    nextQuote: string
  ) => {
    if (!user) return;
    const cleanEmail = safeLower(user.email);
    const prevName = user.name;
    const prevNickname = user.nickname;
    const cleanNextName = nextName.trim();
    const nextNickname = nextNicknameRaw.trim();
    const cleanQuote = nextQuote.trim() || '¡A darle con todo en el box!';

    const updatedUser: User = {
      ...user,
      email: cleanEmail,
      name: cleanNextName,
      nickname: nextNickname,
      avatar: nextAvatar,
      coachQuote: user.role === 'coach' ? cleanQuote : user.coachQuote,
    };

    setUser(updatedUser);

    try {
      localStorage.setItem(`lion_user_${cleanEmail}`, JSON.stringify(updatedUser));

      if (user.role === 'coach') {
        setCoachesList(prev => {
          const safePrev = sanitizeCoaches(prev);
          const exists = safePrev.some(c => safeLower(c.email) === cleanEmail);
          if (exists) {
            return safePrev.map(c =>
              safeLower(c.email) === cleanEmail
                ? {
                    ...c,
                    name: cleanNextName,
                    nickname: nextNickname,
                    avatar: nextAvatar,
                    quote: cleanQuote,
                    active: true,
                  }
                : c
            );
          }
          return [
            ...safePrev,
            {
              email: cleanEmail,
              name: cleanNextName,
              nickname: nextNickname,
              avatar: nextAvatar,
              quote: cleanQuote,
              active: true,
            },
          ];
        });
      } else {
        setAthletes(prev =>
          prev.map(a =>
            safeLower(a.email) === cleanEmail ? { ...a, name: cleanNextName, nickname: nextNickname } : a
          )
        );
      }

      setHealthConditions(prev =>
        prev.map(item =>
          safeLower(item.userEmail) === cleanEmail ? { ...item, userName: cleanNextName, userNickname: nextNickname } : item
        )
      );

      if (prevNickname !== nextNickname || prevName !== cleanNextName) {
        setClasses(prev =>
          prev.map(cls => ({
            ...cls,
            registered: cls.registered.map(nick => (nick === prevNickname ? nextNickname : nick)),
          }))
        );

        const prevLabel = `${prevName} (@${prevNickname})`;
        const nextLabel = `${cleanNextName} (@${nextNickname})`;
        setScores(prev =>
          prev.map(sc => (sc.name === prevLabel ? { ...sc, name: nextLabel } : sc))
        );
      }
    } catch (e) {}
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    saveOwnProfile(editName, editNickname, editAvatar, editCoachQuote);
    setIsEditingOwnCoachCard(false);
    alert('¡Perfil actualizado y guardado con éxito!');
  };

  const handlePublishNews = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitleInput.trim() || !newsContentInput.trim() || !user) return;

    const newPost: NewsItem = {
      id: Date.now(),
      title: newsTitleInput.trim(),
      content: newsContentInput.trim(),
      author: user.nickname,
      date: formatLocalDateISO(new Date()),
    };

    setNewsList(prev => [newPost, ...prev]);
    setNewsTitleInput('');
    setNewsContentInput('');
    alert('¡Noticia publicada con éxito!');
  };

  const registerClass = (classId: number, classDay: string, hour24: number) => {
    if (!user || !now) return;
    if (!isMemberActive) {
      alert('⚠️ Tu membresía se encuentra pendiente o inactiva. No puedes reservar clases hasta regularizar tu pago con el coach.');
      return;
    }

    const daysOrder = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const todayIndex = daysOrder.indexOf(currentDay);
    const targetIndex = daysOrder.indexOf(classDay);

    if (targetIndex > todayIndex || targetIndex === -1) {
      alert('¡No seas tramposo! 🤨 Reserva tu horario el día que te corresponde.');
      return;
    }

    if (targetIndex < todayIndex) {
      alert('Lo lamento, esta clase ya fue impartida ⏳. Reserva una clase que todavía esté disponible.');
      return;
    }

    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    const classStartMinutes = Math.floor(hour24) * 60 + (hour24 % 1 ? 30 : 0);
    const classEndMinutes = classStartMinutes + 60;
    const currentTotalMinutes = currentHour * 60 + currentMinute;
    const cutoffMinutes = classStartMinutes - 15;

    if (currentTotalMinutes >= classEndMinutes) {
      alert('Lo lamento, esta clase ya fue impartida ⏳. Reserva una clase que todavía esté disponible.');
      return;
    }

    if (currentTotalMinutes >= classStartMinutes && currentTotalMinutes < classEndMinutes) {
      alert('Esta clase se está impartiendo en este momento 🏋️‍♂️. Por favor, reserva la clase siguiente.');
      return;
    }

    if (currentTotalMinutes > cutoffMinutes) {
      alert('¡Ups! Las reservaciones cierran 15 minutos antes de iniciar la clase ⏳. Elige el siguiente horario disponible.');
      return;
    }

    setClasses(prev =>
      prev.map(c => {
        if (c.id === classId) {
          if (!c.registered.includes(user.nickname)) {
            return { ...c, registered: [...c.registered, user.nickname] };
          }
        }
        return c;
      })
    );
  };

  const cancelClassReservation = (classId: number) => {
    if (!user) return;
    setClasses(prev =>
      prev.map(c => {
        if (c.id === classId) {
          return { ...c, registered: c.registered.filter(nick => nick !== user.nickname) };
        }
        return c;
      })
    );
  };

  const processPayment = (athleteId: number, method: 'Efectivo' | 'Transferencia') => {
    const targetAth = athletes.find(a => a.id === athleteId);
    if (!targetAth) return;

    const isAdeudo = targetAth.paymentStatus === 'Adeudo' || targetAth.paymentStatus === 'Pendiente';
    const defaultFee = isAdeudo ? 800 : 550;

    const rawDays = customDaysMap[athleteId];
    const parsedDays = rawDays !== undefined && rawDays.trim() !== '' ? parseInt(rawDays, 10) : 30;
    if (isNaN(parsedDays) || parsedDays <= 0) {
      alert('⚠️ Ingresa una cantidad válida de días (mayor a 0).');
      return;
    }

    const rawAmount = customAmountMap[athleteId];
    const parsedAmount = rawAmount !== undefined && rawAmount.trim() !== '' ? parseFloat(rawAmount) : defaultFee;
    if (isNaN(parsedAmount) || parsedAmount < 0) {
      alert('⚠️ Ingresa un monto válido para cobrar.');
      return;
    }

    const todayStr = formatLocalDateISO(new Date());

    setAthletes(prev =>
      prev.map(ath => {
        if (ath.id === athleteId) {
          return {
            ...ath,
            lastPaymentDate: todayStr,
            membershipDays: parsedDays,
            paymentStatus: 'Al día',
            amountDue: parsedAmount,
            paymentMethod: method,
          };
        }
        return ath;
      })
    );

    const folioNumber = `FAC-${String(invoices.length + 1).padStart(4, '0')}`;
    const newInvoice: InvoiceItem = {
      id: Date.now(),
      folio: folioNumber,
      athleteName: targetAth.name,
      athleteNickname: targetAth.nickname,
      daysPaid: parsedDays,
      amountPaid: parsedAmount,
      method,
      date: todayStr,
      registeredBy: user?.nickname || 'Coach',
    };

    setInvoices(prev => [newInvoice, ...prev]);
    alert(`✅ Cobro registrado por $${parsedAmount} MXN (${parsedDays} días) y guardado en Facturas (${newInvoice.folio}).`);
  };

  const removeAthlete = (athleteId: number) => {
    if (confirm('¿Estás seguro de dar de baja a este atleta del sistema?')) {
      setAthletes(prev => prev.filter(ath => ath.id !== athleteId));
    }
  };

  const validateAndFormatScore = (
    modality: ModalityType,
    rawVal: string,
    ftStatus: 'finished' | 'cap',
    label: string
  ): string | null => {
    const val = rawVal.trim();
    if (!val) {
      alert(`⚠️ Ingresa el valor para ${label}.`);
      return null;
    }

    if (modality === 'Peso Máximo') {
      const weightRegex = /^\d+(\.\d+)?$/;
      if (!weightRegex.test(val) || parseFloat(val) <= 0) {
        alert(`❌ En "${modality}" (${label}) solo debes ingresar el peso numérico en libras (ej. 185 o 225.5). No se permiten tiempos ni texto.`);
        return null;
      }
      return `${val} lbs`;
    }

    if (modality === 'AMRAP') {
      const repsRegex = /^\d+$/;
      if (!repsRegex.test(val) || parseInt(val, 10) <= 0) {
        alert(`❌ En "AMRAP" (${label}) debes ingresar únicamente la cantidad total de repeticiones (ej. 142).`);
        return null;
      }
      return `${val} reps`;
    }

    if (modality === 'EMOM') {
      const minsRegex = /^\d+$/;
      if (!minsRegex.test(val) || parseInt(val, 10) <= 0) {
        alert(`❌ En "EMOM" (${label}) debes ingresar únicamente la cantidad de minutos trabajados (ej. 16).`);
        return null;
      }
      return `${val} min`;
    }

    if (modality === 'For Time') {
      if (ftStatus === 'finished') {
        const timeRegex = /^\d{1,2}:[0-5]\d$/;
        if (!timeRegex.test(val)) {
          alert(`❌ En "For Time - Terminado" (${label}) debes escribir el tiempo en formato MM:SS (ej. 07:45). Si no terminó el WOD, selecciona la opción "No terminó (CAP)".`);
          return null;
        }
        return `${val} min`;
      } else {
        const capRepsRegex = /^\d+$/;
        if (!capRepsRegex.test(val) || parseInt(val, 10) <= 0) {
          alert(`❌ En "For Time - CAP" (${label}) ingresa únicamente el número de repeticiones que le faltaron (ej. 14).`);
          return null;
        }
        return `CAP + ${val} reps faltantes`;
      }
    }

    return val;
  };

  const addScore = () => {
    if (!isMemberActive) {
      alert('Acceso restringido. Tu membresía no está activa.');
      return;
    }
    if (!leaderboardAthleteInput) {
      alert('⚠️ Selecciona primero un atleta de la lista.');
      return;
    }

    const formattedScore1 = validateAndFormatScore(modality1, score1Input, forTimeStatus1, 'Score 1');
    if (!formattedScore1) return;

    let formattedScore2: string | undefined = undefined;
    if (hasSecondScore) {
      const validated2 = validateAndFormatScore(modality2, score2Input, forTimeStatus2, 'Score 2');
      if (!validated2) return;
      formattedScore2 = validated2;
    }

    const newScoreItem: ScoreItem = {
      id: Date.now(),
      name: leaderboardAthleteInput,
      modality1,
      score1: formattedScore1,
      modality2: hasSecondScore ? modality2 : undefined,
      score2: formattedScore2,
      honorable: scores.length === 0,
    };

    setScores(prev => [...prev, newScoreItem]);
    setLeaderboardAthleteInput('');
    setScore1Input('');
    setScore2Input('');
    setHasSecondScore(false);
  };

  const calculateMembershipDetails = (lastPaymentDateStr: string, status: string, membershipDays = 30) => {
    if (status === 'No inscrito') {
      return {
        dueDateFormatted: 'N/A',
        daysRemaining: -999,
      };
    }
    const lastDate = parseLocalDate(lastPaymentDateStr);
    const dueDate = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate() + (membershipDays || 30));

    const current = now || new Date();
    const todayStart = new Date(current.getFullYear(), current.getMonth(), current.getDate());
    const diffTime = dueDate.getTime() - todayStart.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    return {
      dueDateFormatted: formatLocalDateISO(dueDate),
      daysRemaining: diffDays,
    };
  };

  const handleLogout = () => {
    setPasswordInput('');
    setNewPasswordInput('');
    setUser(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col justify-center items-center p-6 relative overflow-hidden font-sans">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-orange-500/10 blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none"></div>

        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-2xl relative z-10">
          <div className="text-center mb-6">
            <span className="text-4xl">🦁</span>
            <h1 className="text-xl font-black text-slate-900 mt-2 tracking-wide">LION CROSSFIT PARQUES</h1>
            <p className="text-slate-500 text-sm mt-1">
              {authMode === 'register' && 'Crea tu cuenta de usuario'}
              {authMode === 'login' && 'Ingresa a tu cuenta'}
              {authMode === 'forgot' && 'Restablecer contraseña'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">CORREO ELECTRÓNICO</label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={e => setEmailInput(e.target.value)}
                placeholder="usuario@dominio.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
              />
            </div>

            {authMode !== 'forgot' && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">CONTRASEÑA</label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
                />
              </div>
            )}

            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">NOMBRE COMPLETO</label>
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    placeholder="Ej. Juan Pérez"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">NICKNAME (APODO EN EL BOX)</label>
                  <input
                    type="text"
                    required
                    value={nicknameInput}
                    onChange={e => setNicknameInput(e.target.value)}
                    placeholder="Ej. JuanFit"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
                  />
                </div>
              </>
            )}

            {authMode === 'forgot' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">NICKNAME DE VERIFICACIÓN</label>
                  <input
                    type="text"
                    required
                    value={nicknameInput}
                    onChange={e => setNicknameInput(e.target.value)}
                    placeholder="Tu apodo registrado"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">NUEVA CONTRASEÑA</label>
                  <input
                    type="password"
                    required
                    value={newPasswordInput}
                    onChange={e => setNewPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3.5 rounded-xl text-sm transition shadow-lg shadow-orange-600/20"
            >
              {authMode === 'register' && '🚀 Crear Cuenta y Entrar'}
              {authMode === 'login' && '🔑 Iniciar Sesión'}
              {authMode === 'forgot' && '🔄 Actualizar Contraseña'}
            </button>
          </form>

          <div className="mt-6 text-center border-t border-slate-100 pt-4 flex flex-col gap-2">
            {authMode === 'login' && (
              <>
                <button
                  onClick={() => setAuthMode('forgot')}
                  className="text-xs text-slate-500 hover:text-orange-600 transition"
                >
                  ¿Olvidaste tu contraseña?
                </button>
                <button
                  onClick={() => setAuthMode('register')}
                  className="text-xs font-bold text-orange-600 hover:underline"
                >
                  ¿No tienes cuenta? Regístrate aquí
                </button>
              </>
            )}

            {authMode === 'register' && (
              <button
                onClick={() => setAuthMode('login')}
                className="text-xs font-bold text-orange-600 hover:underline"
              >
                ¿Ya tienes cuenta? Inicia Sesión
              </button>
            )}

            {authMode === 'forgot' && (
              <button
                onClick={() => setAuthMode('login')}
                className="text-xs font-bold text-slate-600 hover:underline"
              >
                ← Volver al Inicio de Sesión
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const daysOfWeek = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const totalInvoicedAmount = invoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
  const myConditions = healthConditions.filter(item => safeLower(item.userEmail) === safeLower(user.email));
  const activeCoaches = sanitizeCoaches(coachesList).filter(c => c.active);
  const fullscreenWodFontSize = getFullscreenWodFontSize(wodName);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans relative">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm sticky top-0 z-40">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-slate-100 rounded-xl text-orange-600 font-bold transition flex items-center gap-2"
          >
            <span>☰</span> Menú
          </button>
          <h1 className="text-lg font-black tracking-wider text-slate-900 flex items-center gap-2">
            🦁 Lion CrossFit Parques
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-3 py-1.5 bg-orange-50 text-orange-700 rounded-full border border-orange-200 flex items-center gap-1.5">
            <span>{user.avatar || '🦁'}</span>
            <strong className="text-slate-900 font-black">{user.nickname}</strong> ({user.role.toUpperCase()})
          </span>
          <button
            onClick={handleLogout}
            className="text-xs font-bold px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition"
          >
            Cerrar Sesión
          </button>
        </div>
      </header>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div>
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-orange-600 font-extrabold text-base tracking-wide">NAVEGACIÓN</h2>
                <button onClick={() => setSidebarOpen(false)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
              </div>
              <nav className="space-y-2">
                <button
                  onClick={() => { setActiveTab('inicio'); setSidebarOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                    activeTab === 'inicio' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  🏠 Inicio
                </button>
                <button
                  onClick={() => { setActiveTab('wod'); setSidebarOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                    activeTab === 'wod' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  📋 WOD del Día
                </button>
                <button
                  onClick={() => { setActiveTab('noticias'); setSidebarOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                    activeTab === 'noticias' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  📢 Noticias y Avisos
                </button>
                <button
                  onClick={() => { setActiveTab('reservaciones'); setSidebarOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                    activeTab === 'reservaciones' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  📅 Reservaciones de Clase
                </button>
                <button
                  onClick={() => { setActiveTab('coaches'); setSidebarOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                    activeTab === 'coaches' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  🏋️‍♂️ Coaches
                </button>
                <button
                  onClick={() => { setActiveTab('lesiones'); setSidebarOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                    activeTab === 'lesiones' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  🩺 Mis Lesiones
                </button>

                {user.role === 'coach' && (
                  <button
                    onClick={() => { setActiveTab('pagos'); setSidebarOpen(false); }}
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                      activeTab === 'pagos' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    💳 Control de Pagos y Caja
                  </button>
                )}

                {user.role === 'coach' && (
                  <button
                    onClick={() => { setActiveTab('facturas'); setSidebarOpen(false); }}
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                      activeTab === 'facturas' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    🧾 Facturas
                  </button>
                )}

                {user.role === 'coach' && (
                  <button
                    onClick={() => { setActiveTab('atletas_lista'); setSidebarOpen(false); }}
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                      activeTab === 'atletas_lista' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    🛡️ Atletas Dados de Alta
                  </button>
                )}

                <button
                  onClick={() => { setActiveTab('leaderboard'); setSidebarOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                    activeTab === 'leaderboard' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  🔥 Leaderboard
                </button>

                <button
                  onClick={() => { setActiveTab('perfil'); setSidebarOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition ${
                    activeTab === 'perfil' ? 'bg-orange-50 text-orange-600 border border-orange-200 font-bold' : 'hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  ⚙️ Mi Perfil de Usuario
                </button>
              </nav>
            </div>
            <div className="text-xs text-slate-400 text-center border-t border-slate-100 pt-4 mt-6">
              Lion CrossFit Manager v4.6
            </div>
          </div>
          <div className="flex-1 bg-slate-900/20 backdrop-blur-xs" onClick={() => setSidebarOpen(false)}></div>
        </div>
      )}

      <main className="flex-1 p-6 max-w-5xl mx-auto w-full">
        {!isMemberActive && user.role === 'atleta' && (
          <div className="bg-red-50 border border-red-200 rounded-3xl p-6 mb-6 text-red-800 flex items-center justify-between shadow-sm">
            <div>
              <h3 className="font-black text-base flex items-center gap-2">⚠️ Membresía Pendiente de Pago</h3>
              <p className="text-xs mt-1 text-red-600">Tu cuenta no tiene una membresía activa registrada. Acude con el Coach para realizar tu pago de inscripción y desbloquear todas las funciones.</p>
            </div>
          </div>
        )}

        {activeTab === 'inicio' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-slate-100 border border-orange-200 rounded-3xl p-8 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                <span className="bg-orange-600 text-white text-xs px-3.5 py-1 rounded-full font-extrabold tracking-wide uppercase">
                  Pizarra de Entrenamiento
                </span>
                <h2 className="text-3xl font-black text-slate-900 mt-3 tracking-tight">WOD DEL DÍA</h2>
                <p className="text-slate-600 text-sm mt-1 max-w-lg">
                  Consulta la rutina completa programada para hoy. Diseño multilínea y estructurado.
                </p>
              </div>
              <button
                onClick={() => {
                  if (!isMemberActive && user.role === 'atleta') {
                    alert('⚠️ Tu membresía está pendiente. Paga con tu coach para desbloquear el WOD.');
                    return;
                  }
                  setActiveTab('wod');
                }}
                className="bg-orange-600 hover:bg-orange-500 text-white font-extrabold px-6 py-3.5 rounded-2xl text-sm transition shadow-lg shadow-orange-600/20 flex items-center gap-2"
              >
                <span>📋 Abrir Pizarra de WOD</span> →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <h3 className="font-bold text-lg mb-2 text-orange-600">⚡ Horarios de Clases</h3>
                <p className="text-slate-500 text-sm mb-4">Aparta tu lugar en los slots diarios seleccionando tu día correspondiente.</p>
                <button onClick={() => setActiveTab('reservaciones')} className="bg-orange-600 text-white font-bold px-4 py-2.5 rounded-xl text-sm hover:bg-orange-500 transition shadow-sm">
                  Ir a Reservar Clase →
                </button>
              </div>
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <h3 className="font-bold text-lg mb-2 text-orange-600">🏋️‍♂️ Coaches del Box</h3>
                <p className="text-slate-500 text-sm mb-4">Conoce a los coaches activos del equipo y sus frases de entrenamiento.</p>
                <button onClick={() => setActiveTab('coaches')} className="bg-slate-100 border border-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-sm hover:bg-slate-200 transition">
                  Ver Coaches →
                </button>
              </div>
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                <h3 className="font-bold text-lg mb-2 text-orange-600">🏆 Viernes de Competencia</h3>
                <p className="text-slate-500 text-sm mb-4">Consulta el tablero oficial de marcas y resultados.</p>
                <button onClick={() => setActiveTab('leaderboard')} className="bg-slate-100 border border-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-sm hover:bg-slate-200 transition">
                  Ver Leaderboard →
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'coaches' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900">🏋️‍♂️ Coaches Activos en Lion CrossFit</h2>
                <p className="text-slate-500 text-sm mt-0.5">
                  Conoce a los coaches activos del box. Cada coach administra únicamente su propio perfil y su frase.
                </p>
              </div>
              {user.role === 'coach' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditName(user.name);
                    setEditNickname(user.nickname);
                    setEditAvatar(user.avatar || '🦁');
                    setEditCoachQuote(
                      user.coachQuote ||
                        activeCoaches.find(c => safeLower(c.email) === safeLower(user.email))?.quote ||
                        '¡A darle con todo en el box!'
                    );
                    setIsEditingOwnCoachCard(!isEditingOwnCoachCard);
                  }}
                  className="bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
                >
                  {isEditingOwnCoachCard ? '✕ Cerrar mi edición' : '✏️ Editar mi perfil de Coach'}
                </button>
              )}
            </div>

            {user.role === 'coach' && isEditingOwnCoachCard && (
              <div className="bg-white border border-orange-300 rounded-3xl p-6 shadow-sm space-y-4">
                <h3 className="font-bold text-sm text-orange-600">
                  🛡️ Mi Perfil de Coach ({user.email}) — Solo editable por ti
                </h3>
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    saveOwnProfile(editName, editNickname, editAvatar, editCoachQuote);
                    setIsEditingOwnCoachCard(false);
                    alert('¡Tu perfil de coach y tu frase se guardaron!');
                  }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">MI NOMBRE</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">MI APODO / NOMBRE DE COACH</label>
                      <input
                        type="text"
                        required
                        value={editNickname}
                        onChange={e => setEditNickname(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">MI FRASE</label>
                    <input
                      type="text"
                      required
                      value={editCoachQuote}
                      onChange={e => setEditCoachQuote(e.target.value)}
                      placeholder="Escribe tu frase motivacional o de entrenamiento..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">MI EMOJI / AVATAR</label>
                    <div className="flex gap-2">
                      {['🦁', '🏋️‍♂️', '🔥', '⚡', '🦍', '🏆', '💀'].map(emo => (
                        <button
                          type="button"
                          key={emo}
                          onClick={() => setEditAvatar(emo)}
                          className={`w-9 h-9 rounded-xl border text-lg flex items-center justify-center transition ${
                            editAvatar === emo
                              ? 'bg-orange-100 border-orange-500'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {emo}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="bg-orange-600 hover:bg-orange-500 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition shadow-sm"
                  >
                    💾 Guardar mi perfil de Coach
                  </button>
                </form>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {activeCoaches.map(coach => {
                const isOwnCoachProfile =
                  user.role === 'coach' && safeLower(coach.email) === safeLower(user.email);

                return (
                  <div
                    key={coach.email}
                    className={`bg-white border rounded-3xl p-6 shadow-sm flex flex-col justify-between gap-4 ${
                      isOwnCoachProfile ? 'border-orange-300 ring-2 ring-orange-500/10' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-2xl">
                          {coach.avatar}
                        </div>
                        <span className="text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          ● Activo
                        </span>
                      </div>

                      <h3 className="text-lg font-black text-slate-900">{coach.nickname}</h3>
                      <p className="text-xs text-slate-500 font-medium">{coach.name}</p>

                      <blockquote className="mt-4 bg-slate-50 border-l-4 border-orange-500 rounded-r-xl p-3 text-xs italic text-slate-700">
                        “{coach.quote}”
                      </blockquote>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        {isOwnCoachProfile ? 'Tu perfil de coach' : 'Coach del box'}
                      </span>
                      {isOwnCoachProfile && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditName(user.name);
                            setEditNickname(user.nickname);
                            setEditAvatar(user.avatar || coach.avatar);
                            setEditCoachQuote(user.coachQuote ?? coach.quote);
                            setIsEditingOwnCoachCard(true);
                          }}
                          className="text-xs font-bold text-orange-600 hover:underline"
                        >
                          Editar mío →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'lesiones' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-black text-slate-900">🩺 Mis Lesiones y Condiciones</h2>
              <p className="text-slate-500 text-sm mt-0.5">
                Registra cuántas lesiones o enfermedades tengas y clasifícalas. Tu información solo es visible para ti y para tus coaches.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
              <h3 className="font-bold text-sm text-orange-600 mb-4">➕ Agregar Lesión o Enfermedad</h3>
              <form onSubmit={handleAddCondition} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">TIPO DE REGISTRO</label>
                    <select
                      value={conditionCategory}
                      onChange={e => setConditionCategory(e.target.value as 'Lesión' | 'Enfermedad')}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                    >
                      <option value="Lesión">Lesión</option>
                      <option value="Enfermedad">Enfermedad</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">CLASIFICACIÓN</label>
                    <select
                      value={conditionChronicity}
                      onChange={e => setConditionChronicity(e.target.value as 'Crónico' | 'Agudo')}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                    >
                      <option value="Agudo">Agudo</option>
                      <option value="Crónico">Crónico</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">DESCRIPCIÓN</label>
                  <input
                    type="text"
                    required
                    value={conditionDescription}
                    onChange={e => setConditionDescription(e.target.value)}
                    placeholder="Ej. Molestia en hombro derecho, asma inducida por ejercicio, tendinitis rotuliana..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <button
                  type="submit"
                  className="bg-orange-600 hover:bg-orange-500 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition shadow-sm"
                >
                  💾 Guardar en Mis Lesiones
                </button>
              </form>
            </div>

            <div className="space-y-3">
              <h3 className="font-bold text-base text-slate-800">Mis registros guardados ({myConditions.length})</h3>
              {myConditions.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400 text-sm">
                  No tienes lesiones ni enfermedades registradas actualmente.
                </div>
              ) : (
                myConditions.map(item => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-0.5 rounded-full">
                          {item.category}
                        </span>
                        <span
                          className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${
                            item.chronicity === 'Crónico'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {item.chronicity}
                        </span>
                        <span className="text-xs text-slate-400">• {item.createdAt}</span>
                      </div>
                      <p className="text-slate-900 font-bold text-sm mt-2">{item.description}</p>
                    </div>

                    <button
                      onClick={() => handleDeleteCondition(item.id)}
                      className="text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-2 rounded-xl transition"
                    >
                      ✕ Eliminar
                    </button>
                  </div>
                ))
              )}
            </div>

            {user.role === 'coach' && (
              <div className="space-y-4 pt-6 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">🛡️ Registro General de Atletas (Solo Coaches)</h3>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Consulta todas las lesiones y enfermedades reportadas por los atletas.
                    </p>
                  </div>
                  <input
                    type="text"
                    value={coachConditionsSearch}
                    onChange={e => setCoachConditionsSearch(e.target.value)}
                    placeholder="🔍 Filtrar por atleta o lesión..."
                    className="w-full sm:w-72 bg-white border border-slate-200 rounded-2xl px-4 py-2 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                  />
                </div>

                {healthConditions.filter(item => safeLower(item.userEmail) !== safeLower(user.email)).filter(
                  item =>
                    safeLower(item.userName).includes(safeLower(coachConditionsSearch)) ||
                    safeLower(item.userNickname).includes(safeLower(coachConditionsSearch)) ||
                    safeLower(item.description).includes(safeLower(coachConditionsSearch)) ||
                    safeLower(item.category).includes(safeLower(coachConditionsSearch)) ||
                    safeLower(item.chronicity).includes(safeLower(coachConditionsSearch))
                ).length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400 text-sm">
                    No hay registros de otros atletas que coincidan con el filtro.
                  </div>
                ) : (
                  healthConditions
                    .filter(item => safeLower(item.userEmail) !== safeLower(user.email))
                    .filter(
                      item =>
                        safeLower(item.userName).includes(safeLower(coachConditionsSearch)) ||
                        safeLower(item.userNickname).includes(safeLower(coachConditionsSearch)) ||
                        safeLower(item.description).includes(safeLower(coachConditionsSearch)) ||
                        safeLower(item.category).includes(safeLower(coachConditionsSearch)) ||
                        safeLower(item.chronicity).includes(safeLower(coachConditionsSearch))
                    )
                    .map(item => (
                      <div
                        key={item.id}
                        className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-black text-slate-900 text-sm">{item.userName}</span>
                            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                              @{item.userNickname}
                            </span>
                            <span className="text-xs font-black bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-0.5 rounded-full">
                              {item.category}
                            </span>
                            <span
                              className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${
                                item.chronicity === 'Crónico'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {item.chronicity}
                            </span>
                          </div>
                          <p className="text-slate-700 text-sm font-semibold mt-2">{item.description}</p>
                        </div>
                        <span className="text-xs text-slate-400">{item.createdAt}</span>
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'noticias' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black text-slate-900">📢 Noticias y Avisos del Box</h2>
                <p className="text-slate-500 text-sm mt-0.5">Comunicados oficiales, eventos y seminarios</p>
              </div>
            </div>

            {user.role === 'coach' && (
              <div className="bg-white border border-orange-200 rounded-3xl p-6 shadow-sm space-y-4">
                <h3 className="font-bold text-sm text-orange-600">🛡️ Panel de Coach: Publicar Noticia</h3>
                <form onSubmit={handlePublishNews} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={newsTitleInput}
                    onChange={e => setNewsTitleInput(e.target.value)}
                    placeholder="Título del aviso (ej. Seminario de Halterofilia)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                  />
                  <textarea
                    rows={4}
                    required
                    value={newsContentInput}
                    onChange={e => setNewsContentInput(e.target.value)}
                    placeholder="Escribe los detalles de la noticia..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                  />
                  <button
                    type="submit"
                    className="bg-orange-600 hover:bg-orange-500 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition shadow-sm"
                  >
                    🚀 Publicar Noticia
                  </button>
                </form>
              </div>
            )}

            <div className="space-y-4">
              {newsList.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400">
                  No hay noticias publicadas por el momento.
                </div>
              ) : (
                newsList.map(item => (
                  <div key={item.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-black text-slate-900">{item.title}</h3>
                      <span className="text-xs bg-orange-50 text-orange-700 px-3 py-1 rounded-full border border-orange-200 font-bold">
                        {item.date}
                      </span>
                    </div>
                    <p className="text-slate-700 text-sm whitespace-pre-wrap leading-relaxed">{item.content}</p>
                    <div className="text-xs text-slate-400 pt-2 border-t border-slate-100 flex justify-between">
                      <span>Publicado por: <strong className="text-slate-600">{item.author}</strong></span>
                      <span>Lion CrossFit Parques</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'wod' && (
          <div className={isWodFullscreen ? 'fixed inset-0 z-[9999] h-screen w-screen overflow-hidden bg-slate-950 p-4 md:p-8' : 'space-y-6'}>
            {!isMemberActive && user.role === 'atleta' ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm">
                <span className="text-4xl">🔒</span>
                <h3 className="text-xl font-bold text-slate-800 mt-3">Contenido Restringido</h3>
                <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">Necesitas estar al día con tu membresía para consultar el WOD del día.</p>
              </div>
            ) : (
              <>
                {!isWodFullscreen && (
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                    <div>
                      <h2 className="text-2xl font-black text-slate-900">📋 Pizarra Digital del WOD</h2>
                      <p className="text-slate-500 text-sm mt-0.5">Programación oficial de entrenamiento de Lion CrossFit Parques</p>
                    </div>
                    <button
                      type="button"
                      onClick={toggleWodFullscreen}
                      className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-700 text-white font-bold px-5 py-3 rounded-xl transition shadow-sm"
                    >
                      ⛶ Proyectar en pantalla completa
                    </button>
                  </div>
                )}

                <div
                  ref={wodBoardRef}
                  className={isWodFullscreen
                    ? 'h-full w-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white flex flex-col justify-between rounded-2xl border border-amber-500/25 p-5 md:p-8 shadow-2xl overflow-hidden'
                    : 'bg-amber-50/40 border border-amber-200/80 rounded-3xl p-8 shadow-xl relative overflow-hidden backdrop-blur-sm'}
                >
                  <div className={isWodFullscreen
                    ? 'flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4 shrink-0'
                    : 'flex items-center justify-between pb-4 border-b border-amber-200/60 mb-6'}>
                    <div className="flex items-center gap-3">
                      <span className={isWodFullscreen ? 'text-3xl md:text-4xl' : 'text-2xl'}>🦁</span>
                      <div>
                        <div className={isWodFullscreen ? 'text-lg md:text-2xl font-black text-amber-400 uppercase tracking-wider' : 'text-sm font-black text-amber-900 uppercase tracking-wider'}>
                          Lion CrossFit Parques
                        </div>
                        {isWodFullscreen && (
                          <div className="text-xs md:text-sm text-slate-300 font-semibold tracking-wide uppercase">
                            Pizarra Oficial de Entrenamiento • WOD del Día
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={isWodFullscreen
                        ? 'text-xs md:text-base font-extrabold text-amber-300 bg-slate-800/90 px-4 py-1.5 rounded-full border border-amber-500/30 uppercase tracking-wider'
                        : 'text-xs font-bold text-amber-800/60 bg-amber-100 px-3 py-1 rounded-full border border-amber-200'}>
                        {currentDay}
                      </span>
                      {isWodFullscreen && user.role === 'coach' && (
                        <button
                          type="button"
                          onClick={() => setIsWodEditingFullscreen(value => !value)}
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-4 py-1.5 rounded-xl text-xs md:text-sm transition"
                        >
                          {isWodEditingFullscreen ? '👁️ Ver proyección' : '✏️ Editar WOD'}
                        </button>
                      )}
                      {isWodFullscreen && (
                        <button
                          type="button"
                          onClick={toggleWodFullscreen}
                          className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-1.5 rounded-xl text-xs md:text-sm border border-slate-600 transition"
                        >
                          ✕ Salir
                        </button>
                      )}
                    </div>
                  </div>

                  {user.role === 'coach' && (!isWodFullscreen || isWodEditingFullscreen) ? (
                    <div className={isWodFullscreen ? 'flex-1 flex flex-col gap-3 pt-4 min-h-0' : 'space-y-4'}>
                      <label className={isWodFullscreen
                        ? 'block text-xs md:text-sm font-black text-amber-300 tracking-wide uppercase shrink-0'
                        : 'block text-xs font-black text-amber-900 tracking-wide uppercase'}>
                        ✏️ Edición de Coach (Soporta múltiples párrafos y listas)
                      </label>
                      <textarea
                        rows={isWodFullscreen ? 14 : 14}
                        value={wodName}
                        onChange={e => setWodName(e.target.value)}
                        className={isWodFullscreen
                          ? 'flex-1 w-full bg-slate-900 border border-slate-700 rounded-2xl p-5 text-white font-mono text-base md:text-xl leading-relaxed focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 shadow-inner resize-none overflow-y-auto'
                          : 'w-full bg-white/90 border border-amber-300/70 rounded-2xl p-5 text-slate-800 font-mono text-sm leading-relaxed focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 shadow-inner'}
                        placeholder="Escribe el WOD aquí..."
                      />
                      <p className={isWodFullscreen ? 'text-xs text-slate-400 shrink-0' : 'text-xs text-amber-800/70 italic'}>
                        Los cambios se guardan automáticamente y el tamaño de proyección se ajusta según la longitud del texto.
                      </p>
                    </div>
                  ) : (
                    <div className={isWodFullscreen ? 'flex-1 w-full min-h-0 flex items-center justify-center py-2 overflow-hidden' : 'prose max-w-none'}>
                      <div
                        className={isWodFullscreen
                          ? 'w-full h-full flex flex-col justify-center bg-slate-900/65 border border-slate-800/90 rounded-2xl px-6 py-4 md:px-10 md:py-6 overflow-hidden'
                          : ''}
                      >
                        <pre
                          style={isWodFullscreen ? { fontSize: fullscreenWodFontSize, lineHeight: 1.32 } : undefined}
                          className={isWodFullscreen
                            ? 'w-full whitespace-pre-wrap break-words font-sans text-slate-50 tracking-normal font-semibold bg-transparent border-none p-0 text-left'
                            : 'whitespace-pre-wrap font-sans text-slate-800 text-base leading-relaxed tracking-wide font-medium bg-transparent border-none p-0'}
                        >
                          {wodName}
                        </pre>
                      </div>
                    </div>
                  )}

                  {isWodFullscreen && (
                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] md:text-xs text-slate-400 shrink-0">
                      <span>🔥 Da tu mejor esfuerzo en cada ronda • Lion CrossFit Parques</span>
                      <span>Esc o botón Salir para cerrar proyección</span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'reservaciones' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black text-slate-900">📅 Horarios y Reservaciones</h2>
                <p className="text-slate-500 text-sm mt-0.5">
                  Día actual: <strong className="text-orange-600 font-bold">{currentDay}</strong> (
                  {now ? now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'})
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {daysOfWeek.map(day => {
                const isOpen = activeDayDropdown === day;
                const dayClasses = classes.filter(c => c.day === day);
                const isToday = currentDay === day;

                return (
                  <div
                    key={day}
                    className={`bg-white border rounded-3xl overflow-hidden shadow-sm ${
                      isToday ? 'border-orange-300 ring-2 ring-orange-500/10' : 'border-slate-200'
                    }`}
                  >
                    <button
                      onClick={() => setActiveDayDropdown(isOpen ? null : day)}
                      className="w-full px-6 py-4 flex justify-between items-center bg-white hover:bg-slate-50 transition text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">🦁</span>
                        <span className="font-black text-slate-900 text-lg">{day}</span>
                        {isToday && (
                          <span className="bg-orange-100 text-orange-700 text-xs px-2.5 py-0.5 rounded-full font-bold">
                            HOY
                          </span>
                        )}
                      </div>
                      <span className="text-orange-600 font-bold text-sm">{isOpen ? '▲ Ocultar Horarios' : '▼ Ver Horarios'}</span>
                    </button>

                    {isOpen && (
                      <div className="p-6 bg-slate-50 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {dayClasses.map(cls => {
                          const isAlreadyReserved = cls.registered.includes(user.nickname);

                          return (
                            <div key={cls.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-sm">
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  {cls.title && (
                                    <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider block mb-1 w-fit">
                                      {cls.title}
                                    </span>
                                  )}
                                  <h4 className="text-orange-600 font-black text-base tracking-wide">{cls.time}</h4>
                                  <p className="text-slate-500 text-xs mt-0.5">
                                    Coach: <strong className="text-slate-700">{cls.coach}</strong>
                                  </p>
                                  <p className="text-xs text-slate-400 mt-1">Atletas anotados: {cls.registered.length}</p>
                                </div>

                                {isAlreadyReserved ? (
                                  <button
                                    onClick={() => cancelClassReservation(cls.id)}
                                    className="px-3 py-2 rounded-xl text-xs font-bold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition shadow-sm"
                                    title="Cancelar tu reservación"
                                  >
                                    ✕ Cancelar
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => registerClass(cls.id, cls.day, cls.hour24)}
                                    className="px-4 py-2 rounded-xl text-xs font-bold bg-orange-600 text-white hover:bg-orange-500 transition shadow-sm"
                                  >
                                    Reservar
                                  </button>
                                )}
                              </div>

                              <div className="pt-2.5 border-t border-slate-100">
                                <span className="block text-[11px] font-bold text-slate-500 mb-1.5">
                                  Quiénes reservaron:
                                </span>
                                {cls.registered.length === 0 ? (
                                  <p className="text-xs text-slate-400 italic">Aún no hay reservaciones en este horario.</p>
                                ) : (
                                  <div className="space-y-1.5">
                                    {cls.registered.map(nick => {
                                      const athleteConditions =
                                        user.role === 'coach' ? getConditionsByNickname(nick) : [];

                                      return (
                                        <div
                                          key={nick}
                                          className="bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2"
                                        >
                                          <span className="text-xs font-bold text-slate-800">@{nick}</span>

                                          {user.role === 'coach' && (
                                            <div className="mt-1">
                                              {athleteConditions.length === 0 ? (
                                                <span className="text-[11px] text-emerald-700 font-medium">
                                                  ✓ Sin lesiones o enfermedades registradas
                                                </span>
                                              ) : (
                                                <div className="space-y-1">
                                                  {athleteConditions.map(cond => (
                                                    <div
                                                      key={cond.id}
                                                      className="text-[11px] bg-amber-50 border border-amber-200 text-amber-950 rounded-lg px-2 py-1"
                                                    >
                                                      <strong>🩺 {cond.category} ({cond.chronicity}):</strong>{' '}
                                                      {cond.description}
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'pagos' && user.role === 'coach' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900">💳 Control de Membresías y Caja</h2>
                <p className="text-slate-500 text-sm mt-0.5">
                  Configura los días a inscribir y el monto a cobrar por atleta (promociones, parcialidades o meses completos).
                </p>
              </div>
              <button
                onClick={() => setActiveTab('facturas')}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
              >
                🧾 Ver Historial de Facturas ({invoices.length})
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
              <p className="text-slate-500 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                💡 <strong>Tarifas base sugeridas:</strong> Inscripción / Renovación a tiempo: <strong>$550 MXN</strong> | Con Adeudo / Vencido: <strong>$800 MXN</strong>. Puedes editar los días y el monto libremente antes de cobrar.
              </p>

              <div className="space-y-4">
                {athletes.length === 0 ? (
                  <p className="text-slate-400 text-sm italic py-4 text-center">No hay atletas registrados todavía en la sucursal.</p>
                ) : (
                  athletes.map(ath => {
                    const isAdeudo = ath.paymentStatus === 'Adeudo' || ath.paymentStatus === 'Pendiente';
                    const defaultFee = isAdeudo ? 800 : 550;
                    const inputDaysValue = customDaysMap[ath.id] !== undefined ? customDaysMap[ath.id] : '30';
                    const inputAmountValue = customAmountMap[ath.id] !== undefined ? customAmountMap[ath.id] : String(defaultFee);

                    return (
                      <div key={ath.id} className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                          <div>
                            <span className="font-bold text-slate-900 text-base">{ath.name}</span>{' '}
                            <span className="text-xs text-slate-400">(@{ath.nickname})</span>
                            <p className="text-xs text-slate-600 mt-1">
                              Estado:{' '}
                              <strong className={ath.paymentStatus === 'Al día' ? 'text-emerald-600' : 'text-orange-600'}>
                                {ath.paymentStatus}
                              </strong>{' '}
                              | Último pago: {ath.lastPaymentDate} ({ath.membershipDays || 30} días)
                            </p>
                          </div>
                          {ath.paymentMethod && (
                            <span className="text-[11px] bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-slate-500 font-semibold">
                              Último método: {ath.paymentMethod}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end pt-2 border-t border-slate-200/70">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                              Días para inscribir
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={inputDaysValue}
                              onChange={e => setCustomDaysMap({ ...customDaysMap, [ath.id]: e.target.value })}
                              placeholder="Ej. 30"
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 focus:outline-none focus:border-orange-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                              Monto cobrado ($ MXN)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={inputAmountValue}
                              onChange={e => setCustomAmountMap({ ...customAmountMap, [ath.id]: e.target.value })}
                              placeholder="Ej. 550"
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 focus:outline-none focus:border-orange-500"
                            />
                          </div>

                          <button
                            onClick={() => processPayment(ath.id, 'Efectivo')}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-2.5 rounded-xl transition shadow-sm"
                          >
                            💵 Cobrar Efectivo (${inputAmountValue || 0})
                          </button>

                          <button
                            onClick={() => processPayment(ath.id, 'Transferencia')}
                            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-2.5 rounded-xl transition shadow-sm"
                          >
                            📱 Transferencia (${inputAmountValue || 0})
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'facturas' && user.role === 'coach' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900">🧾 Registro de Facturas y Pagos</h2>
                <p className="text-slate-500 text-sm mt-0.5">
                  Historial transparente de inscripciones, días cubiertos y montos cobrados
                </p>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 px-5 py-3 rounded-2xl text-right">
                <span className="block text-[11px] font-bold text-emerald-700 uppercase">Total Facturado Acumulado</span>
                <span className="text-xl font-black text-emerald-800">
                  ${totalInvoicedAmount.toLocaleString('es-MX')} MXN
                </span>
              </div>
            </div>

            <div className="w-full md:w-80">
              <input
                type="text"
                value={invoiceSearchQuery}
                onChange={e => setInvoiceSearchQuery(e.target.value)}
                placeholder="🔍 Buscar factura por atleta o folio..."
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500 shadow-sm"
              />
            </div>

            <div className="space-y-3">
              {invoices.filter(
                inv =>
                  safeLower(inv.athleteName).includes(safeLower(invoiceSearchQuery)) ||
                  safeLower(inv.athleteNickname).includes(safeLower(invoiceSearchQuery)) ||
                  safeLower(inv.folio).includes(safeLower(invoiceSearchQuery))
              ).length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-slate-400">
                  No hay facturas registradas todavía. Realiza un cobro en Control de Pagos para generar una factura automáticamente.
                </div>
              ) : (
                invoices
                  .filter(
                    inv =>
                      safeLower(inv.athleteName).includes(safeLower(invoiceSearchQuery)) ||
                      safeLower(inv.athleteNickname).includes(safeLower(invoiceSearchQuery)) ||
                      safeLower(inv.folio).includes(safeLower(invoiceSearchQuery))
                  )
                  .map(inv => (
                    <div
                      key={inv.id}
                      className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-black bg-orange-100 text-orange-700 px-2.5 py-0.5 rounded-lg border border-orange-200">
                            {inv.folio}
                          </span>
                          <h3 className="font-black text-slate-900 text-base">{inv.athleteName}</h3>
                          <span className="text-xs text-slate-400">(@{inv.athleteNickname})</span>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-600">
                          <span>
                            📅 Fecha: <strong>{inv.date}</strong>
                          </span>
                          <span>
                            ⏳ Tiempo pagado: <strong>{inv.daysPaid} días</strong>
                          </span>
                          <span>
                            💳 Método: <strong>{inv.method}</strong>
                          </span>
                          <span>
                            🛡️ Registró: <strong>{inv.registeredBy}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end md:self-center">
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-3 py-1 rounded-full">
                          ✓ Pagado
                        </span>
                        <span className="text-lg font-black text-slate-900">
                          ${inv.amountPaid.toLocaleString('es-MX')} MXN
                        </span>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'atletas_lista' && user.role === 'coach' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900">🛡️ Listado de Atletas Dados de Alta</h2>
                <p className="text-slate-500 text-sm mt-0.5">
                  Monitoreo de estatus, fechas de vencimiento y semáforo de pagos
                </p>
              </div>

              <div className="w-full md:w-72">
                <input
                  type="text"
                  value={athleteSearchQuery}
                  onChange={e => setAthleteSearchQuery(e.target.value)}
                  placeholder="🔍 Buscar por nombre o apodo..."
                  className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500 shadow-sm"
                />
              </div>
            </div>

            <div className="space-y-4">
              {athletes.filter(
                ath =>
                  safeLower(ath.name).includes(safeLower(athleteSearchQuery)) ||
                  safeLower(ath.nickname).includes(safeLower(athleteSearchQuery))
              ).length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400">
                  No se encontraron atletas con ese criterio de búsqueda.
                </div>
              ) : (
                athletes
                  .filter(
                    ath =>
                      safeLower(ath.name).includes(safeLower(athleteSearchQuery)) ||
                      safeLower(ath.nickname).includes(safeLower(athleteSearchQuery))
                  )
                  .map(ath => {
                    const { dueDateFormatted, daysRemaining } = calculateMembershipDetails(
                      ath.lastPaymentDate,
                      ath.paymentStatus,
                      ath.membershipDays
                    );
                    const isAdeudo = ath.paymentStatus === 'Adeudo' || ath.paymentStatus === 'Pendiente';

                    let badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                    let statusText = 'Al día';

                    if (ath.paymentStatus === 'No inscrito') {
                      badgeColor = 'bg-slate-100 text-slate-600 border-slate-300';
                      statusText = 'NO INSCRITO';
                    } else if (isAdeudo || daysRemaining < 0) {
                      badgeColor = 'bg-purple-100 text-purple-800 border-purple-300';
                      statusText = 'ADEUDO / VENCIDO';
                    } else if (daysRemaining <= 7 && daysRemaining >= 0) {
                      badgeColor = 'bg-red-100 text-red-800 border-red-300';
                      statusText = `Vence en ${daysRemaining} días`;
                    } else if (daysRemaining <= 15 && daysRemaining > 7) {
                      badgeColor = 'bg-amber-100 text-amber-800 border-amber-300';
                      statusText = `Vence en ${daysRemaining} días`;
                    } else {
                      statusText = `Al día (${daysRemaining} días restantes)`;
                    }

                    return (
                      <div
                        key={ath.id}
                        className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-3">
                            <h3 className="text-lg font-black text-slate-900">{ath.name}</h3>
                            <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-bold">
                              @{ath.nickname}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">📧 {ath.email}</p>
                          <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-600">
                            <span>
                              📅 Registro/Pago: <strong>{ath.lastPaymentDate}</strong>
                            </span>
                            {ath.paymentStatus !== 'No inscrito' && (
                              <>
                                <span>
                                  📆 Plan: <strong>{ath.membershipDays || 30} días</strong>
                                </span>
                                <span>
                                  ⏳ Vencimiento: <strong>{dueDateFormatted}</strong>
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col md:flex-row items-end gap-2 w-full md:w-auto">
                          <span
                            className={`text-xs px-3.5 py-1.5 rounded-full border font-black tracking-wide ${badgeColor} text-center`}
                          >
                            {statusText}
                          </span>
                          <div className="flex gap-2 w-full md:w-auto">
                            <button
                              onClick={() => setActiveTab('pagos')}
                              className="flex-1 md:flex-none text-xs bg-orange-600 hover:bg-orange-500 text-white font-bold px-3 py-2 rounded-xl transition shadow-sm"
                            >
                              Ir a Cobrar
                            </button>
                            <button
                              onClick={() => removeAthlete(ath.id)}
                              className="text-xs bg-black hover:bg-slate-800 text-white font-bold px-3 py-2 rounded-xl transition shadow-sm"
                              title="Dar de baja definitiva del box"
                            >
                              Dar de baja
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}

        {activeTab === 'perfil' && (
          <div className="space-y-6 max-w-xl mx-auto">
            <div>
              <h2 className="text-2xl font-black text-slate-900">⚙️ Mi Perfil de Usuario</h2>
              <p className="text-slate-500 text-sm mt-0.5">Personaliza tu información y avatar en la plataforma</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
              <form onSubmit={handleUpdateProfile} className="space-y-5">
                <div className="text-center pb-4 border-b border-slate-100">
                  <div className="w-20 h-20 bg-orange-50 border-2 border-orange-200 rounded-full flex items-center justify-center text-3xl mx-auto mb-3 shadow-inner">
                    {editAvatar}
                  </div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">ELIGE TU EMOJI / AVATAR</label>
                  <div className="flex justify-center gap-2 mt-2">
                    {['🦁', '🏋️‍♂️', '🔥', '⚡', '🦍', '🏆', '💀'].map(emo => (
                      <button
                        type="button"
                        key={emo}
                        onClick={() => setEditAvatar(emo)}
                        className={`w-9 h-9 rounded-xl border text-lg flex items-center justify-center transition ${
                          editAvatar === emo ? 'bg-orange-100 border-orange-500' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {emo}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">CORREO ELECTRÓNICO (NO EDITABLE)</label>
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">NOMBRE COMPLETO</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">NICKNAME (APODO EN EL BOX)</label>
                  <input
                    type="text"
                    required
                    value={editNickname}
                    onChange={e => setEditNickname(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
                  />
                </div>

                {user.role === 'coach' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">FRASE DEL COACH</label>
                    <input
                      type="text"
                      required
                      value={editCoachQuote}
                      onChange={e => setEditCoachQuote(e.target.value)}
                      placeholder="Escribe tu frase..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-orange-500 transition"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3.5 rounded-xl text-sm transition shadow-lg shadow-orange-600/20"
                >
                  💾 Guardar Cambios de Perfil
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="space-y-6">
            {!isMemberActive && user.role === 'atleta' ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm">
                <span className="text-4xl">🔒</span>
                <h3 className="text-xl font-bold text-slate-800 mt-3">Contenido Restringido</h3>
                <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
                  Necesitas estar al día con tu membresía para consultar o registrar marcas en el Leaderboard.
                </p>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-black text-slate-900">🔥 Friday Competitive Leaderboard</h2>

                {user.role === 'coach' && (
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
                    <h3 className="font-bold text-sm text-orange-600">🛡️ Panel de Coach: Registrar Score por Modalidad</h3>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">ATLETA</label>
                      <select
                        value={leaderboardAthleteInput}
                        onChange={e => setLeaderboardAthleteInput(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                      >
                        <option value="">-- Selecciona un atleta --</option>
                        {[...athletes]
                          .sort((a, b) => a.name.localeCompare(b.name))
                          .map(ath => (
                            <option key={ath.id} value={`${ath.name} (@${ath.nickname})`}>
                              {ath.name} (@{ath.nickname})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                      <span className="text-xs font-black text-slate-700 uppercase">Score 1 (Principal)</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <select
                          value={modality1}
                          onChange={e => {
                            setModality1(e.target.value as ModalityType);
                            setScore1Input('');
                          }}
                          className="bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                        >
                          <option value="For Time">For Time (Tiempo o CAP)</option>
                          <option value="AMRAP">AMRAP (Cantidad de repeticiones)</option>
                          <option value="EMOM">EMOM (Minutos trabajados)</option>
                          <option value="Peso Máximo">Peso Máximo (Libras)</option>
                        </select>

                        {modality1 === 'For Time' && (
                          <select
                            value={forTimeStatus1}
                            onChange={e => {
                              setForTimeStatus1(e.target.value as 'finished' | 'cap');
                              setScore1Input('');
                            }}
                            className="bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                          >
                            <option value="finished">✅ Terminó el WOD (Tiempo)</option>
                            <option value="cap">⏱️ No terminó (CAP + reps faltantes)</option>
                          </select>
                        )}
                      </div>

                      <input
                        type="text"
                        value={score1Input}
                        onChange={e => setScore1Input(e.target.value)}
                        placeholder={
                          modality1 === 'Peso Máximo'
                            ? 'Ingresa solo el peso en libras (ej. 225)'
                            : modality1 === 'AMRAP'
                            ? 'Ingresa solo la cantidad total de repeticiones (ej. 148)'
                            : modality1 === 'EMOM'
                            ? 'Ingresa los minutos trabajados (ej. 16)'
                            : forTimeStatus1 === 'finished'
                            ? 'Ingresa el tiempo en formato MM:SS (ej. 08:45)'
                            : 'Ingresa las repeticiones que le faltaron (ej. 12)'
                        }
                        className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    {!hasSecondScore ? (
                      <button
                        type="button"
                        onClick={() => setHasSecondScore(true)}
                        className="text-xs font-bold text-orange-600 hover:underline flex items-center gap-1"
                      >
                        + Agregar segundo score (opcional)
                      </button>
                    ) : (
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-black text-slate-700 uppercase">Score 2 (Adicional)</span>
                          <button
                            type="button"
                            onClick={() => {
                              setHasSecondScore(false);
                              setScore2Input('');
                            }}
                            className="text-xs text-red-500 font-bold hover:underline"
                          >
                            ✕ Quitar Score 2
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <select
                            value={modality2}
                            onChange={e => {
                              setModality2(e.target.value as ModalityType);
                              setScore2Input('');
                            }}
                            className="bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                          >
                            <option value="Peso Máximo">Peso Máximo (Libras)</option>
                            <option value="For Time">For Time (Tiempo o CAP)</option>
                            <option value="AMRAP">AMRAP (Cantidad de repeticiones)</option>
                            <option value="EMOM">EMOM (Minutos trabajados)</option>
                          </select>

                          {modality2 === 'For Time' && (
                            <select
                              value={forTimeStatus2}
                              onChange={e => {
                                setForTimeStatus2(e.target.value as 'finished' | 'cap');
                                setScore2Input('');
                              }}
                              className="bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                            >
                              <option value="finished">✅ Terminó el WOD (Tiempo)</option>
                              <option value="cap">⏱️ No terminó (CAP + reps faltantes)</option>
                            </select>
                          )}
                        </div>

                        <input
                          type="text"
                          value={score2Input}
                          onChange={e => setScore2Input(e.target.value)}
                          placeholder={
                            modality2 === 'Peso Máximo'
                              ? 'Ingresa solo el peso en libras (ej. 185)'
                              : modality2 === 'AMRAP'
                              ? 'Ingresa solo la cantidad total de repeticiones (ej. 95)'
                              : modality2 === 'EMOM'
                              ? 'Ingresa los minutos trabajados (ej. 12)'
                              : forTimeStatus2 === 'finished'
                              ? 'Ingresa el tiempo en formato MM:SS (ej. 06:30)'
                              : 'Ingresa las repeticiones que le faltaron (ej. 8)'
                          }
                          className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-orange-500"
                        />
                      </div>
                    )}

                    <button
                      onClick={addScore}
                      className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 rounded-xl text-sm transition shadow-sm"
                    >
                      🔥 Validar y Guardar Resultados
                    </button>
                  </div>
                )}

                <div className="space-y-3">
                  {scores.length === 0 ? (
                    <p className="text-slate-400 text-sm italic py-8 text-center bg-white border border-slate-200 rounded-3xl">
                      Aún no hay scores registrados para este viernes.
                    </p>
                  ) : (
                    scores.map((s, idx) => (
                      <div
                        key={s.id}
                        className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center shadow-sm gap-4"
                      >
                        <div className="flex items-center gap-4">
                          <span className="text-orange-600 font-black text-xl">#{idx + 1}</span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-slate-900 text-base">{s.name}</span>
                              <span className="text-[10px] bg-slate-100 text-slate-600 font-black px-2.5 py-0.5 rounded-full uppercase border">
                                {s.modality1}
                              </span>
                              {s.modality2 && (
                                <span className="text-[10px] bg-amber-50 text-amber-700 font-black px-2.5 py-0.5 rounded-full uppercase border border-amber-200">
                                  + {s.modality2}
                                </span>
                              )}
                            </div>
                            {s.honorable && (
                              <p className="text-xs text-amber-600 font-semibold mt-0.5">⭐ Mención Honorífica (Redes Sociales)</p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:items-end">
                          <span className="text-lg font-black text-orange-600">{s.score1}</span>
                          {s.score2 && (
                            <span className="text-xs text-slate-600 font-bold mt-0.5">
                              Score 2 ({s.modality2}): {s.score2}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}