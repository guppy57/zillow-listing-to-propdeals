// Background service worker for Zillow to PropDeals extension

// Listen for messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'sendToApi') {
    sendToLocalApi(request.data)
      .then(response => sendResponse({ success: true, data: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Required for async sendResponse
  }
});

async function sendToLocalApi(data) {
  const response = await fetch('http://localhost:5000/api/zillow-listing', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return await response.json();
}

// Log when extension is installed or updated
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Zillow to PropDeals extension installed:', details.reason);
});
