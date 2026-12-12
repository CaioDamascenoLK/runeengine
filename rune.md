# rune.md — instruções para IAs que forem mexer na Rune Engine

Leia este arquivo inteiro antes de mexer em qualquer coisa. Ele junta o que um modelo novo precisa saber pra continuar o trabalho sem quebrar o que já funciona. Os detalhes de uso ficam em `LEIA-ME.txt` e `GUIA-DE-ATUALIZACAO.txt` (na mesma pasta); este arquivo diz **como trabalhar**.

---

## 1. O que a Rune é e qual é a meta

Rune Engine é uma engine 2D/3D que roda em um editor HTML (WebView2 no Windows, Chrome/Chromium no Linux). Tem programação visual (**Runas**), JavaScript, editor de HUD, Ateliê (pixel art), modelagem, escultura, pintura de textura, esqueleto e Animador. Exporta jogo em `.exe` (Windows), Linux (`.tar.gz`) e web.

A meta do dono do projeto (Caio) é ser **"o mais próximo possível de uma Unity mais simplificada"**. Ele não quer nada genérico: toda ferramenta nova precisa ter cara de ferramenta de engine de verdade (atalhos, inspetor, barra de ferramentas, desfazer, salvar no projeto), e não um botão solto.

Regra de qualidade: **um jogo refeito na Rune só está pronto quando bate lado a lado com o original.** Compare com captura de tela do original, não com a sua memória dele.

## 2. Como falar com o Caio

- Português do Brasil, informal. Ele escreve rápido, com erros de digitação; entenda a intenção.
- Respostas curtas e diretas. Diga o que mudou, mande o arquivo, sugira um próximo passo real. Não recapitule o passo a passo.
- Ele não pediu pra rodar bateria de testes toda vez que já viu funcionando. Rode os testes por conta própria, mas não despeje a saída pra ele.
- Quando ele dá liberdade ("pode seguir com o que achar melhor"), siga o plano da Rune 2.0 (seção 10) em vez de perguntar.
- Entregas vão para `entrega/` (pacotes + capturas de tela). Mantenha só a versão mais recente dos pacotes lá.
- **Regra do Caio: tudo que for chato de fazer vira ferramenta na Rune.** Quando um porte ou tarefa exigir código feito à mão que se repete (seguir elemento, chuva, transparência), transforme em componente/campo/API do motor.

## 3. Mapa do repositório

```
rune/
  src/            código da Rune (JS puro, sem bibliotecas)
  build.py        monta tudo
  tools/          lint.py (estilo), versao.py (troca a versão), undecl.js, ico/syso
  launcher/       RuneEngine.exe (Go): janela WebView2 / navegador
  stub/           base do .exe dos jogos exportados (Go)
  instalador/     instalador do Windows (Go)
  linux/          instalar.sh / desinstalar.sh
  art/ exemplos/ build/ dist/
  LEIA-ME.txt  GUIA-DE-ATUALIZACAO.txt  rune.md
hosttest/         testes Playwright que rodam o editor de verdade
entrega/          o que vai pro Caio
```

Arquivos principais em `src/`:

| Arquivo | O que tem |
|---|---|
| `core.js` | Motor do jogo: objetos, componentes (`COMP`), física, som, partículas, Runas, API `rune.*`, Animador (`animAll`). Vai dentro de todo jogo exportado. `const VERSION` mora aqui. |
| `r3d.js` | Renderer 3D (WebGL2 com fallback WebGL1): PBR, sombras, pós-processamento, perfis visuais, geometria (`primGeo`, `polyGeo`, `bevelGeo`). Também vai nos jogos. |
| `ed-base.js` | Estado do editor (`ED`), ícones (`ICONS`/`ic()`), `mark()`/`UNDO`/`snapProj`, toasts, `h()` (criador de DOM), `rangeFill`. |
| `ed-app.js` | Menus, atalhos de teclado, tela inicial, Jogar/Parar. |
| `ed-panels.js` | Lista de objetos, Inspetor (`INSP`), menu de adicionar (`ENT_KINDS`, `makeEnt`). |
| `ed-view.js` | Vista da cena 2D/3D (`VIEW`), mouse, câmera, desenho por cima. |
| `ed-cmd.js` | Camada de comandos: `CMD.def/run`, paleta Ctrl+K, linha de comando do Console, `window.RuneEditor`. |
| `ed-pasta.js` | Projeto em pasta (`PASTA`, `PastaFS`, `PastaHost`). |
| `ed-io.js` | Salvar/abrir/exportar (.rune, .exe, Linux, web). |
| `ed-mesh.js` | Modelagem (`MESHED`): extrudar, vértices/arestas/faces, loop cut, bevel, subdivisão. |
| `ed-sculpt.js` | Escultura estilo barro (`SCULPT`): 8 pincéis, simetria XYZ, raio/força/dureza. |
| `terreno.js` | Runtime do terreno (`TER`): mapa de alturas, ruído, colisão, raio, vegetação. Vai nos jogos (lista `RUNTIME`). |
| `ed-terreno.js` | Editor do terreno (`TERR`): relevo, pintura de camadas, vegetação, objetos de molde. |
| `ed-paint.js` | Pintura de textura (`PAINT`). `ed-osso.js` esqueleto (`OSSO`). `ed-anim.js` Animador. |
| `ed-i18n.js` | Tradução PT→EN (`EN_TXT` e `T()`). |
| `ed-code.js` | Autocomplete e documentação da API `rune.*` dentro do editor. |

Os scripts do editor são **concatenados num único escopo** pelo `build.py` (lista `EDITOR`). Um arquivo novo precisa entrar nessa lista, na ordem certa, ou as globais dele não existem. Não existem `import`/`export`.

## 4. Estilo de código (o build recusa se violar)

`python3 tools/lint.py` confere. Regras:

- Sem ponto e vírgula no fim da linha.
- **Sem comentários** no código.
- Nenhuma linha pode começar com `(`, `[`, `` ` ``, `+`, `-` ou `/` logo depois de outra expressão (sem `;` isso cola as linhas). Guarde em uma `const` antes.
- Laços com `for...of` ou `while`. **`for (let i...)` e `for (;;)` são rejeitados.**
- Indentação de 2 espaços.
- Nada de biblioteca externa. Tudo fica dentro da Rune.
- Todo texto visível ao usuário vai dentro de `T('...')`, e a tradução em inglês entra em `ed-i18n.js`.

Cuidados que já deram erro:

- Em `ed-i18n.js` o texto está dentro de um template string (crase). Texto inserido **fora** da crase quebra o arquivo inteiro.
- Para ler o código do editor/jogo: o editor tem `translate="no"` e `notranslate` de propósito (o Chrome oferecia traduzir o jogo). Não tire.
- Classes CSS com prefixo genérico colidem com regras existentes (`.pal-*` deu conflito; virou `.cmdp-*`). Use prefixo próprio do módulo.

## 5. Como montar e testar

```bash
cd rune
python3 tools/lint.py           # estilo
python3 build.py --sem-stub     # gera dist/rune-engine.html (o editor em um arquivo)
python3 build.py --exe          # + RuneEngine.exe (precisa de Go)
python3 build.py --instalador   # + instalador Windows
python3 build.py --linux        # + pacote Linux (.tar.gz)
python3 build.py --portatil     # tudo + zip portátil
```

Testes de verdade (Playwright + Chromium, GPU por software):

```bash
cd hosttest
node boot.js                         # um teste só
bash regress.sh                      # a lista de regressão inteira
```

Pontos importantes:

- Os testes abrem `rune/dist/rune-engine.html`, então **rode o build antes**.
- Chromium sem GPU: `--use-angle=swiftshader --enable-unsafe-swiftshader`. Sem a segunda flag o 3D sai preto.
- Teste de pasta (OPFS) não funciona em `file://` (SecurityError). Use `hosttest/servir.js`, que sobe um servidor HTTP local.
- Teste de verdade do Linux: Xvfb + Chrome. O que **nunca** foi testado: Wayland, Chrome do Flatpak e tudo específico do Windows (salvar pasta pelo WebView2, janela do jogo). Diga isso quando mexer nessas partes; não afirme que funciona.
- Todo recurso novo ganha um `hosttest/<nome>.js` e entra na lista de `regress.sh`. O teste deve usar o mouse/teclado de verdade (`page.mouse`, `page.keyboard`), conferir números (NaN, simetria, desfazer/refazer) **e** tirar captura de tela que você abre e olha.
- Não declare "funcionou" sem rodar. Ver o PNG vale mais que ler o JSON.
- A pasta `hosttest/` **não vai** no zip portátil. Numa sessão nova, peça pro Caio mandar o `hosttest.zip` e monte `rune/` e `hosttest/` lado a lado.
- `hosttest/pasta.js` lê `entrega/Dave-Space-Diver.rune`, que é gerado a partir do jogo original do Dave (`work/dave`). Sem ele, rode com outro projeto: `PROJ=All-Hail-the-King.rune node pasta.js` (copie o .rune de `exemplos/` pra `entrega/`). O `"igual": false` com `"dif": []` é só ordem de chaves no JSON; o `"faltando"` é proposital.
- O `regress.sh` esconde linhas com "GL Driver"; se um teste parecer sem a linha final, rode ele sozinho antes de achar que travou.

