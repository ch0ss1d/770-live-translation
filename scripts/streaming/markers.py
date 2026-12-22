"""Measure phrase markers and caption timing without uploading recognized speech."""
from collections import Counter
import json
import sys
import unicodedata

CASES = ('zeira', 'braun', 'paltiel', 'tanya')
MODES = ('standard', 'agent', 'focus', 'terms')


def norm(s):
    chars = unicodedata.normalize('NFKD', s.casefold())
    out = []
    for ch in chars:
        if unicodedata.category(ch).startswith('M') or ch in "'’‘״׳\"":
            continue
        out.append(ch if ch.isalnum() else ' ')
    return ' '.join(''.join(out).split())


def has(s, phrases):
    return any(' '+norm(p)+' ' in ' '+s+' ' for p in phrases.split('|'))


# Exact markers and named variants are evidence of wording, never proof of intent.
# A missing marker may reflect an alternate spelling, paraphrase or recognition error.
CHECK = {
    'zeira': {
        'pair': 'והרבי בראשנו',
        'pair_variant': 'והרבי בראשנו|והרבי בראשינו|הרבי בראשנו|הרבי בראשינו|והרבי בראש נו',
        'rebbe': 'הרבי|והרבי|רבי|ורבי|rebbe|rebi|rabbi',
        'lead': 'בראשנו|בראשינו',
        'plans': 'התוכניות|התכניות|התוכנית|התכנית',
        'cancel': 'יתבטלו|יבוטלו',
        'destination': 'לירושלים|ירושלים|jerusalem|yerushalayim',
        'toast': 'לחיים|lchaim|lechaim|לחיים לחיים',
        'thanks': 'תודה|תודה רבה|thank you',
        'twice': 'לחיים לחיים|lchaim lchaim|lechaim lechaim'
    },
    'braun': {
        'number': '119|קי״ט|קיט|י״ט ומאה|one hundred nineteen|one hundred and nineteen|one nineteen|מאה ותשע עשרה|מאה ותשעה עשר|הונדערט און ניינצן|הונדערט ניינצן|הונדערט ניינצען',
        'rebbe': 'רבי|רבין|רבינס|הרבי|רבנס|rebbes|rebbe|rebbens|rabbi',
        'chapter': 'קאפיטל|קפיטל|קאפיטעל|קאפיטיל|קאַפּיטל|פרק|הפרק|kapitel|kapitl|kapital|chapter|psalm',
        'daily': 'מדי יום ביומו|יעדן טאג|כל יום|בכל יום|every day|daily',
        'other_digits': '118|120|110|19|190|90|100|70|1190|117|112|קיז|קיח|קכ',
        'connection': 'מקשר|מתקשר|התקשרות|פארבינדן|connect|connected|connection'
    },
    'paltiel': {
        'rebbe': 'rebbe|rebbes|הרבי|רבי',
        'hei_teves': 'hei teves|hey teves|hey tevis|hei tevis|ה טבת|היי טבת|hei tevet|hey tevet',
        'yom_tov': 'yom tov|yom toyv|yom toiv|yomtev|yom tev|yom tef|yontif|yontov|יום טוב|יוםטוב',
        'fool': 'fool around|play around|mess around|playing around',
        'serious': 'serious man|serious person|a serious|very serious',
        'idiom': 'שפילט זיך נישט ארום|שפילט זיך ניט ארום|שפילט זיך נישט אַרום|שפילט זיך נישט ארומ|shpilt zich nisht arum|shpilt zikh nisht arum|shpilt zich nisht arom|doesnt fool around|does not fool around|doesnt play around|doesnt mess around',
        'negation_yi': 'נישט|ניט|nisht|nischt',
        'monday': 'monday|mondays|מאנטיק|יום שני',
        'thursday': 'thursday|thursdays|דאנערשטיק|יום חמישי',
        'weekdays': 'monday and thursday|mondays and thursdays|מאנטיק און דאנערשטיק|יום שני וחמישי'
    },
    'tanya': {
        'title': 'alter rebbe|altar rebbe|alterebbe|altarebbe|alter rebe|admor hazaken|אדמור הזקן|אלטער רבי',
        'nefesh': 'nefesh habahamis|nefesh habahamit|nefesh habehamis|nefesh habehamit|נפש הבהמית|הנפש הבהמית',
        'revelation': 'hisgalus|hisgalut|hisgalos|התגלות|ההתגלות',
        'exile': 'galus|galut|galos|גלות|exile',
        'dirah': 'דירה|dirah|dira',
        'tachtonim': 'בתחתונים|btachtonim|tachtonim|btachtoinim|tachtoinim',
        'quote': 'דירה בתחתונים',
        'latin': 'dirah btachtonim|dira btachtonim|dirah betachtonim|dira betachtonim|dira btachtoinim|dirah b tachtonim|dira b tachtonim|dira b tachtoinim',
        'dwelling': 'dwelling|dwelling place|dwell',
        'lower': 'lower realms|lower levels|lower worlds|lower world|lowest realms|lower level'
    }
}
CONTROLS = 'Chanukah Gelt|אפשערעניש|תומכי תמימים'


