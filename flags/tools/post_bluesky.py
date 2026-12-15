#!/usr/bin/env python3
"""Post Flag of the Day to Bluesky.

Once a day this does two things, in this order:

  1. Replies to YESTERDAY's puzzle with the answer, so the thread closes
     itself and everybody who guessed gets the notification.
  2. Posts TODAY's puzzle as a new top-level post, with a rendered card
     instead of a bare flag file — the card carries the day number and the
     site address, so the picture still works when it gets reshared with
     the text stripped off.

Reads flags/data/daily.json (the hourly flag robot keeps it three weeks
ahead) and remembers the last post in flags/data/bluesky-state.json so the
next run knows what to reply to.

Needs BSKY_HANDLE and BSKY_APP_PASSWORD in the environment (BLUESKY_HANDLE
and BLUESKY_APP_PASSWORD work too -- the other bots on this account use
both spellings). An app password, not the account password: Settings ->
App Passwords on bsky.app.

  python flags/tools/post_bluesky.py            # post for today
  python flags/tools/post_bluesky.py --dry-run  # render the card, post nothing
  python flags/tools/post_bluesky.py --date 2026-12-20
"""

import argparse
import datetime as dt
import io
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]          # flags/
DATA = ROOT / "data"
IMG = ROOT / "img"
STATE = DATA / "bluesky-state.json"
PDS = "https://bsky.social"
SITE = "https://brooksgroves.com/flags/"

# The site's own palette, so the card looks like it came from the site.
PARCHMENT = (245, 240, 232)
CREAM = (237, 232, 220)
INK = (28, 26, 22)
STONE = (122, 114, 104)
GOLD = (200, 146, 42)
MIST = (214, 208, 196)

CARD_W, CARD_H = 1200, 675

def cat_labels():
    """Read the category wording out of flags.js, so the post and the game
    always describe the day the same way and there is one place to change
    it. Falls back to a copy if the file ever moves."""
    fallback = {
        "country": "a country",
        "state": "a US state, Canadian province or Mexican state",
        "region": "a state, province or region somewhere in the world",
        "city": "a city",
        "northwest": "a place in the Pacific Northwest",
    }
    try:
        js = (ROOT / "flags.js").read_text()
        block = js.split("const CATS = {", 1)[1].split("};", 1)[0]
        found = dict(re.findall(r"(\w+):\s*\{[^}]*label:\s*'([^']*)'", block))
        return found or fallback
    except Exception:
        return fallback


CAT_LABEL = cat_labels()


# ---------------------------------------------------------------- data

def load_day(key):
    """Return (entry, flag record, day number) for a date key, or None."""
    daily = json.loads((DATA / "daily.json").read_text())
    entry = daily.get("days", {}).get(key)
    if not entry:
        return None
    pack_path = DATA / f"{entry['pack']}.json"
    if not pack_path.exists():
        return None
    pack = json.loads(pack_path.read_text())
    flag = next((f for f in pack.get("flags", []) if f["id"] == entry["id"]), None)
    if not flag:
        return None
    num = (dt.date.fromisoformat(key) - dt.date.fromisoformat(daily["start"])).days + 1
    return entry, flag, num


def describe_without_spoiling(flag):
    """A real description of the flag with the answer taken out of it.

    A guessing game and a screen reader want opposite things from alt text.
    This gives the blind reader the same picture a sighted player gets --
    the shapes and colours -- with the place's name and adjective redacted,
    so nobody is handed the answer and nobody is shut out either.
    """
    story = (flag.get("story") or "").strip()
    name = flag.get("name", "")
    if not story:
        return ("Today's Flag of the Day. The flag itself is the puzzle; "
                "tomorrow's reply in this thread names it.")

    # Redact the place name, its adjective forms, and any one-word parts of it.
    words = {name, name.replace("The ", ""), *re.split(r"[\s,'’-]+", name)}
    forms = set()
    for w in words:
        w = w.strip()
        if len(w) < 4:
            continue
        forms.update({w, w + "n", w + "an", w + "ian", w + "ish", w + "ese", w + "'s", w + "’s"})
        if w.endswith("a"):
            forms.add(w[:-1] + "an")
        if w.endswith("y"):
            forms.add(w[:-1] + "ian")
    for form in sorted(forms, key=len, reverse=True):
        story = re.sub(r"\b" + re.escape(form) + r"\b", "—", story, flags=re.I)
    story = re.sub(r"(\s*—\s*){2,}", " — ", story).strip()

    if len(story) > 540:
        story = story[:537].rsplit(" ", 1)[0] + "..."
    return (story + "  (Place names are blanked out: it's a guessing game. "
                    "Tomorrow's reply in this thread names it.)")


# ---------------------------------------------------------------- card

