# A Casa que Lembra

Terror psicológico em primeira pessoa que roda direto no navegador. Feito do zero com WebGL2 e JavaScript puro, sem engine e sem nenhum arquivo de imagem ou som baixado: as paredes, o piso, a aparição, a luz da lanterna, a chuva, os rangidos e a caixinha de música são gerados por código.

**Jogar:** COLE_AQUI_O_LINK_DA_VERCEL (use fones de ouvido)

![A Casa que Lembra](assets/og.jpg)

## A história

São Bento do Ouro, Minas Gerais. O casarão dos Andrade, contado em três capítulos, cada um pelos olhos de um irmão:

1. **Tomás, 1996.** Noite de tempestade, sem luz. A irmã caçula, Nina, sumiu da cama. Com dez anos e uma lanterna, Tomás segue os desenhos que ela deixou pela casa.
2. **Lúcia, 2026.** Trinta anos depois, a irmã mais velha volta para vender o casarão. Entre os móveis cobertos por lençóis, encontra as cartas da avó Benedita, e alguns cômodos voltam a ser 1996 por alguns segundos.
3. **Nina.** A casa mistura as duas épocas. Nina acorda no quarto que a avó lacrou e precisa levar até ele as três lembranças que a carta pede.

## Controles

| Tecla | Ação |
| --- | --- |
| WASD ou setas | andar |
| Mouse | olhar |
| E | usar objetos e abrir portas |
| F | ligar e desligar a lanterna |
| H | dica (aperte de novo para uma pista mais clara) |
| Shift | apressar o passo |
| Esc | pausa |

No celular, o lado esquerdo da tela anda, o direito olha, e há botões de Usar e Lanterna.

## Como foi feito

| Parte | Arquivo |
| --- | --- |
| Plantas dos dois andares em texto, geometria das paredes, batentes e escada, colisão | `js/house.js` |
| Móveis por época (em 2026 aparecem cobertos por lençóis) | `js/props.js` |
| Texturas pintadas em canvas: papéis de parede, madeira, ladrilho, janela com lua, a aparição | `js/textures.js` |
| Renderizador WebGL2: um shader com lanterna em cone, luzes pontuais, névoa, granulado e vinheta | `js/gl.js` |
| Som sintetizado com Web Audio, com áudio 3D (HRTF) para os sons virem do lugar certo | `js/audio.js` |
| Capítulos, objetos, gatilhos e eventos da história | `js/story.js` |
| Laço do jogo, portas, aparições, legendas, bilhetes e controles | `js/main.js` |

Algumas ideias que fazem o medo funcionar:

- **A aparição só existe no escuro.** Quando o facho da lanterna fica sobre ela, ela some, a luz falha e um sussurro vem daquele ponto.
- **O tempo muda o lugar.** O mesmo casarão é desenhado em duas épocas: em 1996 a luz é quente e os móveis estão em uso; em 2026 tudo é desbotado e coberto. Nos lapsos de tempo, a troca acontece na frente do jogador.
- **Dicas que não estragam o mistério.** A tecla H mostra primeiro um pensamento do personagem; só quem apertar de novo recebe o caminho.
- **A família aparece.** Nina passa correndo no fim do corredor, as crianças surgem à mesa nos lapsos de tempo, e Lúcia e Tomás adultos aparecem como ecos no último capítulo.
- **A casa reage.** Relógio parado às 3h17, piano, rádio, lareira, retrato, diário: cada objeto tem uma fala diferente em cada época, e de tempos em tempos a casa faz barulho sozinha.
- **O corredor que não acaba.** No último capítulo, o corredor de cima leva o jogador de volta ao começo duas vezes antes de deixar passar.

### Testes

```bash
node --test tests/*.test.mjs
```

Os testes conferem as plantas (bordas fechadas, portas e escadas no lugar), a colisão com portas abertas e fechadas, se todo objeto e gatilho de cada capítulo pode ser alcançado a partir do ponto de partida, e simulam uma partida inteira de cada capítulo com um jogo falso, garantindo que dá para chegar ao final.

## Rodar localmente

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

## Créditos

História, código, texturas e sons: Samara Paloma.
Fontes [IM Fell English](https://github.com/google/fonts/tree/main/ofl/imfellenglish) e [Courier Prime](https://github.com/google/fonts/tree/main/ofl/courierprime), sob a SIL Open Font License (licenças em `assets/fonts/`).

Obra original. Personagens, lugares e acontecimentos são fictícios.
