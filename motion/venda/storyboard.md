# Storyboard — vídeo de venda do site (30 s, 9:16)

Vídeo de **produto**: mostra o site real funcionando para vender o serviço de site
de casamento. Não é o filme do casamento — o filme de 12 s continua em `../`.

- Formato: 1080 × 1920 (9:16), 30 fps, 30,000 s, H.264 + AAC 48 kHz
- Trilha: original, sintetizada localmente (60 BPM, um acorde por compasso de 4 s)
- Arquivo: `out/site-9x16.mp4` · capa: `out/capa.png` · stills: `out/stills/`

## Grade de cortes

Cada cena dura 4 s e o corte cai no tempo 1 do compasso. O último bloco (CTA) tem 6 s.

| # | Tempo | Cena | Fundo |
|---|-------|------|-------|
| 1 | 0,0 – 4,0 | Abertura | vinho `#1a1a2e` |
| 2 | 4,0 – 8,0 | Contagem regressiva | champagne `#fafaf8` |
| 3 | 8,0 – 12,0 | Galeria | champagne |
| 4 | 12,0 – 16,0 | Presentes | champagne |
| 5 | 16,0 – 20,0 | Convite | champagne |
| 6 | 20,0 – 24,0 | Celular + computador | champagne |
| 7 | 24,0 – 30,0 | Chamada final | vinho |

Corte seco entre cenas (sem crossfade): a troca de imagem marca o tempo da música.
Nos 0,5 s iniciais há um véu escuro que se dissolve, então a abertura não começa vazia.

## Texto na tela (literal)

### 1 · Abertura (0 – 4 s)
```
SITE DE CASAMENTO
Um site inteiro
para um único dia.
—
Tudo o que os convidados precisam,
em um link só.
```
Celular sobe 150 px, assentado em 1,7 s; depois deriva devagar. Na tela, a home real
(menu, cartão do convite, "SAVE THE DATE / 06 de fevereiro de 2027 às 08:00 DA MANHÃ").

### 2 · Contagem regressiva (4 – 8 s)
```
CONTAGEM REGRESSIVA
Cada dia
mais perto.
O tempo passa na tela
de quem você ama.
```
A tela rola até o bloco "Falta pouco para o grande dia", com os quatro contadores
e a programação (Cerimônia 08h, Recepção após cerimônia). Os números são os do site
ao vivo — o vídeo nunca mostra uma data fixa de dias restantes.

### 3 · Galeria (8 – 12 s)
```
GALERIA
Civil, religioso
e os convidados.
As fotos enviadas pelos convidados
só se abrem no dia.
```
Começa na barra de abas (Nosso Civil · Religioso · Fotos dos Convidados), rola pelo
filme do civil e assenta em "Fotos do civil — 83 fotos", com a grade de fotos.

### 4 · Presentes (12 – 16 s)
```
LISTA DE PRESENTES
PIX e cartão
em até 12x.
Cotas de lua de mel e itens
para o novo lar.
```
Filtros por ambiente, busca, contador de presentes e o cartão da cota com
"Valor sugerido R$ 150,00" e o botão "Presentear".

### 5 · Convite (16 – 20 s)
```
CONVITE INDIVIDUAL
Cada convidado
recebe o seu.
Confirmação de presença por link,
sem instalar aplicativo.
```
O convite real: arte, "BEATRIZ & JEFFERSON", 06-02-2027, Capela São Maximiliano
Maria Kolbe, e o botão "Confirmar presença".

### 6 · Celular e computador (20 – 24 s)
```
NO CELULAR E NO COMPUTADOR
O mesmo cuidado
em qualquer tela.
Abre no navegador.
Não precisa instalar nada.
```
Janela de navegador com a versão desktop do site; o celular entra por cima,
mostrando outra seção. A barra de endereço traz `casamento-ten-rho.vercel.app`.

### 7 · Chamada final (24 – 30 s)
```
VEJA O SITE COMPLETO
Quer um
site assim?

[QR code]

casamento-ten-rho.vercel.app
Programação, galeria, presentes
e convite — tudo em um link.

Fale comigo no WhatsApp · (44) 99927-7915

FEITO SOB MEDIDA, DO CONVITE AO OBRIGADO.
```
Título e QR já estão postos no corte (o impacto da trilha cai junto). O QR aponta
para `https://casamento-ten-rho.vercel.app/` — a raiz do site, que abre para qualquer
pessoa; o convite com RSVP continua exigindo link com token.

## Origem de cada informação

Nada foi inventado. Datas, horários, endereços, textos e preços vêm do site publicado:

| No vídeo | De onde vem |
|---|---|
| 06 de fevereiro de 2027, 08:00, Cascavel – PR | `index.html` (herói e contagem) |
| Capela São Maximiliano Maria Kolbe | `index.html` (`#local`) |
| Cerimônia 08h · Recepção após cerimônia | `index.html` (`#programacao`) |
| "Fotos do civil — 83 fotos", abas da galeria | `galeria.html` |
| "PIX e cartão em até 12x", "Cota Lua de Mel" R$ 150 | `gifts.html` |
| Convite "BEATRIZ & JEFFERSON", "Confirmar presença" | `convite.html` |
| WhatsApp (44) 99927-7915 | `faq.html` |
| Contadores (59 dias, 09 horas…) | captura do site em 08/12/2026 |

## O que o vídeo **não** promete

- Não diz que a lista de presentes ou o RSVP são públicos: a confirmação é por
  link individual (token) e o site não expõe a lista de convidados.
- Não cita preço do serviço, prazo de entrega nem número de revisões.
- Não usa nome, data ou local que não esteja no site.

## Trilha

Sintetizada por `audio/build.py` (numpy/scipy), sem samples de terceiros — nenhuma
licença envolvida. Fá maior, progressão F – Am – Bb – Am/F – Gm – Bb – C – F,
60 BPM. Piano, pad, baixo, bumbo e chimbal entram em camadas ao longo dos 30 s;
whoosh discreto em cada corte, riser de 23,35 s a 24 s e impacto no início do CTA.
Master: −14,7 LUFS integrado, pico −8,8 dBFS.
