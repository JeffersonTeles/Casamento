# Relatório de QA — casamento-ten-rho.vercel.app

Teste feito em 08/12/2026, em produção, com Chrome headless (desktop 1440×900 e mobile 390×844),
CDP para captura de rede/console e `curl` para checagem de status HTTP.

---

## 1. O que foi testado

| Item | Como | Resultado |
|---|---|---|
| Status HTTP de todas as páginas | `curl` | Tudo 200, exceto `favicon.ico` e `robots.txt` (404) |
| Console e requisições de rede | CDP (`Network`, `Log`, `Runtime`) | 1 erro de rede (400 do Supabase) e 1 404 de favicon |
| Renderização da lista de presentes | DOM | 76 itens renderizados corretamente |
| Layout desktop/mobile | screenshots 1440 e 390 | Sem quebra de layout; ver itens 3.6 e 3.7 |
| Links de navegação | varredura de `href` | 1 âncora quebrada (`galeria.html#convidados`) |
| Fluxo de RSVP | leitura de código + navegação | Funciona por link com token; sem token dá erro genérico |
| Links externos (mapas, WhatsApp) | `curl` | Todos respondem |

---

## 2. Informações extraídas do site (usadas no motion — nada inventado)

- **Casal:** Jefferson & Beatriz (o convite impresso grafa "Beatriz & Jefferson")
- **Data:** 06 de fevereiro de 2027, às 08:00 da manhã ("pontualmente")
- **Cerimônia:** Capela São Maximiliano Maria Kolbe — R. Frei Maximiliano Kolbe, 970 — Cascavel, PR
- **Recepção:** Recanto Família Souza (sem horário definido no site)
- **Traje:** Social / Livre — "Sem cores brancas"
- **Paleta:** vinho `#1a1a2e`, dourado `#c9a96e`, champagne `#fafaf8`
- **Tipografia:** Cormorant Garamond (títulos) + Montserrat (rótulos, tracking largo)
- **Elementos gráficos:** monograma "B&J", floreio com coração, aquarela do arco com o casal
- **Frase da home:** "Celebramos o amor em sua forma mais pura."
- **Frase da galeria:** "Um pedacinho do nosso civil"
- **Assinatura do rodapé:** "Com carinho, Jefferson & Beatriz"

---

## 3. Problemas encontrados

### 3.1 Crítico — vídeo/performance: SDK do Mercado Pago bloqueia a renderização

`gifts.html` linha 34 carrega o SDK de forma **síncrona no `<head>`**:

```html
<script src="https://sdk.mercadopago.com/js/v2"></script>
```

Isso paralisa o parser até o script responder. Medido com 4G lento + 4× de CPU:

| Cenário | Primeiro conteúdo na tela |
|---|---|
| Como está hoje | **3,4 s** |
| Com o SDK bloqueado | **1,2 s** |

O SDK **já é carregado sob demanda** na linha 1239 (`if (typeof window.MercadoPago === 'undefined')`),
então a linha 34 é redundante. É a explicação mais provável para o "não carregou" relatado:
em rede ruim ou com bloqueador de anúncios, a página fica em branco esperando o terceiro.
**Correção: uma linha removida.**

### 3.2 Alto — erro 400 em produção na leitura de preços

`gifts.html` linha 566 monta a query do PostgREST à mão:

```js
fetch(`${url}/rest/v1/settings?key=in.%(cota_lua_de_mel_price,cota_jantar_romantico_price)&select=key,value`)
```

O `%` solto no meio do filtro invalida a URL → **HTTP 400** em toda visita à lista de presentes.
Efeito: os preços das cotas caem no valor padrão (150 e 200) em vez do valor configurado.
**Correção: usar `encodeURIComponent` no filtro ou trocar por `supabase-js`.**

### 3.3 Alto — link de âncora quebrado

`index.html` aponta para `galeria.html#convidados`, mas **nenhum elemento tem `id="convidados"`**
em `galeria.html`. O convidado clica e chega no topo da galeria, não na aba certa.

### 3.4 Médio — HTML inválido no index

Entre as seções `#local` e `#contagem` existe um `<div class="text-center mb-4">` que nunca fecha
(linha 291). O navegador fecha sozinho no fim do `<main>`, o que envolve contagem e programação
numa div herdada. Não quebra visualmente hoje, mas é frágil: qualquer mudança de layout ali pode
produzir efeito colateral.

