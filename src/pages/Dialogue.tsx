import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  Mic,
  Volume2,
  Play,
  ChevronRight,
  Check,
  X,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import dialoguesData from '../data/dialogues.json';
import { useProgressStore } from '../store/useProgressStore';
import { useSpeech } from '../hooks/useSpeech';

type DialogueLine = {
  speaker: string;
  text: string;
};

type Dialogue = {
  id: string;
  scene: string;
  title: string;
  lines: DialogueLine[];
};

const SCENE_NAMES: Record<string, string> = {
  phone: '📞 接听电话',
  schedule: '📅 安排会议',
  visitor: '🤝 接待访客',
  email: '📧 邮件跟进',
  complaint: '💢 处理投诉',
  meeting: '👥 项目会议',
  travel: '✈️ 出差安排',
  reminder: '⏰ 提醒通知',
};

type Mode = 'browse' | 'roleplay';

const dialogues = dialoguesData as Dialogue[];

function wordAccuracy(expected: string, actual: string): number {
  const expWords = expected.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
  const actWords = actual.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
  if (expWords.length === 0) return 0;

  let matches = 0;
  const remaining = [...actWords];
  for (const word of expWords) {
    const idx = remaining.findIndex((w) => w === word);
    if (idx !== -1) {
      matches++;
      remaining.splice(idx, 1);
    }
  }
  return matches / expWords.length;
}

