document.addEventListener('DOMContentLoaded', function() {
  const captureBtn = document.getElementById('captureBtn');
  const statusDiv = document.getElementById('status');
  const addressDiv = document.getElementById('address');

  captureBtn.addEventListener('click', async function() {
    captureBtn.disabled = true;
    statusDiv.className = 'info';
    statusDiv.textContent = 'Capturing listing data...';

    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.url || !tab.url.includes('zillow.com')) {
        throw new Error('Please navigate to a Zillow listing page');
      }

      // Inject and execute the content script
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: captureListingData
      });

      const result = results[0].result;

      if (result.error) {
        throw new Error(result.error);
      }

      addressDiv.textContent = `Address: ${result.address}`;

      // Send to local API
      statusDiv.textContent = 'Sending to PropDeals API...';

      const response = await fetch('http://localhost:5000/api/zillow-listing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address: result.address,
          html: result.html,
          url: tab.url,
          title: result.title
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const apiResult = await response.json();

      statusDiv.className = 'success';
      statusDiv.textContent = 'Listing captured and sent successfully!';

    } catch (error) {
      statusDiv.className = 'error';
      statusDiv.textContent = error.message;
    } finally {
      captureBtn.disabled = false;
    }
  });
});

// This function runs in the context of the web page
function captureListingData() {
  try {
    const title = document.title;

    // Parse address from title: "{ADDRESS} | MLS #293892839 | Zillow"
    const titleParts = title.split('|');
    if (titleParts.length < 1) {
      return { error: 'Could not parse page title' };
    }

    const address = titleParts[0].trim();

    if (!address) {
      return { error: 'Could not extract address from title' };
    }

    // Find elements with aria-label matching the address
    const selector = `[aria-label="${address}"], [aria-label="${CSS.escape(address)}"]`;
    let elements = document.querySelectorAll(`div[aria-label="${address}"], section[aria-label="${address}"]`);

    // If exact match fails, try case-insensitive search
    if (elements.length === 0) {
      const allElements = document.querySelectorAll('div[aria-label], section[aria-label]');
      elements = Array.from(allElements).filter(el => {
        const label = el.getAttribute('aria-label');
        return label && label.toLowerCase() === address.toLowerCase();
      });
    }

    // If still no match, try partial match (address might be slightly different)
    if (elements.length === 0) {
      const allElements = document.querySelectorAll('div[aria-label], section[aria-label]');
      elements = Array.from(allElements).filter(el => {
        const label = el.getAttribute('aria-label');
        return label && (
          label.toLowerCase().includes(address.toLowerCase()) ||
          address.toLowerCase().includes(label.toLowerCase())
        );
      });
    }

    if (elements.length === 0) {
      return {
        error: `No elements found with aria-label matching: "${address}"`,
        address: address,
        title: title
      };
    }

    // Collect all HTML from matching elements
    let html = '';
    elements.forEach((el, index) => {
      html += `<!-- Element ${index + 1} -->\n${el.outerHTML}\n\n`;
    });

    return {
      address: address,
      html: html,
      title: title,
      elementsFound: elements.length
    };

  } catch (error) {
    return { error: error.message };
  }
}
