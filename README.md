# bosatek.com

Website for BosaTek: websites, donation pages and security checks for small businesses and nonprofits. Live at [bosatek.com](https://bosatek.com).

| File | What it is |
|---|---|
| `index.html`, `style.css`, `main.js` | The page, its look, and the forms |
| `scene.js` | The 3D shop that gets built as you scroll. All drawn in code, no model files |
| `three.js` | [three.js](https://threejs.org) 0.187.0 (MIT), bundled down to what `scene.js` uses |
| `stills/` | Pictures shown when a phone can't run 3D or has data saver on |
| `shots/` | Screenshots of client sites |
| `pics/` | Small 3D pictures of each feature |
| `_headers` | Security and caching headers, read by Cloudflare Pages |
| `fonts/` | Archivo (Open Font License) |
| `analytics.js` | Google Analytics 4 setup |
| `assets/` | Logo and the image shown when the link is shared |

Plain HTML, CSS and JavaScript with no build step, on Cloudflare Pages. The contact form goes to Formspree.

To run it locally: `python -m http.server`, then open http://localhost:8000. Opening `index.html` directly won't load the 3D.

A new outside script, font or image host has to be added to the Content-Security-Policy line at the top of `index.html`, or browsers will block it.

Contact: hello@bosatek.com or (515) 468-2767
