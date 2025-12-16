import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameStage, WordItem, LEVEL_CONFIGS } from './types';
import { generateWordsForLevel } from './services/geminiService';
import { audioService } from './services/audioService';
import { ProgressBar } from './components/ProgressBar';
import { Timer } from './components/Timer';

const App: React.FC = () => {
  const [stage, setStage] = useState<GameStage>(GameStage.MENU);
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0);
  const [words, setWords] = useState<WordItem[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [isShake, setIsShake] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  const currentLevelConfig = LEVEL_CONFIGS[currentLevelIndex];

  // --- Game Logic Loops ---

  const startLevel = useCallback(async (levelIdx: number) => {
    setIsLoading(true);
    setStage(GameStage.LOADING_LEVEL);
    
    try {
      const config = LEVEL_CONFIGS[levelIdx];
      const newWords = await generateWordsForLevel(config.levelNumber, config.wordCount);
      setWords(newWords);
      setCurrentWordIndex(0);
      setInputValue('');
      setTimeLeft(config.timeLimit);
      setStage(GameStage.PLAYING);
      
      // Focus input after render
      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (error) {
      console.error("Failed to start level", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleNextLevel = () => {
    if (currentLevelIndex < LEVEL_CONFIGS.length - 1) {
      setCurrentLevelIndex(prev => prev + 1);
      startLevel(currentLevelIndex + 1);
    } else {
      setStage(GameStage.VICTORY);
      audioService.playLevelComplete();
    }
  };

  const handleRetryLevel = () => {
    startLevel(currentLevelIndex);
  };

  const handleRestartGame = () => {
    setCurrentLevelIndex(0);
    setStage(GameStage.MENU);
  };

  // --- Timer Effect ---
  useEffect(() => {
    if (stage === GameStage.PLAYING && timeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setStage(GameStage.GAME_OVER);
            audioService.playError();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage, timeLeft]);

  // --- Input Handling ---
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && stage === GameStage.PLAYING) {
      checkAnswer();
    }
  };

  const checkAnswer = () => {
    const currentWord = words[currentWordIndex];
    const userInput = inputValue.trim().toLowerCase();
    const target = currentWord.target.toLowerCase();

    if (userInput === target) {
      // Correct
      audioService.playSuccess();
      setInputValue('');
      
      if (currentWordIndex + 1 >= words.length) {
        // Level Complete
        setStage(GameStage.LEVEL_COMPLETE);
        audioService.playLevelComplete();
      } else {
        // Next Word
        setCurrentWordIndex(prev => prev + 1);
      }
    } else {
      // Incorrect
      audioService.playError();
      setIsShake(true);
      setTimeout(() => setIsShake(false), 500);
    }
  };

  // --- Renders ---

  if (stage === GameStage.MENU) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="max-w-md w-full text-center space-y-8">
          <h1 className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600 mb-2">
            拼音大師
          </h1>
          <p className="text-slate-300 text-lg">
            輸入拼音，挑戰時限，掌握聲調。
          </p>
          
          <div className="grid gap-4 mt-8">
            {LEVEL_CONFIGS.map((level) => (
              <div key={level.levelNumber} className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 flex justify-between items-center">
                <div className="text-left">
                  <h3 className="text-xl font-bold text-white">第 {level.levelNumber} 關</h3>
                  <p className="text-sm text-slate-400">{level.timeLimit} 秒 • {level.wordCount} 個詞彙</p>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => startLevel(0)}
            className="w-full py-4 px-8 bg-cyan-600 hover:bg-cyan-500 text-white text-xl font-bold rounded-full shadow-lg shadow-cyan-500/30 transition-all transform hover:scale-105 active:scale-95"
          >
            開始遊戲
          </button>
        </div>
      </div>
    );
  }

  if (stage === GameStage.LOADING_LEVEL || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-xl text-cyan-400 animate-pulse">正在生成第 {currentLevelConfig.levelNumber} 關...</p>
      </div>
    );
  }

  if (stage === GameStage.PLAYING) {
    const currentWord = words[currentWordIndex];
    
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-slate-900">
        <div className="w-full max-w-2xl bg-slate-800/80 backdrop-blur-sm rounded-3xl p-8 shadow-2xl border border-slate-700">
          
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div className="flex flex-col">
              <span className="text-slate-400 text-sm uppercase tracking-wider">第 {currentLevelConfig.levelNumber} 關</span>
              <h2 className="text-2xl font-bold text-white">挑戰</h2>
            </div>
            <Timer timeLeft={timeLeft} totalTime={currentLevelConfig.timeLimit} />
          </div>

          {/* Progress */}
          <ProgressBar current={currentWordIndex} total={words.length} label="完成進度" />

          {/* Word Display */}
          <div className="flex flex-col items-center justify-center py-10 space-y-4">
            <div className="text-8xl md:text-9xl font-chinese font-bold text-white drop-shadow-lg">
              {currentWord?.hanzi}
            </div>
            <div className="text-3xl text-cyan-300 font-medium opacity-80">
              {currentWord?.pinyin}
            </div>
          </div>

          {/* Input Area */}
          <div className={`relative w-full max-w-md mx-auto ${isShake ? 'shake' : ''}`}>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="輸入拼音..."
              className="w-full bg-slate-900/50 border-2 border-slate-600 focus:border-cyan-500 text-center text-3xl py-4 rounded-xl text-white placeholder-slate-600 outline-none transition-all"
              autoComplete="off"
              autoFocus
            />
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-500 text-sm hidden md:block">
              按 Enter 鍵提交 ↵
            </div>
          </div>
          
          <div className="mt-4 text-center text-slate-500 text-sm">
             提示：輸入 "{currentWord?.target}"
          </div>
        </div>
      </div>
    );
  }

  if (stage === GameStage.LEVEL_COMPLETE) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-slate-900">
        <div className="max-w-md w-full bg-slate-800 rounded-3xl p-8 text-center shadow-2xl border border-green-500/30">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-4xl font-bold text-white mb-2">關卡完成！</h2>
          <p className="text-slate-300 mb-8">你成功通過了第 {currentLevelConfig.levelNumber} 關。準備好接受下一個挑戰了嗎？</p>
          
          <button
            onClick={handleNextLevel}
            className="w-full py-4 px-8 bg-green-600 hover:bg-green-500 text-white text-xl font-bold rounded-xl shadow-lg transition-all transform hover:scale-105"
          >
            下一關 ➔
          </button>
        </div>
      </div>
    );
  }

  if (stage === GameStage.GAME_OVER) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-slate-900">
        <div className="max-w-md w-full bg-slate-800 rounded-3xl p-8 text-center shadow-2xl border border-red-500/30">
          <div className="text-6xl mb-4">⏰</div>
          <h2 className="text-4xl font-bold text-white mb-2">時間到！</h2>
          <p className="text-slate-300 mb-8">第 {currentLevelConfig.levelNumber} 關時間耗盡。別灰心，再試一次！</p>
          
          <div className="space-y-4">
            <button
              onClick={handleRetryLevel}
              className="w-full py-3 px-6 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition-all"
            >
              重試 ↻
            </button>
            <button
              onClick={handleRestartGame}
              className="w-full py-3 px-6 bg-transparent border border-slate-600 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition-all"
            >
              返回菜單
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === GameStage.VICTORY) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gradient-to-t from-slate-900 to-indigo-900">
        <div className="max-w-lg w-full text-center space-y-6">
          <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-amber-500 mb-2">
            恭喜通關！
          </h1>
          <p className="text-2xl text-white font-light">
            你是真正的 <span className="font-bold text-cyan-400">拼音大師</span>。
          </p>
          
          <div className="p-8 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 mt-8">
            <p className="text-slate-200">已成功完成所有關卡。</p>
          </div>

          <button
            onClick={handleRestartGame}
            className="mt-12 py-4 px-12 bg-white text-indigo-900 text-xl font-bold rounded-full shadow-xl hover:shadow-2xl hover:bg-slate-100 transition-all transform hover:-translate-y-1"
          >
            再玩一次
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default App;