## 6. Padrões do editor que você precisa seguir

**Desfazer.** Antes de qualquer mudança no projeto, chame `mark()`. `snapProj()` serializa o `ED.P` inteiro menos os assets. Para mudanças em lote que não devem gerar vários snapshots, use `UNDO.trava = true` dentro de `try/finally`. Depois de mudar dados, chame `touch()` (salva e atualiza) e `refresh('insp')` quando o inspetor mudar. Se o snapshot passar de 400 KB, o histórico encolhe para 40 passos (esculturas pesadas).

**Modos de edição 3D** (`MESHED`, `SCULPT`, `PAINT`, `OSSO`) são exclusivos: ao entrar em um, chame o `exit()` dos outros. Todo modo novo precisa ser ligado em: `ed-view.js` (down/move/up/wheel/draw, cursor, seleção por clique), `ed-app.js` (tecla), `ed-panels.js` (`INSP` e o botão no componente `mesh`), `build.py` (lista `EDITOR`) e `ed-base.js` (ícones).

**Seleção (1.22.8).** `ED.sel` é o objeto principal (o do Inspetor). Vários selecionados ficam em `ED.multi`; use `SEL.ents()` / `SEL.topo()` em ações em lote (`topo` tira quem já está dentro de outro selecionado). `select(id)` volta pra um só. Clique na cena passa por `GRUPO.alvo(e)` (grupo fechado mais de fora). Grupo = objeto vazio com `grupo: true` e filhos via `pai`.

**Pacote 1: Sprite 3D, retrô e navegação (1.28.0).** sprite3d (substituto plane por objeto em o.extra, quadro por direção, luz plana uPlano), filtro retrô (pixels, níveis, paleta, Bayer; vertice/afim no VS/FS via o.retro), navegação em grade (navGrade/navAchar no core, Game.navStep, componente navegar, ronda.desviar). Exemplo "Labirinto Retrô". Ordem combinada com o Caio: pacote 2 = HUD + telas prontas + mixer de som; 3 = linha do tempo + legendas/tradução; 4 = kits, Runas, Inspetor, painel de desempenho; 5 = física, pincel de espalhar, sistemas de jogo.

**Reflexo e exportar .glb (1.27.0).** Reflexo planar (r3d reflexos/planoDe/reflFB, unidade 6 dividida com o lightmap, até 2 planos, sem contorno no passe espelhado): mesh.reflexo/reflexoOnda, chão molhado reflete sozinho, objetos Espelho e Lago. ed-glb.js (GLB.montar/salvar): exporta a seleção ou a cena em .glb válido (UV assados do jeito do shader, luzes KHR). rune.gerar refaz um gerador no jogo. Testes reflexo.js e glb.js (validador oficial em tools/gv).

**Clima e geradores (1.26.0).** Componente clima (um por cena): hora, tempo (limpo/nuvens/nublado/chuva/tempestade/neblina), vento; comanda a luz Sol via SOL_OV no r3d, céu modo 'clima' com nuvens, chuva própria (chuvaStep num objeto falso), noite pra luz acendeNoite e malha brilhoNoite, texAlfa 'luz' (janelas). Gerador (cidade/floresta/rochas) com semente: geraRodar(c, H, o) no core, GERA_ED no editor; objetos gerados têm e.ger. Exemplo "Cidade com Clima". Pedido do Caio: plano "Rune Benchmark v1.0", começando pela cidade procedural com clima dinâmico.

**Benchmark e desempenho (1.26.0).** Ajuda > Benchmark da Rune (ed-bench.js, BENCH): nota de 100 em 6 categorias, escala até 10k objetos, capturas, relatório HTML; teste bench.js no regress. Instâncias no r3d (chaveInst/dadosInst/desenhaOpacos, uInst), recorte por frustum (recorta), cache de matriz por objeto. Lista de objetos virtual (hierVirtual) e ent() indexado. GEOCHECK (verificar/consertar malha). Ao mexer no desenho de malha, mantenha chaveInst em dia: todo uniform novo por malha tem que entrar na chave ou virar atributo de instância.

**Embaixo d'água e cardume (1.25.0).** Componente agua (nível = y do objeto): raios volumétricos, cáusticas, superfície vista de baixo com janela de Snell (no céu, uMode 3), névoa com absorção por canal. Cardume (boids desenhados como malhas extras), fps "nadar", Malha "Balançar", partículas bolhas/plancton. Exemplo "Fundo do Mar" (pedido do Caio: "a cena mais bonita embaixo do mar, vendo os raios de sol"). Teste: mar.js.

**Chuva no mundo e filtro de tela (1.24.0).** Chuva modo "mundo": gotas no 3D que param no teto (mapa de altura visto de cima, mesmo código das sombras) e chão molhado no shader (escurece, brilha, poças, anéis). Filtro de tela: passe WebGL final sobre c3 + c2 (VHS, CRT, câmera, filme velho), rune.falhaTela pra susto. O HTML da página fica fora do filtro. Testes: chuva3d.js, filtro.js.

**Câmera de vigilância e IA de ronda (1.23.0).** Ferramentas pro Welcome to the Circus (e qualquer jogo estilo FNaF). `vigia` filma com o próprio R3D.Renderer (um por resolução) só quando o vídeo é usado: textura `cam:Nome` na malha, Imagem > Vídeo ao vivo no HUD, ou `rune.verCamera`. `ronda` anda por objetos da cena com a regra do FNaF (1 a 20 contra o nível), nível por noite/hora, porta por variável, ataque por evento. Exemplo pronto: "Turno da Noite" (samples.js). Testes: vigia.js, ronda.js, turno.js.

**HUD por cima da página (1.22.9).** HUD com `porCima` desenha no canvas `rune-hud-topo`, acima do HTML do jogo. `refW/refH` escalam como um palco (SSITD usa 1600x900). `{@seletor}` e `@seletor` leem a página (textos seguem o idioma do jogo); `acao: 'clicar: seletor'` aperta o botão original. Assim um menu HTML vira HUD sem reescrever a lógica: o HTML fica escondido por CSS e o HUD aperta ele. Exemplo pronto: hosttest/sshud-build.js.

**Comandos.** Toda ação que um usuário pode querer buscar ou automatizar deve virar `CMD.def(...)` em `ed-cmd.js`, para aparecer na paleta Ctrl+K e na linha de comando. Veja os comandos existentes antes de criar um parecido.

**Projeto em pasta.** Formato `"format":"rune-pasta"`, recursos grandes viram arquivos referenciados por `$arquivo`. Nomes de arquivo passam por `pastaNome` (sem acentos, `:` vira ` - `), senão o OPFS dá `TypeMismatchError`. A escrita é diferencial (`bk.ultimo`).