def font(size, bold=False, serif=True):
    from PIL import ImageFont
    names = (["Playfair Display", "Libre Baskerville", "DejaVu Serif", "Liberation Serif"]
             if serif else ["DejaVu Sans", "Liberation Sans"])
    for n in names:
        for suffix in ([("-Bold", "Bold")] if bold else [("", ""), ("-Regular", "")]):
            for pat in (f"{n.replace(' ', '')}{suffix[0]}.ttf", f"{n.replace(' ', '')}{suffix[1]}.ttf"):
                for d in ("/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/truetype/liberation",
                          "/usr/share/fonts/truetype", "/usr/local/share/fonts", str(ROOT / "tools" / "fonts")):
                    p = Path(d) / pat
                    if p.exists():
                        try:
                            return ImageFont.truetype(str(p), size)
                        except Exception:
                            pass
    try:
        from PIL import ImageFont
        return ImageFont.truetype("DejaVuSerif-Bold.ttf" if bold else "DejaVuSerif.ttf", size)
    except Exception:
        from PIL import ImageFont
        return ImageFont.load_default()


def render_card(flag, num, cat, reveal=False):
    """A 16:9 parchment card with the flag centred and the address on it."""
    from PIL import Image, ImageDraw

    card = Image.new("RGB", (CARD_W, CARD_H), PARCHMENT)
    d = ImageDraw.Draw(card)

    # a hairline frame, like the game's flag frame
    d.rectangle([24, 24, CARD_W - 25, CARD_H - 25], outline=MIST, width=2)

    src = IMG / Path(flag["img"]).name
    if src.exists():
        flg = Image.open(src).convert("RGBA")
        box_w, box_h = (780, 320) if reveal else (820, 430)
        scale = min(box_w / flg.width, box_h / flg.height)
        flg = flg.resize((max(1, int(flg.width * scale)), max(1, int(flg.height * scale))),
                         Image.LANCZOS)
        band = 320 if reveal else 430
        fx, fy = (CARD_W - flg.width) // 2, 150 + (band - flg.height) // 2
        # soft shadow, then the flag, then a thin keyline so white flags read
        shadow = Image.new("RGBA", (flg.width + 16, flg.height + 16), (0, 0, 0, 0))
        ImageDraw.Draw(shadow).rectangle([8, 8, flg.width + 8, flg.height + 8], fill=(28, 26, 22, 38))
        try:
            from PIL import ImageFilter
            shadow = shadow.filter(ImageFilter.GaussianBlur(7))
        except Exception:
            pass
        card.paste(shadow, (fx - 8, fy - 4), shadow)
        card.paste(flg, (fx, fy), flg)
        d.rectangle([fx - 1, fy - 1, fx + flg.width, fy + flg.height], outline=STONE, width=1)

    title = f"FLAG OF THE DAY · #{num}"
    d.text((60, 62), title, font=font(40, bold=True), fill=INK)
    d.text((62, 116), ("Today it's " + CAT_LABEL.get(cat, "a flag")) if not reveal else "Yesterday's answer",
           font=font(26), fill=STONE)

    if reveal:
        name = flag.get("name", "")
        f2 = font(60, bold=True)
        while d.textlength(name, font=f2) > CARD_W - 160 and f2.size > 24:
            f2 = font(f2.size - 3, bold=True)
        d.text(((CARD_W - d.textlength(name, font=f2)) / 2, CARD_H - 165), name, font=f2, fill=INK)

    foot = "brooksgroves.com/flags"
    ff = font(28, bold=True)
    d.text((CARD_W - 60 - d.textlength(foot, font=ff), CARD_H - 86), foot, font=ff, fill=GOLD)
    if not reveal:
        tag = "six guesses · each one tells you how far off you are"
        d.text((60, CARD_H - 84), tag, font=font(24), fill=STONE)

    buf = io.BytesIO()
    card.save(buf, format="JPEG", quality=88, optimize=True)
    return buf.getvalue()


# ---------------------------------------------------------------- bluesky

def api(path, token=None, body=None, blob=None, mime=None):
    url = f"{PDS}/xrpc/{path}"
    headers = {}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if blob is not None:
        data, headers["Content-Type"] = blob, mime
    elif body is not None:
        data, headers["Content-Type"] = json.dumps(body).encode(), "application/json"
    else:
        data = None
    req = urllib.request.Request(url, data=data, headers=headers,
                                 method="POST" if data is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"Bluesky said no to {path}: {e.code} {e.read().decode()[:400]}")


def facets(text):
    """Byte-offset link facets. Bluesky indexes posts in UTF-8 bytes, not
    characters, so the offsets have to be measured on the encoded text."""
    out = []
    raw = text.encode()
    for m in re.finditer(rb"https?://[^\s\)]+", raw):
        uri = m.group().rstrip(b".,;)").decode()
        out.append({
            "index": {"byteStart": m.start(), "byteEnd": m.start() + len(uri.encode())},
            "features": [{"$type": "app.bsky.richtext.facet#link", "uri": uri}],
        })
    for m in re.finditer(rb"#(\w+)", raw):
        out.append({
            "index": {"byteStart": m.start(), "byteEnd": m.end()},
            "features": [{"$type": "app.bsky.richtext.facet#tag", "tag": m.group(1).decode()}],
        })
    return out


