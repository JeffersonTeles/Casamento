# Storyboard — "Jefferson & Beatriz · 06.02.2027"

**Formato:** 1080 × 1920 (9:16) · 30 fps · 12,0 s · H.264 · sem áudio
**Arquivo:** `out/motion-9x16.mp4`

Toda a direção sai da identidade do site: champagne `#fafaf8`, vinho `#1a1a2e`,
dourado `#c9a96e`, Cormorant Garamond nos títulos e Montserrat com tracking largo nos rótulos.
Nenhum texto foi inventado — tudo vem das páginas do site ou do convite impresso.

---

## Linha do tempo

```
0s        2,45      5,45    7,05      9,05   9,45          12s
|─ abertura ─|─ convite ─|─ foto ─|─ informações ─|─ CTA ─|
```

---

## Cena 1 — Abertura · 0,00 – 2,45 s

| | |
|---|---|
| **Texto na tela** | `B&J` (monograma) · floreio com coração · `JEFFERSON & BEATRIZ` · `06 · 02 · 2027` |
| **Fundo** | Champagne com gradiente radial quente |
| **Referência** | Convite impresso (`monograma.png`, `flourish.png`) + eyebrown da home |
| **Animação** | A moldura dourada fina se desenha de 0,05 a 0,85 s (escala 0,972 → 1). O monograma entra de 0,40 a 1,05 s subindo 20 px com escala 0,90 → 1 (ease-out quint). O floreio entra em 0,78 s, os nomes em 1,05 s e a data em 1,35 s, cada um 16 px abaixo do lugar, subindo. O conjunto inteiro cresce 3% até 2,45 s — respiração lenta. |
| **Saída** | Fade para champagne de 2,05 a 2,45 s |

> O monograma e o floreio são recortes reais do convite, com o fundo removido e
> reescalados 4× com nitidez, para não tremer na tela grande.

---

## Cena 2 — Convite · 2,50 – 5,45 s

| | |
|---|---|
| **Texto na tela** | `Jefferson & Beatriz` · *"Celebramos o amor em sua forma mais pura."* |
| **Visual** | A aquarela do convite (arco, casal, cadeiras, flores) num cartão arredondado com fio dourado e sombra suave |
| **Referência** | `assets/arte-convite.png` (recorte do convite) — é o mesmo cartão que aparece no hero do site |
| **Animação** | O cartão sobe 120 px de 2,52 a 3,55 s (ease-out quint) e reduz de 1,055 para 1,0 — o efeito de "pousar". Depois continua crescendo 1% até 5,20 s (parallax lento). Os nomes entram em 3,15 s e a frase em 3,50 s, 26 e 20 px abaixo. |
| **Saída** | Fade de 5,05 a 5,45 s |

> A frase é literal da home do site. O "&" vai em dourado itálico, como no hero.

---

## Cena 3a — Foto · 5,45 – 7,05 s

| | |
|---|---|
| **Texto na tela** | `UM PEDACINHO DO NOSSO CIVIL` |
| **Visual** | Foto das mãos com as alianças (`img/galeria/foto-05.jpg`), sangrando no quadro inteiro |
| **Referência** | É a mesma imagem usada como poster do vídeo da galeria no site |
| **Animação** | Fade in da foto de 5,45 a 6,05 s. Ken Burns lento: escala 1,055 → 1,02 com deslocamento de 22 px (de 5,45 a 7,20 s). Legenda entra em 5,95 s subindo 18 px. |
| **Saída** | Legenda sai em 6,88 s; a foto é coberta pela cortina |

> A fonte era 960 × 1280; foi preparada em 1440 × 2560 com nitidez para o Chrome
> reduzir em vez de ampliar — evita a imagem "borrada".

---

## Cena 3b — Informações · 7,05 – 9,45 s

| | |
|---|---|
| **Texto na tela** | `06 · 02 · 2027` · `ÀS 08 HORAS` · `Capela São Maximiliano Maria Kolbe` · `R. FREI MAXIMILIANO KOLBE, 970` / `CASCAVEL · PARANÁ` |
| **Fundo** | Vinho profundo com gradiente, moldura dourada |
| **Transição** | **Cortina**: o painel escuro sobe cobrindo a foto de 7,05 a 7,55 s (ease-in-out). É o único corte "duro" do vídeo — dá ritmo e evita o cinza sujo do crossfade entre foto e fundo escuro. |
| **Animação** | Os elementos entram em cascata sobre a cortina já parada: data em 7,55 s (escala 0,975 → 1), hora em 7,80, filete dourado que se desenha em 7,92, nome da capela em 8,03, endereço em 8,22, floreio em 8,38. |
| **Saída** | A cortina sobe e sai de 9,05 a 9,45 s |

> Esse bloco escuro no meio é o que faz o vídeo não parecer um slide: a data é o
> único momento de contraste forte, então ela vira o centro de atenção.

---

## Cena 4 — Chamada para ação · 9,45 – 12,00 s

| | |
|---|---|
| **Texto na tela** | `NOSSO SITE` · `Acesse e veja todos os detalhes` · QR code · `casamento-ten-rho.vercel.app` · `Programação, local, galeria e lista de presentes.` · *Com carinho, Jefferson & Beatriz* |
| **Visual** | QR em cartão branco com fio dourado, moldura fina no quadro, floreio fechando |
| **Animação** | O olho entra em 9,50 s, o título em 9,58, o QR em 9,72 (escala 0,93 → 1), a URL em 10,10, o subtítulo em 10,22, o floreio em 10,38 e a assinatura em 10,50. Tudo estabilizado em 10,90 s e seguro até o fim. |
| **Fim** | Sem fade a preto — o último frame é o CTA completo, para o loop do Reels voltar direto ao `B&J` |

> **Por que o CTA não pede "confirme sua presença":** o RSVP do site é por link
> individual com token, enviado por WhatsApp. O site não tem (e não precisa ter) entrada
> pública de RSVP. Prometer confirmação no site no vídeo seria mentira.

---

## Áudio

O vídeo foi entregue **sem faixa de áudio** — não há no ambiente uma fonte de música com
licença verificável, e inventar uma seria pior que não ter.

Se for adicionar, a grade de tempo foi pensada para **90 BPM** (1 batida = 0,667 s).
Marcas naturais para cortes/acordes:

| Tempo | Beat | Evento |
|---|---|---|
| 0,00 | 1 | abre |
| 1,33 | 3 | nomes entram |
| 2,67 | 5 | troca para o convite |
| 3,33 | 6 | nomes do casal |
| 5,33 | 9 | troca para a foto |
| 7,00 | 11 | cortina sobe (impacto) |
| 9,33 | 15 | cortina sai (respiração) |
| 10,67 | 17 | CTA completo |

Sugestão: instrumental de piano e cordas, sem percussão até 7 s, entrada de grave na cortina.

---

## Ajustes possíveis (é só pedir)

- **Outro formato:** o projeto aceita `--size 1080x1080` (feed) e `--size 1920x1080` (telão);
  os blocos precisam de repositionamento, são ~10 minutos de ajuste.
- **Outra duração:** a timeline está toda em `motion.html`; esticar para 15 s é distribuir
  os mesmos instantes.
- **Versão com contagem regressiva:** hoje o vídeo não usa número de dias de propósito —
  um "faltam 59 dias" envelhece no dia seguinte. Se quiser, faço uma versão datada.
- **Selo "confirme sua presença"**: caberia no lugar do subtítulo, mas só faz sentido se
  o link de RSVP for aberto/publicado.
