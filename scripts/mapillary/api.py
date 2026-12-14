"""Chiamate alle foto di Mapillary (21/11/2026): metadati e miniature. La chiave sta in ~/.config/mapillary/token.txt
e va solo nell'intestazione Authorization, mai in un indirizzo; non si stampa."""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


def chiave():
    return (Path.home() / '.config' / 'mapillary' / 'token.txt').read_text(encoding='utf-8-sig').strip()


def _get(url, k, binario=False, tent=3):
    r = urllib.request.Request(url, headers={'Authorization': 'OAuth ' + k})
    for p in range(tent):
        try:
            b = urllib.request.urlopen(r, timeout=60).read()
            return b if binario else json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 403, 404):
                return None
        except Exception:
            pass
        time.sleep(2 * (p + 1))
    return None


CAMPI = 'id,thumb_1024_url,computed_geometry,geometry,compass_angle,computed_compass_angle,camera_type,captured_at,is_pano'


def immagini(ids, k):
    """Metadati di molte foto, 20 per richiesta."""
    out = {}
    ids = list(ids)
    for i in range(0, len(ids), 20):
        q = urllib.parse.urlencode({'image_ids': ','.join(ids[i:i + 20]), 'fields': CAMPI})
        d = _get('https://graph.mapillary.com/images?' + q, k)
        time.sleep(0.3)
        if isinstance(d, dict):
            for key, v in ((x['id'], x) for x in d.get('data', [])):
                out[str(key)] = v
    return out


def scarica(url, k=None):
    """Una miniatura: gli indirizzi dei file sono già firmati, senza chiave."""
    try:
        return urllib.request.urlopen(url, timeout=60).read()
    except Exception:
        return None
