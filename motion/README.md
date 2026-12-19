# Motion — Jefferson & Beatriz

Vídeo curto de divulgação do site, montado com a identidade visual do próprio site.

```
motion/
├── motion.html          # a animação (é o projeto editável)
├── render.py            # renderizador frame a frame → MP4
├── relatorio-site.md    # QA do site (o que foi testado e o que está quebrado)
├── storyboard.md        # cena a cena, com tempos e animações
├── assets/              # recortes usados no vídeo + capturas do site
│   ├── arte-convite.png
│   ├── monograma.png
│   ├── flourish.png / flourish-gold.png
│   ├── photo-hands.jpg
│   ├── qr/site.png
│   └── site/            # 15 screenshots do site (desktop e mobile)
└── out/
    ├── motion-9x16.mp4  # o vídeo final (1080×1920, 30 fps, 12 s, 2,1 MB)
    └── preview/         # stills para revisão
```

---

## Assistir

```bash
xdg-open motion.html          # toca em loop no navegador
xdg-open "motion.html?t=8.9"  # congela em 8,9 s
```

## Renderizar

```bash
cd motion
python3 render.py                      # os 12 s completos → out/motion-9x16.mp4
python3 render.py --preview 1.6 8 11   # só stills em out/preview/
python3 render.py --fps 60             # mais fluido, arquivo maior
python3 render.py --size 1080x1080     # quadrado (precisa reposicionar os blocos)
```

Requisitos: `google-chrome`, `ffmpeg` e `python3` com `websockets`.
A renderização completa leva cerca de **1 min 40 s** nesta máquina.

---

## Como editar

Toda a animação está em duas partes do `motion.html`:

1. **Marcação** (dentro de `#stage`) — cada elemento tem posição fixa (`top: Npx`) e começa invisível.
2. **`seek(t)`** — uma única função que traduz o tempo `t` em posição/opacidade de cada elemento.
   Não existe CSS `@keyframes`: o estado é sempre derivado de `t`, então o frame 187 é sempre
   idêntico, e é por isso que a renderização fecha certo.

Ajustes mais comuns:

| Quero… | Onde mexer |
|---|---|
| Mudar um texto | Na marcação, no bloco da cena |
| Mudar quando algo entra | Os dois números em `prog(t, inicio, fim, …)` |
| Mudar a posição de um bloco | O `style="top: Npx"` do `.center` correspondente |
| Mudar uma cor | As variáveis `--champ`, `--vinho`, `--gold` no topo do `<style>` |
| Mudar a duração total | `DURATION` no JS e o laço de cenas em `seek()` |

Depois de qualquer mudança: `python3 render.py` de novo (~1 min 40 s).

---

## Adicionar música

O MP4 sai sem áudio. Para juntar uma faixa:

```bash
ffmpeg -i out/motion-9x16.mp4 -i trilha.mp3 \
  -c:v copy -c:a aac -b:a 192k -shortest \
  -movflags +faststart out/motion-9x16-com-audio.mp4
```

Se a trilha não tiver exatamente 12 s, o `-shortest` corta no fim do vídeo.
As marcas de corte por batida estão no `storyboard.md`.

---

## Créditos das imagens

Todas as imagens e tipografias vêm do site do casamento:
fotos da cerimônia civil (`img/galeria/`), arte e monograma do convite
(`img/convite-casamento.jpeg`), Cormorant Garamond e Montserrat
(self-hosted em `fonts/`). Nenhum banco de imagem externo foi usado.
