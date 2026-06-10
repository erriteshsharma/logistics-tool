require('dotenv').config();
const express = require('express');
const cors = require('cors');
const https = require('https');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Helper: HTTPS request using Node built-in (works on ALL Node versions) ──
function httpsPost(options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          reject(new Error('Failed to parse Anthropic response'));
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    apiKeyConfigured: !!process.env.ANTHROPIC_API_KEY
  });
});

// ── Main AI analysis endpoint ─────────────────────────────────────────────────
app.post('/api/analyze', async (req, res) => {
  const { question, csvText, rowCount } = req.body;

  if (!question || !csvText)
    return res.status(400).json({ error: 'question and csvText are required' });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey)
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY not set in .env file' });

  const systemPrompt = `You are a data analyst for a logistics company. You receive CSV shipment data and a plain English question from a manager.

Respond ONLY with a valid JSON object. No markdown, no backticks, no preamble. Raw JSON only.

JSON schema:
{
  "answer": "1-2 sentence plain English insight",
  "vizType": "bar" | "pie" | "line" | "table" | "number",
  "vizTitle": "short chart title",
  "tableData": [{"col": "val"}] | null,
  "chartLabels": ["label1"] | null,
  "chartDatasets": [{"label": "name", "data": [1,2], "backgroundColor": ["#hex"]}] | null,
  "metric": {"value": "42", "label": "description"} | null
}

Rules:
- For bar/pie/line: provide chartLabels and chartDatasets.
- For table: provide tableData array of row objects.
- For a single KPI: vizType "number" with metric object.
- Sort bar chart data descending by value.
- Colors: ["#378ADD","#1D9E75","#D85A30","#D4537E","#BA7517","#7F77DD","#639922","#E24B4A","#888780"]
- Status colors: #1D9E75 = on_time/delivered, #E24B4A = delayed/failed.
- Analyze ALL rows in the data.`;

  const payload = JSON.stringify({
    model: 'claude-sonnet-4-5',
    max_tokens: 1500,
    system: systemPrompt,
    messages: [{
      role: 'user',
      content: `Data (${rowCount} rows):\n${csvText}\n\nQuestion: ${question}`
    }]
  });

  const options = {
    hostname: 'api.anthropic.com',
    path: '/v1/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    }
  };

  try {
    const { status, body } = await httpsPost(options, payload);

    if (status === 401) return res.status(401).json({ error: 'Invalid API key. Check your .env file.' });
    if (status === 429) return res.status(429).json({ error: 'Rate limit reached. Wait a moment and retry.' });
    if (status !== 200) {
      const msg = body.error?.message || `Anthropic API error ${status}`;
      return res.status(500).json({ error: msg });
    }

    const raw = (body.content || []).map(b => b.text || '').join('');
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    res.json(parsed);

  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message || 'Something went wrong' });
  }
});

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║   Logistics Analytics Tool                   ║
║   http://localhost:${PORT}                      ║
║                                              ║
║   API key configured: ${process.env.ANTHROPIC_API_KEY ? '✓ YES' : '✗ NO — add to .env'}     ║
╚══════════════════════════════════════════════╝
  `);
});
