// Audio Capture Extension - Popup Script
// Records both microphone input and tab audio output simultaneously

class AudioCapturePopup {
  constructor() {
    this.isRecording = false;
    this.recordings = [];
    this.startTime = null;
    this.timerInterval = null;
    this.meterInterval = null;
    
    // DOM Elements
    this.recordBtn = document.getElementById('recordBtn');
    this.micIcon = document.getElementById('micIcon');
    this.stopIcon = document.getElementById('stopIcon');
    this.timer = document.getElementById('timer');
    this.instruction = document.getElementById('instruction');
    this.micDot = document.getElementById('micDot');
    this.tabDot = document.getElementById('tabDot');
    this.micMeter = document.getElementById('micMeter');
    this.tabMeter = document.getElementById('tabMeter');
    this.recordingsSection = document.getElementById('recordingsSection');
    this.recordingsList = document.getElementById('recordingsList');
    this.recordingCount = document.getElementById('recordingCount');
    this.errorMessage = document.getElementById('errorMessage');
    
    this.init();
  }
  
  init() {
    // Load saved recordings from storage
    this.loadRecordings();
    
    // Set up event listeners
    this.recordBtn.addEventListener('click', () => this.toggleRecording());
    
    // Check permissions on load
    this.checkPermissions();
  }
  
  async checkPermissions() {
    try {
      // Check if microphone permission is granted
      const micPermission = await navigator.permissions.query({ name: 'microphone' });
      if (micPermission.state === 'granted') {
        this.micDot.classList.add('active');
      }
    } catch (e) {
      // Permissions API might not be available
      console.log('Permissions API not available');
    }
  }
  
  async toggleRecording() {
    if (this.isRecording) {
      await this.stopRecording();
    } else {
      await this.startRecording();
    }
  }
  
  async startRecording() {
    this.hideError();
    
    try {
      // Send message to background script to start recording
      const response = await chrome.runtime.sendMessage({ 
        action: 'startRecording' 
      });
      
      if (response.success) {
        this.isRecording = true;
        this.updateUI();
        this.startTimer();
        this.startMeters();
        this.micDot.classList.add('active');
        this.tabDot.classList.add('active');
      } else {
        this.showError(response.error || 'Failed to start recording');
      }
    } catch (error) {
      console.error('Error starting recording:', error);
      this.showError('Failed to start recording. Make sure you are on a valid tab.');
    }
  }
  
  async stopRecording() {
    try {
      // Send message to background script to stop recording
      const response = await chrome.runtime.sendMessage({ 
        action: 'stopRecording' 
      });
      
      if (response.success && response.recording) {
        // Add to recordings list
        this.recordings.unshift({
          id: Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          duration: this.timer.textContent,
          dataUrl: response.recording
        });
        
        // Save to storage
        this.saveRecordings();
        this.renderRecordings();
      }
    } catch (error) {
      console.error('Error stopping recording:', error);
    }
    
    this.isRecording = false;
    this.updateUI();
    this.stopTimer();
    this.stopMeters();
  }
  
  updateUI() {
    if (this.isRecording) {
      this.recordBtn.classList.add('recording');
      this.micIcon.style.display = 'none';
      this.stopIcon.style.display = 'block';
      this.timer.classList.add('recording');
      this.instruction.textContent = 'Recording mic + tab audio...';
    } else {
      this.recordBtn.classList.remove('recording');
      this.micIcon.style.display = 'block';
      this.stopIcon.style.display = 'none';
      this.timer.classList.remove('recording');
      this.instruction.textContent = 'Click to start recording';
      this.timer.textContent = '00:00';
    }
  }
  
  startTimer() {
    this.startTime = Date.now();
    this.timerInterval = setInterval(() => {
      const elapsed = Date.now() - this.startTime;
      const minutes = Math.floor(elapsed / 60000);
      const seconds = Math.floor((elapsed % 60000) / 1000);
      this.timer.textContent = 
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
  }
  
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
  
  startMeters() {
    this.meterInterval = setInterval(() => {
      this.updateMeter(this.micMeter, Math.random() * 70 + 30);
      this.updateMeter(this.tabMeter, Math.random() * 60 + 20);
    }, 100);
  }
  
  stopMeters() {
    if (this.meterInterval) {
      clearInterval(this.meterInterval);
      this.meterInterval = null;
    }
    // Reset meters
    this.updateMeter(this.micMeter, 0);
    this.updateMeter(this.tabMeter, 0);
  }
  
  updateMeter(meterElement, level) {
    const bars = meterElement.querySelectorAll('.meter-bar');
    const activeCount = Math.floor((level / 100) * bars.length);
    
    bars.forEach((bar, index) => {
      bar.classList.remove('active', 'low', 'mid', 'high');
      if (index < activeCount && this.isRecording) {
        bar.classList.add('active');
        if (index < 3) bar.classList.add('low');
        else if (index < 6) bar.classList.add('mid');
        else bar.classList.add('high');
      }
    });
  }
  
  loadRecordings() {
    chrome.storage.local.get(['recordings'], (result) => {
      if (result.recordings) {
        this.recordings = result.recordings;
        this.renderRecordings();
      }
    });
  }
  
  saveRecordings() {
    // Keep only the last 10 recordings
    const toSave = this.recordings.slice(0, 10);
    chrome.storage.local.set({ recordings: toSave });
  }
  
  renderRecordings() {
    if (this.recordings.length === 0) {
      this.recordingsSection.style.display = 'none';
      return;
    }
    
    this.recordingsSection.style.display = 'block';
    this.recordingCount.textContent = this.recordings.length;
    
    this.recordingsList.innerHTML = this.recordings.map(rec => `
      <div class="recording-item" data-id="${rec.id}">
        <div class="recording-info">
          <button class="action-btn play-btn" title="Play">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
          </button>
          <span class="recording-time">${rec.timestamp} (${rec.duration})</span>
        </div>
        <div class="recording-actions">
          <button class="action-btn download-btn" title="Download">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" x2="12" y1="15" y2="3"/>
            </svg>
          </button>
          <button class="action-btn delete delete-btn" title="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');
    
    // Add event listeners
    this.recordingsList.querySelectorAll('.recording-item').forEach(item => {
      const id = parseInt(item.dataset.id);
      const recording = this.recordings.find(r => r.id === id);
      
      item.querySelector('.play-btn').addEventListener('click', () => {
        if (recording && recording.dataUrl) {
          const audio = new Audio(recording.dataUrl);
          audio.play();
        }
      });
      
      item.querySelector('.download-btn').addEventListener('click', () => {
        if (recording && recording.dataUrl) {
          const a = document.createElement('a');
          a.href = recording.dataUrl;
          a.download = `recording-${recording.timestamp.replace(/:/g, '-')}.webm`;
          a.click();
        }
      });
      
      item.querySelector('.delete-btn').addEventListener('click', () => {
        this.recordings = this.recordings.filter(r => r.id !== id);
        this.saveRecordings();
        this.renderRecordings();
      });
    });
  }
  
  showError(message) {
    this.errorMessage.textContent = message;
    this.errorMessage.style.display = 'block';
  }
  
  hideError() {
    this.errorMessage.style.display = 'none';
  }
}

// Initialize popup
document.addEventListener('DOMContentLoaded', () => {
  new AudioCapturePopup();
});