**Inspetor.** Seções com `INSP.sec(id, título, ícone, cor, corpo)` e linhas com `INSP.row(rótulo, controle)`. Campos de componente novos entram em `COMP` no `core.js` (`fields`: `[chave, tipo, inicial, rótulo, opções]`). Ranges precisam de `rangeFill`.

**Documentação da API.** Se você adiciona algo em `rune.*`, documente em `ed-code.js` (autocomplete) **e** em `LEIA-ME.txt`.

## 7. Renderer e geometria (3D)

- Render em FBO RGBA16F com MSAA; pós em `PPBL`/`PPFS` (bloom, ACES/AgX/Hable, lente, dithering).
- PBR: GGX, Smith, Fresnel, `uEnvTop`. Estilos de material em `mesh.estilo` (`cartoon`, `suave`…), `metal`, `rugoso`.
- Sombras: mapa solar 2048 + cubos por luz; `QUAL_SOMBRA`, filtros `uSQ`, tamanhos `uSZ`, borda por luz em `bordaSombra` (`uPK[i].w`).
- Ao criar mapas de sombra faça `bindTexture(null)` nos alvos antes de desenhar (evita *feedback loop* do WebGL). Trocar a qualidade recria os mapas (`sombraQual`); não reexecute `shadowInit` indevidamente.
- Malha editável: `mesh.shape === 'editavel'` com `mesh.geo = { v: [[x,y,z]...], f: [[i,j,k,...]...], ver }`. **Sempre incremente `geo.ver`** ao mudar a geometria, senão o renderer não refaz o buffer.
- Malha esculpida (`geo.esc = true`) usa `polyGeoLiso` (normais suaves por vértice, typed arrays, sem o `finish()` lento que usa chaves de texto). Esse caminho existe por desempenho: o `finish()` original custava ~28 ms numa esfera de 4,7 mil faces; o rápido custa ~5 ms. Não volte atrás.
- Arredondar vértices com `r3n(x)` ao gravar, para o projeto não inchar com casas decimais.

## 8. Escultura e modelagem (1.21)

Lançadas na 1.21.

- **Escultura (`ed-sculpt.js`, objeto `SCULPT`).** Entrada: botão no componente `mesh`, tecla **B**, objeto novo **Barro** (esfera quadrada normalizada, `SCULPT.esfera(28)`, malha fechada, Euler = 2), comando `escultura.iniciar`. Pincéis nas teclas 1–8: Empurrar, Argila, Inflar, Suavizar, Aplainar, Pinçar, Vincar, Mover. Ctrl inverte, Shift suaviza, `[` `]` tamanho, `{` `}` força, X/Y/Z simetria, I inverte, M mostra malha, W subdivide, Shift+roda muda o tamanho, Tab/Esc saem. Pressão de caneta é lida.
- Se o objeto não for `editavel`, `enter()` converte a primitiva, aplica o arredondamento pendente (`arred`) e subdivide até ~1,5 mil faces. Limite duro: 150 mil faces (`MAXF`).
- Medido no teste: pincelada ~2 ms, `hit` ~0,4 ms, desfazer/refazer exatos, simetria X com diferença < 0,002, sem NaN.
- Testes: `hosttest/sculpt.js` (mouse de verdade, números, comandos) e `hosttest/sculpt-rosto.js` (captura de demonstração; não está no regress porque é lento).
- **Modelagem (`ed-mesh.js`).** Barra em grupos (`barGrp`: Escolher / Criar / Transformar / Malha / Ir pra), botões com `data-need` que apagam quando não há seleção (`barState`), inspetor com contagem, Tudo/Inverter/Crescer/Nada, lista de ferramentas com atalhos (`FERR`) e sombreado. Teste: `hosttest/modelagem.js`.
- Ideias que o Caio ainda pode querer: pincel de máscara, esconder/mostrar partes, remalhar (retopologia), exportar `.obj`, camadas de escultura, textura/alfa do pincel, esculpir com mais de uma malha.
- Limitações conhecidas: o teste de escultura só roda com GPU por software (lento com mais de ~20 mil faces no Chromium de teste); `hit` varre todas as faces (sem BVH), então malhas perto de 150 mil faces vão pesar; Wayland/Windows sem teste real.

## 8b. Terreno / Rune World v1 (1.22)

- Terreno = Malha 3D com `shape: 'terreno'` e dados em `mesh.ter` (grade `n`×`n`, `tam` em metros, alturas e pesos em base64, 4 camadas `cam`, vegetação `veg`). Detalhes de formato no `GUIA-DE-ATUALIZACAO.txt`.
- **Sempre** edite pelo cache `TER.dados(t)` e termine com `TER.salvar(t, 'h'|'w')` (ou some `t.ver`), senão nem a malha nem a colisão se refazem.
- **Limite de texturas no Windows (Direct3D/ANGLE): cada `uniform sampler` declarado conta, mesmo apontando pra mesma unidade.** A 1.22 declarou 17 com limite de 16 e o 3D ficou preto no PC do Caio. O terreno agora lê os pesos por `uLMt` e a camada 2 por `uNrm` (sem declarar sampler novo), e o `Renderer` tenta compilar de novo com menos sombras/camadas se a placa recusar. O teste `hosttest/limite.js` simula placas de 16, 13, 10 e 8 unidades; rode ele sempre que mexer em sampler.
- Mistura de camadas no shader principal (`uTer`), reaproveitando as unidades 6 e 7. As camadas 3 e 4 pegam `tu2` e `tu2+1` só se `ter4` (placas com unidades sobrando). Não pegue mais unidades de textura sem refazer essa conta, senão as 8 sombras quebram.
- Vegetação vira objetos falsos via `TER.extras(ents)` (no `extra` do render do editor e do jogo). Uma malha por camada e por cor.
- Modo `TERR`: abas relevo/pintar/veg/obj. Teclas B (relevo) e P (pintar) entram com o terreno escolhido; dentro do modo, R P V O trocam a aba e 1–9 escolhem pincel/camada.
- Teste: `hosttest/terreno.js` (mouse de verdade, desfazer/refazer, comandos, salvar e abrir, jogador FPS em pé no morro).
- Limitações conhecidas: a pincelada de relevo refaz a malha inteira a cada quadro (257×257 pesa); vegetação sem vento e sem LOD; árvores da vegetação não têm colisão (use a aba Objetos com um molde sólido); o passo por quadro tem limite, então em GPU por software a pincelada fica lenta.
- Próximas ideias pro terreno: vento na grama, LOD/distância de desenho da vegetação, colisão nas árvores, água (plano com onda), estradas por spline, pincel de textura importada como alfa, terrenos vizinhos emendados.

## 9. Lançar uma versão

Toda entrega da Rune deve incluir os três arquivos da mesma versão: o ZIP portátil com RuneEngine.exe, o ZIP hosttest e o instalador RuneEngine-Instalador.exe.

1. Código + `python3 tools/lint.py`.
2. `python3 build.py --sem-stub` e teste no navegador.
3. `bash hosttest/regress.sh` (tudo precisa passar). Confira os PNGs dos testes novos.
4. `python3 tools/versao.py X.Y` (troca a versão no editor, nos `.exe`, no instalador e no LEIA-ME).
5. Escreva "NOVO NA X.Y" no começo do `LEIA-ME.txt` e a parte técnica no `GUIA-DE-ATUALIZACAO.txt`.
6. `python3 build.py --portatil` (gera instalador, portátil e Linux).
7. Copie para `entrega/`: `RuneEngine-Instalador.exe`, `RuneEngine-X.Y-portatil.zip`, `RuneEngine-X.Y-linux.tar.gz` e uma captura `Rune-X.Y-nome.png`. Apague os pacotes da versão anterior.
8. Termine a resposta ao Caio com o que mudou, em poucas linhas.

## 10. Roteiro da Rune 2.0 (o que ele já aprovou seguir)

