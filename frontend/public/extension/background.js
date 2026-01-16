// Audio Capture Extension - Background Service Worker
// Handles tab capture, microphone access, and recording coordination

let offscreenDocument = null;
let isRecording = false;

// Message handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'startRecording') {
    startRecording()
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
  
  if (message.action === 'stopRecording') {
    stopRecording()
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (message.action === 'recordingComplete') {
    // Handle recording completion from offscreen document
    handleRecordingComplete(message.dataUrl);
    return false;
  }
});

// Start recording
async function startRecording() {
  if (isRecording) {
    return { success: false, error: 'Already recording' };
  }
  
  try {
    // Get the current active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab || !tab.id) {
      return { success: false, error: 'No active tab found' };
    }
    
    // Check if tab URL is valid for capture
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      return { success: false, error: 'Cannot capture Chrome internal pages' };
    }
    
    // Create offscreen document if it doesn't exist
    await ensureOffscreenDocument();
    
    // Get tab capture stream ID
    const streamId = await chrome.tabCapture.getMediaStreamId({
      targetTabId: tab.id
    });
    
    // Send stream ID to offscreen document to start recording
    await chrome.runtime.sendMessage({
      target: 'offscreen',
      action: 'startCapture',
      streamId: streamId
    });
    
    isRecording = true;
    return { success: true };
    
  } catch (error) {
    console.error('Failed to start recording:', error);
    return { success: false, error: error.message };
  }
}

// Stop recording
async function stopRecording() {
  if (!isRecording) {
    return { success: false, error: 'Not recording' };
  }
  
  try {
    // Send stop message to offscreen document
    const response = await chrome.runtime.sendMessage({
      target: 'offscreen',
      action: 'stopCapture'
    });
    
    isRecording = false;
    
    return {
      success: true,
      recording: response.dataUrl
    };
    
  } catch (error) {
    console.error('Failed to stop recording:', error);
    isRecording = false;
    return { success: false, error: error.message };
  }
}

// Create offscreen document for media processing
async function ensureOffscreenDocument() {
  // Check if offscreen document already exists
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT']
  });
  
  if (existingContexts.length > 0) {
    return;
  }
  
  // Create offscreen document
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['USER_MEDIA', 'DISPLAY_MEDIA'],
    justification: 'Recording tab audio and microphone simultaneously'
  });
}

// Handle recording completion
function handleRecordingComplete(dataUrl) {
  // Store the recording data URL temporarily
  chrome.storage.session.set({ lastRecording: dataUrl });
}

// Clean up when extension is unloaded
chrome.runtime.onSuspend.addListener(() => {
  if (isRecording) {
    stopRecording();
  }
});
