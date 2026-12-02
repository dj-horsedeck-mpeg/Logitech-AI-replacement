/**
 * Logi AI Replacement — Local Server
 * - Serves static files from the app folder
 * - Proxies Anthropic API (CORS workaround)
 * - Run with: node server.js
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3000;
const BASE = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.png':  'image/png',
  '.ico':  'image/x-icon',
  '.svg':  'image/svg+xml',
  '.woff2':'font/woff2',
  '.woff': 'font/woff',
};

// ─── Anthropic proxy ───
function proxyAnthropic(req, res) {
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    let parsed;
    try { parsed = JSON.parse(body); }
    catch { res.writeHead(400); res.end('Bad request'); return; }

    const { apiKey, model, prompt, systemPrompt, maxTokens } = parsed;
    if (!apiKey) { res.writeHead(400); res.end('Missing apiKey'); return; }

    const messages = [{ role: 'user', content: prompt }];
    const reqBody = JSON.stringify({
      model: model || 'claude-3-5-sonnet-20241022',
      max_tokens: maxTokens || 2048,
      stream: true,
      messages,
      ...(systemPrompt ? { system: systemPrompt } : {})
    });

    const options = {
      hostname: 'api.anthropic.com', port: 443,
      path: '/v1/messages', method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Length': Buffer.byteLength(reqBody)
      }
    };

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*',
      'Connection': 'keep-alive'
    });

    const proxy = https.request(options, pRes => {
      pRes.on('data', chunk => res.write(chunk));
      pRes.on('end', () => res.end());
      pRes.on('error', () => res.end());
    });

    proxy.on('error', err => {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    });

    proxy.write(reqBody);
    proxy.end();
  });
}

// ─── HTTP Server ───
const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url);

  // CORS headers for all responses
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key, anthropic-version');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  // Anthropic proxy endpoint
  if (req.method === 'POST' && parsed.pathname === '/api/anthropic') {
    proxyAnthropic(req, res);
    return;
  }

  // Serve static files
  let filePath = path.normalize(path.join(BASE, parsed.pathname === '/' ? 'index.html' : parsed.pathname));

  // Security: prevent directory traversal
  if (!filePath.startsWith(BASE)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  // Auto-add .html
  if (!path.extname(filePath) && fs.existsSync(filePath + '.html')) {
    filePath += '.html';
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') { res.writeHead(404); res.end('Not Found'); }
      else { res.writeHead(500); res.end('Server Error'); }
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('\n');
  console.log('  ╔═══════════════════════════════════════╗');
  console.log('  ║   🤖 Logi AI Replacement — Running    ║');
  console.log('  ╠═══════════════════════════════════════╣');
  console.log(`  ║   http://localhost:${PORT}               ║`);
  console.log('  ║   Press Ctrl+C to stop               ║');
  console.log('  ╚═══════════════════════════════════════╝');
  console.log('\n  All 3 AI providers ready:');
  console.log('  ✨ Google Gemini  — direct (free tier available)');
  console.log('  🌐 OpenAI         — direct');
  console.log('  🔶 Anthropic      — proxied through this server\n');
});

server.on('error', err => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  ⚠️  Port ${PORT} is already in use.`);
    console.error('  Close the other server or change the port in server.js\n');
  } else {
    console.error(err);
  }
  process.exit(1);
});
