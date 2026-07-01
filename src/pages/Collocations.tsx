import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Link2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import collocationsData from '../data/collocations.json';
import { useProgressStore } from '../store/useProgressStore';

type Collocation = {
  id: string;
  english: string;
  chinese: string;
  example: string;
  type: 'verb_noun' | 'adj_noun' | 'business';
  verb?: string;
  noun?: string;
  adjective?: string;
};

const TYPE_NAMES: Record<string, string> = {
  verb_noun: '动词+名词',
  adj_noun: '形容词+名词',
  business: '商务短语',
};

type Mode = 'flashcard' | 'matching';

const collocations = collocationsData as Collocation[];

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function Collocations() {
  const completedItems = useProgressStore((s) => s.completedItems);
  const completeItem = useProgressStore((s) => s.completeItem);
  const addStar = useProgressStore((s) => s.addStar);
  const updateModuleProgress = useProgressStore((s) => s.updateModuleProgress);
  const checkIn = useProgressStore((s) => s.checkIn);

  const [mode, setMode] = useState<Mode>('flashcard');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // --- Flashcard state ---
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  // --- Matching state ---
  const [matchingPairs, setMatchingPairs] = useState<Collocation[]>([]);
  const [shuffledChinese, setShuffledChinese] = useState<{ text: string; id: string }[]>([]);
  const [shuffledEnglish, setShuffledEnglish] = useState<{ text: string; id: string }[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Set<string>>(new Set());
  const [mismatchPair, setMismatchPair] = useState<{ left: string; right: string } | null>(null);
  const [matchScore, setMatchScore] = useState({ correct: 0, wrong: 0 });

  const filteredCollocations = useMemo(() => {
    if (typeFilter === 'all') return collocations;
    return collocations.filter((c) => c.type === typeFilter);
  }, [typeFilter]);

  const totalItems = collocations.length;
  const completedCollocationIds = completedItems.filter((id) => id.startsWith('collocation-'));
  const progressPercent = totalItems > 0 ? Math.round((completedCollocationIds.length / totalItems) * 100) : 0;

  useMemo(() => {
    updateModuleProgress('collocations', progressPercent);
  }, [progressPercent, updateModuleProgress]);

  const handleComplete = useCallback(
    (id: string) => {
      const itemId = `collocation-${id}`;
      completeItem(itemId);
      addStar();
      checkIn();
    },
    [completeItem, addStar, checkIn]
  );

  // --- Flashcard logic ---
  const flashcardData = filteredCollocations;

  const goNextFlashcard = useCallback(() => {
    if (flashcardData.length === 0) return;
    setIsFlipped(false);
    setFlashcardIndex((prev) => (prev + 1) % flashcardData.length);
  }, [flashcardData.length]);

  const goPrevFlashcard = useCallback(() => {
    if (flashcardData.length === 0) return;
    setIsFlipped(false);
    setFlashcardIndex((prev) => (prev - 1 + flashcardData.length) % flashcardData.length);
  }, [flashcardData.length]);

  const handleFlip = useCallback(() => {
    if (!isFlipped) {
      setReviewedCount((prev) => prev + 1);
      if (flashcardData[flashcardIndex]) {
        handleComplete(flashcardData[flashcardIndex].id);
      }
    }
    setIsFlipped(!isFlipped);
  }, [isFlipped, flashcardData, flashcardIndex, handleComplete]);

  // --- Matching logic ---
  const initMatching = useCallback(() => {
    const items = filteredCollocations.length > 0 ? filteredCollocations : collocations;
    const pool = shuffleArray([...items]).slice(0, 8);
    setMatchingPairs(pool);
    setShuffledChinese(shuffleArray(pool.map((p) => ({ text: p.chinese, id: p.id }))));
    setShuffledEnglish(shuffleArray(pool.map((p) => ({ text: p.english, id: p.id }))));
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedPairs(new Set());
    setMismatchPair(null);
    setMatchScore({ correct: 0, wrong: 0 });
  }, [filteredCollocations]);

  const handleLeftClick = useCallback(
    (id: string) => {
      if (matchedPairs.has(id) || mismatchPair) return;
      setSelectedLeft(id);
      if (selectedRight) {
        if (id === selectedRight) {
          setMatchedPairs((prev) => new Set([...prev, id]));
          setSelectedLeft(null);
          setSelectedRight(null);
          setMatchScore((s) => ({ ...s, correct: s.correct + 1 }));
          handleComplete(id);
        } else {
          setMismatchPair({ left: id, right: selectedRight });
          setMatchScore((s) => ({ ...s, wrong: s.wrong + 1 }));
          setTimeout(() => {
            setMismatchPair(null);
            setSelectedLeft(null);
            setSelectedRight(null);
          }, 800);
        }
      }
    },
    [selectedRight, matchedPairs, mismatchPair, handleComplete]
  );

  const handleRightClick = useCallback(
    (id: string) => {
      if (matchedPairs.has(id) || mismatchPair) return;
      setSelectedRight(id);
      if (selectedLeft) {
        if (id === selectedLeft) {
          setMatchedPairs((prev) => new Set([...prev, id]));
          setSelectedLeft(null);
          setSelectedRight(null);
          setMatchScore((s) => ({ ...s, correct: s.correct + 1 }));
          handleComplete(id);
        } else {
          setMismatchPair({ left: selectedLeft, right: id });
          setMatchScore((s) => ({ ...s, wrong: s.wrong + 1 }));
          setTimeout(() => {
            setMismatchPair(null);
            setSelectedLeft(null);
            setSelectedRight(null);
          }, 800);
        }
      }
    },
    [selectedLeft, matchedPairs, mismatchPair, handleComplete]
  );

  const isMatchingAllDone = matchedPairs.size === matchingPairs.length && matchingPairs.length > 0;

  // Switch to matching triggers init
  const switchMode = useCallback(
    (newMode: Mode) => {
      setMode(newMode);
      if (newMode === 'matching') initMatching();
      if (newMode === 'flashcard') {
        setFlashcardIndex(0);
        setIsFlipped(false);
      }
    },
    [initMatching]
  );

  const currentCard = flashcardData[flashcardIndex];

  const tabs: { key: Mode; label: string; icon: string }[] = [
    { key: 'flashcard', label: '闪卡记忆', icon: '🃏' },
    { key: 'matching', label: '配对练习', icon: '🔗' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-1">
          <Link2 className="text-sky" size={28} />
          <h1 className="text-2xl font-bold text-text">短语搭配</h1>
        </div>
        <p className="text-text-light text-sm mb-3">掌握商务英语常用搭配</p>
        <div className="w-full h-2 bg-sky-light/50 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-sky to-sky rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
        <p className="text-xs text-text-light mt-1">
          进度 {progressPercent}% ({completedCollocationIds.length}/{totalItems})
        </p>
      </motion.div>

      {/* Mode tabs */}
      <div className="flex bg-white rounded-2xl p-1 shadow-sm border border-sky-light/30">
        {tabs.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => switchMode(key)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              mode === key
                ? 'bg-sky text-white shadow-sm'
                : 'text-text-light hover:text-text hover:bg-sky-light/30'
            }`}
          >
            <span>{icon}</span>
            {label}
          </button>
        ))}
      </div>

      {/* Type filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTypeFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
            typeFilter === 'all'
              ? 'bg-sky text-white'
              : 'bg-white text-text-light hover:bg-sky-light/50 border border-sky-light/30'
          }`}
        >
          全部
        </button>
        {(['verb_noun', 'adj_noun', 'business'] as const).map((type) => (
          <button
            key={type}
            onClick={() => setTypeFilter(type)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
              typeFilter === type
                ? 'bg-sky text-white'
                : 'bg-white text-text-light hover:bg-sky-light/50 border border-sky-light/30'
            }`}
          >
            {TYPE_NAMES[type]}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* FLASHCARD MODE */}
        {mode === 'flashcard' && (
          <motion.div
            key="flashcard"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {!currentCard ? (
              <div className="text-center py-12 text-text-light">该分类暂无短语</div>
            ) : (
              <>
                {/* Reviewed count */}
                <p className="text-center text-sm text-text-light">
                  已复习: <span className="font-semibold text-sky">{reviewedCount}</span> 张
                </p>

                {/* Card */}
                <div
                  className="relative w-full max-w-md mx-auto cursor-pointer perspective-1000"
                  style={{ minHeight: 280 }}
                  onClick={handleFlip}
                >
                  <motion.div
                    className="w-full h-full"
                    animate={{ rotateY: isFlipped ? 180 : 0 }}
                    transition={{ duration: 0.5, type: 'spring', stiffness: 200, damping: 20 }}
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {/* Front - Chinese */}
                    <div
                      className={`absolute inset-0 rounded-3xl p-8 flex flex-col items-center justify-center shadow-lg border-2 border-sky-light/50 bg-white ${
                        isFlipped ? 'pointer-events-none' : ''
                      }`}
                      style={{ backfaceVisibility: 'hidden' }}
                    >
                      <span className="text-xs px-3 py-1 rounded-full bg-sky-light text-sky font-medium mb-4">
                        {TYPE_NAMES[currentCard.type] || currentCard.type}
                      </span>
                      <p className="text-3xl font-bold text-text text-center mb-4">
                        {currentCard.chinese}
                      </p>
                      <p className="text-text-light/50 text-sm">点击翻看英文</p>
                    </div>

                    {/* Back - English + example */}
                    <div
                      className="absolute inset-0 rounded-3xl p-8 flex flex-col items-center justify-center shadow-lg border-2 border-mint-light/50 bg-gradient-to-br from-mint-light/30 to-white"
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                        pointerEvents: isFlipped ? 'auto' : 'none',
                      }}
                    >
                      <span className="text-xs px-3 py-1 rounded-full bg-mint-light text-mint font-medium mb-4">
                        <Sparkles size={12} className="inline mr-1" />
                        答案
                      </span>
                      <p className="text-2xl font-bold text-mint text-center mb-3">
                        {currentCard.english}
                      </p>
                      <p className="text-sm text-text-light text-center italic">
                        "{currentCard.example}"
                      </p>
                    </div>
                  </motion.div>
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      goPrevFlashcard();
                    }}
                    className="p-3 rounded-xl bg-white border border-sky-light/50 text-sky hover:bg-sky-light transition-all"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="text-sm text-text-light font-medium">
                    {flashcardIndex + 1} / {flashcardData.length}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      goNextFlashcard();
                    }}
                    className="p-3 rounded-xl bg-white border border-sky-light/50 text-sky hover:bg-sky-light transition-all"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* MATCHING MODE */}
        {mode === 'matching' && (
          <motion.div
            key="matching"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {/* Score */}
            <div className="flex justify-center gap-6 text-sm">
              <span className="bg-mint-light text-mint px-4 py-1.5 rounded-full font-medium">
                <Check size={14} className="inline mr-1" />
                正确: {matchScore.correct}
              </span>
              <span className="bg-pink-light text-pink px-4 py-1.5 rounded-full font-medium">
                <X size={14} className="inline mr-1" />
                错误: {matchScore.wrong}
              </span>
            </div>

            {/* Success message */}
            <AnimatePresence>
              {isMatchingAllDone && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-3 bg-mint-light/50 rounded-2xl border border-mint/30"
                >
                  <span className="text-mint font-semibold text-lg">
                    <Sparkles className="inline mr-1" size={20} />
                    全部匹配完成！
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-2 gap-4">
              {/* Left column - Chinese */}
              <div className="space-y-2">
                <p className="text-sm font-semibold text-text-light text-center mb-2">中文含义</p>
                {shuffledChinese.map((item) => {
                  const isMatched = matchedPairs.has(item.id);
                  const isSelected = selectedLeft === item.id;
                  const isMismatch = mismatchPair?.left === item.id;
                  return (
                    <motion.button
                      key={`left-${item.id}`}
                      onClick={() => handleLeftClick(item.id)}
                      disabled={isMatched}
                      className={`w-full px-3 py-3 rounded-xl text-sm font-medium text-center transition-all duration-200 ${
                        isMatched
                          ? 'bg-mint-light text-mint border-2 border-mint'
                          : isMismatch
                            ? 'bg-pink-light text-pink border-2 border-pink'
                            : isSelected
                              ? 'bg-sky-light text-sky border-2 border-sky'
                              : 'bg-white text-text border-2 border-sky-light/30 hover:border-sky/50'
                      }`}
                    >
                      {item.text}
                    </motion.button>
                  );
                })}
              </div>

              {/* Right column - English */}
              <div className="space-y-2">
                <p className="text-sm font-semibold text-text-light text-center mb-2">英文搭配</p>
                {shuffledEnglish.map((item) => {
                  const isMatched = matchedPairs.has(item.id);
                  const isSelected = selectedRight === item.id;
                  const isMismatch = mismatchPair?.right === item.id;
                  return (
                    <motion.button
                      key={`right-${item.id}`}
                      onClick={() => handleRightClick(item.id)}
                      disabled={isMatched}
                      className={`w-full px-3 py-3 rounded-xl text-sm font-medium text-center transition-all duration-200 ${
                        isMatched
                          ? 'bg-mint-light text-mint border-2 border-mint'
                          : isMismatch
                            ? 'bg-pink-light text-pink border-2 border-pink'
                            : isSelected
                              ? 'bg-sky-light text-sky border-2 border-sky'
                              : 'bg-white text-text border-2 border-sky-light/30 hover:border-sky/50'
                      }`}
                    >
                      {item.text}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Reset button */}
            <div className="text-center">
              <button
                onClick={initMatching}
                className="flex items-center gap-1.5 mx-auto px-5 py-2.5 bg-sky-light text-sky rounded-xl font-medium hover:bg-sky hover:text-white transition-all"
              >
                <RotateCcw size={16} />
                重新开始
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
