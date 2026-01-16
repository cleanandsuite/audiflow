// Audio Capture Extension - Background Service Worker
// Handles tab capture, microphone access, and recording coordination

let isRecording = false;
let currentRecordingTabId = null;

// Message handler from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Handle messages from popup (not from offscreen)
  if (message.target === 'offscreen') {
    return; // Let offscreen handle its own messages
  }
  
  if (message.action === 'startRecording') {
    startRecording()
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (message.action === 'stopRecording') {
    stopRecording()
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (message.action === 'getStatus') {
    sendResponse({ isRecording });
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
    if (tab.url.startsWith('chrome://') || 
        tab.url.startsWith('chrome-extension://') ||
        tab.url.startsWith('about:')) {
      return { success: false, error: 'Cannot capture this page. Try on a regular website.' };
    }
    
    currentRecordingTabId = tab.id;
    
    // Create offscreen document if it doesn't exist
    await ensureOffscreenDocument();
    
    // Get tab capture stream ID
    let streamId;
    try {
      streamId = await chrome.tabCapture.getMediaStreamId({
        targetTabId: tab.id
      });
      console.log('Got stream ID:', streamId);
    } catch (e) {
      console.error('Failed to get stream ID:', e);
      return { success: false, error: 'Failed to capture tab audio. Make sure the tab has audio playing.' };
    }
    
    // Send stream ID to offscreen document to start recording
    const response = await chrome.runtime.sendMessage({
      target: 'offscreen',
      action: 'startCapture',
      streamId: streamId
    });
    
    if (response && response.success) {
      isRecording = true;
      return { success: true };
    } else {
      return { success: false, error: response?.error || 'Failed to start capture' };
    }
    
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
    currentRecordingTabId = null;
    
    if (response && response.success) {
      return {
        success: true,
        recording: response.dataUrl
      };
    } else {
      return { success: false, error: response?.error || 'Failed to stop recording' };
    }
    
  } catch (error) {
    console.error('Failed to stop recording:', error);
    isRecording = false;
    currentRecordingTabId = null;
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
    console.log('Offscreen document already exists');
    return;
  }
  
  // Create offscreen document
  console.log('Creating offscreen document...');
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['USER_MEDIA', 'DISPLAY_MEDIA'],
    justification: 'Recording tab audio and microphone simultaneously'
  });
  console.log('Offscreen document created');
}

// Clean up when extension is unloaded
chrome.runtime.onSuspend.addListener(() => {
  if (isRecording) {
    stopRecording();
  }
});

// Handle tab updates - stop recording if the tab is closed or navigated
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === currentRecordingTabId && isRecording) {
    stopRecording();
  }
});
