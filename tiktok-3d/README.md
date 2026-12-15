# ZIFT TikTok 3D (Three.js)

Animații low-poly pentru clipurile TikTok ZIFT. `anim.html` + `anim.js` = scena „De ce bogații cumpără o singură dată” (0:00–0:19).

Randare locală (Windows, Chrome cu GPU):
1. `npm install`
2. `python -m http.server 8765` în acest folder
3. `node render.js frames 0 19 30`
4. `ffmpeg -framerate 30 -i frames/f_%05d.jpg -i sfx.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -shortest out.mp4`