Já entregue: camada de comandos/paleta (1.15), projeto em pasta (1.16), Linux + exportação de jogo para Linux (1.17), WebGL2/PBR/perfis visuais (1.18), Animador (1.19), qualidade de sombras e serrilhado (1.20), escultura e modelagem renovada (1.21), Rune World v1 / terreno (1.22).

Próximos, em ordem de prioridade que ele aceitou:

1. **Rune World v2** (polimento do terreno): vento na vegetação, LOD/distância, colisão nas árvores, água.
2. Pacotes/kits reutilizáveis (moldes, materiais, componentes) e benchmarks de desempenho.
3. Longo prazo (só se pedir): módulos Studio/Model/Motion/World/Lab, plugins, IA local, mundo procedural.

Antes de começar um item grande, descreva o que vai fazer em poucas linhas e comece. Pergunte só quando a escolha for cara de refazer.

## 11. Armadilhas que já custaram tempo

- Modificar `ED.P` sem `mark()` quebra o Ctrl+Z. HUD e camadas precisam estar dentro do `snapProj`.
- Eventos de comando entre cenas precisam de `refresh` depois de voltar.
- Escape é tratado em **um** listener de captura; não crie outro.
- Foco da paleta precisa ser síncrono ao abrir.
- O Animador precisa chamar `stopAnim` quando o estado novo não tem animação, senão a anterior continua.
- Chips de perfil com cor igual: use o campo `amostra`.
- Launcher e stub compartilham `janela_windows.go`: se mudar um, copie para o outro.
- Cross-compile: `GOOS=linux/windows/darwin`. Linux como root precisa de `--no-sandbox`.
- `localStorage` e armazenamento do navegador podem vir vazios; sempre `try/catch`.

## 12. Limites e cuidados com conteúdo

- **Nada da Valve vai para os pacotes.** O projeto `entrega/Counter-Strike-1.6.rune` foi montado a partir de arquivos do jogo original que o Caio tem; é pessoal. Não inclua em `exemplos/`, no instalador nem no portátil, e lembre o Caio de **não compartilhar** esse projeto.
- Não copie arte, som ou código de jogos comerciais para dentro da Rune ou de exemplos.
- Os jogos do Caio (Dave: Space Diver, All Hail the King, Sit n Survive, etc.) são dele. Não os "melhore" sem pedido; recrie igual ao original.
- Sem rede no ambiente de build de algumas sessões: `pip`/`npm` podem falhar. Trabalhe com o que está instalado (Python 3, Node 22, Go, Playwright + Chromium) e avise quando faltar algo.

## 12b. Port do Some Shifts in the Dark (em andamento)

Decisões do Caio (30/11/2026):
- Caminho: **importar e nativizar**. A base é o `index.html` 6.2.1 importado pelo IMPORT (`Projeto > Importar projeto HTML`, com a pasta `music/` junto): 138 módulos, 29 sons, 6 fontes, roda sem erro e igual ao original. Arquivo: `entrega/Some-Shifts-in-the-Dark.rune` (122 MB). Script: `ssbase.js` (lê a pasta do jogo e salva o .rune).
- Nativizar por partes, começando por **escritório e criaturas**.
- Escritório em **Rune 3D**, como **opção nas configurações (Rune 3D / Clássico)**, com **visual pixelado** (paleta do jogo, PS1/Retrô 32 bits). **Só vira o padrão se ficar melhor que o render original** — comparar com captura das 4 vistas, lado a lado.

Mapa do código original (JS extraído, ~25 mil linhas):
- `NIGHT_CONFIGS` (níveis das criaturas por noite, chance/cooldown da Sombra) e `MODS_DEFAULT` + `clampMods` (todo número de jogabilidade): é aqui que as criaturas viram componentes com campos no Inspetor, com os mesmos valores padrão.
- `ENTITY_INFO`: p Fantasma (corredor), w Observador (janela), b Respirador (dutos), s Demônio (servidor), v Evanescente (retaguarda), sh Sombra (escritório), hk Hacker (digital), sc Scanner (radar).
- `Office` (vistas 0 esq, 1 centro, 2 dir, 3 trás; `updateView`), `Cam3D` (giro, `CAM_YAW = [-90, 0, 90, 180]`, perspectiva CSS 800 px), `Room3D` (o escritório em caixas CSS), `Ghosts` (criaturas desenhadas), `Atmos`, `Pick3D`, `N6Px`/`N6Room` (o escritório da Noite 6 pintado em 400×225 com a paleta `N6_PAL` e pontilhado Bayer).
- Geometria do `Room3D`: cubo 1600 (x) × 900 (y, pra baixo) × 1600 (z), câmera no centro (800, 450, 800), FOV horizontal 90°. Parede da frente em z=0; esquerda em x=0 (u local → z = 1600−u); direita em x=1600 (u → z = u); fundo em z=1600 (u → x = 1600−u). `box(x, y, z, w, h, d)`: caixa encostada na parede, profundidade de z até z+d pra dentro da sala. Conversão sugerida pra Rune (1 unidade = 200 px): X = x/200−4, Y = 4,5−y/200, Z = z/200−4 (parede da frente em Z=−4, câmera em 0,2.25,0 olhando pra −Z).
- Peças clicáveis ficam dentro de faces 3D (rack do servidor, monitor `.retro-pc`, botão e barra da cortina, saída). No modo Rune 3D elas continuam sendo o HTML original, projetadas por cima no lugar certo.
- Abrir uma noite sem menu: `Game.launch({ mode: 'custom', night: 1, levels: {...} })`, depois clicar SEND no tablet. Script de capturas: `ssorig.js`.

**Problema apontado pelo Caio:** a importação deixa o jogo inteiro numa cena só ("Página"). Dividir em cenas é o **passo 1**, antes do 3D. O jogo tem 20 telas `.overlay-screen` dentro de `#game-container` (splash, loading, pause, options, dev, menu, continue, custom, extras, diff-picker, bit-unlock, escape, normal-end, win, credits, night-briefing, night-concluded, jumpscare, game-over, ot) mais `#game-layer` (a noite). Cenas planejadas: Aviso, Menu, Opções, Extras, Noite Personalizada, Carregando/Briefing, Escritório 4B (a noite; recebe o 3D depois), Pausa (camada por cima do Escritório), Fim de noite, Game over/Jumpscare, Finais/Créditos, Hora Extra (uma cena por tela). Cuidado: o código original procura os elementos de todas as telas o tempo todo (`getElementById`) e troca de tela com a classe `hidden`; a troca de tela do jogo tem que virar `rune.cena(...)` sem os elementos sumirem do documento. Conferir cada tela com captura do original.

**Passo 0 feito na 1.22.2 (01/12/2026):** "Telas da página" (`ed-telas.js` + `telas*` no `core.js`). O SSITD virou 22 cenas (`TELAS.SSITD`): Aviso, Menu, Opções, Modo Dev, Extras, Noite Personalizada, Carregando, Escritório 4B, Pausa (por cima), Fim de noite, Game over (por cima), Finais e Créditos, 7 cenas de Hora Extra/BIS (`#ot-screen.ot-<tela>`) e Hora Extra: Turno (`#game-layer:has(> #ot-hud:not(.hidden))`, prioridade 1). A página fica inteira; a cena segue a tela visível. `ssbase.js` já divide ao salvar (`DIVIDIR=0` desliga). Teste: `ssitd-cenas.js` (18 checks, inclui exportado com CSP). Não testado ainda: Cartão do turno, Loja, Resumo, Turno e as telas do BIS jogando de verdade.

