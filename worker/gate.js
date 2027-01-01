/* Studio's front door. /studio/ is for the owners: without a sign-in it answers with this small page instead of Studio.
   /studio/tv is the same file without a sign-in, because a shop's TV can't type in a code; there it only plays the design its
   link carries (studio/index.html sends anyone without such a link back here). A page can't see the # part of its address on
   the server, so links to TVs made before /studio/tv existed are passed on by the page below. */
import { mayOpen } from './popups.js';

const HOME = '36streetsofficial.com';   // the only address Cloudflare Access covers

const page = login => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Studio</title>
<script>
if (/^#tv=./.test(location.hash)) location.replace('/studio/tv' + location.hash);
else if (location.hash) try { sessionStorage.setItem('studio-v1-36streets:back', location.hash); } catch (e) {}   // Studio opens there after the sign-in
</script>
<link rel="icon" href="/favicon-32.png">
<link rel="stylesheet" href="/studio/fonts/onest.css">
<style>
:root{color-scheme:light dark;--bg:light-dark(#f5f5f3,#17171a);--ink:light-dark(#1d1d20,#f0f0ee);--mute:light-dark(rgba(29,29,32,.68),rgba(240,240,238,.68))}
body{margin:0;min-height:100dvh;display:grid;place-items:center;background:var(--bg);color:var(--ink);font:400 16px/1.5 Onest,system-ui,sans-serif}
main{box-sizing:border-box;width:min(100%,380px);padding:32px 24px 9vh;text-align:center}
img{display:block;width:88px;height:88px;margin:0 auto 22px;border-radius:50%}
h1{margin:0 0 8px;font-size:32px;line-height:1.1;letter-spacing:-.02em}
p{margin:0 0 26px;color:var(--mute);text-wrap:balance}
a{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:12px;background:var(--ink);color:var(--bg);font-weight:600;text-decoration:none}
a:hover{opacity:.9}a:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
</style>
</head>
<body><main><img src="/icon-192.png" alt="36 Streets"><h1>Studio</h1><p>Sign in with your email. We’ll send you a code, so there’s no password.</p><a href="${login}">Sign in</a></main></body>
</html>`;

export async function studioPage(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  const url = new URL(request.url);
  if (url.pathname === '/studio/' && !await mayOpen(request, env)) {
    const local = url.hostname === HOME || url.hostname === 'localhost';
    return new Response(page(local ? '/api/studio/designs/login' : `https://${HOME}/studio/`), {
      status: 401, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY' },
    });
  }
  const r = await env.ASSETS.fetch(new Request(new URL('/studio/', url), request)), out = new Response(r.body, r);
  out.headers.set('cache-control', 'private, no-cache');   // ask every time, so Studio closes when the sign-in ends
  return out;
}