export function Dialogue() {
  const { speak, stopSpeaking, startListening, isSpeaking, supported: speechSupported } = useSpeech();
  const completedItems = useProgressStore((s) => s.completedItems);
  const completeItem = useProgressStore((s) => s.completeItem);
  const addStar = useProgressStore((s) => s.addStar);
  const updateModuleProgress = useProgressStore((s) => s.updateModuleProgress);
  const checkIn = useProgressStore((s) => s.checkIn);

  const [mode, setMode] = useState<Mode>('browse');
  const [selectedScene, setSelectedScene] = useState<string>('all');

  // --- Browse state ---
  const [browseDialogueIdx, setBrowseDialogueIdx] = useState(0);

  // --- Roleplay state ---
  const [roleplayDialogue, setRoleplayDialogue] = useState<Dialogue | null>(null);
  const [roleplayLineIdx, setRoleplayLineIdx] = useState(0);
  const [roleplayResult, setRoleplayResult] = useState<{
    accuracy: number;
    transcript: string;
    expected: string;
  } | null>(null);
  const [roleplayFeedback, setRoleplayFeedback] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const scenes = useMemo(() => {
    const s = new Set(dialogues.map((d) => d.scene));
    return Array.from(s);
  }, []);

  const filteredDialogues = useMemo(() => {
    if (selectedScene === 'all') return dialogues;
    return dialogues.filter((d) => d.scene === selectedScene);
  }, [selectedScene]);

  const totalItems = dialogues.length;
  const completedDialogueIds = completedItems.filter((id) => id.startsWith('dialogue-'));
  const progressPercent = totalItems > 0 ? Math.round((completedDialogueIds.length / totalItems) * 100) : 0;

  useMemo(() => {
    updateModuleProgress('dialogue', progressPercent);
  }, [progressPercent, updateModuleProgress]);

  const handleComplete = useCallback(
    (id: string) => {
      const itemId = `dialogue-${id}`;
      completeItem(itemId);
      addStar();
      checkIn();
    },
    [completeItem, addStar, checkIn]
  );

  const handleSpeakLine = useCallback(
    (text: string) => {
      if (speechSupported) speak(text);
    },
    [speak, speechSupported]
  );

  // --- Roleplay logic ---
  const startRoleplay = useCallback(
    (dialogue: Dialogue) => {
      setRoleplayDialogue(dialogue);
      setRoleplayLineIdx(0);
      setRoleplayResult(null);
      setRoleplayFeedback('');
      // Auto-speak the first line if it's NOT "You"
      if (dialogue.lines[0] && dialogue.lines[0].speaker !== 'You') {
        setTimeout(() => speak(dialogue.lines[0].text), 500);
      }
    },
    [speak]
  );

  const handleRoleplayListen = useCallback(async () => {
    if (!roleplayDialogue || isProcessing) return;
    const currentLine = roleplayDialogue.lines[roleplayLineIdx];
    if (!currentLine || currentLine.speaker !== 'You') return;

    setIsProcessing(true);
    try {
      const transcript = await startListening('en-US');
      const accuracy = wordAccuracy(currentLine.text, transcript);
      setRoleplayResult({ accuracy, transcript, expected: currentLine.text });

      if (accuracy >= 0.7) {
        setRoleplayFeedback('说得不错！');
        handleComplete(roleplayDialogue.id);
      } else if (accuracy >= 0.4) {
        setRoleplayFeedback('还需练习，再试试！');
      } else {
        setRoleplayFeedback('继续加油！');
      }
    } catch (err) {
      setRoleplayFeedback('语音识别失败，请检查浏览器权限');
    } finally {
      setIsProcessing(false);
    }
  }, [roleplayDialogue, roleplayLineIdx, startListening, isProcessing, handleComplete]);

  const advanceRoleplay = useCallback(() => {
    if (!roleplayDialogue) return;
    const nextIdx = roleplayLineIdx + 1;
    if (nextIdx >= roleplayDialogue.lines.length) {
      // Dialogue complete
      handleComplete(roleplayDialogue.id);
      setRoleplayFeedback('对话完成！太棒了！');
      return;
    }
    setRoleplayLineIdx(nextIdx);
    setRoleplayResult(null);
    setRoleplayFeedback('');

    const nextLine = roleplayDialogue.lines[nextIdx];
    if (nextLine && nextLine.speaker !== 'You') {
      setTimeout(() => speak(nextLine.text), 400);
    }
  }, [roleplayDialogue, roleplayLineIdx, speak, handleComplete]);

  const currentBrowseDialogue = filteredDialogues[browseDialogueIdx];

  const tabs: { key: Mode; label: string; icon: string }[] = [
    { key: 'browse', label: '对话浏览', icon: '💬' },
    { key: 'roleplay', label: '角色扮演', icon: '🎤' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-1">
          <MessageCircle className="text-mint" size={28} />
          <h1 className="text-2xl font-bold text-text">情景对话</h1>
        </div>
        <p className="text-text-light text-sm mb-3">练习真实商务场景对话</p>
        <div className="w-full h-2 bg-mint-light/50 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-mint to-mint rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
        <p className="text-xs text-text-light mt-1">
          进度 {progressPercent}% ({completedDialogueIds.length}/{totalItems})
        </p>
      </motion.div>

      {/* Mode tabs */}
      <div className="flex bg-white rounded-2xl p-1 shadow-sm border border-mint-light/30">
        {tabs.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => {
              setMode(key);
              if (key === 'roleplay') {
                setRoleplayDialogue(null);
                setRoleplayLineIdx(0);
                setRoleplayResult(null);
                setRoleplayFeedback('');
              }
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              mode === key
                ? 'bg-mint text-white shadow-sm'
                : 'text-text-light hover:text-text hover:bg-mint-light/30'
            }`}
          >
            <span>{icon}</span>
            {label}
          </button>
        ))}
      </div>

      {/* Scene filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedScene('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
            selectedScene === 'all'
              ? 'bg-mint text-white'
              : 'bg-white text-text-light hover:bg-mint-light/50 border border-mint-light/30'
          }`}
        >
          全部场景
        </button>
        {scenes.map((scene) => (
          <button
            key={scene}
            onClick={() => setSelectedScene(scene)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
              selectedScene === scene
                ? 'bg-mint text-white'
                : 'bg-white text-text-light hover:bg-mint-light/50 border border-mint-light/30'
            }`}
          >
            {SCENE_NAMES[scene] || scene}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* BROWSE MODE */}
        {mode === 'browse' && (
          <motion.div
            key="browse"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {filteredDialogues.length === 0 ? (
              <div className="text-center py-12 text-text-light">该场景暂无对话</div>
            ) : (
              <>
                {/* Dialogue selector */}
                <div className="flex flex-wrap gap-2 justify-center">
                  {filteredDialogues.map((dialogue, idx) => (
                    <button
                      key={dialogue.id}
                      onClick={() => setBrowseDialogueIdx(idx)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                        idx === browseDialogueIdx
                          ? 'bg-mint text-white shadow-sm'
                          : 'bg-white text-text-light border border-mint-light/30 hover:bg-mint-light/30'
                      }`}
                    >
                      {dialogue.title}
                    </button>
                  ))}
                </div>

                {/* Current dialogue */}
                {currentBrowseDialogue && (
                  <div className="bg-white rounded-2xl p-6 shadow-sm border border-mint-light/30 space-y-3">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-xs px-3 py-1 rounded-full bg-mint-light text-mint font-medium">
                        {SCENE_NAMES[currentBrowseDialogue.scene] || currentBrowseDialogue.scene}
                      </span>
                      <h2 className="text-lg font-bold text-text">{currentBrowseDialogue.title}</h2>
                    </div>

                    <div className="space-y-2">
                      {currentBrowseDialogue.lines.map((line, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className={`flex gap-3 ${
                            line.speaker === 'You'
                              ? 'justify-end'
                              : 'justify-start'
                          }`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-3 group relative ${
                              line.speaker === 'You'
                                ? 'bg-mint-light text-text rounded-br-md'
                                : 'bg-sky-light text-text rounded-bl-md'
                            }`}
                          >
                            <p className="text-xs font-semibold text-text-light/70 mb-0.5">
                              {line.speaker}
                            </p>
                            <p className="text-sm leading-relaxed">{line.text}</p>
                            <button
                              onClick={() => handleSpeakLine(line.text)}
                              disabled={!speechSupported}
                              className={`absolute -right-2 -top-2 p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all ${
                                isSpeaking
                                  ? 'bg-mint text-white'
                                  : 'bg-white text-sky shadow-sm hover:bg-sky hover:text-white'
                              }`}
                              title="点击朗读"
                            >
                              <Volume2 size={14} />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}

        {/* ROLEPLAY MODE */}
        {mode === 'roleplay' && (
          <motion.div
            key="roleplay"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {!roleplayDialogue ? (
              /* Scene selection */
              <div className="space-y-3">
                <p className="text-center text-text-light text-sm">选择一个对话开始练习</p>
                {filteredDialogues.map((dialogue) => (
                  <motion.button
                    key={dialogue.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => startRoleplay(dialogue)}
                    className="w-full text-left bg-white rounded-2xl p-5 shadow-sm border border-mint-light/30 hover:border-mint/50 transition-all"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-mint-light text-mint font-medium">
                        {SCENE_NAMES[dialogue.scene] || dialogue.scene}
                      </span>
                      <Play size={16} className="text-mint" />
                    </div>
                    <p className="font-semibold text-text">{dialogue.title}</p>
                    <p className="text-xs text-text-light mt-1">
                      {dialogue.lines.length} 句对话
                    </p>
                  </motion.button>
                ))}
                {filteredDialogues.length === 0 && (
                  <div className="text-center py-12 text-text-light">该场景暂无对话</div>
                )}
              </div>
            ) : (
              /* Active roleplay */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-text">{roleplayDialogue.title}</p>
                    <p className="text-xs text-text-light">
                      进度: {roleplayLineIdx + 1} / {roleplayDialogue.lines.length}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setRoleplayDialogue(null);
                      setRoleplayLineIdx(0);
                      setRoleplayResult(null);
                      setRoleplayFeedback('');
                      stopSpeaking();
                    }}
                    className="px-3 py-1.5 text-sm rounded-xl bg-pink-light text-pink hover:bg-pink hover:text-white transition-all"
                  >
                    退出
                  </button>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-mint-light/50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-mint rounded-full transition-all duration-300"
                    style={{
                      width: `${((roleplayLineIdx) / roleplayDialogue.lines.length) * 100}%`,
                    }}
                  />
                </div>

                {/* Current line display */}
                <AnimatePresence mode="wait">
                  {roleplayLineIdx < roleplayDialogue.lines.length ? (
                    <motion.div
                      key={roleplayLineIdx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-white rounded-2xl p-6 shadow-sm border border-mint-light/30 space-y-4"
                    >
                      {(() => {
                        const line = roleplayDialogue.lines[roleplayLineIdx];
                        const isYouLine = line.speaker === 'You';

                        return (
                          <>
                            {/* Other speaker's line */}
                            {!isYouLine && (
                              <div className="text-center space-y-3">
                                <p className="text-xs font-semibold text-text-light">
                                  {line.speaker} 说:
                                </p>
                                <div className="bg-sky-light/50 rounded-2xl px-5 py-4 inline-block">
                                  <p className="text-text text-lg">{line.text}</p>
                                </div>
                                <div className="flex gap-2 justify-center">
                                  <button
                                    onClick={() => handleSpeakLine(line.text)}
                                    className="flex items-center gap-1.5 px-4 py-2 bg-sky-light text-sky rounded-xl font-medium hover:bg-sky hover:text-white transition-all"
                                  >
                                    <Volume2 size={16} />
                                    {isSpeaking ? '播放中...' : '再次播放'}
                                  </button>
                                  <button
                                    onClick={advanceRoleplay}
                                    className="flex items-center gap-1.5 px-4 py-2 bg-mint-light text-mint rounded-xl font-medium hover:bg-mint hover:text-white transition-all"
                                  >
                                    继续
                                    <ChevronRight size={16} />
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Your line - speak */}
                            {isYouLine && (
                              <div className="text-center space-y-3">
                                <p className="text-xs font-semibold text-mint">轮到你了！</p>
                                <p className="text-text-light text-sm mb-2">
                                  请朗读: "{line.text}"
                                </p>

                                {!roleplayResult ? (
                                  <button
                                    onClick={handleRoleplayListen}
                                    disabled={isProcessing || !recognitionSupported}
                                    className={`flex items-center gap-2 mx-auto px-6 py-4 rounded-2xl font-semibold text-white transition-all ${
                                      isProcessing
                                        ? 'bg-mint cursor-wait'
                                        : 'bg-pink hover:bg-pink/90 hover:shadow-lg active:scale-95'
                                    } disabled:opacity-50`}
                                  >
                                    {isProcessing ? (
                                      <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        正在听...
                                      </>
                                    ) : (
                                      <>
                                        <Mic size={20} />
                                        点击开始说话
                                      </>
                                    )}
                                  </button>
                                ) : (
                                  <div className="space-y-3">
                                    {/* Result */}
                                    <div
                                      className={`rounded-2xl p-4 ${
                                        roleplayResult.accuracy >= 0.7
                                          ? 'bg-mint-light/50 border border-mint/30'
                                          : 'bg-pink-light/50 border border-pink/30'
                                      }`}
                                    >
                                      <p className="text-xs text-text-light mb-1">你说的:</p>
                                      <p className="text-text font-medium">
                                        "{roleplayResult.transcript || '(未识别到语音)'}"
                                      </p>
                                      <p className="text-xs text-text-light mt-2 mb-1">期望的:</p>
                                      <p className="text-text font-medium">
                                        "{roleplayResult.expected}"
                                      </p>
                                      <p className="text-sm font-bold mt-2">
                                        准确率: {Math.round(roleplayResult.accuracy * 100)}%
                                        {roleplayResult.accuracy >= 0.7 ? (
                                          <Check size={18} className="inline ml-1 text-mint" />
                                        ) : (
                                          <X size={18} className="inline ml-1 text-pink" />
                                        )}
                                      </p>
                                      <p
                                        className={`text-sm font-medium mt-1 ${
                                          roleplayResult.accuracy >= 0.7 ? 'text-mint' : 'text-pink'
                                        }`}
                                      >
                                        {roleplayFeedback}
                                      </p>
                                    </div>

                                    <div className="flex gap-3 justify-center">
                                      <button
                                        onClick={() => {
                                          setRoleplayResult(null);
                                          setRoleplayFeedback('');
                                        }}
                                        className="flex items-center gap-1.5 px-4 py-2 bg-sky-light text-sky rounded-xl font-medium hover:bg-sky hover:text-white transition-all"
                                      >
                                        <RotateCcw size={16} />
                                        再试一次
                                      </button>
                                      <button
                                        onClick={advanceRoleplay}
                                        className="flex items-center gap-1.5 px-4 py-2 bg-mint text-white rounded-xl font-medium hover:bg-mint/90 transition-all"
                                      >
                                        下一句
                                        <ChevronRight size={16} />
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {!recognitionSupported && (
                                  <p className="text-xs text-pink flex items-center justify-center gap-1 mt-2">
                                    <AlertCircle size={12} />
                                    您的浏览器不支持语音识别
                                  </p>
                                )}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-white rounded-2xl p-8 shadow-sm border border-mint-light/30 text-center space-y-3"
                    >
                      <p className="text-4xl">🎉</p>
                      <p className="text-xl font-bold text-mint">对话完成！</p>
                      <p className="text-text-light">你已经完成了 "{roleplayDialogue.title}" 的练习</p>
                      <button
                        onClick={() => {
                          setRoleplayDialogue(null);
                          setRoleplayLineIdx(0);
                          setRoleplayResult(null);
                          setRoleplayFeedback('');
                        }}
                        className="px-6 py-2.5 bg-mint text-white rounded-xl font-medium hover:bg-mint/90 transition-all"
                      >
                        选择其他对话
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
