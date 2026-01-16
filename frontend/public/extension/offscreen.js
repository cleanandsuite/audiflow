// Audio Capture Extension - Offscreen Document
// Handles actual media capture and recording using Web APIs
// Uses screen/tab capture for system audio + microphone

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
      .catch(error => {
        console.error('Capture error:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }
  
  if (message.action === 'stopCapture') {
    stopCapture()
      .then(dataUrl => sendResponse({ success: true, dataUrl }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Start capturing audio from tab and microphone
async function startCapture(streamId) {
  try {
    console.log('Starting capture with streamId:', streamId);
    
    // Method 1: Try to get tab audio using the stream ID from tabCapture
    try {
      tabStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          mandatory: {
            chromeMediaSource: 'tab',
            chromeMediaSourceId: streamId
          }
        },
        video: false
      });
      console.log('Tab stream obtained via getUserMedia');
    } catch (tabError) {
      console.warn('getUserMedia with tab failed:', tabError.message);
      
      // Method 2: Fallback to getDisplayMedia for tab/screen audio
      try {
        tabStream = await navigator.mediaDevices.getDisplayMedia({
          audio: true,
          video: true, // Required for getDisplayMedia, we'll ignore video
          preferCurrentTab: true
        });
        
        // Stop video track immediately - we only need audio
        tabStream.getVideoTracks().forEach(track => track.stop());
        console.log('Tab stream obtained via getDisplayMedia');
      } catch (displayError) {
        console.warn('getDisplayMedia failed:', displayError.message);
        // Continue without tab audio - will only record mic
      }
    }
    
    // Get microphone stream
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      console.log('Microphone stream obtained');
    } catch (micError) {
      console.error('Microphone access failed:', micError);
      if (!tabStream) {
        throw new Error('No audio sources available. Please grant microphone permission.');
      }
    }
    
    // Create AudioContext to mix streams
    audioContext = new AudioContext();
    const destination = audioContext.createMediaStreamDestination();
    
    // Connect tab audio if available
    if (tabStream && tabStream.getAudioTracks().length > 0) {
      const tabSource = audioContext.createMediaStreamSource(tabStream);
      tabSource.connect(destination);
      console.log('Tab audio connected to mixer');
    }
    
    // Connect microphone if available
    if (micStream && micStream.getAudioTracks().length > 0) {
      const micSource = audioContext.createMediaStreamSource(micStream);
      micSource.connect(destination);
      console.log('Microphone connected to mixer');
    }
    
    // Check if we have any audio
    if (destination.stream.getAudioTracks().length === 0) {
      throw new Error('No audio tracks available for recording');
    }
    
    // Create MediaRecorder with the mixed stream
    recordedChunks = [];
    
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
      ? 'audio/webm;codecs=opus' 
      : 'audio/webm';
    
    mediaRecorder = new MediaRecorder(destination.stream, { mimeType });
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };
    
    mediaRecorder.onerror = (event) => {
      console.error('MediaRecorder error:', event.error);
    };
    
    mediaRecorder.start(100);
    console.log('MediaRecorder started');
    
  } catch (error) {
    console.error('Failed to start capture:', error);
    cleanupStreams();
    throw error;
  }
}

// Stop capturing and return the recording
async function stopCapture() {
  return new Promise((resolve, reject) => {
    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
      cleanupStreams();
      reject(new Error('No recording in progress'));
      return;
    }
    
    mediaRecorder.onstop = async () => {
      try {
        const blob = new Blob(recordedChunks, { type: 'audio/webm' });
        const dataUrl = await blobToDataUrl(blob);
        cleanupStreams();
        console.log('Recording completed, size:', blob.size);
        resolve(dataUrl);
      } catch (error) {
        cleanupStreams();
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
  
  if (audioContext && audioContext.state !== 'closed') {
    audioContext.close();
    audioContext = null;
  }
  
  mediaRecorder = null;
  recordedChunks = [];
}