**Passo 1 feito na 1.22.3 (01/12/2026): Escritório 4B em Rune 3D, com paridade visual.**
- Caminho escolhido: "assar" o escritório original. `hosttest/ssbake.js` abre o jogo original numa noite, mede cada parede (`.room-view`, `.room-face`) e cada face de móvel (`#props-layer .f3`) com DOMMatrix (cantos A, B, D em px do CSS) e tira uma PNG de cada uma sem as partes vivas (lista `VIVOS`). Sai em `work/sala/` (`sala.json` + `img/`, 155 faces).
- `hosttest/ssoffice-build.js` (`__montarEscritorio`) monta no editor: cena **Escritório 4B** vira 3D com as 6 paredes (planos texturizados, `glow: 1`, sem luz, que reproduz as cores do original) e a camada nova **Escritório 4B: Móveis** com 149 faces. Objetos agrupados por pai (Sala, Frente, Esquerda, Direita, Fundo). Conversão: X = x/200 − 4, Y = 4,5 − y/200, Z = z/200 − 4. Rotação do plano: eixos da imagem → (ex, ez), ey = ez × ex, Euler YXZ; **faces em pé caem em rx = 90° (trava)**, aí rz = 0 e ry = atan2(−ex.z, ex.x).
- Ordem de desenho igual ao original, com o 3D dentro da página: canvas das paredes antes de `#office-layer`, canvas dos móveis antes de `#props-layer` (campos `canvasEm`/`canvasAntes`). As partes vivas continuam HTML (corredor, janela, porta de metal, sombra, monitor, rack do servidor, controle da cortina, placa EXIT, ursos e upgrades): o CSS `__cssRune3d` esconde só o cenário fixo quando `#game-layer.rune3d`.
- Câmera: script na Câmera do Escritório 4B lê o `transform` do `#office-layer` (o que o `Cam3D.apply` escreve) e converte: ry = −rotateY, rx = rotateX, rz = rotateZ; posição = olho (0; 2,25; 0) − R·(tx/200, −ty/200, 0). FOV vertical 58,7155° (perspective 800 px num palco de 900 px).
- Opção no jogo: módulo "Opção Rune 3D" põe o botão RUNE 3D no ajuste ESCRITÓRIO 3D (pausa, Opções e Modo Dev) e guarda `ssitd_rune3d`. **Padrão: clássico** (o Caio pediu que só vire padrão se ficar melhor que o original).
- Teste: `hosttest/ssoffice.js` (monta, joga, captura as 4 vistas em `sso/rune-v*.png` e compara com `sso/orig-v*.png` de `ssorig.js`; diferença média 6 a 8 em 255, quase toda do HUD em outro tamanho). `SAVE=arquivo.rune` salva o projeto.

**Passo 2 começado na 1.22.4: luz de verdade.** Cada cena do escritório tem 3 luzes (a camada dos móveis precisa das suas): **Lâmpada do teto** em (0; 4; −1,5), alcance 13,5, força 1,35 × `Atmos.lamp` (sombra só na camada dos móveis); **Luz do monitor** verde; **Luz da placa EXIT** vermelha, seguindo `Atmos.exitOn`. Brilho próprio (`glow`) calibrado pelo que o original escurece quando a lâmpada pisca: frente 0,32, lados 0,52, fundo 0,62, chão e teto 0,5, móveis 0,4 (antes os móveis não escureciam na piscada). O `.atm-dim` do original fica escondido; corredor, janela e porta de metal ganham uma película `.rune-escuro` com a mesma opacidade. Brilho medido contra o original (lâmpada travada): frente 21,4 × 21, esquerda 17 × 18, direita 17,4 × 18, fundo 19,1 × 21, lâmpada apagada 10,6 × 9,2. Ajuste `canvasPixel` (Pixelado) existe, mas fica em 1: com 2 ou 3 o 3D serrilha e o HTML vivo continua nítido, e a mistura destoa. **Cuidado com o CSS `__cssRune3d`:** regra nova vai no fim, nunca no meio de uma lista de seletores (já sumiu o corredor por isso).

**1.22.5 (01/12/2026), relato do Caio:** (a) no editor a prévia da página tampava o 3D e os móveis (camada) não apareciam: corrigido no editor (ver GUIA). (b) Ele mandou uma imagem com a janela/aquecedor/cortina e a mesa/PC/batente na mesma tela; não reproduzi jogando (nem no modo plano). Endurecido mesmo assim: o módulo "Opção Rune 3D" troca `Cam3D.frame` e, com a cena do escritório ativa, quem chama `Cam3D.update` é o script da câmera da Rune (`RUNE3D.passo`) antes de desenhar, então HTML e 3D ficam no mesmo quadro (teste `ssgiro.js` mede 0,00° de diferença no giro). No modo plano o script usa `Cam3D.yaw`. Câmeras achadas pela etiqueta `camera-escritorio`. Se o Caio mandar de novo, pergunte se foi no editor ou jogando e em qual vista.

**1.22.6 (01/12/2026): escritório 100% Rune 3D ("v2"), pedido do Caio.** Ele viu imagens dobradas: o híbrido (CSS girando + Rune acompanhando) quebrava com proporção/escala diferentes. Agora:
- O CSS do escritório fica com `opacity: 0` (só pros cliques: o `Pick3D` original continua achando o que está sob o mouse pela projeção dos elementos, que é a mesma da Rune). Tudo que se vê é da Rune, numa cena só (sem a camada de móveis).
- `hosttest/ssbake2.js` → `work/sala2/` (faces + `ref.json` com os quads da porta do corredor, do vidro, da tela, da barra, do céu/morros/poste, da cortina e das criaturas; PNGs `ref-*`, `criatura-*`). **Não force `display: block` nas paredes ao assar** (a parede da frente é flex; a caixa do corredor ia pro canto). Os buracos são calculados no montador projetando o quad 3D na parede.
- `hosttest/ssoffice2-build.js` (`__montarEscritorio2` + `__importarArtes`, rodado por `V2=1 node ssoffice.js`): corredor 3D com as medidas do `drawHall` (380×600×1600, xadrez 76, portas a cada 520, 3 tubos com luz da Rune seguindo `Atmos.lamp`/`tube2()`), lado de fora com céu/morros/poste em 14/8/2,2 unidades (parallax), chuva (partículas), vidro, relâmpago (lê `.o-flash`), cortina (lê o `scaleY` do `#curtain`), barra da cortina (largura do `#stamina-bar`), tela do monitor desenhada pelo módulo (texto da `.retro-screen` + canvas do hacker, `rune.texturaViva('monitor')`).
- Criaturas: planos com `texViva` = o canvas do `Ghosts` (animado). O módulo "Escritório Rune 3D" (`RUNE3D.criaturas`) calcula o quad 3D do canvas pelo DOM (DOMMatrix + `translate`/`scale` individuais) e a opacidade da cadeia. Fantasma: anda no corredor pela profundidade de `AI.pState` (z = 1250·(1−p)^1,3 px).
- Pacote de artes oficial do Caio (`SomeShiftsInTheDark-v6.2-artes.rar`, extrair com `node-unrar-js`): 12 criaturas, 15 sustos e 10 telas importados; as criaturas viram a imagem do editor; as telas viram `sc.previa` (Menu, Hora Extra, BIS). As criaturas do pacote têm a MESMA resolução do canvas do jogo (ex.: Fantasma 72×150).
- Testado: as 4 vistas, giro (0,00° de diferença), janela larga com escala 125%, Fantasma no corredor, cortina fechando, abrir do zero, editor. **Não testado de verdade:** Observador, Sombra e demônio aparecendo pela IA (o teste força a opacidade e o jogo desfaz), ursos e upgrades na mesa (ainda não aparecem no 3D). Evanescente, Respirador e Scanner conferidos na 1.22.9.

