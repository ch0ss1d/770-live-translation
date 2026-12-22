#!/usr/bin/env python3
"""Recreate just the four 770 pilot inputs, checking raw 16 kHz mono PCM.

Run with Python 3 and FFmpeg on Linux. Use a fresh, private output directory.
The web pages are the public sources in ROADMAP.md. No model, key or upload.
"""
import argparse
import hashlib
import html
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

# Page, source prefix bytes, start (centiseconds), duration (centiseconds),
# seek before input, SHA-256 of little-endian signed 16-bit PCM without a WAV header.
CASES = {
    "zeira": ("https://www.hageula.com/sevenseventy/hadasot/28414.htm",
              17_500_000, 440, 918, False,
              "51c4bd458517f9f2e6f85a5015daf9af8af30b245af95e5024bc172e869afc82"),
    "braun": ("https://asktherav.com/voice-recordings-about-the-coronavirus/",
              550_000, 0, 1200, True,
              "bf721af2e4c124a0fcfe239bd65535352141cc419c9856aae968d94ce7bece89"),
    "paltiel": ("https://insidechassidus.org/hei-5-teves-sicha",
                7_000_000, 33690, 5935, False,
                "803d5b2193a86bbd55cc32320f1a55285408413da2d73ea2d8e93714e0a644b7"),
    "tanya": ("https://www.torahrecordings.com/tanya/003/036",
              6_100_000, 18066, 11584, True,
              "66b4b36d7ba1be4481d91b68fbc02e38b42c86306972a6349f36ddd217037ac1"),
}


def require(ok):
    if not ok:
        raise ValueError("unexpected input")


class SameOrigin(HTTPRedirectHandler):
    """Redirects may only stay on the original secure origin, without queries."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        dest = urlsplit(newurl)
        require(dest.scheme == "https" and dest.netloc == urlsplit(req.full_url).netloc
                and not dest.query and not dest.fragment)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, size=2_000_000, *, media=False):
    require(urlsplit(url).scheme == "https")
    headers = {"Accept-Encoding": "identity", "User-Agent": "770-audio-replay/1.0"}
    if media:
        headers["Range"] = f"bytes=0-{size - 1}"
    for attempt in range(2):
        try:
            with build_opener(SameOrigin()).open(Request(url, headers=headers), timeout=25) as r:
                require(r.status in ((200, 206) if media else (200,)))
                if r.status == 206:
                    require(r.headers.get("Content-Range", "").startswith("bytes 0-"))
                # A server may ignore Range. Never read the rest of the recording.
                data = r.read(size if media else size + 1)
                require(0 < len(data) <= size)
                return data
        except HTTPError as e:
            if attempt or e.code not in (408, 429, 500, 502, 503, 504):
                raise
        except (URLError, TimeoutError, ConnectionError):
            if attempt:
                raise
        time.sleep(1)


class Sources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sources = []

    def handle_starttag(self, tag, attrs):
        if tag in ("source", "audio", "video") and dict(attrs).get("src"):
            self.sources.append(dict(attrs)["src"])


def resolve(name, page):
    # The course page is a JS shell. Resolve its first audio through the
    # public course document read by the site. No browser, cookies or login.
    if name == "paltiel":
        fetch(page + "/")
        slug = quote(urlsplit(page).path, safe="")
        doc = json.loads(fetch("https://cms.insidechassidus.org/api/resolve?path=" + slug))
        src = next(b["src"] for b in doc["document"]["blocks"] if b.get("block_type") == "audio")
        host, suffix = "media.insidechassidus.org", "/Hei_Teves_Sicha_part1.mp3"
    else:
        text = fetch(page).decode("utf-8", errors="replace")
        if name == "tanya":
            host, suffix = "audio.torahrecordings.com", "/tanya/003/036.MP3"
            src = "https://" + host + suffix
            require(src in html.unescape(text))
        else:
            parser = Sources()
            if name == "braun":
                # #29 is the Rebbe's kapitel. The player's cache index differs.
                text = text.split("#29:", 1)[1]
                host, suffix = "asktherav.com", "/WhatsApp-Audio-2020-04-07-at-5.25.15-PM.mp3"
            else:
                host, suffix = "www.hageula.com", "/IMG_2767.mov"
            parser.feed(text)
            src = next(s for s in parser.sources if urlsplit(s).path.endswith(suffix))
    parts = urlsplit(urljoin(page, src))
    require(parts.scheme == "https" and parts.netloc == host and parts.path.endswith(suffix))
    # Discard every query and fragment found in source markup.
    return "https://" + host + quote(parts.path, safe="/%-._~")


def decode(path, start, duration, before):
    seek = ["-ss", f"{start / 100:.2f}"]
    cmd = ["ffmpeg", "-nostdin", "-loglevel", "error", "-protocol_whitelist", "file"]
    cmd += (seek if before else []) + ["-i", str(path)] + ([] if before else seek)
    cmd += ["-vn", "-ac", "1", "-ar", "16000", "-t", f"{duration / 100:.2f}",
            "-c:a", "pcm_s16le", "-f", "s16le", "pipe:1"]
    return subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                          stdin=subprocess.DEVNULL, timeout=35).stdout


def deadline(*_):
    raise RuntimeError("deadline")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("output", type=Path)
    dest = ap.parse_args().output
    name, stage = "inputs", "prepare"
    os.umask(0o077)
    signal.signal(signal.SIGALRM, deadline)
    try:
        dest.mkdir(parents=True, exist_ok=True)
        require(not any((dest / (k + ".pcm")).exists() for k in CASES))
        with tempfile.TemporaryDirectory(dir=dest) as work:
            tmp = Path(work)
            for name, (page, size, start, duration, before, digest) in CASES.items():
                signal.alarm(130)
                stage = "resolve"
                url = resolve(name, page)
                stage = "media"
                source = tmp / "source"
                source.write_bytes(fetch(url, size, media=True))
                stage = "decode"
                pcm = decode(source, start, duration, before)
                source.unlink()
                stage = "length"
                require(len(pcm) == duration * 160 * 2)
                stage = "checksum"
                require(hashlib.sha256(pcm).hexdigest() == digest)
                stage = "stage"
                (tmp / (name + ".pcm")).write_bytes(pcm)
                signal.alarm(0)
                print(name, "verified", len(pcm) // 2, "samples", flush=True)
            stage = "publish"
            for name in CASES:
                os.replace(tmp / (name + ".pcm"), dest / (name + ".pcm"))
    except Exception as exc:
        signal.alarm(0)
        detail = " HTTP " + str(exc.code) if isinstance(exc, HTTPError) else ""
        print(f"{name} {stage} failed{detail}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
