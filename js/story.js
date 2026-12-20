// A história em três capítulos. Cada capítulo descreve ambiente, portas, objetos e gatilhos,
// e conversa com o jogo só pela interface `g` (por isso dá para testar no Node com um g falso).

const C = (cx, cy) => ({ x: cx * 2 + 1, z: cy * 2 + 1 }); // centro de uma célula, em metros

const LOCKED_AZUL = "As tábuas pregadas na porta estão frias. Do outro lado, silêncio.";

export const CHAPTERS = [
  // =====================================================================================
  {
    id: "tomas",
    who: "Tomás",
    title: "I. Tomás",
    year: "Noite de 14 de junho de 1996",
    card: ["A tempestade derrubou a luz de São Bento do Ouro.", "Tomás tem dez anos. Acorda com um trovão.", "A cama da irmã está vazia."],
    era: "1996",
    env: { ambient: [0.022, 0.024, 0.034], fog: 0.11, fogColor: [0, 0, 0], age: 0, warm: 0.6, flash: 1, storm: true, beds: { chuva: 0.8, vento: 0.5, zumbido: 0.35 } },
    lights: [
      { floor: 1, x: 1.2, y: 1.7, z: 7, r: 4.5, color: [0.12, 0.15, 0.24] },
      { floor: 1, x: 28, y: 1.7, z: 17.6, r: 4, color: [0.08, 0.1, 0.18] },
      { floor: 0, x: 1.2, y: 1.7, z: 17, r: 4, color: [0.08, 0.1, 0.18] },
      { floor: 0, x: 7, y: 1.7, z: 1.2, r: 5, color: [0.1, 0.12, 0.2] }
    ],
    start: { floor: 1, x: 4.6, z: 6.6, yaw: -Math.PI / 2 },
    doors: { criancas: "open", pais: "open", banheiro: "closed", lucia: "closed", azul: "locked", sala: "closed", jantar: "closed", cozinha: "closed", "sala-jantar": "open", "jantar-cozinha": "closed", escritorio: "locked" },
    lockedText: { escritorio: "Trancada. O vô nunca deixa ninguém entrar no escritório.", azul: "Trancada. A mãe diz que esse quarto não é para brincar." },
    frontDoor: "Trancada. O pai levou a chave.",
    eye: 1.25,
    items: [
      { id: "cama-nina", floor: 1, x: 2.8, y: 0.55, z: 9, kind: "none", prompt: "Olhar a cama da Nina", use: (g) => g.say("A cama da Nina ainda está quente.", "Tomás") },
      {
        id: "desenho1", floor: 1, x: 13, y: 0.02, z: 15.2, kind: "note", prompt: "Pegar o desenho",
        use: (g) => g.note("Desenho da Nina", "Uma casa com muitas janelas. Numa delas, uma moça de vestido cinza.\n\nEmbaixo, com letra torta:\n\"ELA DIS QUE A CASA FICA TRISTE QUANDO A GENTE VAI EMBORA\"", () => {
          g.flag("d1"); g.objective("Descer até o térreo.");
          g.after(2.5, () => g.ghost({ floor: 1, x: 32.5, z: 16, mode: "flash", dur: 7, onGone: () => { g.door("pais", "slam"); g.after(1.2, () => g.say("Nina? Isso não tem graça.", "Tomás")); } }));
          g.after(1.2, () => g.sound("passosLonge", g.pos(0, 24, 17)));
          g.after(4.5, () => g.say("Alguém está andando lá embaixo.", "Tomás"));
        })
      },
      {
        id: "desenho2", floor: 0, x: 26, y: 0.02, z: 22.4, kind: "note", prompt: "Pegar o desenho", when: (g) => g.has("d1"),
        use: (g) => g.note("Outro desenho", "A família de mãos dadas: o pai, a mãe, a Lúcia, o Tomás e a Nina.\n\nDo lado, uma sexta pessoa, cinza, maior que todos.\n\nA Nina riscou a cabeça dela com força.", () => {
          g.flag("d2"); g.musicBox(g.pos(0, 3, 7, 1));
          g.objective("Seguir o som da caixinha de música.");
          g.after(1, () => g.door("sala", "creak"));
          g.after(2, () => g.figure({ who: "nina", floor: 0, x: 12, z: 15.6, to: [{ x: 9, z: 15.2 }, { x: 9, z: 10.5 }], speed: 1.6, sound: true }));
        })
      },
      {
        id: "desenho3", floor: 0, x: 3.4, y: 0.02, z: 7.6, kind: "note", prompt: "Pegar o desenho", when: (g) => g.has("d2"),
        use: (g) => g.note("O último desenho", "A lareira da sala. Dentro dela, uma portinha pequena, do tamanho de uma criança.\n\nO papel está úmido e cheira a cinza.", () => {
          g.flag("d3"); g.stopMusicBox();
          g.after(1.5, () => g.sound("toque", g.pos(0, 9, 18, 1.2)));
          g.after(2.8, () => g.say("Tomás... aqui embaixo é frio.", "Nina, de longe"));
          g.after(4.5, () => { g.door("escritorio", "unlock"); g.door("escritorio", "creak"); g.objective("Entrar no escritório do vô."); });
        })
      },
      {
        id: "caixinha", floor: 0, x: 7.5, y: 0.8, z: 23.1, kind: "musicbox", prompt: "Pegar a caixinha de música", when: (g) => g.has("d3"),
        use: (g) => {
          g.say("Ainda está quente, como se alguém tivesse acabado de segurar.", "Tomás");
          g.hideItem("caixinha");
          g.after(1.6, () => { g.flicker(1.6); g.sound("coracao"); });
          g.after(3.2, () => { g.flashOff(4); g.ghost({ mode: "behind", dur: 3.4 }); });
          g.after(4.2, () => g.sound("susto"));
          g.after(6.8, () => g.end([
            "Naquela noite, Nina sumiu por sete horas.",
            "Voltou de manhã, descalça, sem lembrar de nada.",
            "Ninguém nunca encontrou a porta pequena."
          ]));
        }
      },
      { id: "tel-1996", floor: 0, x: 21.5, y: 0.95, z: 20.45, kind: "none", prompt: "Tirar o telefone do gancho", use: (g) => { g.sound("estatica", null, 1.2); g.say("Mudo. A tempestade derrubou a linha.", "Tomás"); } }
    ],
    triggers: [
      {
        id: "corredor", floor: 1, rect: [2, 14, 34, 18], run: (g) => {
          g.after(0.5, () => {
            g.figure({ who: "nina", floor: 1, x: 24, z: 15.4, to: [{ x: 30, z: 15.6 }, { x: 31.5, z: 19.5 }], speed: 2.6, sound: true });
            g.sound("passosLonge", g.pos(1, 28, 16), 4);
          });
          g.after(1.6, () => g.say("Nina! Espera!", "Tomás"));
        }
      },

      { id: "desceu", floor: 0, rect: [18, 20, 34, 26], when: (g) => g.has("d1"), run: (g) => g.say("Tá muito escuro aqui embaixo.", "Tomás") },
      { id: "sala-sussurro", floor: 0, rect: [2, 2, 16, 12], when: (g) => g.has("d2") && !g.has("d3"), run: (g) => g.sound("sussurro", g.pos(0, 2.5, 7, 1.2)) },
      { id: "escritorio-entrou", floor: 0, rect: [2, 20, 16, 26], when: (g) => g.has("d3"), run: (g) => { g.musicBox(g.pos(0, 7.5, 23.1, 0.9), 0.35); g.after(2.5, () => g.stopMusicBox()); } }
    ],
    begin: (g) => {
      g.objective("Encontrar a Nina.");
      g.after(1, () => g.say("Nina? ...Nina, cadê você?", "Tomás"));
      g.after(4, () => g.say("[F] liga e desliga a lanterna.", null, 4));
    }
  },

  // =====================================================================================
  {
    id: "lucia",
    who: "Lúcia",
    title: "II. Lúcia",
    year: "Fim de tarde, 3 de março de 2026",
    card: ["Trinta anos depois, a casa vai ser vendida.", "Lúcia veio sozinha buscar os documentos.", "Tomás disse que chegaria mais tarde."],
    era: "2026",
    env: { ambient: [0.05, 0.045, 0.05], fog: 0.08, fogColor: [0.015, 0.013, 0.014], age: 1, warm: 0, flash: 0.85, storm: false, beds: { vento: 0.35, zumbido: 0.25, relogio: 0.35 } },
    lights: [
      { floor: 0, x: 26, y: 2.4, z: 23, r: 7, color: [0.55, 0.42, 0.28], flicker: 0.15 },
      { floor: 0, x: 10, y: 2.4, z: 6, r: 6.5, color: [0.42, 0.32, 0.22] },
      { floor: 0, x: 18, y: 2.5, z: 16, r: 6, color: [0.3, 0.24, 0.16], flicker: 0.6 },
      { floor: 0, x: 34, y: 1.8, z: 9, r: 5, color: [0.25, 0.22, 0.3] },
      { floor: 1, x: 20, y: 2.5, z: 16, r: 7, color: [0.32, 0.25, 0.18], flicker: 0.4 },
      { floor: 1, x: 6, y: 1.8, z: 1.2, r: 6, color: [0.3, 0.22, 0.22] },
      { floor: 1, x: 8, y: 1.8, z: 26.8, r: 5, color: [0.22, 0.2, 0.26] }
    ],
    start: { floor: 0, x: 21, z: 25, yaw: 0 },
    doors: { criancas: "closed", pais: "closed", banheiro: "closed", lucia: "closed", azul: "locked", sala: "open", jantar: "closed", cozinha: "closed", "sala-jantar": "open", "jantar-cozinha": "open", escritorio: "locked" },
    lockedText: { escritorio: "Trancada. O vô guardava a chave numa gaveta da cozinha.", azul: LOCKED_AZUL },
    frontDoor: "Lá fora já escureceu. Melhor terminar logo.",
    eye: 1.62,
    items: [
      {
        id: "chave", floor: 0, x: 33.55, y: 0.97, z: 3.6, kind: "key", prompt: "Abrir a gaveta",
        use: (g) => { g.hideItem("chave"); g.sound("pegar"); g.flag("chave"); g.door("escritorio", "unlock"); g.say("A chave do escritório. No mesmo lugar de sempre.", "Lúcia"); g.objective("Pegar os documentos no escritório do vô."); }
      },
      {
        id: "documentos", floor: 0, x: 7.5, y: 0.8, z: 23.1, kind: "note", prompt: "Ler os documentos",
        use: (g) => g.note("Escritura e uma carta", "Por baixo da escritura do casarão, presa com um clipe enferrujado, uma carta com a letra da vó Benedita:\n\n\"Lúcia, se você está lendo isto, é porque voltou. A casa guarda tudo o que a gente esquece. Eu fechei o quarto azul para que ela não guardasse vocês também.\"", () => {
          g.hideItem("documentos"); g.flag("carta1"); cartas(g);
        })
      },
      {
        id: "carta2", floor: 0, x: 10, y: 1.32, z: 2.35, kind: "note", prompt: "Pegar a carta", when: (g) => g.has("carta1"),
        use: (g) => g.note("Carta da vó (2)", "\"A Nina conversava com a casa. Contava para ela o que tinha sonhado. Eu dizia que era imaginação. Não era, minha filha. Não era.\"", () => { g.hideItem("carta2"); g.flag("carta2"); cartas(g); })
      },
      {
        id: "carta3", floor: 1, x: 13, y: 1.02, z: 20.3, kind: "note", prompt: "Pegar a carta", when: (g) => g.has("carta1"),
        use: (g) => g.note("Carta da vó (3)", "\"Se um dia a Nina se perder de novo, levem ao quarto azul três lembranças: a caixinha de música, a fotografia da família e a chave azul. A casa devolve o que é lembrado com amor.\"", () => { g.hideItem("carta3"); g.flag("carta3"); cartas(g); })
      },
      {
        id: "telefone", floor: 0, x: 21.5, y: 0.95, z: 20.45, kind: "none", prompt: "Atender o telefone", when: (g) => g.has("tocando"),
        use: (g) => {
          g.stopPhone(); g.flag("atendeu"); g.hideItem("telefone");
          g.sound("estatica", null, 2.5);
          g.after(1.2, () => g.say("Alô?", "Lúcia"));
          g.after(3, () => g.say("Lúcia? ...Você esqueceu de mim.", "Voz de criança"));
          g.after(6.5, () => g.say("Nina...? Não. A Nina mora em Lisboa. A Nina tem trinta e seis anos.", "Lúcia"));
          g.after(9.5, () => { g.sound("batida", g.pos(1, 21, 21, 1)); g.door("azul", "unlock"); g.door("azul", "creak"); });
          g.after(11, () => g.objective("Subir até o quarto azul."));
        }
      },
    ],
    triggers: [
      { id: "jantar", floor: 0, rect: [18, 2, 26, 12], run: (g) => {
        g.figure({ who: "tomas", floor: 0, x: 20.45, z: 4.4, dur: 4.4, alpha: 0.7 });
        g.figure({ who: "nina", floor: 0, x: 22.85, z: 4.4, dur: 4.4, alpha: 0.7 });
        g.timeSlip(4.5); g.musicBox(g.pos(0, 22, 6.5, 1), 0.25); g.after(4.6, () => { g.stopMusicBox(); g.say("A mesa posta... não. Foi impressão.", "Lúcia"); }); } },
      { id: "quarto-criancas", floor: 1, rect: [2, 2, 12, 12], run: (g) => { g.timeSlip(5.5); g.figure({ who: "nina", floor: 1, x: 3.9, z: 9.2, dur: 5.4, alpha: 0.75, fadeNear: 1.6 }); g.ghost({ floor: 1, x: 2.9, z: 7, mode: "stare", dur: 3 }); g.after(5.8, () => g.say("Esse quarto era da Nina e do Tomás.", "Lúcia")); } },
      { id: "porta-azul", floor: 1, rect: [18, 14, 24, 18], when: (g) => !g.has("atendeu"), run: (g) => g.sound("sussurro", g.pos(1, 21, 21, 1.4)) },
      {
        id: "final", floor: 1, rect: [18, 14, 24, 18], when: (g) => g.has("atendeu"), run: (g) => {
          g.musicBox(g.pos(1, 23.6, 23.5, 0.8), 0.5);
          g.after(3.5, () => g.end([
            "A porta do quarto azul estava aberta.",
            "Lá dentro, alguém cantarolava a música da caixinha.",
            "Lúcia nunca contou ao Tomás o que viu naquela noite."
          ]));
        }
      }
    ],
    begin: (g) => {
      g.objective("Pegar os documentos no escritório do vô.");
      g.after(1, () => g.say("Trinta anos, e ainda cheira a vela.", "Lúcia"));
    }
  },

  // =====================================================================================
  {
    id: "nina",
    who: "Nina",
    title: "III. Nina",
    year: "Quando?",
    card: ["Nina abre os olhos num quarto azul.", "Ela conhece este quarto.", "Ela nunca saiu dele."],
    era: "1996",
    env: { ambient: [0.03, 0.04, 0.07], fog: 0.14, fogColor: [0.01, 0.015, 0.03], age: 0.5, warm: 0, flash: 0.9, storm: false, beds: { vento: 0.6, zumbido: 0.5 } },
    lights: [
      { floor: 1, x: 21, y: 1.8, z: 26.8, r: 6, color: [0.15, 0.22, 0.4] },
      { floor: 1, x: 17, y: 1.8, z: 16, r: 6, color: [0.08, 0.12, 0.25] },
      { floor: 1, x: 7, y: 1.8, z: 26.8, r: 5, color: [0.12, 0.16, 0.3] },
      { floor: 0, x: 26, y: 2, z: 23, r: 6, color: [0.1, 0.14, 0.28] },
      { floor: 0, x: 3, y: 1.2, z: 7, r: 5, color: [0.4, 0.2, 0.1], flicker: 0.5 },
      { floor: 0, x: 8, y: 1.8, z: 21, r: 5, color: [0.12, 0.15, 0.3] }
    ],
    start: { floor: 1, x: 21, z: 23.5, yaw: 0 },
    doors: { criancas: "open", pais: "closed", banheiro: "open", lucia: "closed", azul: "open", sala: "open", jantar: "closed", cozinha: "closed", "sala-jantar": "closed", "jantar-cozinha": "closed", escritorio: "closed" },
    lockedText: {},
    frontDoor: "A porta não abre. Do outro lado, só neblina.",
    eye: 1.55,
    items: [
      { id: "chave-azul", floor: 1, x: 7.5, y: 0.54, z: 24.2, kind: "key", prompt: "Pegar a chave azul", use: (g) => lembranca(g, "chave-azul", "A chave azul. Abria a caixa de costura da vó.") },
      { id: "fotografia", floor: 0, x: 2.25, y: 1.36, z: 7, kind: "photo", prompt: "Pegar a fotografia", use: (g) => lembranca(g, "fotografia", "Todos juntos no quintal. Alguém cortou a ponta da foto, onde estava a vó.") },
      { id: "caixinha", floor: 0, x: 7.5, y: 0.8, z: 23.1, kind: "musicbox", prompt: "Pegar a caixinha de música", use: (g) => lembranca(g, "caixinha", "A caixinha. A música começa sozinha e para logo depois.") },
      {
        id: "cama-azul", floor: 1, x: 23.6, y: 0.55, z: 23.5, kind: "none", prompt: "Deixar as lembranças na cama", when: (g) => g.count() === 3,
        use: (g) => {
          g.hideItem("cama-azul"); g.flag("fim");
          g.musicBox(g.pos(1, 23.6, 23.5, 0.7), 0.5);
          g.ghost({ floor: 1, x: 20.4, z: 25.1, mode: "stay", dur: 14 });
          g.after(8, () => g.figure({ who: "nina", floor: 1, x: 21.3, z: 25.0, dur: 9, alpha: 0.85 }));
          g.after(1.5, () => g.say("Você demorou, menina.", "Vó Benedita"));
          g.after(4.5, () => g.say("Eu tava com medo de lembrar.", "Nina"));
          g.after(7.5, () => g.say("A casa não é má. Ela só não sabe deixar ninguém ir embora.", "Vó Benedita"));
          g.after(11, () => g.say("Agora você sabe.", "Vó Benedita"));
          g.after(12.5, () => g.dawn());
          g.after(17, () => g.end([
            "Na manhã seguinte, a casa foi vendida.",
            "Lúcia e Tomás trancaram a porta da rua juntos.",
            "Em Lisboa, Nina acordou sem lembrar do sonho. Só da música."
          ], true));
        }
      }
    ],
    triggers: [
      { id: "laco", floor: 1, rect: [26.5, 14, 27.5, 18], when: (g) => (g.counter("laco") < 2), repeat: true, run: (g) => {
        const n = g.counter("laco", 1);
        g.teleportBy(-22, 0);
        g.sound("sussurro", null, 1.5);
        if (n === 2) g.after(0.8, () => g.say("Eu já passei por aqui. Eu já passei por aqui.", "Nina"));
      } },
      { id: "terreo", floor: 0, rect: [18, 20, 34, 26], run: (g) => {
        g.figure({ who: "lucia", floor: 0, x: 22.4, z: 22.6, dur: 9, alpha: 0.6, fadeNear: 2.2 });
        g.figure({ who: "tomasAdulto", floor: 0, x: 23.6, z: 23.4, dur: 9, alpha: 0.6, fadeNear: 2.2 });
        g.after(1.2, () => g.say("A gente devia ter procurado mais.", "Lúcia, de muito longe"));
        g.after(4.2, () => g.say("A gente era criança, Lu.", "Tomás, de muito longe"));
        g.after(9.5, () => g.ghost({ floor: 0, x: 9, z: 16, mode: "flash", dur: 8, onGone: () => g.door("sala", "creak") }));
      } },
      { id: "escritorio", floor: 0, rect: [2, 14, 16, 18], when: (g) => g.has("fotografia") && !g.has("caixinha"), run: (g) => { g.door("escritorio", "creak"); g.sound("rangido", g.pos(0, 9, 19, 1)); } },
      { id: "volta", floor: 1, rect: [18, 20, 26, 26], when: (g) => g.count() === 3, run: (g) => g.ghost({ floor: 1, x: 20.4, z: 25.1, mode: "stay", dur: 60 }) }
    ],
    begin: (g) => {
      g.objective("Levar ao quarto azul as três lembranças: a chave azul, a fotografia e a caixinha de música.");
      g.after(1, () => g.say("Eu conheço esse quarto.", "Nina"));
      g.after(4, () => g.say("Eu nunca saí dele.", "Nina"));
    }
  }
];

