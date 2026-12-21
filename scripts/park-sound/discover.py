"""Probe download routes for the NPS DataStore sound model files."""
import urllib.request
UA = {"User-Agent": "brooksgroves.com park-sound (github actions)"}
for fid in (576975, 519895):
    for u in (f"https://irma.nps.gov/DataStore/DownloadFile/{fid}",
              f"https://irmaservices.nps.gov/datastore/v7/rest/DownloadFile/{fid}",
              f"https://irmaservices.nps.gov/datastore/v8/rest/DownloadFile/{fid}",
              f"https://irmaservices.nps.gov/datastore/v6/rest/DownloadFile/{fid}",
              f"https://irmaservices.nps.gov/datastore-web/v7/rest/DownloadFile/{fid}",
              f"https://irmaservices.nps.gov/datastore/v7/rest/DigitalFile/{fid}",
              f"https://irmaservices.nps.gov/datastore/v7/rest/DigitalFiles/{fid}"):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120)
            b = r.read(200)
            print("OK", r.status, r.headers.get("content-type"), r.headers.get("content-length"), r.headers.get("content-disposition"), u, b[:60])
            r.close()
        except Exception as e:
            print("ERR", u, e)
