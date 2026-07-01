import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ModuleProgress {
  patterns: number;
  collocations: number;
  dialogue: number;
  listening: number;
}

interface ProgressState {
  streak: number;
  lastPracticeDate: string;
  totalStars: number;
  moduleProgress: ModuleProgress;
  completedItems: string[];
  badges: string[];
  dailyCheckedIn: boolean;

  checkIn: () => void;
  addStar: () => void;
  completeItem: (id: string) => void;
  updateModuleProgress: (module: keyof ModuleProgress, percent: number) => void;
  earnBadge: (id: string) => void;
}

const BADGE_RULES: { id: string; name: string; check: (state: ProgressState) => boolean }[] = [
  {
    id: 'meeting_master',
    name: '会议达人',
    check: (s) => s.completedItems.filter((id) => id.startsWith('pattern-')).length >= 10,
  },
  {
    id: 'collocation_expert',
    name: '搭配高手',
    check: (s) => s.completedItems.filter((id) => id.startsWith('collocation-')).length >= 20,
  },
  {
    id: 'listening_pioneer',
    name: '听力先锋',
    check: (s) => s.completedItems.filter((id) => id.startsWith('listening-')).length >= 15,
  },
  {
    id: 'full_attendance',
    name: '全勤之星',
    check: (s) => s.streak >= 7,
  },
  {
    id: 'dialogue_master',
    name: '对话达人',
    check: (s) => s.completedItems.filter((id) => id.startsWith('dialogue-')).length >= 5,
  },
  {
    id: 'hundred_stars',
    name: '百星王者',
    check: (s) => s.totalStars >= 100,
  },
];

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

function getYesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

function checkBadges(state: ProgressState): string[] {
  const newBadges: string[] = [];
  for (const rule of BADGE_RULES) {
    if (rule.check(state) && !state.badges.includes(rule.id)) {
      newBadges.push(rule.id);
    }
  }
  return newBadges;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      streak: 0,
      lastPracticeDate: '',
      totalStars: 0,
      moduleProgress: {
        patterns: 0,
        collocations: 0,
        dialogue: 0,
        listening: 0,
      },
      completedItems: [],
      badges: [],
      dailyCheckedIn: false,

      checkIn: () => {
        const state = get();
        const today = getToday();

        if (state.lastPracticeDate === today) {
          set({ dailyCheckedIn: true });
          return;
        }

        let newStreak = state.streak;
        if (state.lastPracticeDate === getYesterday()) {
          newStreak = state.streak + 1;
        } else {
          newStreak = 1;
        }

        set({
          streak: newStreak,
          lastPracticeDate: today,
          dailyCheckedIn: true,
        });

        const updated = get();
        const newBadges = checkBadges(updated);
        if (newBadges.length > 0) {
          set({ badges: [...updated.badges, ...newBadges] });
        }
      },

      addStar: () => {
        set({ totalStars: get().totalStars + 1 });
        const updated = get();
        const newBadges = checkBadges(updated);
        if (newBadges.length > 0) {
          set({ badges: [...updated.badges, ...newBadges] });
        }
      },

      completeItem: (id: string) => {
        const state = get();
        if (state.completedItems.includes(id)) return;
        const newCompleted = [...state.completedItems, id];
        set({ completedItems: newCompleted });

        const updated = get();
        const newBadges = checkBadges(updated);
        if (newBadges.length > 0) {
          set({ badges: [...updated.badges, ...newBadges] });
        }
      },

      updateModuleProgress: (module: keyof ModuleProgress, percent: number) => {
        const clamped = Math.max(0, Math.min(100, percent));
        set({
          moduleProgress: {
            ...get().moduleProgress,
            [module]: clamped,
          },
        });
      },

      earnBadge: (id: string) => {
        const state = get();
        if (state.badges.includes(id)) return;
        set({ badges: [...state.badges, id] });
      },
    }),
    {
      name: 'english-progress',
    }
  )
);