**1.22.7 (01/12/2026): "tão igual que dá pra trocar".** O Caio disse que no PC dele tudo pisca (lâmpada, LEDs, poste); o ambiente de teste caía em gráficos baixos (`lowfx` desliga animações, `.sh3` e `.d-scratch`). **Sempre force `localStorage.ssitd_gfx = 'high'`** nos testes e no cozimento (`ssbake2.js` e `ssorig.js` já fazem; capturas do original em gráficos altos: `sso/oh-*.png`).
- **Regra do Caio: tudo que for chato de fazer vira ferramenta na Rune.** Saíram desta rodada: componente Chuva, `texAlfa` (suave/somar) na Malha 3D, `texViva: "html:#id"`, `texturaHTML` com `margem` e SVG.
- Sem luz da Rune na sala: cada face tem `glow` = conta do CSS original (paredes `1 − (1 − lamp)·k`, k = 0,62 frente, 0,4 lados, 0,3 fundo; chão e teto não escurecem; móveis `(1 − sh − (1 − lamp)·lk)/(1 − sh)` com lk por parede e sh por face; caneca 0,55 + 0,45·lamp). Corredor, lado de fora, cortina e criaturas escurecem como a parede em que estão (o `.atm-dim` cobre tudo da face). `RUNE3D.escurecer` só recalcula quando a lâmpada muda (passos de 0,05).
- Partes vivas copiadas do HTML do jogo (`rune.texturaHTML`, `vivo-html`): gerador `.rack3 .ff`, painel da cortina `.ctl3 .ff`, monitor `.pc3.mon .ff`, telefone, placa EXIT `.exit3 .ff`, ursos, upgrades, poste (`.o-near`, SVG). Só copia a parede pra onde a câmera olha (`RUNE3D.paredeVista`). Criaturas: o host inteiro (`#ent-shadow`, `#ent-watcher`, `#ent-phantom`), não só o canvas; o demônio já vem dentro do gerador.
- Efeitos que seguem o elemento do jogo (`efeito`): brilho da lâmpada na parede, brilho vermelho da EXIT, clarão na parede e no vidro, faísca do cabo, gota da goteira (a gota saiu do cozimento).
- Corredor: buraco e corredor usam a caixa de dentro da `.hallway-void` (380×600; a moldura de 25 px fica na parede). O desenho original projeta com olho a 600 px da porta na altura 282; daqui o olho está a 800 px. **Mapa afim** `cor(x, y, z)`: profundidade × 800/600 e cisalhamento (282 − 287)·z/600 → cai na tela exatamente onde o desenho cairia. Fantasma usa o mesmo mapa (`corMap` guardado nele). Faces pintadas por `pintaCorredor` (a mesma função gera as imagens do editor e repinta no jogo quando lâmpada/tubo/EXIT mudam). Brilho dos tubos: disco projetado na boca do corredor (o original pinta por cima do teto).
- Chuva da janela = componente Chuva (modo malha 360×260, vento −10°, cor #aabedc, opacidade 0,17), ligada/desligada pela visibilidade da `.o-rain`.
- Comparação final (`sso/v9-*.png` × `sso/oh-*.png`): as 4 vistas e a lâmpada apagada batem; diferenças que sobram são a fase das piscadas e o HUD do editor. **Ainda não feito:** Noite 6 (Menu, Aviso e as criaturas de tela resolvidos na 1.22.9).
- Pedidos do Caio na fila: menus e o aviso de conteúdo como telas nativas do editor de HUD da Rune; prévia real das telas sem imagem (Opções, Extras...).

**1.22.9 (01/12/2026): Aviso e Menu em HUD nativo + criaturas de tela conferidas.**
- Aviso e Menu viraram HUDs da Rune ("SSITD · Aviso", "SSITD · Menu", na aba HUD), montados por `hosttest/sshud-build.js` com as medidas do original em 1600×900 (`refW/refH`). Textos vêm da página (`{@seletor}`), então seguem o idioma; clicar ou passar o mouse aperta o botão original (o HTML fica escondido por CSS com a classe `rune-hud`). Desliga com `localStorage ssitd_hud = 0`. Teste: `sshud.js`.
- Evanescente, Respirador e Scanner **não precisam virar 3D**: o Respirador é camada de tela (`#darkness` + `#breather-eyes`, z 860) e os outros dois vivem no tablet (câmera do armazém, só no quarto dos fundos, vista 3; radar com INTERCEPTAR). No modo Rune 3D isso continua sendo o HTML do jogo, igual ao clássico. Teste: `sscri.js` (MODO=3d ou 2d), capturas `sso/cri-*.png`.

Próximos passos: (2) **ganhar do original**: luz de verdade da Rune (luminária da mesa, lâmpada do corredor, piscadas do `Atmos` ligadas a luzes da Rune), sombras, visual pixelado (texturas em metade da resolução com filtro nítido, ou perfil Retrô) e comparar de novo; (3) se ganhar, virar padrão; (4) criaturas como componentes ligados a `NIGHT_CONFIGS`/`MODS_DEFAULT`. Pendências conhecidas: as texturas são fotos do original (paredes com a luz pintada); objetos do Atmos que piscam ficaram parados na foto.

Próximos passos antigos: (1) protótipo do escritório Rune 3D (parede da frente primeiro), (2) comparar as 4 vistas com o original, (3) se ganhar, opção no menu de gráficos e câmera da Rune presa no `Cam3D`, (4) criaturas como componentes ligados a `NIGHT_CONFIGS`/`MODS_DEFAULT`.

## Fluxo de arquivos do launcher (1.31.0)

- A rota `POST /rune/dialogo` exige `X-Rune` e devolve `{caminho}`. Caminho vazio indica cancelamento. O código 501 permite usar o seletor do navegador.
- Escolher uma pasta para abrir resolve o manifesto `rune-pasta`. Para salvar como pasta, o Go cria uma subpasta única e registra a raiz para `PastaHost`. Só `recursos/`, `cenas/` e `codigo/` são acessíveis a partir da raiz, além do manifesto selecionado.
- Windows usa os diálogos COM no modo STA. Linux procura Zenity e KDialog. `RUNE_TESTE_DIALOGO` permite testar o fluxo de arquivo com o launcher em Chromium headless.
- Rode `python3 build.py --portatil` e `node testes/rodar.js dialogos` no Linux para verificar abrir, salvar como e Ctrl+S.

## Projetos recentes (1.31.1)

- O launcher guarda até 12 itens em `UserConfigDir/RuneEngine/recentes.json`.
  O editor registra a abertura ou gravação bem-sucedida em `/rune/recentes/registrar`.
  A rota `/rune/recentes/abrir` libera apenas caminhos registrados que ainda existem.
- A preferência pra reabrir fica em `LS.get('reabrir-ultimo', false)`.
  Arquivos abertos pelo sistema têm prioridade sobre essa preferência.

## Backups no launcher (1.31.2)

- O editor envia o projeto com mudanças pendentes a cada dois minutos.
  O Go guarda até cinco cópias por ID em `UserConfigDir/RuneEngine/backups`.
- A oferta de recuperação usa a data de modificação do arquivo ou manifesto.
  Gravar uma mudança só em cenas ou recursos também atualiza o manifesto no disco.
- Restaurar a cópia mantém o local original quando o projeto em edição tem o
  mesmo ID e deixa as mudanças pendentes até o usuário salvar.

## Recursos de projetos em pasta (1.31.3)

- `PastaHost` usa `/rune/recurso` para binários, com revalidação por ETag. Cenas,
  módulos e OBJ em texto usam `/rune/ler`. `PastaFS` continua lendo os binários
  locais como URLs de dados.
- `projetoPortatil` embute URLs do launcher para salvar um arquivo .rune,
  exportar ou fazer backup. Não use URLs do launcher em arquivos portáteis.
- Na gravação diferencial, os recursos já na posição esperada não são copiados.
  Recursos movidos são lidos antes de qualquer gravação concorrente.

## Janela do editor (1.31.4)

- No launcher, `setSaveState` põe o nome e a marca de alterações em
  `document.title`. O WebView2 repassa a alteração para `SetWindowTextW`.
- O X do Windows envia `WM_CLOSE` para `pedirFecharPagina`. A função
  `window.runePedirFechar` impede duas confirmações simultâneas e pede o
  fechamento nativo depois da decisão.
- No Linux, o pacote atual usa Chromium em modo aplicativo. Ao fechar pelo
  X nesse modo, a confirmação fica a cargo do navegador. O atalho do
  instalador usa `StartupWMClass=RuneEngine` e o ícone `rune-engine`.

## Atualizações (1.31.5)

- O launcher consulta a última release do GitHub com timeout de quatro
  segundos. Guarda o resultado, inclusive falhas, por seis horas.
- No Windows, o instalador da atualização confere o tamanho do asset e
  o SHA-256 publicado antes de trocar o executável. Se a troca ou o início
  do processo falhar, tenta restaurar o anterior. A execução nova espera
  a porta do launcher anterior liberar.
- `build.py --portatil` gera `dist/SHA256SUMS.txt`, publicado pelo workflow
  junto aos pacotes da release.

## Regressão do launcher (1.31.6)

- No Linux, rode `python3 build.py --portatil` e
  `node testes/rodar.js boot dialogos recentes backup recursos janela legado`.
- `legado.js` abre uma amostra serializada com o motor 1.30.5 pela segunda
  invocação do launcher e confere o conteúdo depois de Ctrl+S. Use
  `RUNE_EXEMPLOS_LEGADOS` para incluir os arquivos .rune antigos instalados.
- O teste intercepta o aviso de atualização no editor. O teste Go
  verifica o tamanho e SHA-256 sem baixar ou executar uma release.

## WebGPU experimental (1.32.0)

- `r3d-gpu.js` tem o passe de malhas opacas por instância, luz pontual e
  direcional e um mapa de sombras solar. Usa as malhas e matrizes do
  renderizador atual. A apresentação inicial envia um quadro concluído ao
  canvas WebGL por cópia de pixels, com custo que entra no benchmark.
- `R3D.opc.backend` seleciona Automático, WebGPU ou WebGL2. A decisão é por
  quadro. Textura, transparência, água, PBR, pós-processamento e ferramentas
  que dependem do desenho WebGL usam a reserva.
- `node testes/rodar.js webgpu` compara uma cena opaca nas duas APIs, verifica
  a sombra e testa a reserva. Se o navegador não oferecer adaptador WebGPU,
  o teste verifica WebGL2 e registra que pulou a comparação.

## Cardume interativo (1.32.1)

- Os peixes leem os vizinhos de uma grade espacial e aplicam o movimento
  depois de calcular o quadro inteiro. O meio fornece água, jogador e
  obstáculos sólidos próximos do cardume.
- Um clique na água liga a fuga por 1,2 segundo. `rune.alimentarCardume`
  atrai peixes com Seguir comida marcado.
- `uPeixe` aplica a ondulação na malha padrão no WebGL. A participação da
  malha no lote de instâncias considera o estado da ondulação.

## Workers para modelos e colisores (1.32.2)

- `rune-worker.js` monta um Worker a partir do mesmo runtime embutido no
  editor e no jogo exportado. OBJ e GLB acima de 256 KiB usam o Worker.
  A importação GLB também usa o mesmo caminho na montagem da prévia.
- Os colisores pesados usam o mesmo construtor de malha no Worker ou, se
  ele estiver indisponível, o gerador que cede tempo entre lotes.
- A resposta transfere os buffers de geometria e colisão. Os buffers de
  entrada ficam com o chamador para preservar modelos e a reserva local.

## Raios em espaço de tela (1.32.3)

- Luz com `raios > 0` entra no passe de desfoque radial. A projeção da fonte e
  a profundidade da cena limitam a emissão atrás de obstáculos.
- WebGL2 usa o mapa de profundidade resolvido do pós e gera o brilho em um
  alvo de um quarto da largura e da altura. O WebGPU compõe o mesmo efeito
  no alvo opaco quando a cena pode usar esse renderizador.
- `node testes/raios.js` compara a energia da imagem com e sem obstáculos
  e com a opção de neblina. O raymarch volumétrico continua pendente.

## Partículas naturais e vento (1.32.4)

- Os presets ficam em `PART_OPTS`. Pétalas e folhas consultam o vento e a
  superfície do cenário. Os anéis usam linhas no plano da água.
- Vaga-lumes pulsam com fases diferentes. Até dois dos mais brilhantes
  usam as vagas restantes na lista de luzes pontuais, sem sombras.
- A poeira usa o alcance e o cone das luzes com raios ou feixe. O modelo
  do vento no terreno usa a altura local de cada planta para manter a base
  firme. Troncos da camada de árvores ficam firmes.
- As cenas com essas partículas usam a reserva WebGL2 enquanto o passe
  de partículas do WebGPU estiver em migração.

## Jardim Noturno (1.32.5)

- A amostra fica em `sample-jardim.js` e entra em `SAMPLES`. Construção
  com terreno, vegetação e formas da Rune, usando semente fixa.
- A cena usa lanternas, raios, neblina, vento, os quatro presets naturais,
  cardume, céu com nuvens e reflexo no lago. WASD anda, clique assusta
  as carpas e F joga ração.
- Atualmente o Jardim roda pelo WebGL2. O passe WebGPU de malhas opacas
  usa a reserva para água, clima, partículas e os efeitos do Jardim.

## Recorte de instâncias WebGPU (1.32.6)

- Quando o adaptador informa `indirect-first-instance`, lotes com pelo menos
  128 instâncias usam um compute shader para testar a esfera de cada malha
  contra os seis planos do frustum. O shader compacta índices e atualiza os
  comandos de desenho indireto. Malhas fora da câmera ainda podem fazer sombra.
- Dispositivos sem desenho indireto continuam no desenho direto. O teste
  lê o número de instâncias desenhadas e compara a imagem com o passe direto.

## Física rígida 3D em WASM (1.32.7)

- A versão 0.19.3 de Rapier está em `vendor/`, com licença Apache 2.0 em
  `LICENSES/`. O editor e o jogo exportado embutem o mesmo módulo com WASM.
- `rigido3d` ativa um mundo separado por camada, com passos fixos de 1/60 s.
  Reaproveita planos, caixas e esferas já marcadas como sólidas como
  obstáculos fixos. Instâncias sem o componente continuam na física da Rune.
- As juntas ligam objetos por nome. A âncora fica no espaço local do corpo.
  A dobradiça usa o eixo Y local. Nesta etapa, use corpos na raiz da cena.

## Shader por material (1.32.8)

- Os trechos do componente Shader modificam `saida.cor` e
  `saida.emissao`. Recebem `tempo`, `posicao`, `normal`, `uv`, `luz`,
  `imagem`, `corBase` e `corFinal`.
- O Inspetor usa o realce de código e valida GLSL ou WGSL com o
  renderizador correspondente. O trecho digitado prevalece sobre o
  preset naquela linguagem. Um trecho inválido usa o material normal
  ou o renderizador de reserva.
- O WebGPU executa WGSL no passe opaco. A amostra de textura nele ainda
  é branca. Materiais com textura usam GLSL no WebGL2, que fornece a
  amostra real. A folhagem usa o balanço de vértices do preset.

## Relevo e navegação em Worker (1.32.9)

- O Inspetor gera relevo no Worker, com os mesmos tipos e sementes. O
  resultado só é aplicado se o relevo inicial continuar válido. Desfazer
  registra o terreno imediatamente antes da aplicação.
- O componente Navegação 3D calcula rotas no Worker a partir de 16.384
  células. A grade usa `SharedArrayBuffer` quando há isolamento de origem.
  Chamadas síncronas às Runas e à API de caminho mantêm seu contrato.
- O launcher envia COOP `same-origin` e COEP `require-corp` no HTML do editor.
  Mídia externa deve permitir CORS ou uso entre origens. Arquivos do projeto
  são atendidos pelo próprio launcher.

## Texturas e transparência em WebGPU (1.32.10)

- O passe de malhas lê imagens estáticas e quadros importados. Usa o
  mesmo mapeamento UV do WebGL2 e fornece `imagem` ao material WGSL.
- O passe de sombras solares recorta a textura pelo alfa. As malhas
  transparentes são desenhadas de trás para frente, com mistura suave ou
  aditiva, após as malhas opacas e sem escrever no mapa de profundidade.
- Texturas vivas, relevo por textura e a máscara de luz usam WebGL2.
  Os recursos especiais de água, reflexo, terreno e materiais de modelos
  também usam WebGL2 nesta versão.

## Neblina e feixes volumétricos no WebGPU (1.32.11)

- O shader de malhas calcula neblina exponencial no espaço do mundo.
  Quando há neblina e luzes com raios, um passe soma o espalhamento de
  luz em 20 pontos entre a câmera e a superfície, até 45 m.
- O passe aceita até quatro fontes. Luzes locais têm atenuação por
  distância e por abertura do cone. A luz solar consulta o mapa de
  sombras. Para luzes locais, a profundidade da câmera limita a distância
  de integração. O WebGPU ainda não tem mapas de sombra de luzes locais.
- Cenas compatíveis com WebGPU sem neblina usam o passe radial. As
  cenas com recursos que exigem WebGL2 também usam raios radiais.

## Céu e vento em WebGPU (1.32.12)

- O céu usa a mesma direção de câmera, cores, estrelas e ruído do WebGL2.
  O Clima fornece as coordenadas de deslocamento das nuvens e a direção
  e força do vento para os vértices. Céu por imagem permanece em WebGL2.
- O balanço usa a altura do vértice e mantém a base fixa. O mapa de
  sombras também usa as posições deformadas. Instâncias compartilham
  a geometria e mantêm suas intensidades independentes.
- A ondulação de cauda está disponível para malhas compatíveis. A água e
  o contorno dos peixes no cardume padrão ainda exigem WebGL2.

## Terreno texturizado em WebGPU (1.32.13)

- A geometria usa as alturas e normais do arquivo de terreno. O mapa de
  pesos usa as três camadas pintadas e as mistura com a cor e a textura
  da camada de base, respeitando as escalas por camada.
- Alterações de pintura atualizam os pesos na GPU. Mudanças de altura ou
  resolução invalidam a geometria. O terreno continua compartilhando os
  dados com a edição e as colisões da Rune.

## Perfis visuais em WebGPU (1.32.14)

- A cena é desenhada em `rgba16float`. A composição aplica exposição,
  mapeamento de tons, cor, granulação, vinheta e pixelização e
  grava o quadro em `rgba8unorm`.
- O bloom separa os destaques e usa desfoque em duas escalas para formar
  o halo. A escolha de perfil e os campos são os mesmos do WebGL2.
- O efeito de posição dos vértices e a projeção afim das texturas do
  filtro retrô ainda usam WebGL2.

## Partículas 3D em WebGPU (1.32.15)

- A engine usa uma instância por partícula. O shader orienta as pétalas e
  folhas, expande as luzes, verifica o feixe da poeira e desenha anéis na
  superfície. As partículas luminosas passam pelo bloom do perfil visual.
- A partir de 256 partículas aditivas, o compute shader compacta as
  instâncias dentro do frustum e escreve a contagem para desenho indireto.
  As partículas com mistura normal mantêm a ordenação por profundidade.
- Emissão, gravidade, colisão e eventos continuam no runtime, com o mesmo
  estado em WebGL2 e WebGPU.

## Lago e Jardim Noturno em WebGPU (1.32.16)

- O lago horizontal desenha o céu e as malhas opacas por uma câmera
  refletida no plano da água, em meia resolução. O shader usa a
  profundidade da cena para misturar o fundo com o reflexo ondulado.
- Os feixes volumétricos são calculados em um quarto da largura e da
  altura da cena. A composição usa a profundidade para atenuar halos
  que cruzariam as bordas de um objeto em primeiro plano.
- Uma superfície por cena usa esse passe. Câmera submersa, múltiplos lagos
  e reflexos em outras malhas usam WebGL2. As carpas nativas mantêm o
  desenho de cauda e contorno com a simulação de cardume da Rune.
- `testes/jardim.js` valida os dois backends, a ração e a fuga e o retorno
  das carpas. Também mede o tempo de quadro e compara amostras RGB da cena.

## Nível de detalhe em WebGPU (1.32.17)

- O compute shader do frustum também escolhe as malhas de esfera de
  2.688, 672 ou 240 vértices, com limites de 24 e 9 pixels. Cada nível
  escreve seu lote de desenho indireto.
- O nível de detalhe usa a câmera principal. Sombras e reflexos mantêm
  a malha de maior detalhe. Somente a câmera principal usa a lista de
  instâncias visíveis quando há um lago.
- Com LOD adaptativo ativo, adaptadores sem `indirect-first-instance`
  usam o caminho de reserva com os níveis do WebGL2.

## Simulação de cardumes em WebGPU (1.32.18)

- Cardumes com mais de 200 peixes e a malha padrão podem usar a GPU em
  cenas WebGPU. Um passe distribui os peixes na grade e outro usa as
  células vizinhas para calcular separação, coesão e alinhamento.
- O passo considera os limites do lago, obstáculos, sustos e comida. A
  leitura assíncrona das posições alimenta as instâncias existentes. O
  runtime mantém o último resultado enquanto a GPU calcula o próximo.
- O limite é 4.096 peixes no compute e 200 na simulação local. O teste
  compara um cardume pequeno com o cálculo local e roda 2.048 no compute.

## Deformação por esqueleto em WebGPU (1.32.19)

- O runtime calcula as poses e envia as matrizes dos ossos. Um compute
  shader deforma posições e normais antes dos passes de sombra, reflexo
  e cor. Os pesos seguem a mesma lógica usada pelo WebGL2.
- As malhas com o mesmo conjunto de pesos compartilham o buffer de
  entrada. Cada entidade guarda sua pose e libera os buffers de trabalho
  quando deixa de ser desenhada.
- Modelos animados com um material compatível ou uma textura atribuída
  à malha usam WebGPU. Casos que exigem vários materiais, mapas de normal
  do modelo ou luz pré-calculada usam WebGL2.

## Apresentação direta em WebGPU (1.32.20)

- `RuneRendererGPU` configura um canvas WebGPU com o formato preferido
  do navegador. O canvas é irmão do WebGL, com as mesmas dimensões físicas
  e CSS. O editor e o jogo exibem o canvas correspondente ao último quadro.
- A composição final desenha na textura do canvas. Uma cópia entre texturas
  da GPU preserva o quadro para `await renderer.capturar()`, que retorna
  um canvas 2D e trata a ordem de canais do adaptador. As miniaturas de
  exemplo e as capturas do benchmark usam esse método.
- A grade usa a profundidade da cena. As guias reutilizam os segmentos
  do editor e a seleção WebGPU tem uma caixa alinhada à malha. As setas
  de transformação continuam no canvas 2D do editor.
- O compute alterna dois buffers de posições e velocidades. Um passe gera
  as matrizes das instâncias diretamente no buffer usado pela cena, sombra
  e reflexo. A simulação local recebe uma leitura assíncrona até quatro
  vezes por segundo enquanto o cardume está ativo.
- `testes/apresentacao-webgpu.js` conta as chamadas de leitura e upload no
  quadro normal e na captura. O teste do Jardim no editor cobre a seleção
  em quatro câmeras. A medição separa o envio dos comandos da conclusão
  do desenho. Usa a fila no WebGPU e `fenceSync` no WebGL2, sem ler pixels
  durante a medição. Os testes SwiftShader ativam Vulkan para a apresentação
  do canvas no Chromium.

## 13. Checklist antes de entregar

- [ ] `lint` ok e `build` ok
- [ ] Teste novo escrito, **rodado**, captura de tela vista
- [ ] `regress.sh` inteiro passou
- [ ] Desfazer/refazer testado para toda ação nova
- [ ] Textos novos em `T()` + inglês em `ed-i18n.js`
- [ ] Atalhos aparecem na dica de cada botão
- [ ] Documentação (`LEIA-ME.txt`, `GUIA-DE-ATUALIZACAO.txt`, `ed-code.js`) atualizada
- [ ] Versão trocada com `tools/versao.py`
- [ ] Pacotes e captura em `entrega/`, versões antigas removidas
- [ ] Você disse ao Caio o que **não** foi testado

Obs.: `terreno.js` falha em "ctrl abaixa, pintou pedra, jogador em pé" neste ambiente de teste (SwiftShader) também na 1.22.1 original; não é regressão.
