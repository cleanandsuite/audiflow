import React from 'react';
import { cn } from '@/lib/utils';
import { Mic, Volume2, Check, AlertCircle } from 'lucide-react';

export const StatusIndicator = ({ 
  micEnabled = false, 
  tabAudioEnabled = false, 
  isRecording = false,
  error = null,
  className 
}) => {
  return (
    <div className={cn("flex items-center gap-4", className)}>
      {/* Microphone status */}
      <div className="flex items-center gap-1.5">
        <div className={cn(
          "w-2 h-2 rounded-full transition-colors duration-200",
          micEnabled ? "bg-success" : "bg-muted-foreground/30"
        )} />
        <Mic className={cn(
          "w-4 h-4 transition-colors duration-200",
          micEnabled ? "text-foreground" : "text-muted-foreground"
        )} />
        <span className="text-xs text-muted-foreground">Mic</span>
      </div>

      {/* Tab audio status */}
      <div className="flex items-center gap-1.5">
        <div className={cn(
          "w-2 h-2 rounded-full transition-colors duration-200",
          tabAudioEnabled ? "bg-success" : "bg-muted-foreground/30"
        )} />
        <Volume2 className={cn(
          "w-4 h-4 transition-colors duration-200",
          tabAudioEnabled ? "text-foreground" : "text-muted-foreground"
        )} />
        <span className="text-xs text-muted-foreground">Tab</span>
      </div>

      {/* Recording indicator */}
      {isRecording && (
        <div className="flex items-center gap-1.5 ml-auto">
          <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
          <span className="text-xs text-destructive font-medium">REC</span>
        </div>
      )}

      {/* Error indicator */}
      {error && (
        <div className="flex items-center gap-1.5 ml-auto text-destructive">
          <AlertCircle className="w-4 h-4" />
          <span className="text-xs">{error}</span>
        </div>
      )}
    </div>
  );
};

export default StatusIndicator;