def score(clip, obj):
    segments, ready, marks, languages = {}, {}, {}, Counter()
    revisions, changes, delays = set(), 0, []
    for at, turn, final, lang, raw, start, end, formatted in obj['events']:
        s = norm(raw)
        prev = segments.get(turn, '')
        if prev and not (s+' ').startswith(prev+' '):
            revisions.add(turn)
            changes += 1
        segments[turn] = s
        if final:
            ready[turn] = (s, at, start, end, lang, formatted)
        assembled = ' '.join(w for w in segments.values() if w)
        for tag, phrases in CHECK[clip].items():
            if has(assembled, phrases):
                marks.setdefault(tag, round(at))
            else:
                marks.pop(tag, None)
    done = [x for x in ready.values() if x[0]]
    finished = ' '.join(x[0] for x in done)
    found = {k: marks.get(k) for k, p in CHECK[clip].items() if has(finished, p)}
    for s, at, start, end, lang, formatted in done:
        languages[lang if lang in ('en','he','yi') else 'other'] += 1
    # Keep terminal flushes out of a continuous-speech estimate.
    for s, at, start, end, lang, formatted in done[:-1]:
        if end is not None and at < obj['sent_ms']:
            delays.append(round(at - end))
    windows = []
    if clip in ('paltiel','tanya'):
        lo,hi=(6660,8300) if clip=='paltiel' else (100200,104200)
        by_turn = {e[1]:e for e in obj['events'] if e[2] and e[4].strip()}
        windows = [e[3] if e[3] in ('en','he','yi') else 'other' for e in by_turn.values()
                   if e[5] is not None and e[6] is not None and e[5]<hi and e[6]>lo]
    return dict(stable_ms=found, window=windows, control=has(finished, CONTROLS),
                final_ms=[round(x[1]) for x in done], lang=dict(languages),
                count=len(finished.split()), revisions=len(revisions), changed=changes,
                missing=sum(t not in ready and bool(s) for t,s in segments.items()),
                lag=delays, partial_count=sum(not x[2] for x in obj['events']))


if __name__ == '__main__':
    if sys.argv[1] == '--check':
        assert has(norm('וְהָרַבִּי בְּרֹאשֵׁנוּ'), CHECK['zeira']['pair'])
        assert not has(norm('בראשנו'), CHECK['zeira']['pair'])
        assert not has(norm('שפילט זיך ארום'), CHECK['paltiel']['idiom'])
        assert has(norm('קי"ט'), CHECK['braun']['number'])
        assert not has(norm('hisgalus'), CHECK['tanya']['exile'])
        stub={'sent_ms':1000,'events':[[a,0,a==900,'he',s,0,550,True] for a,s in [(350,'דירה בתחתונים'),(510,'בית'),(900,'דירה בתחתונים')]]}
        assert score('tanya',stub)['stable_ms']=={'quote':900, 'dirah':900, 'tachtonim':900}
        print('Offline marker checks passed')
    else:
        seen=set()
        with open(sys.argv[1],encoding='utf-8') as fp:
            for row in fp:
                name, mode, obj = json.loads(row)
                if name not in CASES or mode not in MODES or (name,mode) in seen:
                    raise ValueError('invalid report')
                seen.add((name,mode))
                print('METRIC', name, mode, json.dumps(score(name, obj),separators=(',',':')))
        if len(seen)!=16:
            raise RuntimeError('Incomplete test')
