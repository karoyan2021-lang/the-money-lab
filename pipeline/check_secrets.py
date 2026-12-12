"""Checks which secrets work, without uploading or posting anything. Values are never printed."""
import datetime as dt, json, os
import requests
from .common import DATA

def check(name, fn):
    try:
        ok, note = fn()
    except Exception as exc:
        ok, note = False, f"{type(exc).__name__}: {str(exc)[:120]}"
    return {"secret": name, "ok": ok, "note": note}

def zernio():
    k = os.environ.get("ZERNIO_API_KEY")
    if not k: return False, "not set"
    r = requests.get("https://zernio.com/api/v1/accounts", headers={"Authorization": f"Bearer {k}"}, timeout=30)
    if r.status_code != 200: return False, f"HTTP {r.status_code}: {r.text[:150]}"
    data = r.json(); acc = data.get("accounts", data if isinstance(data, list) else [])
    yt = [a for a in acc if a.get("platform") == "youtube"]
    names = [a.get("username") or a.get("displayName") or a.get("name") or "?" for a in yt]
    return bool(yt), f"key works; YouTube accounts connected: {len(yt)} {names}" if yt else "key works, but no YouTube account is connected in Zernio"

def cloudflare():
    a, t = os.environ.get("CLOUDFLARE_ACCOUNT_ID"), os.environ.get("CLOUDFLARE_API_TOKEN")
    if not (a and t): return False, "not set"
    r = requests.get("https://api.cloudflare.com/client/v4/user/tokens/verify", headers={"Authorization": f"Bearer {t}"}, timeout=30)
    return r.ok and r.json().get("success", False), f"token verify HTTP {r.status_code}"

def telegram():
    t, c = os.environ.get("TELEGRAM_BOT_TOKEN"), os.environ.get("TELEGRAM_CHAT_ID")
    if not (t and c): return False, "not set"
    r = requests.get(f"https://api.telegram.org/bot{t}/getMe", timeout=30)
    return r.ok, f"getMe HTTP {r.status_code}" + (f", bot @{r.json()['result'].get('username')}" if r.ok else "")

def pixabay():
    k = os.environ.get("PIXABAY_API_KEY")
    if not k: return False, "not set"
    r = requests.get("https://pixabay.com/api/", params={"key": k, "q": "money", "per_page": 3}, timeout=30)
    if r.status_code != 200: return False, f"HTTP {r.status_code}: {r.text[:80]}"
    return True, f"key works; test search found {r.json().get('totalHits', 0)} photos"

def keyed(env, url_fn):
    def f():
        k = os.environ.get(env)
        if not k: return False, "not set"
        r = requests.get(url_fn(k)[0], headers=url_fn(k)[1], timeout=30)
        return r.ok, f"HTTP {r.status_code}"
    return f

res = [check("ZERNIO_API_KEY", zernio), check("CLOUDFLARE_*", cloudflare), check("TELEGRAM_*", telegram),
       check("GEMINI_API_KEY", keyed("GEMINI_API_KEY", lambda k: ("https://generativelanguage.googleapis.com/v1beta/models", {"x-goog-api-key": k}))),
       check("GROQ_API_KEY", keyed("GROQ_API_KEY", lambda k: ("https://api.groq.com/openai/v1/models", {"Authorization": f"Bearer {k}"}))),
       check("PIXABAY_API_KEY", pixabay),
       check("PEXELS_API_KEY", keyed("PEXELS_API_KEY", lambda k: ("https://api.pexels.com/v1/curated?per_page=1", {"Authorization": k})))]
out = {"checked_utc": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "results": res}
(DATA / "secrets-check.json").write_text(json.dumps(out, indent=2))
print(json.dumps(out, indent=2))
