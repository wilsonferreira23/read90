#!/bin/zsh
# Confere o .app e o .dmg sem abrir janela. Uso: zsh scripts/conferir-pacote.sh [pasta, padrão release]
set -eu
cd "${0:a:h}/.."
dir=${1:-release}
version=$(node -p "require('./package.json').version")
dmg="$dir/Read90-$version-arm64-assinatura-local.dmg"
mount=$(mktemp -d); trap 'hdiutil detach -quiet "$mount" 2>/dev/null || true' EXIT
check() {
  local app=$1 plist="$1/Contents/Info.plist" res="$1/Contents/Resources" out
  codesign --verify --deep --strict "$app"
  codesign -dv "$app" 2>&1 | grep -q 'Signature=adhoc'
  [[ $(plutil -extract CFBundleShortVersionString raw "$plist") == $version ]]
  [[ $(plutil -extract CFBundleIdentifier raw "$plist") == br.com.read90.desktop ]]
  [[ $(lipo -archs "$app/Contents/MacOS/Read90") == arm64 ]]
  for f in LICENCAS.md licencas/easyui.txt LICENSE.electron.txt LICENSES.chromium.html icon.icns; do [[ -s "$res/$f" ]] || { echo "falta $f"; exit 1; }; done
  cmp "$res/licencas/easyui.txt" docs/licencas/easyui.txt; cmp "$res/icon.icns" build/icon.icns
  # O conteúdo do app tem de ser exatamente o out/ testado.
  out=$(mktemp -d); node_modules/.bin/asar extract "$res/app.asar" "$out"
  diff -r out "$out/out"; [[ -z $(ls "$out" | grep -v -x -e out -e package.json) ]]
  rm -rf "$out"
}
check "$dir"/mac-arm64/Read90.app
hdiutil verify -quiet "$dmg"
hdiutil attach -quiet -readonly -nobrowse -noautoopen -mountpoint "$mount" "$dmg"
check "$mount/Read90.app"
[[ $(readlink "$mount/Applications") == /Applications ]]
echo "Pacote $version conferido."
shasum -a 256 "$dmg"
