"""List the files in the NPS DataStore reference for the geospatial sound model (Mennitt et al.)."""
import json, re, urllib.request
UA = {"User-Agent": "brooksgroves.com park-sound (github actions)", "Accept": "application/json, text/html"}
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return r.status, r.headers.get("content-type", ""), r.read()
REF = 2217356
urls = [f"https://irma.nps.gov/DataStore/Reference/Profile/{REF}"]
for v in ("v4", "v5", "v6", "v7", "v8"):
    for p in (f"Reference/{REF}", f"Reference/{REF}/Holdings", f"Profile/{REF}", f"ReferenceCodeSearch?q={REF}",
              f"Reference/{REF}/LinkedReferences", f"Reference/{REF}/ChildReferences"):
        urls.append(f"https://irmaservices.nps.gov/datastore/{v}/rest/{p}")
for u in urls:
    try:
        st, ct, b = get(u)
        t = b.decode("utf-8", "replace")
        print("==", st, ct, u, len(t))
        if "json" in ct:
            print(t[:6000])
        else:
            for m in sorted(set(re.findall(r'(?:DownloadFile|Reference/Profile|DownloadHolding|fileId|resourceId)[^"\'<> ]{0,80}', t)))[:80]:
                print("  ", m)
    except Exception as e:
        print("==", "ERR", u, e)
