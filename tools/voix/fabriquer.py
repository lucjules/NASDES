"""Enregistre les phrases de phrases.json avec Supertonic 3 (voix de synthèse neuronale libre) et range le tout dans voix/.

- les phrases déjà enregistrées (même texte, même voix, même réglage) sont reprises telles quelles : seules les nouvelles sont fabriquées ;
- chaque enregistrement est réécouté par une reconnaissance vocale (Whisper) ; s'il manque un mot, on recommence avec un autre tirage ;
- voix.json garde les trois voix choisies. S'il n'existe pas, les dix voix sont essayées et les plus nettes et les plus vivantes sont gardées.

Usage : python tools/voix/fabriquer.py --lang fr [--choisir]      Dépendances : tools/voix/requirements.txt et ffmpeg.
Un paquet (.bin) est une suite de petits MP3 ; <langue>.json donne la place de chacun (js/14d-voix.js les lit).
"""
import argparse, difflib, hashlib, json, re, subprocess, sys, unicodedata
from pathlib import Path

import numpy as np

ICI, RACINE = Path(__file__).parent, Path(__file__).parent.parent.parent
SORTIE, ESSAIS = RACINE / 'voix', RACINE / 'voix-essais'
SR = 24000
DEBIT = {'R': 0.98, 'C0': 1.06, 'C1': 0.98}  # vitesse de parole : Marc s'emballe, Julie et Sam posent
PAS = 12  # étapes de calcul (5 à 12 : 12 = la meilleure qualité)
TEXTES_ESSAI = ["Et c'est la victoire pour Moreau ! Quelle course !", 'Oh ! Gros accrochage dans le peloton !', 'La fenêtre d\'arrêt est ouverte. On vise le tour douze.',
                'La piste sèche peu à peu, les pilotes retrouvent de l\'adhérence.', 'Derrière, tu as trois secondes de marge.']


def simple(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in s if not unicodedata.combining(c))).strip()


NOMBRES = set(simple('un une deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize vingt vingts trente quarante cinquante soixante cent pour et '
                     'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred percent p').split())


def sans_nombres(s):
    return ' '.join(m for m in s.split() if m not in NOMBRES and not re.search(r'\d|ieme$', m))


