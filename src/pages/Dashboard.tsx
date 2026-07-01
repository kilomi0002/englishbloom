import { motion } from 'framer-motion';
import { Star, Flame, BookOpen, Link2, MessageCircle, Headphones, Award } from 'lucide-react';
import { useProgressStore } from '../store/useProgressStore';
import { Link } from 'react-router-dom';

const BADGE_NAMES: Record<string, string> = {
  meeting_master: '会议达人',
  collocation_expert: '搭配高手',
  listening_pioneer: '听力先锋',
  full_attendance: '全勤之星',
  dialogue_master: '对话达人',
  hundred_stars: '百星王者',
};

const BADGE_EMOJIS: Record<string, string> = {
  meeting_master: '🏆',
  collocation_expert: '💎',
  listening_pioneer: '🎧',
  full_attendance: '🔥',
  dialogue_master: '💬',
  hundred_stars: '⭐',
};

export function Dashboard() {
  const totalStars = useProgressStore((s) => s.totalStars);
  const streak = useProgressStore((s) => s.streak);
  const dailyCheckedIn = useProgressStore((s) => s.dailyCheckedIn);
  const moduleProgress = useProgressStore((s) => s.moduleProgress);
  const badges = useProgressStore((s) => s.badges);
  const checkIn = useProgressStore((s) => s.checkIn);

  const modules = [
    { key: 'patterns' as const, label: '句型练习', icon: BookOpen, color: 'pink' },
    { key: 'collocations' as const, label: '短语搭配', icon: Link2, color: 'sky' },
    { key: 'dialogue' as const, label: '情景对话', icon: MessageCircle, color: 'mint' },
    { key: 'listening' as const, label: '听力训练', icon: Headphones, color: 'pink' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-2xl font-bold text-text">
          欢迎回来 🌸
        </h1>
        <p className="text-text-light mt-1">每天进步一点点，英语越来越棒！</p>
      </motion.div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl p-4 shadow-sm border border-pink-light/50 text-center"
        >
          <Star className="mx-auto text-pink" size={24} fill="#FF8FAB" />
          <p className="text-2xl font-bold text-text mt-1">{totalStars}</p>
          <p className="text-xs text-text-light">星星</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
          className="bg-white rounded-2xl p-4 shadow-sm border border-sky-light/50 text-center"
        >
          <Flame className="mx-auto text-sky" size={24} />
          <p className="text-2xl font-bold text-text mt-1">{streak}</p>
          <p className="text-xs text-text-light">连续天数</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl p-4 shadow-sm border border-mint-light/50 text-center"
        >
          <Award className="mx-auto text-mint" size={24} />
          <p className="text-2xl font-bold text-text mt-1">{badges.length}</p>
          <p className="text-xs text-text-light">徽章</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.25 }}
          className="bg-white rounded-2xl p-4 shadow-sm border border-pink-light/50 text-center"
        >
          <BookOpen className="mx-auto text-pink" size={24} />
          <p className="text-2xl font-bold text-text mt-1">
            {Math.round(
              (moduleProgress.patterns +
                moduleProgress.collocations +
                moduleProgress.dialogue +
                moduleProgress.listening) /
                4
            )}
            %
          </p>
          <p className="text-xs text-text-light">总进度</p>
        </motion.div>
      </div>

      {/* Check-in button */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-center"
      >
        <button
          onClick={checkIn}
          disabled={dailyCheckedIn}
          className={`px-8 py-3 rounded-full font-semibold text-white transition-all duration-200 ${
            dailyCheckedIn
              ? 'bg-mint cursor-default'
              : 'bg-pink hover:bg-pink/90 hover:shadow-lg active:scale-95'
          }`}
        >
          {dailyCheckedIn ? '✅ 今日已打卡' : '🌸 今日打卡'}
        </button>
      </motion.div>

      {/* Module progress */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="bg-white rounded-2xl p-6 shadow-sm border border-pink-light/30"
      >
        <h2 className="text-lg font-bold text-text mb-4">学习进度</h2>
        <div className="space-y-3">
          {modules.map(({ key, label, icon: Icon, color }) => (
            <Link
              key={key}
              to={`/${key}`}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-cream transition-colors group"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  color === 'pink'
                    ? 'bg-pink-light text-pink'
                    : color === 'sky'
                      ? 'bg-sky-light text-sky'
                      : 'bg-mint-light text-mint'
                }`}
              >
                <Icon size={20} />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium text-text group-hover:text-pink transition-colors">
                    {label}
                  </span>
                  <span className="text-xs text-text-light">
                    {moduleProgress[key]}%
                  </span>
                </div>
                <div className="w-full h-2 bg-cream rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      color === 'pink'
                        ? 'bg-pink'
                        : color === 'sky'
                          ? 'bg-sky'
                          : 'bg-mint'
                    }`}
                    style={{ width: `${moduleProgress[key]}%` }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </motion.div>

      {/* Badges */}
      {badges.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-2xl p-6 shadow-sm border border-sky-light/30"
        >
          <h2 className="text-lg font-bold text-text mb-4">已获徽章</h2>
          <div className="flex flex-wrap gap-3">
            {badges.map((badgeId) => (
              <div
                key={badgeId}
                className="flex items-center gap-2 bg-sky-light/50 px-4 py-2 rounded-full border border-sky-light"
              >
                <span className="text-lg">{BADGE_EMOJIS[badgeId] || '🏅'}</span>
                <span className="text-sm font-medium text-text">
                  {BADGE_NAMES[badgeId] || badgeId}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