// ------------------------------------------------------------ dicas
// Cada dica tem dois níveis: primeiro um pensamento do personagem, depois o caminho.
const HINTS = {
  tomas: (g) => {
    if (!g.has("d1")) return ["Quando a Nina quer brincar de esconde-esconde, ela deixa desenhos pelo caminho.", "Saia do quarto e olhe o chão do corredor de cima. A lanterna ajuda a achar o papel."];
    if (!g.has("d2")) return ["Os passos vinham lá de baixo.", "A escada fica no fim do corredor de cima, à direita. Desça e procure no chão do hall de entrada."];
    if (!g.has("d3")) return ["A música vem da sala. A Nina adora a lareira.", "No térreo, siga o corredor até a porta da sala de estar e olhe o chão perto da lareira."];
    return ["A voz veio de trás da porta do escritório do vô.", "O escritório tem porta para o corredor do térreo, do lado do hall. O que você procura está em cima da mesa."];
  },
  lucia: (g) => {
    if (!g.has("chave")) return ["O vô tinha manias. A chave do escritório nunca saía da cozinha.", "Na cozinha, procure na bancada perto da janela, do lado direito."];
    if (!g.has("carta1")) return ["Os documentos ficavam onde o vô trabalhava.", "O escritório tem porta para o corredor do térreo. Os papéis estão sobre a mesa."];
    if (!g.has("tocando")) {
      const falta = [];
      if (!g.has("carta2")) falta.push("uma em cima do piano da sala");
      if (!g.has("carta3")) falta.push("outra na cômoda do quarto dos pais, no andar de cima");
      return ["A vó escondia cartas onde passava mais tempo: tocando piano e no quarto dela.", `Falta ${falta.length === 1 ? "uma carta" : "duas cartas"}: ${falta.join("; ")}.`];
    }
    if (!g.has("atendeu")) return ["Esse telefone não toca há anos.", "Atenda o telefone na mesinha do hall de entrada."];
    return ["O barulho veio do quarto azul.", "Suba a escada e vá até a porta azul, no meio do corredor de cima."];
  },
  nina: (g) => {
    if (g.count() === 3) return ["As lembranças precisam voltar para onde tudo começou.", "Volte ao quarto azul, no andar de cima, e deixe tudo sobre a cama."];
    const vago = [], claro = [];
    if (!g.has("chave-azul")) { vago.push("a chave dormia perto da vó"); claro.push("a chave azul está sobre a cama do quarto dos pais (andar de cima)"); }
    if (!g.has("fotografia")) { vago.push("a família se reunia ao redor do fogo"); claro.push("a fotografia está no consolo da lareira da sala de estar"); }
    if (!g.has("caixinha")) { vago.push("a caixinha voltou para onde o Tomás a encontrou"); claro.push("a caixinha está na mesa do escritório do vô"); }
    const laco = g.counter("laco") > 0 && g.counter("laco") < 2 ? " Se o corredor não acaba, continue andando: a casa cansa antes de você." : "";
    return [`Eu lembro: ${vago.join("; ")}.${laco}`, `${claro.join("; ")}.`.replace(/^./, (c) => c.toUpperCase())];
  }
};

