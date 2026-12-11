#!/bin/sh
DADOS="${XDG_DATA_HOME:-$HOME/.local/share}"
DESTINO="$DADOS/RuneEngine"
APPS="$DADOS/applications"
ICONES="$DADOS/icons/hicolor"
MIME="$DADOS/mime"
echo "Isto tira a Rune Engine do computador. Os seus projetos (.rune e pastas de projeto) não são apagados."
echo "A cópia automática que fica no navegador da Rune também some."
printf "Continuar? [s/N] "
read r
case "$r" in
  s|S|sim|SIM|y|Y) ;;
  *) echo "Nada foi apagado."; exit 0 ;;
esac
rm -f "$APPS/rune-engine.desktop" "$MIME/packages/rune-engine.xml" "$HOME/.local/bin/rune-engine"
for s in 256 128 64 48; do rm -f "$ICONES/${s}x${s}/apps/rune-engine.png"; done
rm -f "$ICONES/256x256/mimetypes/application-x-rune-engine.png" "$ICONES/64x64/mimetypes/application-x-rune-engine.png"
command -v update-mime-database >/dev/null 2>&1 && update-mime-database "$MIME" >/dev/null 2>&1 || true
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS" >/dev/null 2>&1 || true
rm -rf "$DESTINO"
echo "A Rune Engine foi desinstalada."
