# Rune Engine

Engine de jogos 2D e 3D que roda no navegador e exporta para Windows (.exe), Linux e web.
A lógica do jogo pode ser feita com **Runas** (blocos ligados por fios, no estilo dos Blueprints da Unreal) ou com **JavaScript**, e as duas coisas podem conviver no mesmo objeto.

Versão atual: **1.30.5**

## O que tem

- Editor completo: cenas, objetos, componentes, Inspetor, HUD, animação 2D e 3D, pintura, escultura e terreno
- Renderizador WebGL próprio: sombras, bloom, reflexos, água com profundidade e espuma, cáusticas, neblina, clima com chuva e respingos, instancing e LOD
- Física 2D, colisores 3D, navegação, áudio 3D e partículas prontas (fogo, fumaça, neve, magia e outras)
- Importação de FBX, GLB, MDL e GoldSrc, e exportação para .glb
- Exportador de jogos para Windows e Linux (launcher em Go)

## Como compilar

Precisa de Python 3.

```
python3 build.py
```

O resultado sai em `dist/rune-engine.html`: é só abrir no navegador.

Para gerar os executáveis, os stubs em Go ficam em `stub/`, `launcher/` e `instalador/`.

## Estrutura

| Pasta | O que é |
|---|---|
| `src/` | Código da engine: `core.js` (runtime), `r3d.js` (renderizador 3D) e os módulos do editor `ed-*.js` |
| `tools/` | Ferramentas de build, entre elas o `lint.py` |
| `art/` | Ícones e artes do editor |
| `stub/` | Executável que roda os jogos exportados |
| `launcher/` | Launcher da Rune no desktop |
| `instalador/` | Instalador para Windows |
| `linux/` | Scripts de instalação no Linux |
| `testes/` | Testes automatizados (Playwright) |

## Documentação

- `LEIA-ME.txt`: novidades de cada versão e guia de uso
- `GUIA-DE-ATUALIZACAO.txt`: como atualizar projetos entre versões
- `rune.md`: notas técnicas de desenvolvimento

## Regras de código

Vanilla JS, sem frameworks. Rode `python3 tools/lint.py` antes de mandar mudanças: o lint recusa comentários, ponto e vírgula e `for` clássico.

---

Feita por Caio Damasceno de Carvalho.