class Atelier:
    def __init__(self):
        from faster_whisper import WhisperModel
        from supertonic import TTS
        self.tts, self.asr, self.styles = TTS(auto_download=True), WhisperModel('small', device='cpu', compute_type='int8'), {}

    def dire(self, texte, voix, lang, vitesse, graine):
        import librosa
        np.random.seed(graine)
        st = self.styles.setdefault(voix, None) or self.tts.get_voice_style(voice_name=voix)
        self.styles[voix] = st
        wav, _ = self.tts.synthesize(text=texte, voice_style=st, total_steps=PAS, speed=vitesse, lang=lang)
        x = librosa.resample(np.asarray(wav, dtype=np.float32).reshape(-1), orig_sr=self.tts.sample_rate, target_sr=SR)
        a = np.convolve(np.abs(x), np.ones(240) / 240, 'same')
        on = np.nonzero(a > 0.02 * a.max())[0]  # silences du début et de la fin
        x = x[max(0, on[0] - 480):on[-1] + 1900]
        x[-600:] *= np.linspace(1, 0, 600)
        fort = np.sqrt(np.mean(np.sort(x ** 2)[len(x) // 2:]))
        x = x * (0.16 / max(1e-6, fort))  # même force pour toutes les phrases
        return np.tanh(x * 1.05) if np.abs(x).max() > 0.95 else x

    def juste(self, x, texte, lang, nom=''):
        """Part du texte que la reconnaissance retrouve (0 à 1). Le nom du pilote et les nombres ne comptent pas (écrits autrement)."""
        import librosa
        seg, _ = self.asr.transcribe(librosa.resample(x, orig_sr=SR, target_sr=16000), language=lang, beam_size=1, initial_prompt=texte if nom else None)
        vu = ' '.join(s.text for s in seg)
        a, b = simple(texte).replace(simple(nom), '') if nom else simple(texte), simple(vu).replace(simple(nom), '') if nom else simple(vu)
        if re.search(r'\d', b):  # « 12 » au lieu de « douze » : on compare le reste
            a, b = sans_nombres(a), sans_nombres(b)
        return difflib.SequenceMatcher(None, a, b).ratio(), vu.strip()


def chante(x):
    """Faux si l'enregistrement n'est qu'un souffle (vu sur deux phrases : aucun son de voix)."""
    import librosa
    _, v, _ = librosa.pyin(librosa.resample(x, orig_sr=SR, target_sr=12000), fmin=60, fmax=450, sr=12000, frame_length=1024)
    return v.mean() > 0.25


def mp3(x):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'],
                       input=x.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True)
    return r.stdout


def choisir(at):
    """Note les dix voix : netteté (reconnaissance) et relief (variation de hauteur, en demi-tons)."""
    import librosa
    notes = {}
    ESSAIS.mkdir(exist_ok=True)
    for v in ['M1', 'M2', 'M3', 'M4', 'M5', 'F1', 'F2', 'F3', 'F4', 'F5']:
        J, H, R, S, tout = [], [], [], [], []
        for i, t in enumerate(TEXTES_ESSAI):
            x = at.dire(t, v, 'fr', 1.1, 7 + i)
            f0, voise, _ = librosa.pyin(x, fmin=60, fmax=450, sr=SR)  # yin seul se trompe d'octave et voyait du relief dans une voix plate
            f = f0[voise] if voise.any() else np.array([100.0]); S.append(float(voise.mean()))
            J.append(at.juste(x, t, 'fr')[0]); H.append(float(np.median(f))); R.append(float(np.percentile(12 * np.log2(f / np.median(f)), 90) - np.percentile(12 * np.log2(f / np.median(f)), 10)))
            tout += [x, np.zeros(SR // 2, np.float32)]
        (ESSAIS / f'{v}.mp3').write_bytes(mp3(np.concatenate(tout)))
        notes[v] = {'net': round(float(np.mean(J)), 3), 'timbre': round(float(np.min(S)), 2), 'hauteur': round(float(np.median(H))), 'relief': round(float(np.median(R)), 1)}
        print(v, notes[v], flush=True)
    # timbre : part de son de voix dans la pire phrase (une voix soufflée s'entend mal par-dessus un moteur)
    note = lambda v: 20 * notes[v]['net'] + 12 * min(notes[v]['timbre'], 0.6) + min(notes[v]['relief'], 14) / 2
    H = sorted((v for v in notes if v[0] == 'M'), key=note, reverse=True)
    F = max((v for v in notes if v[0] == 'F'), key=note)
    sam = min(H[1:4], key=lambda v: notes[v]['hauteur'])  # l'ingénieur : parmi les bonnes, la plus grave
    return {'R': sam, 'C0': H[0], 'C1': F, 'notes': notes}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lang'); ap.add_argument('--choisir', action='store_true')
    o = ap.parse_args()
    fv = ICI / 'voix.json'
    at = Atelier()
    if o.choisir:
        if not fv.exists():
            fv.write_text(json.dumps(choisir(at), indent=1, ensure_ascii=False) + '\n', 'utf8')
        print(fv.read_text('utf8')); return
    V, lang = json.loads(fv.read_text('utf8')), o.lang
    L = json.loads((ICI / 'phrases.json').read_text('utf8'))[lang]
    SORTIE.mkdir(exist_ok=True)
    fi, vieux = SORTIE / f'{lang}.json', {}
    regle = {r: f'{V[r]}/{DEBIT[r]}/{PAS}' for r in DEBIT}
    if fi.exists():
        J = json.loads(fi.read_text('utf8'))
        for g in J['g'].values():
            d = (SORTIE / g['f']).read_bytes()
            for k, (a, n) in g['t'].items():
                if J['r'].get(k.split('|')[0]) == regle[k.split('|')[0]]:
                    vieux[k] = d[a:a + n]
    G, neuf, faibles = {}, 0, []
    for i, (r, nom, t) in enumerate(L):
        k = f'{r}|{t}'
        if k in vieux:
            b = vieux[k]
        else:
            neuf += 1; best = (-1, None, '')
            for g in range(6):
                x = at.dire(t, V[r], lang, DEBIT[r] * (1, 1, 0.96, 1.04, 0.92, 1.08)[g], 1000 * g + i)
                q, vu = at.juste(x, t, lang, nom)
                if not chante(x): q = min(q, 0.1)
                if q > best[0]: best = (q, x, vu)
                if q > 0.9: break
            if best[0] < 0.8: faibles.append((round(best[0], 2), t, best[2]))
            b = mp3(best[1])
        G.setdefault(nom or ('R' if r == 'R' else 'C'), []).append((k, b))
        if i % 100 == 0: print(lang, i, '/', len(L), flush=True)
    idx = {'v': 1, 'r': regle, 'g': {}}
    for g, xs in sorted(G.items()):
        d, t = b''.join(b for _, b in xs), {}
        a = 0
        for k, b in xs: t[k] = [a, len(b)]; a += len(b)
        f = f"{lang}-{simple(g).replace(' ', '-')}-{hashlib.sha1(d).hexdigest()[:8]}.bin"
        (SORTIE / f).write_bytes(d); idx['g'][g] = {'f': f, 't': t}
    garde = {g['f'] for g in idx['g'].values()}
    for f in SORTIE.glob(f'{lang}-*.bin'):
        if f.name not in garde: f.unlink()
    fi.write_text(json.dumps(idx, ensure_ascii=False, separators=(',', ':')) + '\n', 'utf8')
    print(f'{lang} : {neuf} phrases fabriquées sur {len(L)}, {sum((SORTIE / f).stat().st_size for f in garde) // 1024} Ko')
    for x in sorted(faibles): print('  à réécouter', *x, sep=' | ')
    if len(faibles) > 0.25 * len(L): sys.exit('trop de phrases mal comprises')


main()
