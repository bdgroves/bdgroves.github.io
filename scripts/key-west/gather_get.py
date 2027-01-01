import json,time,urllib.request
UA = {"User-Agent": "brooksgroves.com road-trip checkpoints (https://brooksgroves.com)"}
def get(u, raw=False, tries=6):
    for i in range(tries):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
            return b if raw else json.loads(b)
        except Exception as e:
            print("retry", i, str(e)[:120], u[:110], flush=True); time.sleep(4 * (i + 1))
    return None
