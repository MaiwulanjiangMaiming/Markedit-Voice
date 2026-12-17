"""On-demand offline speech for MarkEdit Voice. Only package installs use the network."""
import fcntl
import hashlib
import hmac
import io
import json
import logging
import os
from pathlib import Path
import secrets
import subprocess
import threading
import time
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = Path(__file__).resolve().parent
MODELS = BASE / "models"
SESSION = BASE / "session.json"
ORIGIN = "http://localhost"
REVISION = "614fc090ceb399b07c52e6c9e4c8cc6523a44b9f"
URL = f"https://huggingface.co/rhasspy/piper-voices/resolve/{REVISION}/zh/zh_CN/huayan"
PACKS = {
    "medium": (63201294, "9929917bf8cabb26fd528ea44d3a6699c11e87317a14765312420be230be0f3d",
               "d521dc45504a8ccc99e325822b35946dd701840bfb07e3dbb31a40929ed6a82b"),
    "x_low": (20628813, "d30b143fac66d821a1285aa013295adf5cd129d3cc11d70334e51c7b20662c37",
              "5521dcb09adf68a9bee289032f7f5af18d29bff020953429b5d223ec1f881816"),
}
TOKEN = secrets.token_hex(32)
guard = threading.RLock()
downloads = {}
errors = set()
last_active = time.monotonic()
loaded = None
# Do not log document fragments, including unknown phonemes.
logging.disable(logging.CRITICAL)


def files(key):
    if key not in PACKS:
        raise ValueError("Unknown model")
    folder = MODELS / key
    if folder.is_symlink():
        raise ValueError("Unexpected directory")
    return folder / (key + ".onnx"), folder / (key + ".onnx.json")


def valid(path, expected):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest() == expected


def installed(key):
    model, config = files(key)
    return (model.is_file() and not model.is_symlink() and model.stat().st_size == PACKS[key][0]
            and config.is_file() and not config.is_symlink())


def status():
    with guard:
        return {key: {"installed": installed(key), "progress": downloads.get(key),
                      "error": key in errors} for key in PACKS}


def download(key):
    model, config = files(key)
    size, model_hash, config_hash = PACKS[key]
    tmp = []
    try:
        model.parent.mkdir(exist_ok=True)
        for dest, digest in ((config, config_hash), (model, model_hash)):
            part = dest.with_suffix(dest.suffix + ".part")
            tmp.append(part)
            part.unlink(missing_ok=True)
            address = f"{URL}/{key}/zh_CN-huayan-{dest.name}"
            with subprocess.Popen([
                "/usr/bin/curl", "-q", "-fsSL", "--proto", "=https", "--proto-redir", "=https",
                "--connect-timeout", "18", "--max-time", "420", "--retry", "2",
                "--max-filesize", str(size if dest == model else 16384), "-o", str(part), address,
            ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as job:
                while job.poll() is None:
                    if dest == model and part.exists():
                        with guard:
                            downloads[key] = min(99, int(100 * part.stat().st_size / size))
                    time.sleep(.25)
            if job.returncode or not valid(part, digest):
                raise ValueError("Package validation failed")
        with guard:
            tmp[0].replace(config)
            tmp[1].replace(model)
    except (OSError, ValueError):
        with guard:
            errors.add(key)
    finally:
        for path in tmp:
            path.unlink(missing_ok=True)
        with guard:
            downloads.pop(key, None)


def install(key):
    with guard:
        files(key)
        if key not in downloads and not installed(key):
            errors.discard(key)
            downloads[key] = 0
            threading.Thread(target=download, args=(key,), daemon=True).start()
        return status()


def remove(key):
    global loaded
    with guard:
        if key in downloads:
            raise ValueError("Busy")
        if loaded and loaded[0] == key:
            loaded = None
        for path in files(key):
            path.unlink(missing_ok=True)
        errors.discard(key)
        return status()


def speak(key, text, rate):
    global loaded
    if not isinstance(text, str) or not text.strip() or len(text) > 500 or not .75 <= rate <= 2:
        raise ValueError("Invalid speech request")
    with guard:
        if not installed(key):
            raise FileNotFoundError()
        from piper_tts import PiperVoice, SynthesisConfig
        if not loaded or loaded[0] != key:
            model, config = files(key)
            if not valid(model, PACKS[key][1]) or not valid(config, PACKS[key][2]):
                raise ValueError("Invalid voice")
            loaded = (key, PiperVoice.load(model, config_path=config))
        out = io.BytesIO()
        with wave.open(out, 'wb') as wav:
            loaded[1].synthesize_wav(text, wav, syn_config=SynthesisConfig(length_scale=1 / rate))
        return out.getvalue()


class Requests(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def respond(self, code, data=None):
        audio = isinstance(data, bytes)
        body = data if audio else json.dumps(data).encode() if data is not None else b""
        self.send_response(code)
        if self.headers.get("Origin") == ORIGIN:
            self.send_header("Access-Control-Allow-Origin", ORIGIN)
            self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-MEV")
        self.send_header("Content-Type", "audio/wav" if audio else "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.respond(204 if self.headers.get("Origin") == ORIGIN else 403)

    def do_POST(self):
        global last_active
        if (self.headers.get("Host") != "127.0.0.1:" + str(self.server.server_port)
                or self.headers.get("Origin") != ORIGIN
                or not hmac.compare_digest(self.headers.get("X-MEV","").encode(), TOKEN.encode())):
            return self.respond(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8192:
                raise ValueError()
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError()
            last_active = time.monotonic()
            key = data.get("key")
            if self.path == "/status":
                result = status()
            elif self.path == "/install":
                result = install(key)
            elif self.path == "/remove":
                result = remove(key)
            elif self.path == "/speak":
                result = speak(key, data["text"], float(data["rate"]))
            else:
                return self.respond(404)
        except FileNotFoundError:
            return self.respond(404)
        except (KeyError, ValueError, TypeError):
            return self.respond(400)
        except Exception:
            return self.respond(500)
        self.respond(200, result)


def run():
    os.umask(0o077)
    MODELS.mkdir(exist_ok=True)
    with (BASE / 'engine.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        with ThreadingHTTPServer(("127.0.0.1", 0), Requests) as server:
            server.timeout = 2
            tmp = SESSION.with_suffix('.tmp')
            tmp.write_text(json.dumps({'port':server.server_port,'token':TOKEN}))
            tmp.replace(SESSION)
            try:
                while downloads or time.monotonic() - last_active < 300:
                    server.handle_request()
            finally:
                SESSION.unlink(missing_ok=True)


if __name__ == "__main__":
    run()
