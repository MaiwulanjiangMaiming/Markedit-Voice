#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
dir="$HOME/Library/Application Support/MarkEdit Voice"
app="$dir/MarkEdit Voice Engine.app"
mkdir -p "$dir/models" "$app/Contents/MacOS"
if [[ ! -x "$dir/runtime/bin/python" ]]; then
  uv venv --python 3.11 "$dir/runtime"
fi
uv pip install --python "$dir/runtime/bin/python" --only-binary :all: piper-tts==1.9.2
cp engine/service.py "$dir/service.py"
cp engine/Info.plist "$app/Contents/Info.plist"
swiftc -O engine/Launcher.swift -o "$app/Contents/MacOS/VoiceEngine"
codesign --force --sign - "$app"
