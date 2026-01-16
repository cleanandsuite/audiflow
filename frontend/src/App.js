import React from 'react';
import { ExtensionPopup } from './components/ExtensionPopup';
import { Toaster } from './components/ui/sonner';

function App() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="w-full py-6 px-4 border-b border-border/30">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <svg className="w-6 h-6 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="3" fill="currentColor" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">Audio Capture Extension</h1>
              <p className="text-xs text-muted-foreground">Record mic + tab audio simultaneously</p>
            </div>
          </div>
          <a 
            href="#install" 
            className="text-xs text-primary hover:text-primary/80 transition-colors font-medium"
          >
            How to Install →
          </a>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-8">
          {/* Browser frame simulation */}
          <div className="relative">
            {/* Extension popup arrow */}
            <div className="absolute -top-3 right-8 w-4 h-4 bg-card border-l border-t border-border/50 rotate-45 z-10" />
            
            {/* Extension popup */}
            <ExtensionPopup />
          </div>
          
          {/* Caption */}
          <p className="text-sm text-muted-foreground text-center max-w-md">
            This is a preview of the Chrome extension popup. 
            <br />
            <span className="text-foreground font-medium">Click the record button</span> to test the functionality.
          </p>
        </div>
      </main>

      {/* Footer with installation instructions */}
      <footer id="install" className="w-full py-8 px-4 border-t border-border/30 bg-card/30">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-sm font-semibold text-foreground mb-4">Installation Guide</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-secondary/30 border border-border/30">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <span className="text-sm font-semibold text-primary">1</span>
              </div>
              <h3 className="text-sm font-medium text-foreground mb-1">Download Extension</h3>
              <p className="text-xs text-muted-foreground">
                Download the extension folder from the provided source or build it locally.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-secondary/30 border border-border/30">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <span className="text-sm font-semibold text-primary">2</span>
              </div>
              <h3 className="text-sm font-medium text-foreground mb-1">Load in Chrome</h3>
              <p className="text-xs text-muted-foreground">
                Go to <code className="text-primary">chrome://extensions</code>, enable Developer mode, click "Load unpacked".
              </p>
            </div>
            <div className="p-4 rounded-lg bg-secondary/30 border border-border/30">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <span className="text-sm font-semibold text-primary">3</span>
              </div>
              <h3 className="text-sm font-medium text-foreground mb-1">Start Recording</h3>
              <p className="text-xs text-muted-foreground">
                Click the extension icon in your toolbar and press record to capture audio.
              </p>
            </div>
          </div>
          
          <div className="mt-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
            <h3 className="text-sm font-medium text-foreground mb-2">Extension Files Available</h3>
            <p className="text-xs text-muted-foreground mb-3">
              The actual Chrome extension files are located at <code className="text-primary">/public/extension/</code>
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-1 text-xs rounded bg-secondary text-secondary-foreground">manifest.json</span>
              <span className="px-2 py-1 text-xs rounded bg-secondary text-secondary-foreground">popup.html</span>
              <span className="px-2 py-1 text-xs rounded bg-secondary text-secondary-foreground">popup.js</span>
              <span className="px-2 py-1 text-xs rounded bg-secondary text-secondary-foreground">background.js</span>
              <span className="px-2 py-1 text-xs rounded bg-secondary text-secondary-foreground">offscreen.html</span>
              <span className="px-2 py-1 text-xs rounded bg-secondary text-secondary-foreground">offscreen.js</span>
            </div>
          </div>
        </div>
      </footer>
      
      <Toaster />
    </div>
  );
}

export default App;