### 3.5 Médio — RSVP sem entrada pública (é intencional, mas gera atrito)

O RSVP existe e funciona, porém **só via link individual com token** (`convite.html?token=…`),
gerado no painel de organização e enviado por WhatsApp. O site não tem entrada pública — e
provavelmente não deve ter.

Consequência prática: quando alguém **encaminha** o link sem token, a página abre bonita,
mas ao tocar em "Confirmar Presença" aparece *"Erro: convidado não identificado"*.
**Sugestão:** quando não houver token, esconder o botão e mostrar "Use o link que você recebeu".

### 3.6 Médio — cabeçalho sticky ocupa 15% da tela no celular

Medido em 390×844: o header tem **123–128 px de altura** e fica fixo. São duas linhas
(nome em 2xl + 5 links). Num aparelho de 844 px isso é 15% permanente de tela.
Sugestão: uma linha só (marca 18px + links 13px) → cerca de 88 px.

### 3.7 Médio — menu com alvos pequenos e espaçamento irregular

- Links com **12 px** e **32 px de altura** (recomendado: 13–14 px e 44 px de toque).
- Padding inconsistente: `px-1` → `min-[390px]:px-3.5` → `md:px-3`, com `gap-0` no mobile.
- Estado ativo é `bg-[#1a1a2e]/5` (5% de preto): praticamente invisível, sem `aria-current`.
- "Sobre" e "Local" apontam para `index.html#sobre` e `#local`, e a lógica de destaque ignora
  qualquer href com `#` — esses dois **nunca** ficam marcados.

### 3.8 Baixo — `favicon.ico` e `robots.txt` retornam 404

O navegador pede `/favicon.ico` em toda visita e recebe 404 (o `icon-192.svg` está declarado nas
páginas, mas não cobre o pedido automático). `robots.txt` também falta — para um site de casamento
não é grave, mas indexar o site em buscador pode não ser desejado.

### 3.9 Baixo — inconsistências de conteúdo

- O convite grafa **"BEATRIZ & JEFFERSON"**; o site inteiro grafa **"Jefferson & Beatriz"**.
- A programação lista "Recepção após cerimônia" com horário **"—"** (indefinido).
- `index.html` tem `.premium-glass` definido **duas vezes** (a segunda sobrescreve a primeira).

### 3.10 Baixo — contraste (já mapeado antes, segue pendente)

Dourado sobre champagne em textos pequenos (2,1:1) e `zinc-400`/`slate-400`
em 54 pontos (2,4:1). Para o público-alvo (família, convidados mais velhos) vale corrigir.

---

## 4. Screenshots capturados

Todos em `motion/assets/site/`, JPEG 1280 px de largura (desktop) e 1170 px (mobile, 3× DPR).

| Arquivo | Conteúdo |
|---|---|
| `01-home-hero-desktop.jpg` | Hero completo: nomes, data, traje, arte do convite, Capela + botões de mapa |
| `02-home-sobre-desktop.jpg` | Faixa "Save the date" / apresentação |
| `03-home-contagem-desktop.jpg` | Galeria de momentos + bloco de presentes |
| `04-home-programacao-desktop.jpg` | Programação (cerimônia e recepção) |
| `05-home-local-desktop.jpg` | Bloco "Onde será" |
| `06-presentes-desktop.jpg` | Topo da lista de presentes |
| `07-presentes-grid-desktop.jpg` | Grade de presentes com filtros |
| `08-galeria-desktop.jpg` | Abas da galeria |
| `09-duvidas-desktop.jpg` | FAQ |
| `10-convite-desktop.jpg` | Convite com arte em aquarela |
| `11-home-hero-mobile.jpg` | Hero no celular (referência de composição vertical) |
| `12-home-contagem-mobile.jpg` | Contagem regressiva em 2×2 |
| `13-home-programacao-mobile.jpg` | Programação no celular |
| `14-presentes-mobile.jpg` | Lista de presentes no celular |
| `15-galeria-mobile.jpg` | Galeria no celular |

Além dessas, `motion/assets/` guarda os recortes usados no vídeo:
`arte-convite.png`, `monograma.png`, `flourish.png`, `flourish-gold.png`, `photo-hands.jpg`
e o QR em `assets/qr/site.png`.