// ------------------------------------------------------------ coisas para examinar
// Mesmos objetos nos três capítulos, com falas diferentes em cada época.
function examinar(id, floor, x, y, z, prompt, falas, extra = {}) {
  return { id, floor, x, y, z, kind: "none", prompt, flavor: true, ...extra, use: (g) => {
    const ch = g.chapterId();
    const fala = typeof falas[ch] === "function" ? falas[ch](g) : falas[ch];
    if (extra.sound) g.sound(extra.sound, g.pos(floor, x, z, y));
    if (fala) g.say(fala, g.who());
  } };
}

const FLAVOR = [
  examinar("relogio", 0, 15.3, 1.5, 2.85, "Olhar o relógio", { tomas: "Parado às 3h17. O vô diz que ele para sozinho.", lucia: "Parado às 3h17. Ninguém nunca mais deu corda.", nina: "3h17. Sempre 3h17." }),
  examinar("piano", 0, 9.4, 0.9, 2.95, "Tocar o piano", { tomas: "A vó tocava todo domingo.", lucia: "Desafinado. A vó ficaria brava.", nina: "Eu conheço essa música." }, { sound: "piano" }),
  examinar("lareira", 0, 2.3, 0.5, 6.1, "Olhar dentro da lareira", { tomas: (g) => g.has("d3") ? "Lá no fundo, a parede de tijolo parece mais nova que o resto." : "Cinza fria. Cheira a chuva.", lucia: "Alguém acendeu esta lareira. Faz pouco tempo.", nina: "No fundo, uma portinha pintada de azul. Do meu tamanho." }),
  examinar("retrato", 0, 27.6, 1.8, 20.3, "Olhar o retrato", { tomas: "A vó Benedita. O olhar dela segue a gente pela sala.", lucia: "A vó. Alguém tirou o pó só deste quadro.", nina: "Ela parece mais nova aqui. E mais triste." }),
  examinar("radio", 0, 13.85, 1.4, 20.8, "Ligar o rádio", { tomas: "Só chiado. A tempestade derrubou tudo.", lucia: "\"...chuva forte em São Bento do Ouro esta noite...\" A previsão é de 1996.", nina: "Uma voz, bem baixinho, cantando a música da caixinha." }, { sound: "estatica" }),
  examinar("fogao", 0, 28.6, 0.95, 3.4, "Olhar o fogão", { tomas: "A chaleira ainda está morna.", lucia: "Gás desligado há anos. Mesmo assim, cheira a café.", nina: "Tem quatro xícaras na pia. Éramos cinco." }),
  examinar("banheira", 1, 15, 0.6, 5.2, "Olhar a banheira", { tomas: "A torneira pinga. Pinga. Pinga.", lucia: "Uma marca de mãozinha no azulejo, por dentro do vapor que não existe.", nina: "Eu me escondia aqui. Ninguém nunca me achava." }, { sound: "pingo" }),
  examinar("guarda-roupa", 1, 11.25, 1.2, 7, "Abrir o guarda-roupa", { tomas: "Os casacos do pai. Nada mais. Ainda bem.", lucia: "Vazio. No fundo, riscos de lápis: uma porta desenhada.", nina: "Aqui dentro cabia o mundo inteiro." }, { sound: "porta" }),
  examinar("boneca", 1, 8.5, 0.2, 9.45, "Pegar a boneca", { tomas: "A boneca da Nina. Ela nunca dorme sem ela.", lucia: "A boneca da Nina, no mesmo lugar. Trinta anos.", nina: "Oi, Lili. Você também ficou?" }),
  examinar("diario", 1, 22.6, 0.8, 9.05, "Ler o diário", { tomas: "O diário da Lúcia. Se ela pegar eu lendo, eu morro.", lucia: (g) => { g.note("Diário da Lúcia, junho de 1996", "\"A Nina disse que a moça cinza não é má. Que ela só não quer que a gente vá embora. A mãe mandou parar com isso. Eu acho que a Nina tem razão.\""); return null; }, nina: "A letra da Lúcia. Eu não lembrava que ela sabia." }),
  examinar("foto-corredor", 1, 17.6, 1.7, 14.3, "Olhar a fotografia", { tomas: "A família inteira no quintal. A vó segurando a Nina.", lucia: "Alguém cortou a vó da foto.", nina: "Na foto, eu estou olhando para a casa, não para a câmera." })
];

