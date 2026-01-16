// Audio Capture Extension - Offscreen Document
// Handles actual media capture and recording using Web APIs

let mediaRecorder = null;
let recordedChunks = [];
let tabStream = null;
let micStream = null;
let audioContext = null;

// Message handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target !== 'offscreen') {
    return;
  }
  
  if (message.action === 'startCapture') {
    startCapture(message.streamId)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (message.action === 'stopCapture') {
    stopCapture()
      .then(dataUrl => sendResponse({ success: true, dataUrl }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Start capturing audio
async function startCapture(streamId) {
  try {
    // Get tab audio stream using the stream ID from tabCapture
    tabStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId
        }
      },
      video: false
    });
    
    // Get microphone stream
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    });
    
    // Create AudioContext to mix streams
    audioContext = new AudioContext();
    
    // Create source nodes for both streams
    const tabSource = audioContext.createMediaStreamSource(tabStream);
    const micSource = audioContext.createMediaStreamSource(micStream);
    
    // Create a destination to mix the streams
    const destination = audioContext.createMediaStreamDestination();
    
    // Connect both sources to the destination (mixing them)
    tabSource.connect(destination);
    micSource.connect(destination);
    
    // Create MediaRecorder with the mixed stream
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(destination.stream, {
      mimeType: 'audio/webm;codecs=opus'
    });
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };
    
    mediaRecorder.start(100); // Collect data every 100ms
    
  } catch (error) {
    console.error('Failed to start capture:', error);
    cleanupStreams();
    throw error;
  }
}

// Stop capturing and return the recording
async function stopCapture() {
  return new Promise((resolve, reject) => {
    if (!mediaRecorder) {
      reject(new Error('No recording in progress'));
      return;
    }
    
    mediaRecorder.onstop = async () => {
      try {
        // Create blob from recorded chunks
        const blob = new Blob(recordedChunks, { type: 'audio/webm' });
        
        // Convert to data URL
        const dataUrl = await blobToDataUrl(blob);
        
        // Clean up
        cleanupStreams();
        
        resolve(dataUrl);
        
      } catch (error) {
        reject(error);
      }
    };
    
    mediaRecorder.stop();
  });
}

// Convert blob to data URL
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Clean up all streams and resources
function cleanupStreams() {
  if (tabStream) {
    tabStream.getTracks().forEach(track => track.stop());
    tabStream = null;
  }
  
  if (micStream) {
    micStream.getTracks().forEach(track => track.stop());
    micStream = null;
  }
  
  if (audioContext) {
    audioContext.close();
    audioContext = null;
  }
  
  mediaRecorder = null;
  recordedChunks = [];
}
