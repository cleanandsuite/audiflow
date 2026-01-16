import React from 'react';
import { cn } from '@/lib/utils';
import { Mic, Square } from 'lucide-react';

export const RecordButton = ({ isRecording, onClick, disabled, className }) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative w-16 h-16 rounded-full flex items-center justify-center",
        "transition-all duration-300 ease-out",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        isRecording 
          ? "bg-destructive shadow-glow-recording animate-pulse-recording" 
          : "bg-primary hover:bg-primary/90 shadow-glow-primary hover:scale-105",
        className
      )}
    >
      {isRecording ? (
        <Square className="w-6 h-6 text-destructive-foreground fill-current" />
      ) : (
        <Mic className="w-7 h-7 text-primary-foreground" />
      )}
      
      {/* Ripple effect ring */}
      {isRecording && (
        <span className="absolute inset-0 rounded-full border-2 border-destructive animate-ping opacity-30" />
      )}
    </button>
  );
};

export default RecordButton;
