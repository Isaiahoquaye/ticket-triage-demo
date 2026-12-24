const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 8080;

// --- The sorting brain: keyword rules ---
function triage(text) {
  const t = text.toLowerCase();

  // Category: first matching group wins
  let category = 'General';
  if (/(charge|charged|refund|billing|invoice|payment|price|subscription|cancel)/.test(t)) {
    category = 'Billing';
  } else if (/(login|log in|password|sign in|locked out|account access|reset)/.test(t)) {
    category = 'Login / Account Access';
  } else if (/(error|bug|crash|broken|not working|fails|failed|freeze|frozen)/.test(t)) {
    category = 'Bug / Technical Issue';
  } else if (/(how do i|how to|where is|can i|question)/.test(t)) {
    category = 'How-To Question';
  }

  // Urgency: time pressure and impact words
  let urgency = 'Low';
  if (/(urgent|asap|immediately|right now|emergency|down|outage|can't work|cannot work)/.test(t)) {
    urgency = 'High';
  } else if (/(today|soon|waiting|still|again|second time|third time)/.test(t)) {
    urgency = 'Medium';
  }

  // Sentiment: emotional temperature
  let sentiment = 'Neutral';
  if (/(angry|furious|unacceptable|terrible|awful|hate|worst|ridiculous|frustrated)/.test(t)) {
    sentiment = 'Angry';
  } else if (/(thank|thanks|great|love|awesome|appreciate|please)/.test(t)) {
    sentiment = 'Positive';
  }

  // A human steps in now for high urgency or angry customers
  const humanNeeded = urgency === 'High' || sentiment === 'Angry';

  return { category, urgency, sentiment, humanNeeded };
}

// --- The waiter: serves the page, answers sorting requests ---
const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/triage') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { text } = JSON.parse(body);
        const result = triage(text || '');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Bad request' }));
      }
    });
    return;
  }

  const filePath = path.join(__dirname, 'index.html');
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Server error');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(data);
  });
});

server.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
