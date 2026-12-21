"""List the files in the NPS DataStore reference for the geospatial sound model (Mennitt et al.)."""
import json, urllib.request
BASE = "https://irmaservices.nps.gov/datastore/v4/rest"
def get(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "brooksgroves.com park-sound (github actions)"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)
for ref in (2217356,):
    for path in (f"/Profile/{ref}", f"/Reference/{ref}/DigitalFiles", f"/Reference/{ref}/Holdings"):
        try:
            d = get(BASE + path)
            print("==", path); print(json.dumps(d, indent=1)[:12000])
        except Exception as e:
            print("==", path, "ERROR", e)
