const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.css': 'text/css', '.txt': 'text/plain' }
const files = new Set([
  'index.html',
  'main.js',
  'catalog.js',
  'input.js',
  'bike.js',
  'land.js',
  'ride.js',
  'audio.js',
  'three.module.min.js',
  'rides.json',
  'style.css',
  'THREE-LICENSE.txt',
])
const port = 27583
http.createServer((req, res) => {
  const file = req.url.split('?')[0].slice(1) || 'index.html'
  if (!['GET', 'HEAD'].includes(req.method) || !['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host) || !files.has(file)) {
    res.writeHead(404)
    return res.end()
  }
  fs.readFile(path.join(__dirname, file), (err, data) => {
    if (err) {
      res.writeHead(500)
      return res.end('Could not read the ride assets')
    }
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)],
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'",
    })
    res.end(data)
  })
}).listen(port, '127.0.0.1')
