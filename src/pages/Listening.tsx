import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Headphones,
  Volume2,
  Check,
  X,
  ArrowRight,
  AlertCircle,
  Play,
} from 'lucide-react';
import listeningData from '../data/listening.json';
import { useProgressStore } from '../store/useProgressStore';
import { useSpeech } from '../hooks/useSpeech';

type ListeningItem = {
  id: string;
  english: string;
  chinese: string;
  category: string;
  difficulty: string;
};

const DIFFICULTY_NAMES: Record<string, string> = {
  easy: '简单',
  intermediate: '中等',
  advanced: '困难',
};

type Mode = 'dictation' | 'choice';

const items = listeningData as ListeningItem[];

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getRandomItems<T>(arr: T[], count: number): T[] {
  return shuffleArray([...arr]).slice(0, count);
}

function compareWords(expected: string, actual: string): {
  correct: string[];
  wrong: string[];
  missing: string[];
} {
  const expWords = expected.toLowerCase().replace(/[^a-z0-9\s']/g, '').split(/\s+/);
  const actWords = actual.toLowerCase().replace(/[^a-z0-9\s']/g, '').split(/\s+/);

  const correct: string[] = [];
  const wrong: string[] = [];

  // Match words preserving order
  let expIdx = 0;
  let actIdx = 0;

  while (actIdx < actWords.length && expIdx < expWords.length) {
    if (actWords[actIdx] === expWords[expIdx]) {
      correct.push(expWords[expIdx]);
      expIdx++;
      actIdx++;
    } else {
      // Check if this actual word matches a later expected word
      const laterMatch = expWords.slice(expIdx + 1).findIndex((w) => w === actWords[actIdx]);
      if (laterMatch >= 0 && laterMatch <= 2) {
        // It's a match but out of order - mark current expected as missing
        wrong.push(actWords[actIdx]);
        expIdx += laterMatch + 1;
        actIdx++;
      } else {
        wrong.push(actWords[actIdx]);
        expIdx++;
        actIdx++;
      }
    }
  }

  const missing = expWords.slice(expIdx);
  const extraWrong = actWords.slice(actIdx);
  wrong.push(...extraWrong);

  return { correct, wrong, missing };
}

export function Listening() {
  const { speak, isSpeaking, supported: speechSupported } = useSpeech();
  const completedItems = useProgressStore((s) => s.completedItems);
  const completeItem = useProgressStore((s) => s.completeItem);
  const addStar = useProgressStore((s) => s.addStar);
  const updateModuleProgress = useProgressStore((s) => s.updateModuleProgress);
  const checkIn = useProgressStore((s) => s.checkIn);

  const [mode, setMode] = useState<Mode>('dictation');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [speed, setSpeed] = useState<number>(1);

  // --- Dictation state ---
  const [dictationItem, setDictationItem] = useState<ListeningItem | null>(null);
  const [dictationInput, setDictationInput] = useState('');
  const [dictationResult, setDictationResult] = useState<{
    correct: string[];
    wrong: string[];
    missing: string[];
  } | null>(null);
  const [dictationScore, setDictationScore] = useState({ correct: 0, total: 0 });

  // --- Multiple choice state ---
  const [choiceItem, setChoiceItem] = useState<ListeningItem | null>(null);
  const [choiceOptions, setChoiceOptions] = useState<string[]>([]);
  const [choiceSelected, setChoiceSelected] = useState<number | null>(null);
  const [choiceResult, setChoiceResult] = useState<'correct' | 'incorrect' | null>(null);
  const [choiceScore, setChoiceScore] = useState({ correct: 0, total: 0 });

  const filteredItems = useMemo(() => {
    if (difficultyFilter === 'all') return items;
    return items.filter((item) => item.difficulty === difficultyFilter);
  }, [difficultyFilter]);

  const totalItems = items.length;
  const completedListeningIds = completedItems.filter((id) => id.startsWith('listening-'));
  const progressPercent = totalItems > 0 ? Math.round((completedListeningIds.length / totalItems) * 100) : 0;

  useMemo(() => {
    updateModuleProgress('listening', progressPercent);
  }, [progressPercent, updateModuleProgress]);

  const handleComplete = useCallback(
    (id: string) => {
      const itemId = `listening-${id}`;
      completeItem(itemId);
      addStar();
      checkIn();
    },
    [completeItem, addStar, checkIn]
  );

  const handleSpeak = useCallback(
    (text: string, rate?: number) => {
      if (speechSupported) speak(text, rate || speed);
    },
    [speak, speechSupported, speed]
  );

  // --- Dictation logic ---
  const pickDictationItem = useCallback(() => {
    const pool = filteredItems.length > 0 ? filteredItems : items;
    const item = getRandomItems(pool, 1)[0];
    setDictationItem(item);
    setDictationInput('');
    setDictationResult(null);
    // Auto-speak
    setTimeout(() => handleSpeak(item.english), 400);
  }, [filteredItems, handleSpeak]);

  const checkDictation = useCallback(() => {
    if (!dictationItem) return;
    const result = compareWords(dictationItem.english, dictationInput);
    setDictationResult(result);
    setDictationScore((s) => ({
      correct: s.correct + (result.wrong.length === 0 && result.missing.length === 0 ? 1 : 0),
      total: s.total + 1,
    }));
    if (result.wrong.length === 0 && result.missing.length === 0) {
      handleComplete(dictationItem.id);
    }
  }, [dictationItem, dictationInput, handleComplete]);

  // --- Multiple choice logic ---
  const pickChoiceItem = useCallback(() => {
    const pool = filteredItems.length > 0 ? filteredItems : items;
    const item = getRandomItems(pool, 1)[0];
    const others = pool.filter((i) => i.id !== item.id);
    const wrongOptions = getRandomItems(others, 2).map((i) => i.chinese);
    const options = shuffleArray([item.chinese, ...wrongOptions]);
    setChoiceItem(item);
    setChoiceOptions(options);
    setChoiceSelected(null);
    setChoiceResult(null);
    setTimeout(() => handleSpeak(item.english), 400);
  }, [filteredItems, handleSpeak]);

  const handleChoiceSelect = useCallback(
    (idx: number) => {
      if (choiceResult || !choiceItem) return;
      setChoiceSelected(idx);
      const isCorrect = choiceOptions[idx] === choiceItem.chinese;
      setChoiceResult(isCorrect ? 'correct' : 'incorrect');
      setChoiceScore((s) => ({
        correct: s.correct + (isCorrect ? 1 : 0),
        total: s.total + 1,
      }));
      if (isCorrect) {
        handleComplete(choiceItem.id);
      }
    },
    [choiceItem, choiceOptions, choiceResult, handleComplete]
  );

  const switchMode = useCallback(
    (newMode: Mode) => {
      setMode(newMode);
      if (newMode === 'dictation') pickDictationItem();
      if (newMode === 'choice') pickChoiceItem();
    },
    [pickDictationItem, pickChoiceItem]
  );

  const speeds = [
    { label: '0.5x', value: 0.5 },
    { label: '0.75x', value: 0.75 },
    { label: '1x', value: 1 },
    { label: '1.25x', value: 1.25 },
  ];

  const tabs: { key: Mode; label: string; icon: string }[] = [
    { key: 'dictation', label: '听写模式', icon: '👂' },
    { key: 'choice', label: '选择模式', icon: '📝' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-1">
          <Headphones className="text-pink" size={28} />
          <h1 className="text-2xl font-bold text-text">听力训练</h1>
        </div>
        <p className="text-text-light text-sm mb-3">练习英语听力理解能力</p>
        <div className="w-full h-2 bg-pink-light/50 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-pink to-pink rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
        <p className="text-xs text-text-light mt-1">
          进度 {progressPercent}% ({completedListeningIds.length}/{totalItems})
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
            <span>{icon}</span>
            {label}
          </button>
        ))}
      </div>

      {/* Difficulty filter + Speed control */}
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setDifficultyFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
              difficultyFilter === 'all'
                ? 'bg-pink text-white'
                : 'bg-white text-text-light hover:bg-pink-light/50 border border-pink-light/30'
            }`}
          >
            全部
          </button>
          {(['easy', 'intermediate', 'advanced'] as const).map((diff) => (
            <button
              key={diff}
              onClick={() => setDifficultyFilter(diff)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
                difficultyFilter === diff
                  ? 'bg-pink text-white'
                  : 'bg-white text-text-light hover:bg-pink-light/50 border border-pink-light/30'
              }`}
            >
              {DIFFICULTY_NAMES[diff]}
            </button>
          ))}
        </div>

        {/* Speed selector */}
        <div className="flex gap-1 bg-white rounded-xl p-0.5 border border-pink-light/30">
          {speeds.map((s) => (
            <button
              key={s.value}
              onClick={() => setSpeed(s.value)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                speed === s.value
                  ? 'bg-sky text-white'
                  : 'text-text-light hover:bg-sky-light/50'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* DICTATION MODE */}
        {mode === 'dictation' && dictationItem && (
          <motion.div
            key="dictation"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {/* Score */}
            <div className="flex justify-center gap-6 text-sm">
              <span className="bg-mint-light text-mint px-4 py-1.5 rounded-full font-medium">
                <Check size={14} className="inline mr-1" />
                正确: {dictationScore.correct}
              </span>
              <span className="bg-pink-light text-pink px-4 py-1.5 rounded-full font-medium">
                总计: {dictationScore.total}
              </span>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-pink-light/30 space-y-5">
              {/* Play controls */}
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => handleSpeak(dictationItem.english)}
                  disabled={!speechSupported}
                  className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-semibold text-white transition-all ${
                    isSpeaking
                      ? 'bg-sky'
                      : 'bg-pink hover:bg-pink/90 hover:shadow-lg'
                  }`}
                >
                  <Volume2 size={20} />
                  {isSpeaking ? '播放中...' : '播放 (收听)'}
                </button>
                <span className="text-xs text-text-light">
                  {speed}x 速度
                </span>
              </div>

              {!speechSupported && (
                <p className="text-xs text-pink flex items-center justify-center gap-1">
                  <AlertCircle size={12} />
                  浏览器不支持语音合成，请查看下方原文进行听写练习
                </p>
              )}

              {/* Input area */}
              <div>
                <label className="text-sm font-medium text-text-light block mb-2">
                  输入你听到的句子:
                </label>
                <input
                  type="text"
                  value={dictationInput}
                  onChange={(e) => {
                    setDictationInput(e.target.value);
                    if (dictationResult) setDictationResult(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && dictationInput.trim()) checkDictation();
                  }}
                  disabled={!!dictationResult?.wrong.length === false && !!dictationResult?.missing.length === false && !!dictationResult}
                  placeholder="在此输入..."
                  className="w-full px-4 py-3 rounded-xl border-2 border-pink-light/50 text-text outline-none focus:border-pink transition-all"
                  autoFocus
                />
              </div>

              <div className="flex justify-center gap-3">
                {(!dictationResult || dictationResult.wrong.length > 0 || dictationResult.missing.length > 0) && (
                  <button
                    onClick={checkDictation}
                    disabled={!dictationInput.trim()}
                    className="px-5 py-2.5 bg-pink text-white rounded-xl font-medium hover:bg-pink/90 disabled:opacity-40 transition-all"
                  >
                    提交
                  </button>
                )}
                <button
                  onClick={pickDictationItem}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-sky-light text-sky rounded-xl font-medium hover:bg-sky hover:text-white transition-all"
                >
                  {dictationResult?.wrong.length === 0 && dictationResult?.missing.length === 0 && dictationResult ? '下一题' : '换一题'}
                  <ArrowRight size={16} />
                </button>
              </div>

              {/* Result display */}
              <AnimatePresence>
                {dictationResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl p-4 border space-y-3"
                  >
                    {dictationResult.wrong.length === 0 && dictationResult.missing.length === 0 ? (
                      <div className="text-center text-mint font-semibold">
                        <Check size={20} className="inline mr-1" />
                        完全正确！
                      </div>
                    ) : (
                      <>
                        <div className="text-center text-pink font-semibold text-sm">
                          <X size={16} className="inline mr-1" />
                          还有改进空间
                        </div>
                        <div>
                          <p className="text-xs text-text-light mb-1">正确答案:</p>
                          <p className="text-sm font-medium text-mint">{dictationItem.english}</p>
                        </div>
                      </>
                    )}

                    {/* Word-level comparison */}
                    <div className="flex flex-wrap gap-1">
                      {dictationItem.english
                        .toLowerCase()
                        .replace(/[^a-z0-9\s']/g, '')
                        .split(/\s+/)
                        .map((word, idx) => {
                          const isCorrect = dictationResult.correct.includes(word);
                          const isMissing = dictationResult.missing.includes(word);
                          return (
                            <span
                              key={idx}
                              className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                                isCorrect
                                  ? 'bg-mint-light text-mint'
                                  : isMissing
                                    ? 'bg-pink-light text-pink'
                                    : 'bg-mint-light text-mint'
                              }`}
                            >
                              {word}
                            </span>
                          );
                        })}
                    </div>
                    <p className="text-xs text-text-light/70">
                      绿色 = 正确, 红色 = 遗漏/错误
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* MULTIPLE CHOICE MODE */}
        {mode === 'choice' && choiceItem && (
          <motion.div
            key="choice"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {/* Score */}
            <div className="flex justify-center gap-6 text-sm">
              <span className="bg-mint-light text-mint px-4 py-1.5 rounded-full font-medium">
                <Check size={14} className="inline mr-1" />
                正确: {choiceScore.correct}
              </span>
              <span className="bg-pink-light text-pink px-4 py-1.5 rounded-full font-medium">
                总计: {choiceScore.total}
              </span>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-pink-light/30 space-y-5">
              {/* Play button */}
              <div className="flex flex-col items-center gap-3">
                <button
                  onClick={() => handleSpeak(choiceItem.english)}
                  disabled={!speechSupported}
                  className={`flex items-center gap-2 px-6 py-4 rounded-2xl font-semibold text-white transition-all ${
                    isSpeaking
                      ? 'bg-sky'
                      : 'bg-pink hover:bg-pink/90 hover:shadow-lg active:scale-95'
                  }`}
                >
                  <Play size={22} />
                  {isSpeaking ? '播放中...' : '播放音频'}
                </button>
                <p className="text-xs text-text-light">
                  请选择正确的中文翻译 ({speed}x 速度)
                </p>
              </div>

              {!speechSupported && (
                <p className="text-xs text-pink flex items-center justify-center gap-1">
                  <AlertCircle size={12} />
                  浏览器不支持语音，句子为: "{choiceItem.english}"
                </p>
              )}

              {/* Options */}
              <div className="space-y-3">
                {choiceOptions.map((option, idx) => {
                  const isSelected = choiceSelected === idx;
                  const isCorrectOption = option === choiceItem.chinese;

                  let buttonStyle = 'bg-white border-2 border-pink-light/30 hover:border-pink/50 text-text';
                  if (isSelected && choiceResult === 'correct') {
                    buttonStyle = 'bg-mint-light border-2 border-mint text-mint';
                  } else if (isSelected && choiceResult === 'incorrect') {
                    buttonStyle = 'bg-pink-light border-2 border-pink text-pink';
                  } else if (choiceResult && isCorrectOption) {
                    buttonStyle = 'bg-mint-light border-2 border-mint text-mint';
                  }

                  return (
                    <motion.button
                      key={idx}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      onClick={() => handleChoiceSelect(idx)}
                      disabled={!!choiceResult}
                      className={`w-full text-left px-5 py-4 rounded-2xl font-medium transition-all duration-200 ${buttonStyle}`}
                    >
                      <span className="text-sm text-text-light mr-2">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {option}
                      {choiceResult && isCorrectOption && (
                        <Check size={18} className="inline ml-2 text-mint" />
                      )}
                      {isSelected && choiceResult === 'incorrect' && (
                        <X size={18} className="inline ml-2 text-pink" />
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* Next button */}
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => handleSpeak(choiceItem.english)}
                  disabled={!speechSupported}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-sky-light text-sky rounded-xl font-medium hover:bg-sky hover:text-white transition-all"
                >
                  <Volume2 size={16} />
                  再听一遍
                </button>
                <button
                  onClick={pickChoiceItem}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-mint-light text-mint rounded-xl font-medium hover:bg-mint hover:text-white transition-all"
                >
                  {choiceResult ? '下一题' : '换一题'}
                  <ArrowRight size={16} />
                </button>
              </div>

              {/* Result feedback */}
              <AnimatePresence>
                {choiceResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`text-center font-semibold ${
                      choiceResult === 'correct' ? 'text-mint' : 'text-pink'
                    }`}
                  >
                    {choiceResult === 'correct' ? (
                      <span>
                        <Check size={18} className="inline mr-1" /> 正确！
                      </span>
                    ) : (
                      <span>
                        <X size={18} className="inline mr-1" /> 正确答案是: {choiceItem.chinese}
                      </span>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
