# Vídeo de venda do site · 30 s

Pasta separada do filme do casamento (`../`). Aqui o produto vendido é o **site**:
mockups com o site real, trilha original e chamada final com QR code e WhatsApp.

```
out/site-9x16.mp4    1080×1920 · 30 fps · 30,0 s · H.264 + AAC (7,3 MB)
out/capa.png         capa do vídeo (1080×1920)
out/stills/          um frame de cada cena
storyboard.md        roteiro, texto literal, grade de cortes, origens
```

## Como regerar

```bash
# 1. trilha (30 s, 48 kHz estéreo)
cd audio && python3 build.py && cd ..

# 2. stills para revisar o layout (segundos)
python3 render.py --preview 3.4 7.0 11.2 15.2 19.2 23.2 28.6

# 3. vídeo completo (≈5 min, 900 frames)
python3 render.py

# variações
python3 render.py --fps 60          # 60 fps
python3 render.py --no-audio        # sem trilha
python3 render.py --duration 30     # duração
```

O renderer abre o Chrome headless via CDP, chama `window.seek(t)` em cada frame e
captura a tela. Não há `@keyframes` — todo o movimento é função determinística de
`t`, então o frame N é sempre o mesmo, em qualquer máquina.

Revisar no navegador:

```
motion.html            toca em loop
motion.html?t=12.5     congela em 12,5 s
```

## Estrutura

```
motion.html        palco 1080×1920 + motor (seek)
render.py          CDP → PNG frames → ffmpeg
audio/build.py     síntese da trilha (numpy/scipy)
audio/out/trilha.wav
assets/site/       capturas completas do site (mobile 390×844 @3x, desktop 1440×900 @2x)
assets/ui/         monograma, florão, QR, recorte da home desktop
```

`assets/site/m-gifts.png` é uma costura de três capturas de viewport: a captura de
página inteira quebra o grid da lista de presentes no Chrome headless.

## Especificações

| | |
|---|---|
| Resolução | 1080 × 1920 (9:16) |
| Frame rate | 30 fps (progressive) |
| Duração | 30,000 s |
| Vídeo | H.264 High, ~1,8 Mbps, `yuv420p`, `+faststart` |
| Áudio | AAC-LC 48 kHz estéreo, 192 kbps, −14,7 LUFS |
| Fontes | Cormorant Garamond + Montserrat (as mesmas do site, self-hosted) |
| Cores | vinho `#1a1a2e`, dourado `#c9a96e`, champagne `#fafaf8` |

## Regras seguidas

- Nenhum nome, data, local ou horário inventado: tudo sai das capturas do site.
- Sem emoji e sem ícone de biblioteca: só o que existe na interface.
- Texto curto, alto contraste, legível em tela de celular.
- Movimento suave (fade, subida curta, parallax leve); sem efeito exagerado.
- Nada nesta pasta vai para produção (`.vercelignore` cobre `motion/`).