def post(token, did, text, image=None, alt="", reply_to=None):
    rec = {
        "$type": "app.bsky.feed.post",
        "text": text,
        "createdAt": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
        "langs": ["en"],
    }
    f = facets(text)
    if f:
        rec["facets"] = f
    if image:
        blob = api("com.atproto.repo.uploadBlob", token, blob=image, mime="image/jpeg")["blob"]
        rec["embed"] = {
            "$type": "app.bsky.embed.images",
            "images": [{"alt": alt[:1900], "image": blob,
                        "aspectRatio": {"width": CARD_W, "height": CARD_H}}],
        }
    if reply_to:
        rec["reply"] = reply_to
    return api("com.atproto.repo.createRecord", token,
               {"repo": did, "collection": "app.bsky.feed.post", "record": rec})


LIMIT = 300        # Bluesky counts graphemes; these posts are plain ASCII.


def build_puzzle_text(num, cat):
    """Assemble the daily post, dropping the least important parts first if
    a long category label would push it past Bluesky's limit."""
    head = f"Flag of the Day #{num} \u2014 whose flag is this?"
    body = (f"Today it's {CAT_LABEL.get(cat, 'a flag')}. Six guesses, and each one tells you "
            f"how far off you are and which way to go.")
    call = "Post your grid. Answer in this thread tomorrow."
    for tail in (f"{SITE} #flags #vexillology", f"{SITE} #flags", SITE):
        for parts in ([head, body, call, tail], [head, body, tail]):
            text = "\n\n".join(parts)
            if len(text) <= LIMIT:
                return text
    return "\n\n".join([head, SITE])[:LIMIT]


def first_env(*names):
    for n in names:
        v = os.environ.get(n)
        if v:
            return v.strip()
    return None


def clamp(text):
    """Last-resort trim so a long flag story can never bounce the post."""
    if len(text) <= LIMIT:
        return text
    return text[:LIMIT - 1].rsplit(" ", 1)[0] + "\u2026"


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=dt.date.today().isoformat())
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    today = load_day(args.date)
    if not today:
        print(f"No flag scheduled for {args.date} (or its pack is missing). Nothing to post.")
        return 0
    entry, flag, num = today

    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    last = state.get("last")

    puzzle_text = build_puzzle_text(num, entry["cat"])
    card = render_card(flag, num, entry["cat"])

    if args.dry_run:
        out = Path("/tmp/flag-card.jpg")
        out.write_bytes(card)
        print(f"--- card: {out} ({len(card):,} bytes)")
        print("--- post ---")
        print(puzzle_text)
        print("--- alt ---")
        print(describe_without_spoiling(flag))
        if last:
            print(f"--- would first reveal #{last['num']}: {last['name']}")
        return 0

    # Accept either naming. The other bots in this account settled on
    # BSKY_* with BLUESKY_* as the alias, so the same credentials work
    # wherever they were first written down.
    handle = first_env("BSKY_HANDLE", "BLUESKY_HANDLE")
    app_pw = first_env("BSKY_APP_PASSWORD", "BLUESKY_APP_PASSWORD")
    if not handle or not app_pw:
        sys.exit("Set BSKY_HANDLE and BSKY_APP_PASSWORD (BLUESKY_* also work).")
    sess = api("com.atproto.server.createSession", body={"identifier": handle, "password": app_pw})
    token, did = sess["accessJwt"], sess["did"]

    # 1. close yesterday's thread
    if last and last.get("date") != args.date and last.get("uri"):
        prev = load_day(last["date"])
        if prev:
            _, pflag, pnum = prev
            story = (pflag.get("story") or "").strip()
            if len(story) > 220:
                story = story[:217].rsplit(" ", 1)[0] + "..."
            reveal_text = (
                f"#{pnum} was {pflag['name']}.\n\n"
                + (story + "\n\n" if story else "")
                + f"Today's flag is up now: {SITE}"
            )
            root = last.get("root") or {"uri": last["uri"], "cid": last["cid"]}
            post(token, did, clamp(reveal_text),
                 image=render_card(pflag, pnum, prev[0]["cat"], reveal=True),
                 alt=f"The answer to Flag of the Day #{pnum}: the flag of {pflag['name']}.",
                 reply_to={"root": root, "parent": {"uri": last["uri"], "cid": last["cid"]}})
            print(f"Revealed #{pnum}: {pflag['name']}")

    # 2. today's puzzle
    res = post(token, did, clamp(puzzle_text), image=card, alt=describe_without_spoiling(flag))
    print(f"Posted #{num} ({flag['name']}) -> {res['uri']}")

    STATE.write_text(json.dumps({"last": {
        "date": args.date, "num": num, "id": flag["id"], "name": flag["name"],
        "uri": res["uri"], "cid": res["cid"],
        "root": {"uri": res["uri"], "cid": res["cid"]},
    }}, indent=2) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
