# 📦 Logistics Shipment Analytics Tool

Ask plain-English questions about your shipment CSV — get charts and tables back, powered by Claude AI.

---

## Quick Start (3 steps)

### 1. Install dependencies
```bash
npm install
```

### 2. Add your API key
Open `.env` and replace the placeholder:
```
ANTHROPIC_API_KEY=sk-ant-api03-your-actual-key-here
```
Get a key at: https://console.anthropic.com/api-keys

### 3. Start the server
```bash
npm start
```
Then open: **http://localhost:3000**

---

## What it does

- **Upload any CSV** — drag-drop or click to browse. No fixed schema required.
- **Auto summary** — shows total shipments, averages, delay rate instantly.
- **Ask in plain English** — "Which routes had the most delays?" → bar chart. "Show on-time vs delayed" → pie chart.
- **Smart viz selection** — Claude picks bar, pie, line, table, or single number depending on the question.
- **Query history** — switch between recent queries without re-running them.

---

## Sample questions to try

- Which route had the most delays?
- Average cost by carrier
- Show on-time vs delayed breakdown
- Which carrier has the worst delay rate?
- Delay trend over time
- Top 5 most expensive shipments

---

## Requirements

- Node.js 18 or higher (uses built-in `fetch`)
- An Anthropic API key

---

## Dev mode (auto-restart on file changes)
```bash
npm run dev
```

## Change the port
Edit `.env`:
```
PORT=8080
```
