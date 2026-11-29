#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SCI · Setiss Core Incremental — публикация сайта в интернет через CloudPub.
Платформа: https://cloudpub.ru (NAT-traversal, публичный URL вида https://xxxx.cloudpub.ru)

Что делает скрипт:
  1. (по желанию) собирает продакшн-билд игры (`npm run build` → dist/);
  2. поднимает локальный статический сервер над dist/ (только 127.0.0.1);
  3. публикует его в интернет через CloudPub Python SDK (cloudpub-python-sdk);
  4. печатает публичный URL и держит туннель до Ctrl+C / Enter,
     после чего аккуратно удаляет публикацию и останавливает сервер.

Требования:
  - Python 3.8+;
  - Node.js + npm (только если нужен билд, либо укажите --no-build);
  - аккаунт CloudPub (https://cloudpub.ru) и ТОКЕН из личного кабинета
    (или пара email/пароль — тогда скрипт спросит их интерактивно).

Установка SDK (один раз):

  python tools/host_cloudpub.py --install
  # или вручную: python -m pip install cloudpub-python-sdk

  # Если pip ругается на externally-managed-environment (PEP 668,
  # свежие Debian/Ubuntu/Fedora) — используйте venv:
  python3 -m venv .venv-cloudpub
  .venv-cloudpub/bin/pip install -r tools/requirements-cloudpub.txt   # Linux/macOS
  .venv-cloudpub\Scripts\pip install -r tools\requirements-cloudpub.txt   # Windows
  .venv-cloudpub/bin/python tools/host_cloudpub.py                    # Linux/macOS
  .venv-cloudpub\Scripts\python tools\host_cloudpub.py                # Windows

Запуск:

  # Самый частый сценарий: собрать и опубликовать
  python tools/host_cloudpub.py --token ВАШ_ТОКЕН

  # То же самое через переменные окружения (безопаснее — токен не попадёт в shell history)
  set CLOUDPUB_TOKEN=ВАШ_ТОКЕН        (Windows CMD)
  $env:CLOUDPUB_TOKEN="ВАШ_ТОКЕН"     (PowerShell)
  export CLOUDPUB_TOKEN=ВАШ_ТОКЕН     (Linux/macOS)
  python tools/host_cloudpub.py

  # Без сборки (dist/ уже готов), свой порт и имя в кабинете CloudPub
  python tools/host_cloudpub.py --no-build --port 9000 --name "SCI Game"

  # Вход по email/паролю (без токена)
  python tools/host_cloudpub.py --email you@example.com

  # Только локально, без публикации (проверить, что dist/ открывается)
  python tools/host_cloudpub.py --serve-only

  # Ограничить доступ к сайту базовой авторизацией CloudPub
  python tools/host_cloudpub.py --auth basic

Поведение:
  - Скрипт НЕ хранит никакие секреты: токен/пароль берутся из флагов,
    переменных окружения или интерактивного ввода.
  - Файл ~/.cloudpub.toml используется SDK как кэш авторизации CloudPub;
    путь можно переопределить флагом --config.
  - Ctrl+C / Enter останавливает публикацию (unpublish) и сервер.
"""

from __future__ import annotations

import argparse
import functools
import getpass
import http.server
import mimetypes
import os
import shutil
import subprocess
import sys
import threading
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = REPO_ROOT / "dist"
DEFAULT_PORT = 8080
DEFAULT_NAME = "Setiss Core Incremental (SCI)"
SDK_PACKAGE = "cloudpub-python-sdk"

# Ожидаемые «ошибки» сети — клиент просто ушёл (закрыл вкладку, туннель CloudPub
# оборвал соединение, браузер отменил дублирующий запрос). Это не падение сервера.
_EXPECTED_DISCONNECTS = (
    ConnectionAbortedError,
    ConnectionResetError,
    BrokenPipeError,
    TimeoutError,
)


def _is_expected_disconnect(exc: BaseException | None) -> bool:
    if exc is None:
        return False
    if isinstance(exc, _EXPECTED_DISCONNECTS):
        return True
    # На Windows тот же разрыв часто приходит как OSError с WinError 10053/10054/10058
    winerror = getattr(exc, "winerror", None)
    if isinstance(exc, OSError) and winerror in (10053, 10054, 10058):
        return True
    return False


def log(msg: str) -> None:
    print(f"[sci-cloudpub] {msg}", flush=True)


def err(msg: str) -> None:
    print(f"[sci-cloudpub] ОШИБКА: {msg}", file=sys.stderr, flush=True)


def ensure_sdk_installed(auto_install: bool):
    """Импортирует cloudpub_python_sdk; при --install ставит его через pip."""
    try:
        import cloudpub_python_sdk as sdk  # type: ignore
        return sdk
    except ImportError:
        if not auto_install:
            err(
                f"Пакет {SDK_PACKAGE!r} не установлен.\n"
                f"Установите его:  python -m pip install {SDK_PACKAGE}\n"
                f"или перезапустите с флагом --install (скрипт поставит сам)."
            )
            sys.exit(2)
        log(f"Устанавливаю {SDK_PACKAGE} через pip…")
        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "-U", SDK_PACKAGE]
        )
        try:
            import cloudpub_python_sdk as sdk  # type: ignore
            return sdk
        except ImportError:
            err("SDK установился, но импортироваться не смог. Проверьте pip-окружение.")
            sys.exit(2)


def run_build() -> None:
    npm = shutil.which("npm")
    if not npm:
        err("npm не найден в PATH. Установите Node.js (https://nodejs.org) или используйте --no-build с готовым dist/.")
        sys.exit(2)
    log("Собираю проект (npm run build)…")
    subprocess.check_call([npm, "run", "build"], cwd=str(REPO_ROOT))
    if not (DIST_DIR / "index.html").exists():
        err("Сборка завершилась, но dist/index.html не найден.")
        sys.exit(2)


class SciHTTPServer(http.server.ThreadingHTTPServer):
    """Threading HTTP-сервер, который не паникует при разрыве клиента.

    На Windows закрытый/оборванный клиентом сокет прилетает как
    ConnectionAbortedError [WinError 10053] или ConnectionResetError [WinError 10054]
    прямо из copyfile(). Базовый socketserver в этом случае печатает полный traceback
    через handle_error — пугающе, но безвредно. Мы такие разрывы молча проглатываем,
    остальные ошибки — печатаем как раньше.
    """

    daemon_threads = True
    allow_reuse_address = True

    def handle_error(self, request, client_address):  # noqa: D102
        exc = sys.exc_info()[1]
        if _is_expected_disconnect(exc):
            return
        super().handle_error(request, client_address)


class SciStaticHandler(http.server.SimpleHTTPRequestHandler):
    """Статика dist/ с корректными MIME-типами, кэш-заголовками и фолбэком на index.html."""

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".avif": "image/avif",
        ".ico": "image/x-icon",
        ".woff": "font/woff",
        ".woff2": "font/woff2",
        ".wasm": "application/wasm",
        ".map": "application/json",
        ".txt": "text/plain; charset=utf-8",
    }

    def __init__(self, *args, directory=None, **kwargs):
        super().__init__(*args, directory=str(directory or DIST_DIR), **kwargs)

    def end_headers(self):  # кэш: ассеты с хэшем — надолго, index.html — всегда свежий
        path = self.path.split("?")[0].lower()
        if path.startswith("/assets/"):
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        elif path.endswith((".js", ".css", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".woff2")):
            self.send_header("Cache-Control", "public, max-age=86400")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, format, *args):  # noqa: A002 - у родителя такое же имя
        if getattr(self.server, "verbose", False):
            super().log_message(format, *args)

    def send_head(self):  # фолбэк на index.html для путей без расширения
        path = self.translate_path(self.path)
        if (
            not os.path.splitext(path)[1]
            and self.path.split("?")[0] != "/favicon.ico"
            and not os.path.exists(path)
        ):
            self.path = "/index.html"
        return super().send_head()


def start_static_server(port: int, verbose: bool) -> SciHTTPServer:
    mimetypes.init()
    handler = functools.partial(SciStaticHandler, directory=DIST_DIR)
    server = SciHTTPServer(("127.0.0.1", port), handler)
    server.verbose = verbose  # type: ignore[attr-defined]
    server.daemon_threads = True
    thread = threading.Thread(target=server.serve_forever, name="sci-static", daemon=True)
    thread.start()
    return server


def read_credentials(args) -> tuple[str | None, str | None, str | None]:
    token = args.token or os.environ.get("CLOUDPUB_TOKEN")
    email = args.email or os.environ.get("CLOUDPUB_EMAIL")
    password = args.password or os.environ.get("CLOUDPUB_PASSWORD")

    if token:
        return token.strip(), None, None
    if not email:
        email = input("CloudPub email (или задайте CLOUDPUB_TOKEN): ").strip()
    if not password:
        password = getpass.getpass("CloudPub пароль: ")
    return None, email.strip(), password


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Собрать SCI, поднять локальный сервер и опубликовать его в интернет через CloudPub.",
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="локальный порт для dist/")
    parser.add_argument("--name", default=DEFAULT_NAME, help="имя публикации в кабинете CloudPub")
    parser.add_argument("--auth", choices=["none", "basic"], default="none", help="авторизация на входе (none — открытый доступ)")
    parser.add_argument("--config", default=str(Path.home() / ".cloudpub.toml"), help="путь к конфигу CloudPub SDK")
    parser.add_argument("--token", default=None, help="токен CloudPub (иначе CLOUDPUB_TOKEN / интерактивный вход)")
    parser.add_argument("--email", default=None, help="email CloudPub (иначе CLOUDPUB_EMAIL)")
    parser.add_argument("--password", default=None, help="пароль CloudPub (иначе CLOUDPUB_PASSWORD / getpass)")
    parser.add_argument("--no-build", action="store_true", help="не запускать npm run build (использовать готовый dist/)")
    parser.add_argument("--serve-only", action="store_true", help="только локальный сервер, без публикации в интернет")
    parser.add_argument("--install", action="store_true", help=f"автоматически pip-установить {SDK_PACKAGE}")
    parser.add_argument("--verbose", action="store_true", help="печатать HTTP-запросы и SDK-логи")
    args = parser.parse_args()

    if not args.no_build:
        run_build()
    if not (DIST_DIR / "index.html").exists():
        err("dist/index.html отсутствует. Соберите проект: npm run build")
        return 2

    # 1) Локальный сервер ------------------------------------------------
    server = start_static_server(args.port, args.verbose)
    local_url = f"http://127.0.0.1:{args.port}/"
    log(f"Локальный сервер: {local_url}")

    if args.serve_only:
        log("Режим --serve-only: интернет не публикуем. Ctrl+C для выхода.")
        try:
            threading.Event().wait()
        except KeyboardInterrupt:
            pass
        finally:
            server.shutdown()
        log("Сервер остановлен.")
        return 0

    # 2) Публикация в CloudPub -------------------------------------------
    sdk = ensure_sdk_installed(args.install)
    Connection = getattr(sdk, "Connection", None)
    Protocol = getattr(sdk, "Protocol", None)
    Auth = getattr(sdk, "Auth", None)
    if not (Connection and Protocol and Auth):
        err("SDK не содержит Connection/Protocol/Auth — неожиданная версия пакета.")
        server.shutdown()
        return 2

    token, email, password = read_credentials(args)

    log("Подключаюсь к CloudPub…")
    try:
        try:
            conn = Connection(
                config_path=args.config,
                log_level="debug" if args.verbose else "info",
                verbose=args.verbose,
                token=token,
                email=email,
                password=password,
            )
        except TypeError:
            # Позиционная сигнатура: Connection(config_path, log_level, verbose, token, email, password)
            conn = Connection(
                args.config,
                "debug" if args.verbose else "info",
                args.verbose,
                token,
                email,
                password,
            )
    except Exception as exc:  # noqa: BLE001 — показываем причину пользователю
        err(f"Не удалось подключиться к CloudPub: {exc}")
        server.shutdown()
        return 2

    auth = Auth.NONE if args.auth == "none" else Auth.BASIC
    try:
        endpoint = conn.publish(Protocol.HTTP, f"localhost:{args.port}", args.name, auth)
    except Exception as exc:  # noqa: BLE001
        err(f"Не удалось опубликовать сервис: {exc}")
        server.shutdown()
        return 2

    guid = getattr(endpoint, "guid", None)
    url = getattr(endpoint, "url", None) or str(endpoint)
    print()
    log("=" * 64)
    log(f"Сайт SCI опубликован в интернет: {url}")
    if args.auth == "basic":
        log("Доступ защищён базовой авторизацией CloudPub (логин/пароль в кабинете).")
    log("Нажмите Enter или Ctrl+C, чтобы остановить публикацию.")
    log("=" * 64)

    try:
        if sys.stdin and sys.stdin.isatty():
            input()
        else:
            threading.Event().wait()
    except (KeyboardInterrupt, EOFError):
        pass
    finally:
        log("Останавливаю публикацию…")
        try:
            if guid:
                conn.unpublish(guid)
                log("Публикация удалена из CloudPub.")
        except Exception as exc:  # noqa: BLE001
            err(f"Не удалось удалить публикацию ({exc}). Удалите её вручную в кабинете CloudPub.")
        server.shutdown()
        log("Локальный сервер остановлен. До встречи!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
