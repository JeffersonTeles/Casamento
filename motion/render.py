#!/usr/bin/env python3
"""
Renderiza motion.html em vídeo, frame a frame, de forma determinística.

Uso:
  python3 render.py                      # renderiza os 12s completos -> out/motion-9x16.mp4
  python3 render.py --preview 1.5 4 8    # só os instantes pedidos -> out/preview/t1.50.png ...
  python3 render.py --fps 30 --size 1080x1920

Requisitos: google-chrome (ou chromium), ffmpeg, python3 com websockets.
"""
import argparse, asyncio, base64, json, os, shutil, subprocess, sys, time, urllib.request
import websockets

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = 'file://' + os.path.join(HERE, 'motion.html') + '?render=1'
OUT = os.path.join(HERE, 'out')
FRAMES = os.path.join(OUT, 'frames')


def find_chrome():
    for c in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'):
        if shutil.which(c):
            return shutil.which(c)
    sys.exit('Chrome/Chromium não encontrado.')


async def render(times, w, h, frames_dir, port=9481):
    profile = '/tmp/opencode/motion-profile'
    shutil.rmtree(profile, ignore_errors=True)
    chrome = subprocess.Popen([
        find_chrome(), '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
        '--force-device-scale-factor=1', '--font-render-hinting=none',
        '--remote-debugging-port=%d' % port, '--user-data-dir=' + profile,
        '--window-size=%d,%d' % (w, h), 'about:blank',
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    try:
        target = None
        for _ in range(50):
            try:
                tabs = json.load(urllib.request.urlopen('http://127.0.0.1:%d/json' % port))
                pages = [t for t in tabs if t['type'] == 'page']
                if pages:
                    target = pages[0]['webSocketDebuggerUrl']
                    break
            except Exception:
                pass
            await asyncio.sleep(0.3)
        if not target:
            sys.exit('Não consegui falar com o Chrome.')

        async with websockets.connect(target, max_size=10 ** 8) as ws:
            n = 0

            async def call(method, params=None):
                nonlocal n
                n += 1
                await ws.send(json.dumps({'id': n, 'method': method, 'params': params or {}}))
                while True:
                    msg = json.loads(await ws.recv())
                    if msg.get('id') == n:
                        if 'error' in msg:
                            raise RuntimeError(msg['error'])
                        return msg

            await call('Page.enable')
            await call('Runtime.enable')
            await call('Emulation.setDeviceMetricsOverride',
                       {'width': w, 'height': h, 'deviceScaleFactor': 1, 'mobile': False})
            await call('Page.navigate', {'url': PAGE})

            # espera fontes + imagens + engine pronta
            for _ in range(120):
                r = await call('Runtime.evaluate', {
                    'expression': "!!window.__ready && document.fonts.status === 'loaded'",
                    'returnByValue': True})
                if r['result']['result'].get('value'):
                    break
                await asyncio.sleep(0.1)
            else:
                sys.exit('A página não ficou pronta (fontes/imagens).')

            t0 = time.time()
            for i, t in enumerate(times):
                await call('Runtime.evaluate', {
                    'expression': 'window.seek(%f)' % t, 'returnByValue': True})
                shot = await call('Page.captureScreenshot', {'format': 'png', 'fromSurface': True})
                data = base64.b64decode(shot['result']['data'])
                path = os.path.join(frames_dir, 'f%04d.png' % i)
                with open(path, 'wb') as fh:
                    fh.write(data)
                if (i + 1) % 30 == 0 or i == len(times) - 1:
                    el = time.time() - t0
                    print('  %d/%d frames · %.1fs · %.0f ms/frame'
                          % (i + 1, len(times), el, el / (i + 1) * 1000), flush=True)
    finally:
        chrome.terminate()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--size', default='1080x1920')
    ap.add_argument('--duration', type=float, default=12.0)
    ap.add_argument('--preview', nargs='*', type=float)
    args = ap.parse_args()

    w, h = (int(x) for x in args.size.split('x'))

    if args.preview is not None:
        frames_dir = os.path.join(OUT, 'preview')
        shutil.rmtree(frames_dir, ignore_errors=True)
        os.makedirs(frames_dir, exist_ok=True)
        print('Renderizando %d stills em %dx%d' % (len(args.preview), w, h))
        asyncio.run(render(args.preview, w, h, frames_dir))
        for t in args.preview:
            print('  %s/t%05.2f.png' % (frames_dir, t))
        return

    shutil.rmtree(FRAMES, ignore_errors=True)
    os.makedirs(FRAMES, exist_ok=True)
    total = int(round(args.duration * args.fps))
    times = [i / args.fps for i in range(total)]
    print('Renderizando %d frames · %dx%d · %dfps' % (total, w, h, args.fps))
    asyncio.run(render(times, w, h, FRAMES))

    mp4 = os.path.join(OUT, 'motion-%s.mp4' % ('9x16' if h > w else '16x9' if w > h else '1x1'))
    cmd = [
        'ffmpeg', '-y', '-framerate', str(args.fps), '-i', os.path.join(FRAMES, 'f%04d.png'),
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
        '-vf', 'scale=%d:%d:flags=lanczos' % (w, h), mp4,
    ]
    print('Codificando com ffmpeg…')
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    size = os.path.getsize(mp4) / 1024 / 1024
    print('OK  %s  (%.1f MB)' % (mp4, size))


if __name__ == '__main__':
    main()
