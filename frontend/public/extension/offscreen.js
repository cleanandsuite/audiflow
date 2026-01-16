// Audio Capture Extension - Offscreen Document
// Handles actual media capture and recording using Web APIs

let mediaRecorder = null;
let recordedChunks = [];
let combinedStream = null;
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

// Start capturing audio
async function startCapture(streamId) {
  try {
    // Get tab audio using getDisplayMedia with the stream ID
    // This is the correct way to use tabCapture stream ID in offscreen document
    const tabStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId
        }
      },
      video: false
    }).catch(async (e) => {
      // Fallback: try using the stream ID directly with desktop capture
      console.log('Trying alternative capture method...');
      return await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false
      });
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
    
    // Create a destination to mix the streams
    const destination = audioContext.createMediaStreamDestination();
    
    // Connect tab audio if available
    if (tabStream && tabStream.getAudioTracks().length > 0) {
      const tabSource = audioContext.createMediaStreamSource(tabStream);
      tabSource.connect(destination);
    }
    
    // Connect microphone
    if (micStream && micStream.getAudioTracks().length > 0) {
      const micSource = audioContext.createMediaStreamSource(micStream);
      micSource.connect(destination);
    }
    
    // Store combined stream for cleanup
    combinedStream = destination.stream;
    
    // Create MediaRecorder with the mixed stream
    recordedChunks = [];
    
    // Check for supported mime types
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
      ? 'audio/webm;codecs=opus' 
      : 'audio/webm';
    
    mediaRecorder = new MediaRecorder(combinedStream, { mimeType });
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };
    
    mediaRecorder.onerror = (event) => {
      console.error('MediaRecorder error:', event.error);
    };
    
    mediaRecorder.start(100); // Collect data every 100ms
    console.log('Recording started successfully');
    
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
      // If no recording, return empty
      cleanupStreams();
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
        
        console.log('Recording stopped, data URL created');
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
  if (combinedStream) {
    combinedStream.getTracks().forEach(track => track.stop());
    combinedStream = null;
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