/** Pequenos sustos e sons de ambiente, sorteados de tempos em tempos. */
export const AMBIENT = [
  (g) => g.sound("passosLonge", g.pos(1 - g.floorNow(), 10 + Math.random() * 14, 16), 3 + Math.floor(Math.random() * 4)),
  (g) => g.sound("rangido", g.pos(g.floorNow(), 6 + Math.random() * 24, 6 + Math.random() * 16), 0.35),
  (g) => g.sound("piano", g.pos(0, 10, 2.5, 1)),
  (g) => g.sound("toque", g.pos(g.floorNow(), 6 + Math.random() * 24, 16, 1.2)),
  (g) => g.sound("sussurro", g.pos(g.floorNow(), 6 + Math.random() * 24, 6 + Math.random() * 16, 1.5), 1.5),
  (g) => g.sound("batida", g.pos(1 - g.floorNow(), 6 + Math.random() * 24, 6 + Math.random() * 16))
];

for (const ch of CHAPTERS) {
  ch.hint = HINTS[ch.id];
  ch.items.push(...FLAVOR);
}

function cartas(g) {
  const n = ["carta1", "carta2", "carta3"].filter((c) => g.has(c)).length;
  if (n < 3) { g.objective(`Procurar as cartas da vó Benedita (${n}/3).`); return; }
  g.objective("...");
  g.after(2, () => { g.flag("tocando"); g.phone(g.pos(0, 21.5, 20.45, 1)); g.objective("Atender o telefone no hall."); });
}

function lembranca(g, id, text) {
  g.hideItem(id); g.flag(id); g.sound("pegar");
  g.say(text, "Nina");
  if (id === "caixinha") { g.musicBox(null, 0.3); g.after(3, () => g.stopMusicBox()); }
  const n = g.count();
  g.objective(n < 3 ? `Lembranças: ${n}/3.` : "Voltar ao quarto azul.");
  if (n === 3) g.after(2, () => { g.sound("batida", g.pos(1, 21, 21, 1)); g.flicker(1.2); });
}

export const LEMBRANCAS = ["chave-azul", "fotografia", "caixinha"];
export { C as cellCenter };
