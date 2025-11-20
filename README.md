# Zillow to PropDeals Chrome Extension

A Chrome extension that captures listing data from Zillow pages and sends it to a local PropDeals API.

## Features

- Extracts the address from Zillow listing page titles
- Captures all HTML content from elements with aria-label matching the address
- Sends captured data to a local Python API endpoint

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked"
4. Select this extension directory

## Usage

1. Navigate to a Zillow listing page (e.g., `https://www.zillow.com/homedetails/...`)
2. Click the extension icon in the Chrome toolbar
3. Click "Capture Listing" button
4. The extension will:
   - Parse the address from the page title
   - Find all div/section elements with aria-label matching the address
   - Send the HTML data to `http://localhost:5000/api/zillow-listing`

## Local API Requirements

The extension expects a local API endpoint at:

```
POST http://localhost:5000/api/zillow-listing
```

### Request Body

```json
{
  "address": "123 Main St, City, ST 12345",
  "html": "<div>...captured HTML...</div>",
  "url": "https://www.zillow.com/homedetails/...",
  "title": "123 Main St, City, ST 12345 | MLS #123456 | Zillow"
}
```

### Example Flask API

```python
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route('/api/zillow-listing', methods=['POST'])
def receive_listing():
    data = request.json

    address = data.get('address')
    html = data.get('html')
    url = data.get('url')

    # Process the listing data here
    print(f"Received listing for: {address}")

    return jsonify({
        'success': True,
        'message': f'Listing received for {address}'
    })

if __name__ == '__main__':
    app.run(port=5000, debug=True)
```

## Development

### Project Structure

```
zillow-listing-to-propdeals/
├── manifest.json      # Chrome extension manifest
├── popup.html         # Extension popup UI
├── popup.js           # Popup logic and content script
├── background.js      # Service worker
├── icons/             # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### How It Works

1. When clicked, the extension injects a content script into the active Zillow tab
2. The script parses the page title to extract the address
3. It searches for div/section elements with `aria-label` matching the address
4. The HTML content is captured and sent to the local API

## Troubleshooting

- **"Please navigate to a Zillow listing page"**: Make sure you're on a Zillow property page
- **"No elements found with aria-label"**: The page structure may have changed; check console for debug info
- **API connection errors**: Ensure your local Python API is running on port 5000
