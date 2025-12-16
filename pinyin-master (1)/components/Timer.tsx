import React from 'react';

interface TimerProps {
  timeLeft: number;
  totalTime: number;
}

export const Timer: React.FC<TimerProps> = ({ timeLeft, totalTime }) => {
  const percentage = (timeLeft / totalTime) * 100;
  
  // Determine color based on urgency
  let colorClass = "text-cyan-400";
  if (percentage < 30) colorClass = "text-red-500 animate-pulse";
  else if (percentage < 60) colorClass = "text-yellow-400";

  return (
    <div className="flex flex-col items-center justify-center relative w-20 h-20">
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="40"
          cy="40"
          r="36"
          stroke="currentColor"
          strokeWidth="6"
          fill="transparent"
          className="text-slate-700"
        />
        <circle
          cx="40"
          cy="40"
          r="36"
          stroke="currentColor"
          strokeWidth="6"
          fill="transparent"
          strokeDasharray={226} // 2 * pi * 36
          strokeDashoffset={226 - (226 * percentage) / 100}
          className={`${colorClass} transition-all duration-1000 ease-linear`}
          strokeLinecap="round"
        />
      </svg>
      <div className={`absolute text-xl font-bold ${colorClass}`}>
        {timeLeft}s
      </div>
    </div>
  );
};