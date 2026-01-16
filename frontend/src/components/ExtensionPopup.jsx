import React, { useState, useEffect, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AudioMeter } from './AudioMeter';
import { RecordingTimer } from './RecordingTimer';
import { RecordButton } from './RecordButton';
import { StatusIndicator } from './StatusIndicator';
import { Download, Trash2, Play, Pause } from 'lucide-react';

export const ExtensionPopup = ({ className }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [tabAudioEnabled, setTabAudioEnabled] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [tabLevel, setTabLevel] = useState(0);
  const [recordings, setRecordings] = useState([]);
  const [error, setError] = useState(null);
  const [currentlyPlaying, setCurrentlyPlaying] = useState(null);
  
  const audioContextRef = useRef(null);
  const micStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const animationFrameRef = useRef(null);
  const analyserRef = useRef(null);

  // Simulate audio levels when recording (for demo)
  useEffect(() => {
    if (isRecording) {
      const interval = setInterval(() => {
        setMicLevel(Math.random() * 70 + 30);
        setTabLevel(Math.random() * 60 + 20);
      }, 100);
      return () => clearInterval(interval);
    } else {
      setMicLevel(0);
      setTabLevel(0);
    }
  }, [isRecording]);

  // Request microphone access
  const initializeMicrophone = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      micStreamRef.current = stream;
      setMicEnabled(true);
      setTabAudioEnabled(true); // Simulated for demo
      setError(null);
      return stream;
    } catch (err) {
      console.error('Microphone access denied:', err);
      setError('Mic access denied');
      setMicEnabled(false);
      return null;
    }
  }, []);

  // Start recording
  const startRecording = useCallback(async () => {
    setError(null);
    
    let stream = micStreamRef.current;
    if (!stream) {
      stream = await initializeMicrophone();
      if (!stream) return;
    }

    try {
      chunksRef.current = [];
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const timestamp = new Date().toLocaleTimeString();
        
        setRecordings(prev => [...prev, {
          id: Date.now(),
          url,
          blob,
          timestamp,
          duration: '00:00'
        }]);
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(100);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording:', err);
      setError('Recording failed');
    }
  }, [initializeMicrophone]);

  // Stop recording
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  // Toggle recording
  const handleRecordToggle = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  // Download recording
  const handleDownload = useCallback((recording) => {
    const a = document.createElement('a');
    a.href = recording.url;
    a.download = `recording-${recording.timestamp.replace(/:/g, '-')}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  // Delete recording
  const handleDelete = useCallback((id) => {
    setRecordings(prev => {
      const recording = prev.find(r => r.id === id);
      if (recording) {
        URL.revokeObjectURL(recording.url);
      }
      return prev.filter(r => r.id !== id);
    });
  }, []);

  // Play/Pause recording
  const handlePlayPause = useCallback((recording) => {
    if (currentlyPlaying === recording.id) {
      setCurrentlyPlaying(null);
    } else {
      setCurrentlyPlaying(recording.id);
      const audio = new Audio(recording.url);
      audio.play();
      audio.onended = () => setCurrentlyPlaying(null);
    }
  }, [currentlyPlaying]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(track => track.stop());
      }
      recordings.forEach(r => URL.revokeObjectURL(r.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Card className={cn(
      "w-80 bg-card border-border/50 shadow-2xl animate-scale-in",
      className
    )}>
      <CardContent className="p-5 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="3" fill="currentColor" />
              </svg>
            </div>
            <h1 className="text-sm font-semibold text-foreground">Audio Capture</h1>
          </div>
          <StatusIndicator 
            micEnabled={micEnabled} 
            tabAudioEnabled={tabAudioEnabled}
            isRecording={isRecording}
            error={error}
          />
        </div>

        {/* Main recording area */}
        <div className="flex flex-col items-center py-4 space-y-4">
          {/* Timer */}
          <RecordingTimer 
            isRecording={isRecording}
            className={cn(
              "transition-colors duration-300",
              isRecording ? "text-destructive" : "text-muted-foreground"
            )}
          />

          {/* Record button */}
          <RecordButton 
            isRecording={isRecording}
            onClick={handleRecordToggle}
          />

          {/* Instruction text */}
          <p className="text-xs text-muted-foreground text-center">
            {isRecording 
              ? "Recording mic + tab audio..." 
              : "Click to start recording"
            }
          </p>
        </div>

        {/* Audio meters */}
        <div className="flex justify-center gap-8 py-2">
          <AudioMeter 
            level={micLevel} 
            isActive={isRecording}
            label="Microphone"
          />
          <AudioMeter 
            level={tabLevel} 
            isActive={isRecording}
            label="Tab Audio"
          />
        </div>

        {/* Recordings list */}
        {recordings.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border/50">
            <p className="text-xs text-muted-foreground font-medium">
              Recent Recordings ({recordings.length})
            </p>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {recordings.map((recording) => (
                <div 
                  key={recording.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-7 h-7"
                      onClick={() => handlePlayPause(recording)}
                    >
                      {currentlyPlaying === recording.id ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </Button>
                    <span className="text-xs text-foreground">{recording.timestamp}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-7 h-7 text-muted-foreground hover:text-primary"
                      onClick={() => handleDownload(recording)}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-7 h-7 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(recording.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ExtensionPopup;
