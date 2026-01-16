import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';

export const AudioMeter = ({ level = 0, isActive = false, label, className }) => {
  const bars = 8;
  
  const activeBarCount = useMemo(() => {
    return Math.floor((level / 100) * bars);
  }, [level]);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <span className="text-xs text-muted-foreground font-medium">{label}</span>
      )}
      <div className="flex items-end gap-0.5 h-6">
        {Array.from({ length: bars }).map((_, index) => {
          const isActiveBar = index < activeBarCount && isActive;
          const barHeight = 8 + (index * 2);
          
          let colorClass = 'bg-muted';
          if (isActiveBar) {
            if (index < 3) colorClass = 'bg-meter-low';
            else if (index < 6) colorClass = 'bg-meter-mid';
            else colorClass = 'bg-meter-high';
          }
          
          return (
            <div
              key={index}
              className={cn(
                "w-1.5 rounded-full transition-all duration-150",
                colorClass,
                isActive && `animate-meter-bounce meter-bar-${index + 1}`
              )}
              style={{ 
                height: `${barHeight}px`,
                animationPlayState: isActive ? 'running' : 'paused'
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

export default AudioMeter;
