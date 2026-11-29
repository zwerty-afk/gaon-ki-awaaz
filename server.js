import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import desk from './api/desk.js';

const assets = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'], ['.webmanifest', 'application/manifest+json'],
  ['.ico', 'image/x-icon'], ['.m4a', 'audio/mp4']
]);

function sendAudio(req, res, file, headers) {
  const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  res.setHeader('Accept-Ranges', 'bytes');
  if (!range || (!range[1] && !range[2])) {
    res.writeHead(200, {...headers, 'Content-Length': file.length});
    return res.end(req.method === 'HEAD' ? undefined : file);
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, file.length - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), file.length - 1) : file.length - 1;
  if (start > end || start >= file.length) {
    return res.writeHead(416, {'Content-Range': 'bytes */' + file.length}).end();
  }
  res.writeHead(206, {...headers, 'Content-Length': end - start + 1, 'Content-Range': 'bytes ' + start + '-' + end + '/' + file.length});
  return res.end(req.method === 'HEAD' ? undefined : file.subarray(start, end + 1));
}

createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'microphone=(self)');
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/api/desk') return desk(req, res);
  const name = path === '/' ? 'index.html' : path.slice(1);
  const type = assets.get(extname(name));
  if (!['GET', 'HEAD'].includes(req.method) || !type || !/^[\w.-]+$/.test(name)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const file = await readFile(new URL('./public/' + name, import.meta.url));
    const headers = {'Content-Type': type, 'Cache-Control': 'no-cache'};
    if (type === 'audio/mp4') return sendAudio(req, res, file, headers);
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : file);
  } catch {
    res.writeHead(404).end();
  }
}).listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log('Gaon ki Awaaz on http://localhost:' + (process.env.PORT || 3000)));
