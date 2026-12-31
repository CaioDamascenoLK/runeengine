const JS_KW = new Set('const let var function return if else while for of in new class this true false null undefined await async break continue switch case default try catch finally throw typeof instanceof do delete void yield extends super static get set'.split(' '))
const API = [
  ['Ganchos (funções que a Rune chama)', [
    ['function aoIniciar (e) {}', 'Quando o objeto entra na cena.'],
    ['function aCadaQuadro (e, dt) {}', 'Todo quadro. dt = segundos desde o último.'],
    ['function aoClicar (e) {}', 'Quando clicam neste objeto.'],
    ['function aoColidir (e, outro) {}', 'Quando encosta em outro objeto com Física.'],
    ['function aoApertar (e, tecla) {}', 'Quando uma tecla é apertada (ex.: "Space", "A", "ArrowUp").'],
    ['function aoSoltar (e, tecla) {}', 'Quando uma tecla é solta.'],
    ['function aoTocarTela (e, x, y) {}', 'Qualquer clique na tela.'],
    ['function aoEvento (e, nome) {}', 'Quando chega um evento personalizado.'],
    ['function aoDesenhar (e, g, dt) {}', 'Desenha com o canvas 2D (g), no lugar do objeto.'],
    ['function aoAcao (e, nome, el) {}', 'Clique num elemento com data-acao na Interface HTML.'],
    ['function aoApertarMouse (e, x, y, botao) {}', 'Mouse apertado na tela do jogo (x, y da tela).'],
    ['function aoMoverMouse (e, x, y) {}', 'Mouse andando pela tela.'],
    ['function aoSoltarMouse (e, x, y, botao) {}', 'Mouse solto.'],
    ['function aoRodinha (e, dy, x, y) {}', 'Roda do mouse.'],
    ['function aoApertarBotao (e, botao) {}', 'Botão do controle apertado: "A", "B", "X", "Y", "LB", "Start", "Cima"...'],
    ['function aoSoltarBotao (e, botao) {}', 'Botão do controle solto.'],
    ['function aoSair (e) {}', 'Quando o objeto some ou a cena acaba.']
  ]],
  ['Módulos (código do jogo todo)', [
    ['function aoComecarJogo () {}', 'Roda uma vez, antes da primeira cena.'],
    ['function aCadaQuadroDoJogo (dt) {}', 'Todo quadro, em qualquer cena.'],
    ['function aoTrocarCena (nome) {}', 'Quando uma cena começa.'],
    ['function aoDesenharDoJogo (g, dt) {}', 'Desenha por cima de tudo (menos da Interface).'],
    ['function aoAcaoDoJogo (nome, el) {}', 'Qualquer data-acao clicado.']
  ]],
  ['Componentes seus', [
    ['const campos = { vida: 10, cor: "#ff4060", veloz: true }', 'No código de um componente: cada campo aparece no Inspetor de cada objeto, com o valor dele.'],
    ['tipo.objeto("Alvo")', 'Campo que escolhe um objeto da cena. Também: tipo.imagem(), tipo.som(), tipo.molde().'],
    ['tipo.lista("andar", ["andar", "correr", "voar"])', 'Campo com opções: o padrão e a lista.'],
    ['tipo.faixa(0.5, 0, 1, "Força")', 'Campo com barrinha: valor, mínimo, máximo e o nome que aparece.'],
    ['tipo.numero(3, "Vidas extras")', 'Qualquer campo aceita um nome bonito no fim. Também: tipo.inteiro, tipo.texto, tipo.cor, tipo.simNao.'],
    ['rune.pegar(obj, "Vida")', 'O componente "Vida" de um objeto: lê e muda os campos e chama as funções dele (ex.: rune.pegar(alvo, "Vida").levarDano(1)).'],
    ['rune.todosCom("Vida")', 'Todos os objetos que têm esse componente.'],
    ['rune.componentes(obj)', 'Nomes dos componentes de um objeto.']
  ]],
  ['O objeto (e)', [
    ['e.x, e.y, e.z', 'Posição.'],
    ['e.rz, e.rx, e.ry', 'Rotação em graus.'],
    ['e.sx, e.sy, e.sz', 'Escala (1 = normal).'],
    ['e.name, e.tag', 'Nome e etiqueta.'],
    ['e.vars', 'Variáveis das Runas deste objeto.'],
    ['e.hide = true', 'Esconde o objeto.'],
    ['e.c.text.text = "Oi"', 'Muda o texto.'],
    ['e.c.body.vx = 200', 'Velocidade da Física.'],
    ['e.c.sprite.flipX = true', 'Espelha o sprite.']
  ]],
  ['Objetos e cena', [
    ['rune.achar("Nome")', 'Acha um objeto pelo nome.'],
    ['rune.todos("tag")', 'Lista os objetos com essa etiqueta.'],
    ['rune.criar("Modelo", x, y)', 'Clona um objeto (pode estar desligado) ou cria um novo de um molde dos Recursos.'],
    ['rune.destruir(obj)', 'Tira o objeto do jogo.'],
    ['rune.cena("Nome")', 'Troca de cena. Num jogo HTML dividido em cenas, também mostra a tela da cena.'],
    ['rune.reiniciar()', 'Começa a cena de novo.'],
    ['rune.reiniciarJogo()', 'Fecha e começa o jogo todo do zero, com os módulos novos em folha (rune.reiniciar() recomeça só a cena).'],
    ['rune.camera()', 'O objeto da câmera.'],
    ['rune.ronda(obj)', 'Lê a IA de ronda: { ponto, passo, total, nivel, naPorta, atacou, andando }.'],
    ['rune.ronda(obj, { nivel: 20 })', 'Muda a IA de ronda: nivel fixo (null volta pra tabela da noite), ponto: "Corredor" manda pra lá, reiniciar: true volta pro começo, on: false para.'],
    ['rune.vars.noite / rune.vars.hora', 'A IA de ronda lê o nível na tabela pela noite e soma "Nível a mais por hora" vezes a hora (os nomes das variáveis mudam no componente).'],
    ['rune.agua({ raios: 2, visibilidade: 20 })', "Muda o Embaixo d'água na hora (qualquer campo do componente; nivel muda a altura do mar). rune.agua(false) desliga."],
    ['rune.debaixoDagua()', "true se a câmera está embaixo d'água (ou rune.debaixoDagua(obj) pra um objeto). Bom pra trocar a música ou o som."],
    ['rune.filtro("vhs")', 'Liga o Filtro de tela (vhs, crt, camera, velho ou personalizado). Se não tiver nenhum objeto Filtro de tela, cria um. rune.filtro(false) desliga. Com opções: rune.filtro("crt", { forca: 0.5 }) ou rune.filtro({ curva: 1, ruido: 0.3 }) (vira Personalizado a partir do estilo atual).'],
    ['rune.falhaTela(0.5, 1)', 'Um chiado forte na tela por meio segundo (cores separadas, tremida, ruído) que some sozinho. Bom pra jumpscare. Funciona mesmo sem Filtro de tela.'],
    ['rune.verCamera("Cam 1")', 'Mostra o vídeo da Câmera de vigilância "Cam 1" na tela toda (com estática na troca). O HUD continua por cima. rune.verCamera(null) volta pra visão normal. Com { estatica: 0.6 } a troca tem mais chiado.'],
    ['rune.cameraVista()', 'O nome da câmera que está na tela toda agora (ou null).'],
    ['rune.listaCameras()', 'Os nomes de todas as Câmeras de vigilância da cena.'],
    ['rune.sinalCamera("Cam 1", false)', 'Corta o sinal da câmera: só estática e "SEM SINAL". Com true volta.'],
    ['rune.vistoNaCamera(obj, "Cam 1")', 'true se o objeto está dentro do quadro da câmera (sem o nome, usa a que está na tela). Bom pra monstro que só anda quando ninguém está olhando.'],
    ['Textura viva "cam:Cam 1"', 'Num objeto 3D (Malha > Textura viva), mostra o vídeo da câmera, tipo um monitor. No HUD: Imagem > Vídeo ao vivo.'],
    ['rune.chuva(true, { intensidade: 0.8, vento: 12 })', 'Liga (ou desliga, com false) a chuva da cena. Se não tiver nenhum objeto Chuva, cria uma chuva na tela. As opções são os campos do componente Chuva.'],
    ['rune.alimentarCardume("Carpas", 1, -0.4, 2, 5)', 'Atrai o cardume até a comida em X, Y e Z durante alguns segundos. Ative Seguir comida no componente Cardume.'],
    ['rune.relampago(1)', 'Faz um relâmpago agora em todas as chuvas da cena (0 a 1 é a força). Dispara o evento "relampago".'],
    ['rune.clarao()', 'Quanto o relâmpago está clareando agora (0 a 1). Bom pra acender uma luz junto.'],
    ['rune.texturaHTML("nome", "#painel", { fps: 10, escala: 1 })', 'Desenha um elemento HTML da página numa textura viva, várias vezes por segundo (com os estilos e animações do momento). Ponha "nome" em Textura viva. Devolve um controle: .pausada = true para. Com { margem: 20 } a cópia pega também o brilho e a sombra que vazam pra fora do elemento.'],
    ['rune.texturaViva("nome", canvas)', 'Usa um canvas como textura que muda sozinha: ponha "nome" em Textura viva na Malha 3D. Também aceita direto um seletor de canvas da página (#id).'],
    ['rune.escrever(obj, "texto")', 'Muda o texto de um objeto.'],
    ['e.ui.querySelector("#id")', 'Elementos da Interface HTML deste objeto.'],
    ['rune.ui.getElementById("id")', 'Qualquer elemento da interface do jogo.'],
    ['rune.retanguloUI(el)', 'Onde um elemento HTML está, em unidades do jogo.'],
    ['rune.chamar("funcao", a, b)', 'Chama uma função dos módulos pelo nome.'],
    ['rune.prender(arma, mao)', 'Prende um objeto em outro (vira filho e acompanha). rune.prender(espada, heroi, "mão.D") prende num osso.'],
    ['rune.local(roda, { rz: 90 })', 'Lê ou muda a posição e a rotação de um filho em relação ao pai, mesmo com o pai andando. Bom pra roda, biela, porta e torre.'],
    ["rune.novo('Caixa', { x: 2, y: 1 }, { mesh: { shape: 'cube' } })", 'Cria um objeto do zero no meio do jogo, sem precisar de um modelo na cena.'],
    ["rune.malha('ponte', { p, n, uv })", "Cria ou troca uma malha feita por código (triângulos em p). Devolve o id pra usar em mesh.model com shape: 'model'. rune.malha('ponte', null) apaga."],
    ["rune.textura('mapa', canvas)", 'Usa um canvas como textura parada. Devolve o id pra usar em mesh.tex. Chame de novo quando o desenho mudar.'],
    ["rune.matriz(obj, m)", 'Põe o objeto direto numa matriz 4×4 do mundo (16 números). Rápido pra muita peça mexendo. rune.matriz(obj, null) volta ao normal.'],
    ["rune.copias(obj, n, dados)", 'Desenha n cópias da malha do objeto de uma vez. dados é um Float32Array com 20 números por cópia: matriz (16), cor (3) e um livre. Bom pra multidão e floresta.'],
    ["rune.luzes('postes', lista)", "Liga centenas de luzes de uma vez, sem sombra: poste, farol, janela. lista tem { x, y, z, raio, cor, forca } e, pra virar facho, { angulo, dir: [x, z] }. rune.luzes('postes', null) apaga o grupo e rune.luzes({ forca: 0.5 }) regula todas."],
    ["rune.escala3D(0.7)", 'Desenha o 3D em resolução menor (0.3 a 1) pra ganhar FPS. O HUD continua nítido. Sem número, devolve o valor atual.'],
    ["rune.sombraQualidade('alta')", 'Troca a qualidade da sombra durante o jogo: baixa, media, alta ou ultra. Sem nada, devolve a atual.'],
    ['rune.versao', 'A versão da Rune que está rodando o jogo, como "1.34.1".'],
    ["{ mesh: { ordem: 1 } }", 'Desenha o objeto depois dos outros de número menor. Ponha 1 no chão: o que já está coberto não é pintado de novo, e o jogo ganha FPS.'],
    ["rune.projetar(x, y, z)", 'Onde um ponto do mundo aparece na tela, ou null se estiver atrás da câmera.'],
    ["rune.raioDaTela(x, y)", 'O raio que sai da câmera por um ponto da tela: { o, d }.'],
    ['rune.soltar(arma)', 'Solta o objeto do pai; ele fica onde está.'],
    ['rune.pai(obj)', 'O pai do objeto (ou null).'],
    ['rune.filhos(obj)', 'Os filhos do objeto.']
  ]],
  ['Entrada', [
    ['rune.tecla("Space")', 'true enquanto a tecla está apertada.'],
    ['rune.apertou("A")', 'true só no quadro em que apertou.'],
    ['rune.botao("A")', 'Controle: true enquanto o botão está apertado (A é o de baixo: ✕ no PlayStation, B no Switch).'],
    ['rune.apertouBotao("Start")', 'Controle: true só no quadro em que apertou.'],
    ['rune.analogico("esquerdo")', 'Controle: { x, y } de −1 a 1. Use "direito" pro outro analógico.'],
    ['rune.controles()', 'Nomes dos controles ligados agora.'],
    ['rune.mouse.x, rune.mouse.y', 'Posição do mouse no mundo.'],
    ['rune.noChao(e)', 'Se está apoiado em algo.'],
    ['e.solido = true', 'Liga a colisão: objetos sólidos não atravessam uns aos outros (mesmo movidos por código).'],
    ['rune.fecharJogo()', 'Fecha o jogo (na Rune, só para o teste).'],
    ['rune.empurrar(obj, 400, -600)', 'Dá um empurrão num corpo mole (gelatina, pano, corda).'],
    ['rune.mira(60)', 'Raio saindo do meio da câmera: devolve { objeto, ponto, dist, normal } ou null.'],
    ['rune.raio([x, y, z], [dx, dy, dz], 50)', 'Raio de qualquer ponto em qualquer direção.'],
    ['rune.alturaTerreno(x, z)', 'Altura do chão do terreno naquele ponto (ou null fora dele). Bom pra pôr coisas em cima do relevo.'],
    ['rune.travarMouse(true)', 'Prende o mouse no jogo (FPS). Esc solta.'],
    ['const r = await rune.dialogo(["Sans: oi!", "Sans: quer ajuda?", "> Sim | Não"])', 'Caixa de diálogo com letras aparecendo e som. r.escolha diz qual escolha (1, 2...). Opções: { velocidade, som, travar, auto, retratos }.'],
    ['rune.emDialogo()', 'true enquanto uma caixa de diálogo está aberta.'],
    ['rune.fecharDialogo()', 'Fecha a caixa de diálogo aberta.'],
    ['rune.depurar(true)', 'Mostra FPS, objetos e sons na tela (no editor, F3 liga e desliga).'],
    ['await rune.tocarAnimacao(obj, "Andar")', 'Toca uma animação do esqueleto (mistura com a anterior). Opções: { vel, repetir, mistura }.'],
    ['rune.pararAnimacao(obj)', 'Para a animação e volta pra pose parada.'],
    ['rune.animacaoAtual(obj)', 'Nome da animação tocando agora ("" se nenhuma).'],
    ['rune.osso(obj, "mão.D")', 'Posição do osso no mundo { x, y, z, ponta } — pra prender uma arma na mão.'],
    ['rune.trocarModelo(obj, "Espada")', 'Troca o modelo 3D do objeto por outro dos Recursos.'],
    ['rune.marca([x, y, z], [nx, ny, nz], "imagem", 0.2)', 'Cola uma marca numa parede 3D (buraco de tiro, mancha), virada pra normal.'],
    ['function aoLevarTiro (e, quem) { }', 'Roda no objeto que levou um tiro do Jogador FPS.'],
    ['rune.camada("Pausa")', 'Mostra outra cena por cima desta (menu de pausa, HUD). rune.tirarCamada("Pausa") tira.'],
    ['rune.anim(este, "mirando", true)', 'Muda um parâmetro do Animador do objeto. Com um gatilho, rune.anim(este, "atacar") dispara. rune.anim(este, "vida") lê o valor.'],
    ['rune.estadoAnim(este)', 'O nome do estado em que o Animador está agora, como "Andando".'],
    ['rune.visual("cinema")', 'Troca o perfil visual da cena 3D: rune, cartoon, cinema, noite, sonho, terror, retro, filme ou nenhum. rune.visual({ vinheta: 0.6, grao: 0.3 }) ajusta só uns valores, e rune.visual(null) volta ao visual antigo.'],
    ['rune.particulas(obj, false)', 'Liga ou desliga as partículas de um objeto.'],
    ['rune.rajada(obj, 40)', 'Solta várias partículas de uma vez (explosão, faíscas).']
  ]],
  ['Som, tempo e efeitos', [
    ['rune.tocar("som", 1)', 'Toca um som pelo nome do recurso.'],
    ['rune.musica("música", 0.8)', 'Troca a música suavemente.'],
    ['rune.musica("faixa", { fade: 2, voltarEm: 4, aoTerminar: fn })', 'Música com transição, ponto de volta e próxima faixa.'],
    ['rune.volumeMusica(0.4)', 'Abaixa a música (1 = normal).'],
    ['rune.pararSons()', 'Silêncio.'],
    ['await rune.esperar(1)', 'Espera 1 segundo (dentro de função async).'],
    ['rune.animar(e, { x: 200 }, 0.5, "suave")', 'Anima propriedades. Curvas: suave, linear, entrar, sair, quicar, elastico, voltar.'],
    ['rune.tremer(12, 0.3)', 'Treme a tela.'],
    ['rune.volume("efeitos", 0.7)', 'Volume dos efeitos ou da música ("musica"), de 0 a 1. Sem o número, diz o volume atual.'],
    ['rune.tocarEm("som", obj, 1)', 'Toca um som com posição: fica mais baixo longe da câmera (3D).'],
    ['rune.enviar("Evento")', 'Dispara um Evento Personalizado em todos.']
  ]],
  ['Menus e pausa', [
    ['const r = rune.menu("sel", 4, { somMover: "bip", somOk: "ok" })', 'Anda pelas opções com as setas (ou W/S) e guarda a escolhida na variável. Devolve "ok", "voltar", "mudou", "esquerda", "direita" ou "travado". Use com a peça Menu do HUD.'],
    ['rune.menu("sel", 4, { travados: [1] })', 'Opções travadas tocam o som negado e devolvem "travado". Também: lados: true (anda com ← →), parar: true (não dá a volta).'],
    ['rune.pausar(true)', 'Congela o jogo (objetos, balas, física). Os módulos e o HUD continuam, pra fazer o menu de pausa. rune.pausar(false) volta.'],
    ['rune.pausado()', 'true enquanto o jogo está congelado.']
  ]],
  ['Jogo de navinha (componentes Nave e Inimigo)', [
    ['rune.nave()', 'O objeto com o componente Nave (o jogador).'],
    ['rune.bala(x, y, angulo, 120, { cor: "#ff4060", forma: "m" })', 'Solta uma bala. Ângulo em radianos. Formas: "o", "m", "g", "x", "a". Opções: acel, giro, grav, vida, dano, de: "jogador", fn(b, dt).'],
    ['rune.anel(x, y, 12, 90, { cor: "#ffd040" })', 'Anel de balas em volta do ponto.'],
    ['rune.leque(x, y, angulo, 5, 0.8, 120)', 'Leque de balas: quantas, abertura (radianos) e velocidade.'],
    ['rune.mirado(x, y, 120, { forma: "m" }, 3, 0.5)', 'Balas miradas na nave: velocidade, opções, quantas e abertura.'],
    ['rune.balas("inimigo")', 'Lista das balas ("inimigo", "jogador" ou "fx"). b.morta = true apaga uma.'],
    ['rune.limparBalas()', 'Apaga as balas dos inimigos e desliga os lasers (bomba, troca de fase).'],
    ['rune.laser({ x, y, ang: Math.PI, comp: 480, largura: 12, aviso: 0.8, ligado: 0.5, cor: "#ff3030" })', 'Laser: primeiro pisca uma linha de aviso, depois liga o feixe que machuca a Nave. estilo: "feixe", "raio" ou "fogo". fn(l, dt) roda todo quadro (pra seguir o chefe). aoLigar(l) roda quando acende.'],
    ['rune.lasers()', 'Lista dos lasers. l.cancelado = true deixa ele fraquinho e sem dano.'],
    ['rune.invencivel(rune.nave(), 2)', 'Deixa a Nave sem levar dano por alguns segundos.'],
    ['rune.faiscas(x, y, "#ffb040", 20, 140)', 'Faíscas de explosão: cor, quantas e velocidade.'],
    ['rune.ferir(obj, 10)', 'Tira vida de um Inimigo. Na Nave, conta como dano.'],
    ['rune.vidaDe(obj)', 'Quanta vida sobra num Inimigo.'],
    ['function aoEvento (e, nome) {}', 'Na Nave chegam "dano", "raspou" e "bomba" (X ou K). No Inimigo chega "morreu".']
  ]],
  ['Dados', [
    ['rune.globais.pontos += 1', 'Variáveis globais do jogo.'],
    ['rune.salvar() / rune.carregar()', 'Guarda e recupera as globais.'],
    ['rune.guardar("chave", valor)', 'Guarda qualquer dado (save do jogo).'],
    ['rune.ler("chave", padrao)', 'Lê o que foi guardado.'],
    ['rune.imagem("nome")', 'A imagem de um recurso, pra desenhar em aoDesenhar.'],
    ['rune.ouvir(window, "resize", fn)', 'Escuta um evento e solta sozinho quando o jogo para.'],
    ['rune.imprimir("oi")', 'Mostra na tela e no Console.'],
    ['rune.aleatorio(0, 10)', 'Número sorteado.'],
    ['rune.sortear(["a", "b"])', 'Sorteia um item da lista.'],
    ['rune.limitar(v, 0, 100)', 'Prende v entre dois valores.'],
    ['rune.dt, rune.tempo', 'Delta do quadro e tempo de jogo.'],
    ['rune.largura, rune.altura', 'Tamanho da tela do jogo.']
  ]]
]
const SNIPPETS = [
  ['Andar com as setas', `function aCadaQuadro (e, dt) {
  const v = 300
  if (rune.tecla('ArrowLeft') || rune.tecla('A')) e.x -= v * dt
  if (rune.tecla('ArrowRight') || rune.tecla('D')) e.x += v * dt
  if (rune.tecla('ArrowUp') || rune.tecla('W')) e.y -= v * dt
  if (rune.tecla('ArrowDown') || rune.tecla('S')) e.y += v * dt
}
`],
  ['Pular com Física', `function aoApertar (e, tecla) {
  if (tecla === 'Space' && rune.noChao(e)) e.c.body.vy = -820
}
`],
  ['Contar pontos ao clicar', `function aoClicar (e) {
  rune.globais.pontos = (rune.globais.pontos || 0) + 1
  rune.imprimir('Pontos: ' + rune.globais.pontos)
  rune.animar(e, { sx: 1.2, sy: 1.2 }, 0.1, 'sair').then(() => rune.animar(e, { sx: 1, sy: 1 }, 0.2, 'quicar'))
}
`],
  ['Criar inimigos de tempo em tempo', `let espera = 0

function aCadaQuadro (e, dt) {
  espera -= dt
  if (espera <= 0) {
    espera = 1.5
    rune.criar('Inimigo', rune.aleatorio(-400, 400), -300)
  }
}
`],
  ['Seguir o mouse', `function aCadaQuadro (e, dt) {
  e.x += (rune.mouse.x - e.x) * Math.min(1, dt * 8)
  e.y += (rune.mouse.y - e.y) * Math.min(1, dt * 8)
}
`],
  ['Girar sem parar', `function aCadaQuadro (e, dt) {
  e.rz += 90 * dt
  e.ry += 90 * dt
}
`]
]
const SHADER_PALAVRAS = new Set(['float', 'int', 'uniform', 'vec2', 'vec3', 'vec4', 'vec2f', 'vec3f', 'vec4f', 'f32', 'i32', 'u32', 'fn', 'var', 'let', 'saida', 'tempo', 'posicao', 'normal', 'uv', 'luz', 'imagem', 'corBase', 'corFinal'])
function hlJS (src, extras) {
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'?|"(?:\\.|[^"\\\n])*"?|`(?:\\.|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$À-ÿ][\w$À-ÿ]*)(\s*\()?|([\s\S])/g
  let out = ''
  let m
  while ((m = re.exec(src))) {
    if (m[1]) out += `<span class="tk-c">${esc(m[1])}</span>`
    else if (m[2]) out += `<span class="tk-s">${esc(m[2])}</span>`
    else if (m[3]) out += `<span class="tk-n">${m[3]}</span>`
    else if (m[4]) {
      const w = m[4]
      if (w === 'rune') out += `<span class="tk-r">${w}</span>`
      else if (JS_KW.has(w) || extras?.has(w)) out += `<span class="tk-k">${w}</span>`
      else if (m[5]) out += `<span class="tk-f">${w}</span>`
      else out += esc(w)
      if (m[5]) out += esc(m[5])
    } else out += esc(m[6])
  }
  return out + '\n'
}
function hlHTML (src) {
  const re = /(<!-{2}[\s\S]*?-{2}>)|(<\/?)([A-Za-z][\w-]*)([^>]*?)(\/?>)|(&[#\w]+;)|([\s\S])/g
  const attr = s => s.replace(/([\w:@.-]+)(\s*=\s*)?("[^"]*"|'[^']*'|[^\s"'>]+)?|([\s\S])/g, (m, n, eq, v, o) => {
    if (o !== undefined) return esc(o)
    return `<span class="tk-f">${esc(n)}</span>${eq ? esc(eq) : ''}${v ? `<span class="tk-s">${esc(v)}</span>` : ''}`
  })
  let out = ''
  let m
  while ((m = re.exec(src))) {
    if (m[1]) out += `<span class="tk-c">${esc(m[1])}</span>`
    else if (m[3]) out += `<span class="tk-k">${esc(m[2])}${esc(m[3])}</span>${attr(m[4] || '')}<span class="tk-k">${esc(m[5])}</span>`
    else if (m[6]) out += `<span class="tk-n">${esc(m[6])}</span>`
    else out += esc(m[7])
  }
  return out + '\n'
}
function hlCSS (src) {
  let out = ''
  let depth = 0
  const re = /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[\w-]+)|(#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|em|rem|%|deg|s|ms|vw|vh|cqw|cqh|fr)?\b)|([\w-]+)(?=\s*:(?!:))|([{}])|([\s\S])/g
  let m
  while ((m = re.exec(src))) {
    if (m[1]) out += `<span class="tk-c">${esc(m[1])}</span>`
    else if (m[2]) out += `<span class="tk-s">${esc(m[2])}</span>`
    else if (m[3]) out += `<span class="tk-k">${esc(m[3])}</span>`
    else if (m[4]) out += depth ? `<span class="tk-n">${esc(m[4])}</span>` : esc(m[4])
    else if (m[5]) out += depth ? `<span class="tk-f">${esc(m[5])}</span>` : `<span class="tk-r">${esc(m[5])}</span>`
    else if (m[6]) {
      depth = Math.max(0, depth + (m[6] === '{' ? 1 : -1))
      out += `<span class="tk-b">${m[6]}</span>`
    } else out += depth ? esc(m[7]) : `<span class="tk-r">${esc(m[7])}</span>`
  }
  return out + '\n'
}
const CODE = {
  tgt: null,
  dirty: false,
  init () {
    const v = $('#vCode')
    v.innerHTML = ''
    this.bar = h('div', { class: 'vbar' })
    this.ta = h('textarea', { class: 'cd-ta', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off' })
    this.hl = h('pre', { class: 'cd-hl', 'aria-hidden': 'true' })
    this.gut = h('div', { class: 'cd-gut' })
    this.status = h('div', { class: 'cd-status' })
    this.side = h('div', { class: 'cd-side' })
    this.blank = h('div', { class: 'blank', hidden: true })
    const edit = h('div', { class: 'cd-edit' }, this.gut, h('div', { class: 'cd-stack' }, this.hl, this.ta))
    v.append(this.bar, h('div', { style: { position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } }, h('div', { class: 'cd-main' }, edit, this.side), this.status, this.blank))
    this.ta.addEventListener('input', () => this.changed())
    this.ta.addEventListener('scroll', () => {
      this.hl.scrollTop = this.ta.scrollTop
      this.hl.scrollLeft = this.ta.scrollLeft
      this.gut.scrollTop = this.ta.scrollTop
    })
    this.ta.addEventListener('keydown', ev => this.keys(ev))
    this.ta.addEventListener('blur', () => this.commit())
    this.renderSide()
  },
  reset () {
    this.tgt = null
    this.dirty = false
  },
  mods () {
    if (!ED.P.modules) ED.P.modules = []
    return ED.P.modules
  },
  entTgt () {
    return !!this.tgt && ['script', 'html', 'css'].includes(this.tgt.k)
  },
  text () {
    const t = this.tgt
    if (!t) return null
    if (t.k === 'gcss') return ED.P.css || ''
    if (t.k === 'ghtml') return ED.P.html || ''
    if (t.k === 'sheet') {
      const s = (ED.P.estilos || []).find(x => x.id === t.id)
      return s ? s.css || '' : null
    }
    if (t.k === 'mod') {
      const m = this.mods().find(x => x.id === t.id)
      return m ? m.code || '' : null
    }
    if (t.k === 'comp') {
      const a = compAsset(t.id)
      return a ? a.code || '' : null
    }
    const e = ent(t.id)
    if (!e) return null
    if (t.k === 'script') return e.c.script ? e.c.script.code || '' : null
    if (!e.c.html) return null
    return t.k === 'html' ? e.c.html.html || '' : e.c.html.css || ''
  },
  write (v) {
    const t = this.tgt
    if (t.k === 'gcss') ED.P.css = v
    else if (t.k === 'ghtml') ED.P.html = v
    else if (t.k === 'sheet') {
      const s = (ED.P.estilos || []).find(x => x.id === t.id)
      if (s) s.css = v
    } else if (t.k === 'mod') {
      const m = this.mods().find(x => x.id === t.id)
      if (m) m.code = v
    } else if (t.k === 'comp') {
      const a = compAsset(t.id)
      if (a) {
        a.code = v
        refresh('insp')
      }
    } else {
      const e = ent(t.id)
      if (!e) return
      if (t.k === 'script' && e.c.script) e.c.script.code = v
      else if (e.c.html) e.c.html[t.k] = v
    }
  },
  lang () {
    const k = this.tgt && this.tgt.k
    return k === 'html' || k === 'ghtml' ? 'html' : k === 'css' || k === 'gcss' || k === 'sheet' ? 'css' : 'js'
  },
  label () {
    const t = this.tgt
    if (!t) return 'Código'
    if (t.k === 'gcss') return 'Estilo global (CSS)'
    if (t.k === 'ghtml') return 'Interface global (HTML)'
    if (t.k === 'sheet') {
      const s = (ED.P.estilos || []).find(x => x.id === t.id)
      return 'CSS · ' + (s ? s.name : '?')
    }
    if (t.k === 'mod') {
      const m = this.mods().find(x => x.id === t.id)
      return 'Módulo · ' + (m ? m.name : '?')
    }
    if (t.k === 'comp') {
      const a = compAsset(t.id)
      return T('Componente') + ' · ' + (a ? a.name : '?')
    }
    const e = ent(t.id)
    const n = e ? e.name : '?'
    return (t.k === 'script' ? 'Script JS · ' : t.k === 'html' ? 'HTML · ' : 'CSS · ') + n
  },
  open (tgt) {
    this.commit()
    this.tgt = tgt
    if (tgt && ['script', 'html', 'css'].includes(tgt.k) && ED.sel !== tgt.id) {
      ED.sel = tgt.id
      refresh('hier', 'insp')
    }
    if (ED.tab !== 'code') setTab('code')
    else this.load()
  },
  follow () {
    const e = selEnt()
    const want = this.entTgt() ? this.tgt.k : 'script'
    if (!e) {
      if (this.entTgt()) this.tgt = null
      return
    }
    if (this.entTgt() && this.tgt.id === e.id && this.text() !== null) return
    if (!this.entTgt() && this.tgt) return
    if (want === 'script' && e.c.script) this.tgt = { k: 'script', id: e.id }
    else if ((want === 'html' || want === 'css') && e.c.html) this.tgt = { k: want, id: e.id }
    else if (e.c.script) this.tgt = { k: 'script', id: e.id }
    else if (e.c.html) this.tgt = { k: 'html', id: e.id }
    else this.tgt = { k: 'script', id: e.id }
  },
  load () {
    if (!this.ta) return
    this.commit()
    this.follow()
    this.renderBar()
    renderTabs()
    const txt = this.text()
    this.blank.hidden = txt !== null
    this.blank.innerHTML = ''
    this.side.style.display = this.lang() === 'js' ? '' : 'none'
    if (txt === null) {
      this.renderBlank()
      this.status.textContent = ''
      return
    }
    this.ta.value = txt
    this.paint()
    this.check()
    this.ta.scrollTop = 0
  },
  renderBlank () {
    const e = selEnt()
    const mods = this.mods()
    const box = h('div')
    box.append(h('div', { class: 'runeglyph' }, '{ }'))
    if (e) {
      box.append(h('h3', null, `“${e.name}” ainda não tem código`), h('p', null, 'JavaScript é ótimo pra lógica maior: inimigos, inventário, regras do jogo. Dá pra usar junto com as Runas.'))
      box.append(h('button', { class: 'bsm pri', style: { height: '34px', padding: '0 16px' }, onclick: () => addComp(e, 'script') }, ic('code'), 'Adicionar script JS'))
    } else {
      box.append(h('h3', null, 'Escolha um objeto ou um módulo'), h('p', null, 'Cada objeto pode ter o seu script. Os módulos guardam o código que o jogo todo usa: funções, dados, regras.'))
    }
    const row = h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } })
    for (const m of mods.slice(0, 8)) row.append(h('button', { class: 'bsm', onclick: () => this.open({ k: 'mod', id: m.id }) }, ic('book'), m.name))
    row.append(h('button', { class: 'bsm', onclick: () => this.newModule() }, ic('plus'), 'Novo módulo'))
    box.append(row)
    const comps = ED.P.assets.filter(x => x.type === 'componente')
    const row2 = h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '8px' } })
    for (const a of comps.slice(0, 8)) row2.append(h('button', { class: 'bsm', onclick: () => this.open({ k: 'comp', id: a.id }) }, ic('code'), a.name))
    row2.append(h('button', { class: 'bsm', title: T('Código seu, que você coloca em quantos objetos quiser, com campos no Inspetor'), onclick: () => compNovo(e) }, ic('plus'), T('Novo componente')))
    box.append(row2)
    this.blank.append(box)
  },
  renderBar () {
    const b = this.bar
    b.innerHTML = ''
    const pick = h('button', { class: 'bsm', style: { fontWeight: 600, color: 'var(--tx)' }, title: 'Escolher o que editar' }, ic(this.tgt && this.tgt.k === 'mod' ? 'book' : this.lang() === 'js' ? 'code' : 'ui'), h('span', null, this.label()), ic('chev'))
    pick.onclick = () => this.pickMenu(pick)
    b.append(pick)
    if (this.text() === null) return
    b.append(h('i', { class: 'sep' }))
    if (this.lang() === 'js') {
      const sn = h('button', { class: 'bsm' }, ic('sparkle'), 'Inserir exemplo')
      sn.onclick = () => menu(sn, SNIPPETS.map(([l, code]) => ({ label: l, icon: 'code', act: () => this.insert('\n' + code) })))
      b.append(sn)
    }
    if (this.tgt.k === 'mod') {
      const op = h('button', { class: 'bsm', title: 'Opções do módulo' }, ic('dots'))
      op.onclick = () => this.modMenu(op)
      b.append(op)
    }
    b.append(h('i', { class: 'grow' }))
    if (!ED.evalOK && this.lang() === 'js') b.append(h('span', { class: 'lbl', style: { color: 'var(--warn)' }, title: 'O navegador desta prévia bloqueia código dinâmico. No RuneEngine.exe e nos jogos exportados funciona.' }, 'Prévia: o JS só roda no app'))
  },
  pickMenu (at) {
    const e = selEnt()
    const items = []
    if (e) {
      items.push({ head: e.name })
      items.push(e.c.script ? { label: 'Script JS', icon: 'code', act: () => this.open({ k: 'script', id: e.id }) } : { label: 'Adicionar script JS', icon: 'plus', act: () => addComp(e, 'script') })
      if (e.c.html) {
        items.push({ label: 'HTML da interface', icon: 'ui', act: () => this.open({ k: 'html', id: e.id }) })
        items.push({ label: 'CSS da interface', icon: 'ui', act: () => this.open({ k: 'css', id: e.id }) })
      }
    }
    items.push({ head: 'Jogo todo' })
    items.push({ label: 'Interface global (HTML)', sub: 'Fica na tela em todas as cenas', icon: 'ui', act: () => this.open({ k: 'ghtml' }) })
    items.push({ label: 'Estilo global (CSS)', sub: 'Vale pra toda Interface HTML', icon: 'ui', act: () => this.open({ k: 'gcss' }) })
    for (const s of ED.P.estilos || []) items.push({ label: 'CSS · ' + s.name, sub: s.visual ? 'Gerado pelo editor de Interface' : `${String(s.css || '').split('\n').length} linhas`, icon: 'ui', act: () => this.open({ k: 'sheet', id: s.id }) })
    for (const m of this.mods()) items.push({ label: m.name, sub: `Módulo · ${String(m.code || '').split('\n').length} linhas`, icon: 'book', act: () => this.open({ k: 'mod', id: m.id }) })
    items.push({ label: 'Novo módulo', icon: 'plus', act: () => this.newModule() })
    items.push({ head: T('Componentes') })
    for (const a of ED.P.assets.filter(x => x.type === 'componente')) items.push({ label: a.name, sub: `${T('Componente')} · ${R.lerCampos(a.code).lista.length} ${T('campos')}`, icon: 'code', act: () => this.open({ k: 'comp', id: a.id }) })
    items.push({ label: T('Novo componente'), icon: 'plus', act: () => compNovo(selEnt()) })
    menu(at, items)
  },
  async newModule () {
    const v = await promptText('Novo módulo', 'Os módulos rodam antes das cenas e tudo que eles declaram fica visível em todos os scripts do jogo.', uniqueName('Modulo', this.mods().map(m => m.name)))
    if (!v) return
    mark()
    const m = { id: R.uid('m'), name: uniqueName(v, this.mods().map(x => x.name)), code: `function aoComecarJogo () {\n  rune.imprimir('Módulo ${v.replace(/'/g, '')} pronto')\n}\n` }
    this.mods().push(m)
    touch()
    this.open({ k: 'mod', id: m.id })
  },
  modMenu (at) {
    const mods = this.mods()
    const m = mods.find(x => x.id === this.tgt.id)
    if (!m) return
    const i = mods.indexOf(m)
    menu(at, [
      { head: m.name },
      { label: 'Renomear', icon: 'text', act: async () => {
        const v = await promptText('Renomear módulo', null, m.name)
        if (!v) return
        mark()
        m.name = uniqueName(v, mods.filter(x => x !== m).map(x => x.name))
        touch()
        this.renderBar()
        renderTabs()
      } },
      { label: 'Rodar antes', sub: 'Módulos rodam na ordem da lista', icon: 'chev', disabled: i === 0, act: () => this.moveMod(m, -1) },
      { label: 'Rodar depois', icon: 'chev', disabled: i === mods.length - 1, act: () => this.moveMod(m, 1) },
      '-',
      { label: 'Apagar módulo', icon: 'trash', act: async () => {
        if (!await ask('Apagar módulo?', `“${m.name}” vai sumir do projeto. Dá pra desfazer com Ctrl+Z.`, 'Apagar', true)) return
        mark()
        ED.P.modules = mods.filter(x => x !== m)
        touch()
        this.tgt = null
        this.load()
      } }
    ])
  },
  moveMod (m, d) {
    const mods = this.mods()
    const i = mods.indexOf(m)
    const j = i + d
    if (j < 0 || j >= mods.length) return
    mark()
    mods.splice(i, 1)
    mods.splice(j, 0, m)
    touch()
    toast(`“${m.name}” agora roda em ${j + 1}º lugar.`)
  },
  renderSide () {
    const s = this.side
    s.innerHTML = ''
    s.append(h('h4', { style: { marginTop: '2px' } }, 'Referência rápida'))
    s.append(h('div', { class: 'hint', style: { padding: '0 4px 4px' } }, 'Clique pra inserir no código.'))
    for (const [title, items] of API) {
      s.append(h('h4', null, title))
      for (const [code, help] of items) {
        s.append(h('button', { class: 'api', title: 'Inserir', onclick: () => this.insert(code.startsWith('function') ? '\n' + code.replace('{}', '{\n  \n}') + '\n' : code) }, h('code', null, code), h('small', null, help)))
      }
    }
  },
  insert (txt) {
    if (this.text() === null) return
    this.ta.focus()
    this.ta.setRangeText(txt, this.ta.selectionStart, this.ta.selectionEnd, 'end')
    this.changed()
  },
  paint () {
    const v = this.ta.value
    const lg = this.lang()
    if (v.length > 400000) this.hl.textContent = v + '\n'
    else this.hl.innerHTML = lg === 'html' ? hlHTML(v) : lg === 'css' ? hlCSS(v) : hlJS(v)
    const n = v.split('\n').length
    if (this.lines !== n) {
      this.lines = n
      let s = ''
      let i = 1
      while (i <= n) {
        s += i + '\n'
        i++
      }
      this.gut.textContent = s
    }
    this.hl.scrollTop = this.ta.scrollTop
    this.hl.scrollLeft = this.ta.scrollLeft
    this.gut.scrollTop = this.ta.scrollTop
  },
  changed () {
    this.dirty = true
    this.paint()
    clearTimeout(this.ct)
    this.ct = setTimeout(() => {
      this.commit()
      this.check()
    }, 450)
  },
  commit () {
    if (!this.dirty || this.text() === null) {
      this.dirty = false
      return
    }
    this.dirty = false
    if (this.text() === this.ta.value) return
    mark('code:' + this.tgt.k + ':' + (this.tgt.id || ''))
    this.write(this.ta.value)
    touch()
    if (this.tgt.k !== 'script' && this.tgt.k !== 'mod') VIEW.htmlDirty = true
  },
  check () {
    const st = this.status
    const txt = this.text()
    if (txt === null) {
      st.textContent = ''
      return
    }
    if (this.lang() !== 'js') {
      st.className = 'cd-status'
      st.textContent = `${this.lang().toUpperCase()} · ${this.ta.value.split('\n').length} linhas`
      return
    }
    if (!ED.evalOK) {
      st.className = 'cd-status'
      st.textContent = 'Verificação desligada nesta prévia.'
      return
    }
    try {
      if (this.tgt.k === 'mod') Function(this.ta.value)
      else if (this.tgt.k === 'comp') {
        const src = R.compSource(this.ta.value)
        Function(...src[0].split(', '), src[1])
        const lc = R.lerCampos(this.ta.value)
        if (lc.erro) throw new Error(T('nos campos:') + ' ' + lc.erro)
      } else Function('rune', 'e', this.ta.value)
      st.className = 'cd-status ok'
      st.textContent = this.tgt.k === 'comp' ? `✓ ${T('Sem erros de digitação')} · ${R.lerCampos(this.ta.value).lista.length} ${T('campos no Inspetor')}` : '✓ Sem erros de digitação'
    } catch (err) {
      st.className = 'cd-status err'
      st.textContent = '✗ ' + err.message
    }
  },
  keys (ev) {
    const ta = this.ta
    if (ev.key === 'Tab') {
      ev.preventDefault()
      const s = ta.selectionStart
      const e = ta.selectionEnd
      const v = ta.value
      if (s !== e && v.slice(s, e).includes('\n')) {
        const ls = v.lastIndexOf('\n', s - 1) + 1
        const block = v.slice(ls, e)
        const nb = ev.shiftKey ? block.replace(/^ {1,2}/gm, '') : block.replace(/^/gm, '  ')
        ta.setRangeText(nb, ls, e, 'select')
      } else if (ev.shiftKey) {
        const ls = v.lastIndexOf('\n', s - 1) + 1
        if (v.slice(ls, ls + 2) === '  ') ta.setRangeText('', ls, ls + 2, 'end')
      } else ta.setRangeText('  ', s, e, 'end')
      this.changed()
    } else if (ev.key === 'Enter') {
      ev.preventDefault()
      const s = ta.selectionStart
      const v = ta.value
      const ls = v.lastIndexOf('\n', s - 1) + 1
      const ind = /^\s*/.exec(v.slice(ls, s))[0]
      const prev = v.slice(0, s).trimEnd()
      const more = /[{([]$/.test(prev) ? '  ' : ''
      const next = v[s]
      if (more && (next === '}' || next === ')' || next === ']')) {
        ta.setRangeText('\n' + ind + more + '\n' + ind, s, ta.selectionEnd, 'start')
        ta.selectionStart = ta.selectionEnd = s + 1 + ind.length + more.length
      } else ta.setRangeText('\n' + ind + more, s, ta.selectionEnd, 'end')
      this.changed()
    } else if (ev.key === '}' && ta.selectionStart === ta.selectionEnd) {
      const s = ta.selectionStart
      const v = ta.value
      const ls = v.lastIndexOf('\n', s - 1) + 1
      if (/^\s+$/.test(v.slice(ls, s)) && s - ls >= 2) {
        ev.preventDefault()
        ta.setRangeText('}', s - 2, s, 'end')
        this.changed()
      }
    }
  }
}
