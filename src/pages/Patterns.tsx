import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Pencil,
  Shuffle,
  Volume2,
  Star,
  Check,
  X,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import patternsData from '../data/patterns.json';
import { useProgressStore } from '../store/useProgressStore';
import { useSpeech } from '../hooks/useSpeech';

type Pattern = {
  id: string;
  english: string;
  chinese: string;
  category: string;
  keywords: string[];
  note: string;
};

const CATEGORY_NAMES: Record<string, string> = {
  meeting: '会议沟通',
  email: '商务邮件',
  phone: '电话沟通',
  schedule: '日程安排',
  presentation: '演示汇报',
  request: '礼貌请求',
  negotiation: '商务谈判',
  followup: '跟进协调',
};

type Mode = 'browse' | 'fill' | 'scramble';

const patterns = patternsData as Pattern[];

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function wordsEqual(a: string, b: string): boolean {
  return a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function Patterns() {
  const { speak, isSpeaking, supported: speechSupported } = useSpeech();
  const completedItems = useProgressStore((s) => s.completedItems);
  const completeItem = useProgressStore((s) => s.completeItem);
  const addStar = useProgressStore((s) => s.addStar);
  const updateModuleProgress = useProgressStore((s) => s.updateModuleProgress);
  const checkIn = useProgressStore((s) => s.checkIn);

  const [mode, setMode] = useState<Mode>('browse');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // --- Browse state ---
  // --- Fill-in-blank state ---
  const [fillItem, setFillItem] = useState<Pattern | null>(null);
  const [fillKeyword, setFillKeyword] = useState('');
  const [fillAnswer, setFillAnswer] = useState('');
  const [fillResult, setFillResult] = useState<'correct' | 'incorrect' | null>(null);
  const [fillScore, setFillScore] = useState({ correct: 0, total: 0 });

  // --- Scramble state ---
  const [scrambleItem, setScrambleItem] = useState<Pattern | null>(null);
  const [scrambleWords, setScrambleWords] = useState<string[]>([]);
  const [scrambleBuilt, setScrambleBuilt] = useState<string[]>([]);
  const [scrambleResult, setScrambleResult] = useState<'correct' | 'incorrect' | null>(null);

  const categories = useMemo(() => {
    const cats = new Set(patterns.map((p) => p.category));
    return Array.from(cats);
  }, []);

  const filteredPatterns = useMemo(() => {
    if (categoryFilter === 'all') return patterns;
    return patterns.filter((p) => p.category === categoryFilter);
  }, [categoryFilter]);

  // Compute module progress
  const totalItems = patterns.length;
  const completedPatternIds = completedItems.filter((id) => id.startsWith('pattern-'));
  const progressPercent = totalItems > 0 ? Math.round((completedPatternIds.length / totalItems) * 100) : 0;

  // Keep module progress updated
  useMemo(() => {
    updateModuleProgress('patterns', progressPercent);
  }, [progressPercent, updateModuleProgress]);

  const isCompleted = (id: string) => completedItems.includes(`pattern-${id}`);

  const handleComplete = useCallback(
    (id: string) => {
      const itemId = `pattern-${id}`;
      completeItem(itemId);
      addStar();
      checkIn();
    },
    [completeItem, addStar, checkIn]
  );

  // --- Fill-in-blank logic ---
  const pickFillItem = useCallback(() => {
    const item = getRandomItem(filteredPatterns.length > 0 ? filteredPatterns : patterns);
    const keyword = getRandomItem(item.keywords);
    setFillItem(item);
    setFillKeyword(keyword);
    setFillAnswer('');
    setFillResult(null);
  }, [filteredPatterns]);

  const checkFillAnswer = useCallback(() => {
    if (!fillItem || !fillKeyword) return;
    if (wordsEqual(fillAnswer.trim(), fillKeyword)) {
      setFillResult('correct');
      setFillScore((s) => ({ ...s, correct: s.correct + 1 }));
      handleComplete(fillItem.id);
    } else {
      setFillResult('incorrect');
    }
    setFillScore((s) => ({ ...s, total: s.total + 1 }));
  }, [fillAnswer, fillItem, fillKeyword, handleComplete]);

  const getFillBlanks = (text: string, keyword: string) => {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'i');
    return text.replace(regex, (match) => '_'.repeat(match.length));
  };

  // --- Scramble logic ---
  const pickScrambleItem = useCallback(() => {
    const item = getRandomItem(filteredPatterns.length > 0 ? filteredPatterns : patterns);
    setScrambleItem(item);
    setScrambleWords(shuffleArray(item.english.split(/\s+/)));
    setScrambleBuilt([]);
    setScrambleResult(null);
  }, [filteredPatterns]);

  const addWordToBuild = useCallback(
    (word: string, idx: number) => {
      if (scrambleResult) return;
      setScrambleBuilt((prev) => [...prev, word]);
      setScrambleWords((prev) => prev.filter((_, i) => i !== idx));
    },
    [scrambleResult]
  );

  const removeWordFromBuild = useCallback(
    (idx: number) => {
      if (scrambleResult) return;
      const word = scrambleBuilt[idx];
      setScrambleBuilt((prev) => prev.filter((_, i) => i !== idx));
      setScrambleWords((prev) => [...prev, word]);
    },
    [scrambleResult, scrambleBuilt]
  );

  const checkScramble = useCallback(() => {
    if (!scrambleItem || scrambleResult) return;
    const built = scrambleBuilt.join(' ');
    if (built.toLowerCase() === scrambleItem.english.toLowerCase()) {
      setScrambleResult('correct');
      handleComplete(scrambleItem.id);
    } else {
      setScrambleResult('incorrect');
    }
  }, [scrambleItem, scrambleBuilt, scrambleResult, handleComplete]);

  // Initialize fill/scramble on mode switch
  const switchMode = useCallback(
    (newMode: Mode) => {
      setMode(newMode);
      if (newMode === 'fill') pickFillItem();
      if (newMode === 'scramble') pickScrambleItem();
    },
    [pickFillItem, pickScrambleItem]
  );

  const handleSpeak = useCallback(
    (text: string) => {
      if (speechSupported) speak(text);
    },
    [speak, speechSupported]
  );

  const tabs: { key: Mode; label: string; icon: React.ReactNode }[] = [
    { key: 'browse', label: '学习浏览', icon: <BookOpen size={16} /> },
    { key: 'fill', label: '填空练习', icon: <Pencil size={16} /> },
    { key: 'scramble', label: '句子重组', icon: <Shuffle size={16} /> },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-1">
          <BookOpen className="text-pink" size={28} />
          <h1 className="text-2xl font-bold text-text">句型练习</h1>
        </div>
        <p className="text-text-light text-sm mb-3">掌握商务英语常用句型</p>
        <div className="w-full h-2 bg-pink-light/50 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-pink to-pink rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
        <p className="text-xs text-text-light mt-1">
          进度 {progressPercent}% ({completedPatternIds.length}/{totalItems})
        </p>
      </motion.div>

      {/* Mode tabs */}
      <div className="flex bg-white rounded-2xl p-1 shadow-sm border border-pink-light/30">
        {tabs.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => switchMode(key)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              mode === key
                ? 'bg-pink text-white shadow-sm'
                : 'text-text-light hover:text-text hover:bg-pink-light/30'
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
            categoryFilter === 'all'
              ? 'bg-pink text-white'
              : 'bg-white text-text-light hover:bg-pink-light/50 border border-pink-light/30'
          }`}
        >
          全部
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
              categoryFilter === cat
                ? 'bg-pink text-white'
                : 'bg-white text-text-light hover:bg-pink-light/50 border border-pink-light/30'
            }`}
          >
            {CATEGORY_NAMES[cat] || cat}
          </button>
        ))}
      </div>

      {/* BROWSE MODE */}
      <AnimatePresence mode="wait">
        {mode === 'browse' && (
          <motion.div
            key="browse"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {filteredPatterns.length === 0 && (
              <div className="text-center py-12 text-text-light">
                该分类暂无句型
              </div>
            )}
            {filteredPatterns.map((pattern, idx) => (
              <motion.div
                key={pattern.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`bg-white rounded-2xl p-5 shadow-sm border transition-all duration-200 ${
                  isCompleted(pattern.id)
                    ? 'border-mint/50 bg-mint-light/20'
                    : 'border-pink-light/30 hover:border-pink/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-light text-sky font-medium">
                        {CATEGORY_NAMES[pattern.category] || pattern.category}
                      </span>
                      {isCompleted(pattern.id) && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-mint-light text-mint font-medium">
                          <Check size={12} className="inline mr-0.5" />
                          已完成
                        </span>
                      )}
                    </div>
                    <p className="text-lg font-semibold text-text mb-1">
                      {pattern.english}
                    </p>
                    <p className="text-sm text-text-light mb-2">{pattern.chinese}</p>
                    {pattern.note && (
                      <p className="text-xs text-text-light/70 italic bg-cream rounded-lg px-3 py-1.5">
                        {pattern.note}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleSpeak(pattern.english)}
                      disabled={!speechSupported}
                      className={`p-2 rounded-xl transition-all duration-200 ${
                        isSpeaking
                          ? 'bg-pink text-white'
                          : 'bg-sky-light text-sky hover:bg-sky hover:text-white'
                      }`}
                      title={speechSupported ? '朗读' : '浏览器不支持语音'}
                    >
                      <Volume2 size={18} />
                    </button>
                    <button
                      onClick={() => handleComplete(pattern.id)}
                      disabled={isCompleted(pattern.id)}
                      className={`p-2 rounded-xl transition-all duration-200 ${
                        isCompleted(pattern.id)
                          ? 'bg-mint-light text-mint'
                          : 'bg-pink-light text-pink hover:bg-pink hover:text-white'
                      }`}
                      title={isCompleted(pattern.id) ? '已完成' : '标记完成'}
                    >
                      <Star size={18} fill={isCompleted(pattern.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* FILL-IN-BLANK MODE */}
        {mode === 'fill' && fillItem && (
          <motion.div
            key="fill"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {/* Score */}
            <div className="flex justify-center gap-6 text-sm">
              <span className="bg-mint-light text-mint px-4 py-1.5 rounded-full font-medium">
                正确: {fillScore.correct}
              </span>
              <span className="bg-pink-light text-pink px-4 py-1.5 rounded-full font-medium">
                总计: {fillScore.total}
              </span>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-pink-light/30 text-center space-y-4">
              <span className="text-xs px-3 py-1 rounded-full bg-sky-light text-sky font-medium">
                {CATEGORY_NAMES[fillItem.category] || fillItem.category}
              </span>

              {/* Sentence with blank */}
              <p className="text-xl font-semibold text-text leading-relaxed">
                {getFillBlanks(fillItem.english, fillKeyword)}
              </p>
              <p className="text-sm text-text-light">{fillItem.chinese}</p>

              {/* Input */}
              <div className="flex gap-3 justify-center items-center">
                <input
                  type="text"
                  value={fillAnswer}
                  onChange={(e) => {
                    setFillAnswer(e.target.value);
                    if (fillResult) setFillResult(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && fillAnswer.trim()) checkFillAnswer();
                  }}
                  disabled={fillResult === 'correct'}
                  placeholder="输入缺失的单词..."
                  className={`px-4 py-3 rounded-xl border-2 text-lg text-center w-64 outline-none transition-all ${
                    fillResult === 'correct'
                      ? 'border-mint bg-mint-light/20'
                      : fillResult === 'incorrect'
                        ? 'border-pink bg-pink-light/20'
                        : 'border-pink-light/50 focus:border-pink'
                  }`}
                  autoFocus
                />
                {fillResult !== 'correct' && (
                  <button
                    onClick={checkFillAnswer}
                    disabled={!fillAnswer.trim()}
                    className="px-5 py-3 bg-pink text-white rounded-xl font-medium hover:bg-pink/90 disabled:opacity-40 transition-all"
                  >
                    确认
                  </button>
                )}
              </div>

              {/* Result feedback */}
              <AnimatePresence>
                {fillResult && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className={`text-sm font-medium ${
                      fillResult === 'correct' ? 'text-mint' : 'text-pink'
                    }`}
                  >
                    {fillResult === 'correct' ? (
                      <span className="flex items-center justify-center gap-1">
                        <Check size={18} /> 正确！答案是 "{fillKeyword}"
                      </span>
                    ) : (
                      <div className="space-y-1">
                        <span className="flex items-center justify-center gap-1">
                          <X size={18} /> 不正确
                        </span>
                        <p>
                          正确答案是 "<span className="font-bold">{fillKeyword}</span>"
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Next button */}
              <button
                onClick={() => {
                  pickFillItem();
                }}
                className="flex items-center gap-1.5 mx-auto px-5 py-2.5 bg-sky-light text-sky rounded-xl font-medium hover:bg-sky hover:text-white transition-all"
              >
                {fillResult ? '下一题' : '换一题'}
                <ArrowRight size={16} />
              </button>
            </div>

            {fillItem.note && (
              <p className="text-xs text-text-light/70 italic text-center">{fillItem.note}</p>
            )}
          </motion.div>
        )}

        {/* SCRAMBLE MODE */}
        {mode === 'scramble' && scrambleItem && (
          <motion.div
            key="scramble"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-pink-light/30 text-center space-y-5">
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs px-3 py-1 rounded-full bg-sky-light text-sky font-medium">
                  {CATEGORY_NAMES[scrambleItem.category] || scrambleItem.category}
                </span>
              </div>

              <p className="text-sm text-text-light">{scrambleItem.chinese}</p>

              {/* Built sentence */}
              <div className="min-h-[48px] flex flex-wrap gap-2 justify-center p-3 bg-cream rounded-xl border-2 border-dashed border-pink-light/50">
                {scrambleBuilt.length === 0 && !scrambleResult && (
                  <span className="text-text-light/50 text-sm">点击下方单词构建句子</span>
                )}
                {scrambleBuilt.map((word, idx) => (
                  <motion.button
                    key={`built-${idx}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    onClick={() => removeWordFromBuild(idx)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      scrambleResult
                        ? 'bg-mint-light text-mint'
                        : 'bg-sky-light text-sky hover:bg-sky hover:text-white cursor-pointer'
                    }`}
                  >
                    {word}
                  </motion.button>
                ))}
                {scrambleResult === 'incorrect' && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-pink text-sm font-medium self-center"
                  >
                    顺序不对哦，再试试
                  </motion.span>
                )}
              </div>

              {/* Word bank */}
              <div className="flex flex-wrap gap-2 justify-center">
                {scrambleWords.map((word, idx) => (
                  <motion.button
                    key={`word-${idx}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => addWordToBuild(word, idx)}
                    disabled={!!scrambleResult}
                    className="px-3 py-1.5 rounded-lg text-sm font-medium bg-pink-light text-pink hover:bg-pink hover:text-white transition-all disabled:opacity-30"
                  >
                    {word}
                  </motion.button>
                ))}
              </div>

              {/* Actions */}
              <div className="flex justify-center gap-3">
                {!scrambleResult && scrambleBuilt.length > 0 && (
                  <button
                    onClick={checkScramble}
                    className="px-5 py-2.5 bg-pink text-white rounded-xl font-medium hover:bg-pink/90 transition-all"
                  >
                    检查答案
                  </button>
                )}
                <button
                  onClick={() => {
                    setScrambleBuilt([]);
                    setScrambleWords(shuffleArray(scrambleItem.english.split(/\s+/)));
                    setScrambleResult(null);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-sky-light text-sky rounded-xl font-medium hover:bg-sky hover:text-white transition-all"
                >
                  <RotateCcw size={16} />
                  重置
                </button>
                <button
                  onClick={pickScrambleItem}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-mint-light text-mint rounded-xl font-medium hover:bg-mint hover:text-white transition-all"
                >
                  {scrambleResult === 'correct' ? '下一题' : '换一题'}
                  <ArrowRight size={16} />
                </button>
              </div>

              {/* Correct answer feedback */}
              <AnimatePresence>
                {scrambleResult === 'correct' && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-center gap-1.5 text-mint font-medium"
                  >
                    <Check size={20} /> 完全正确！
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Show correct answer when wrong */}
              <AnimatePresence>
                {scrambleResult === 'incorrect' && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-pink font-medium"
                  >
                    正确答案: {scrambleItem.english}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {scrambleItem.note && (
              <p className="text-xs text-text-light/70 italic text-center">{scrambleItem.note}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
