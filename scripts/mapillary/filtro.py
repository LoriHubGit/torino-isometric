"""Filtro di posizione (21/11/2026): tiene i punti che stanno dove l'oggetto può stare; quelli in errore visibile si spostano
sul marciapiede più vicino se questo è entro 3 m, altrimenti si scartano. Criteri: ricerca/blocco_21-11/mapillary.md."""
SU_STRADA = {'tombino', 'caditoia', 'strisce', 'linea_stop', 'segno_a_terra', 'attraversamento_semplice'}
CARR = {'strada', 'strada_pietra', 'incrocio', 'incrocio_pietra', 'tram', 'tram_terra', 'ciclabile', 'pedonale', 'piazza'}
SNAP_MAX = 3.0


def errore_v1(p):
    """Come scritto prima di guardare i risultati (nessuna eccezione per i portici)."""
    if p['famiglia'] in SU_STRADA:
        e = p['prof_edificio'] > 1 or p['suolo'] == 'acqua'
        if p['famiglia'] == 'strisce':
            e = e or p['suolo'] not in CARR
        return bool(e)
    return bool(p['prof_edificio'] > 1 or p['suolo'] == 'acqua' or p['carr_profonda'])


def errore_v2(p):
    """Versione 2: sotto un portico il palazzo non è un errore."""
    if p['in_portico']:
        q = dict(p)
        q['prof_edificio'] = 0
        return errore_v1(q)
    return errore_v1(p)


def errore_palo_tram(p):
    """Pali delle utenze entro 8 m dai binari: in mezzo alla strada ci stanno davvero (pali del tram), quindi la carreggiata
    non è un errore; restano errori il palazzo (più di 1 m, fuori dai portici) e l'acqua."""
    return bool((p['prof_edificio'] > 1 and not p['in_portico']) or p['suolo'] == 'acqua')


def applica(p):
    """-> (esito, x, y): 'ok', 'spostato' o 'scartato'."""
    if p['famiglia'] == 'palo_utenze' and p.get('d_binari', 99) <= 8.0:
        return ('scartato', p['x'], p['y']) if errore_palo_tram(p) else ('ok', p['x'], p['y'])
    if not errore_v2(p):
        return 'ok', p['x'], p['y']
    if p['famiglia'] not in SU_STRADA and p.get('d_piedi') is not None and p['d_piedi'] <= SNAP_MAX:
        return 'spostato', p['piedi_x'], p['piedi_y']
    return 'scartato', p['x'], p['y']
