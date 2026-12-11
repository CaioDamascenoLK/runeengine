#!/bin/sh
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"
DADOS="${XDG_DATA_HOME:-$HOME/.local/share}"
DESTINO="$DADOS/RuneEngine"
APPS="$DADOS/applications"
ICONES="$DADOS/icons/hicolor"
MIME="$DADOS/mime"
BIN="$HOME/.local/bin"

if [ ! -f "$AQUI/RuneEngine" ]; then
  echo "Rode este script de dentro da pasta da Rune Engine (onde está o arquivo RuneEngine)."
  exit 1
fi

echo "Instalando a Rune Engine em $DESTINO"
mkdir -p "$DESTINO" "$APPS" "$ICONES/256x256/apps" "$ICONES/128x128/apps" "$ICONES/64x64/apps" "$ICONES/48x48/apps" "$ICONES/256x256/mimetypes" "$ICONES/64x64/mimetypes" "$MIME/packages" "$BIN"

if [ "$AQUI" != "$DESTINO" ]; then
  cp "$AQUI/RuneEngine" "$DESTINO/RuneEngine.novo"
  chmod 755 "$DESTINO/RuneEngine.novo"
  mv -f "$DESTINO/RuneEngine.novo" "$DESTINO/RuneEngine"
  if [ -d "$AQUI/exemplos" ]; then
    rm -rf "$DESTINO/exemplos"
    cp -r "$AQUI/exemplos" "$DESTINO/exemplos"
  fi
  for f in LEIA-ME.txt desinstalar.sh; do
    [ -f "$AQUI/$f" ] && cp "$AQUI/$f" "$DESTINO/$f"
  done
  mkdir -p "$DESTINO/icones"
  cp "$AQUI"/icones/*.png "$DESTINO/icones/"
fi
chmod 755 "$DESTINO/desinstalar.sh" 2>/dev/null || true

for s in 256 128 64 48; do
  cp "$DESTINO/icones/rune-engine-$s.png" "$ICONES/${s}x${s}/apps/rune-engine.png"
done
cp "$DESTINO/icones/rune-arquivo-256.png" "$ICONES/256x256/mimetypes/application-x-rune-engine.png"
cp "$DESTINO/icones/rune-arquivo-64.png" "$ICONES/64x64/mimetypes/application-x-rune-engine.png"

cat > "$APPS/rune-engine.desktop" <<FIM
[Desktop Entry]
Type=Application
Name=Rune Engine
GenericName=Engine de jogos
Comment=Faça jogos 2D e 3D
Exec="$DESTINO/RuneEngine" %f
Icon=rune-engine
Terminal=false
Categories=Development;Game;Graphics;
MimeType=application/x-rune-engine;
StartupWMClass=RuneEngine
Keywords=game;engine;jogo;rune;
FIM
chmod 755 "$APPS/rune-engine.desktop"

cat > "$MIME/packages/rune-engine.xml" <<FIM
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/x-rune-engine">
    <comment>Projeto da Rune Engine</comment>
    <comment xml:lang="en">Rune Engine project</comment>
    <icon name="application-x-rune-engine"/>
    <sub-class-of type="application/json"/>
    <glob pattern="*.rune" weight="90"/>
  </mime-type>
</mime-info>
FIM

ln -sf "$DESTINO/RuneEngine" "$BIN/rune-engine"

command -v update-mime-database >/dev/null 2>&1 && update-mime-database "$MIME" >/dev/null 2>&1 || true
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS" >/dev/null 2>&1 || true
command -v xdg-mime >/dev/null 2>&1 && xdg-mime default rune-engine.desktop application/x-rune-engine >/dev/null 2>&1 || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t "$ICONES" >/dev/null 2>&1 || true

echo
echo "Pronto. A Rune Engine está no menu de programas, e os arquivos .rune abrem nela com dois cliques."
echo "No terminal: rune-engine"
achou=""
for n in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge microsoft-edge-stable brave-browser brave vivaldi-stable vivaldi opera; do
  if command -v "$n" >/dev/null 2>&1; then achou="$n"; break; fi
done
if [ -z "$achou" ]; then
  for p in /var/lib/flatpak/exports/bin/com.google.Chrome /var/lib/flatpak/exports/bin/org.chromium.Chromium "$DADOS/flatpak/exports/bin/com.google.Chrome" "$DADOS/flatpak/exports/bin/org.chromium.Chromium" /snap/bin/chromium; do
    if [ -x "$p" ]; then achou="$p"; break; fi
  done
fi
if [ -z "$achou" ]; then
  echo
  echo "Atenção: não achei o Chrome nem o Chromium. A Rune usa um deles pra abrir na janela própria."
  echo "Sem eles, ela abre no navegador padrão, e salvar projeto em pasta só funciona nos navegadores baseados no Chromium."
fi
case ":$PATH:" in
  *":$BIN:"*) ;;
  *) echo "(Se o comando rune-engine não funcionar, adicione $BIN ao PATH.)" ;;
esac
