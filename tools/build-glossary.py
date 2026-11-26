#!/usr/bin/env python3
"""
Build data/glossary.json: the word and sentence translations behind the
hover tooltips.

For every Chinese sentence in the app (example sentences and dialogue lines)
it splits the sentence into words, and for every word it records pinyin,
an English meaning, the HSK level and (for professional decks) the topic.

Sources, in priority order:
  1. The app's own decks (js/data/vocabulary.js): curated pinyin and meanings.
  2. MANUAL below: names and context-specific fixes.
  3. complete-hsk-vocabulary (MIT): official HSK 2.0 levels, pinyin, meanings.
  4. CC-CEDICT via pycccedict (CC BY-SA 4.0): everything else.

Usage:
  pip install jieba pycccedict
  git clone https://github.com/drkameleon/complete-hsk-vocabulary /tmp/hsk
  python3 tools/build-glossary.py --hsk /tmp/hsk/complete.json

The output is plain JSON, so you can also edit it by hand: add a word under
"words", or fix a sentence's split under "sentences" -> "segments".
"""

import argparse
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import jieba
from pycccedict.cccedict import CcCedict

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "glossary.json"

# Words the dictionaries lack or get wrong in this app's sentences.
MANUAL = {
    "李明": {"pinyin": "Lǐ Míng", "en": "Li Ming (a name)"},
    "王小明": {"pinyin": "Wáng Xiǎomíng", "en": "Wang Xiaoming (a name)"},
    "安娜": {"pinyin": "Ānnà", "en": "Anna (a name)"},
    "行": {"pinyin": "háng", "en": "row; line (also xíng: to walk; OK)"},
    "了": {"pinyin": "le", "en": "(particle: completed action or change)"},
    "的": {"pinyin": "de", "en": "(possessive / descriptive particle)"},
    "得": {"pinyin": "de", "en": "(particle linking a verb to how it's done)"},
    "吗": {"pinyin": "ma", "en": "(question particle)"},
    "吧": {"pinyin": "ba", "en": "(particle: suggestion, \"let's\")"},
    "呢": {"pinyin": "ne", "en": "(particle: \"and you?\", \"what about...?\")"},
    "过": {"pinyin": "guo", "en": "(particle: have done before)"},
    "着": {"pinyin": "zhe", "en": "(particle: ongoing state)"},
    "个": {"pinyin": "gè", "en": "(general measure word)"},
    "块": {"pinyin": "kuài", "en": "yuan (money, colloquial); piece"},
    "还": {"pinyin": "hái", "en": "still; also"},
    "都": {"pinyin": "dōu", "en": "all; both"},
    "长": {"pinyin": "cháng", "en": "long"},
    "少": {"pinyin": "shǎo", "en": "few; little"},
    "一点儿": {"pinyin": "yìdiǎnr", "en": "a little; a bit"},
    "有点儿": {"pinyin": "yǒudiǎnr", "en": "a little; somewhat"},
    "哪儿": {"pinyin": "nǎr", "en": "where?"},
    "便宜": {"pinyin": "piányi", "en": "cheap"},
    "好用": {"pinyin": "hǎoyòng", "en": "easy to use"},
    "好的": {"pinyin": "hǎo de", "en": "OK; all right"},
    "叫": {"pinyin": "jiào", "en": "to be called; to call; to shout"},
    "两": {"pinyin": "liǎng", "en": "two (before a measure word)"},
    "中文": {"pinyin": "Zhōngwén", "en": "Chinese language"},
}

NUMERALS = "零一二两三四五六七八九十百千万"
DIGIT = {"零": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}
UNIT = {"十": 10, "百": 100, "千": 1000, "万": 10000}
NUMERAL_PINYIN = {"零": "líng", "一": "yī", "二": "èr", "两": "liǎng", "三": "sān", "四": "sì", "五": "wǔ",
                  "六": "liù", "七": "qī", "八": "bā", "九": "jiǔ", "十": "shí", "百": "bǎi", "千": "qiān", "万": "wàn"}


def numeral_value(text):
    """一百八十 -> 180, 三十五 -> 35, 一百万 -> 1000000. None if not a plain numeral."""
    if len(text) < 2 or any(ch not in NUMERALS for ch in text):
        return None
    total, section, digit = 0, 0, 0
    for ch in text:
        if ch in DIGIT:
            digit = DIGIT[ch]
        elif ch == "万":
            total += (section + digit) * 10000
            section, digit = 0, 0
        else:
            section += (digit or 1) * UNIT[ch]
            digit = 0
    return total + section + digit

# HSK 2.0 is the scale the app's decks use.
HSK_LEVEL = re.compile(r"^old-(\d)$")
PUNCT = re.compile(r"^[\s　-〿＀-￯!?,.;:()\"'“”‘’]+$")
TONE_MARKS = {
    "a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ",
}


def load_app_data():
    """Read decks and dialogues from the JS modules via Node, so there is one source of truth."""
    script = """
      const v = await import(process.argv[1] + '/js/data/vocabulary.js');
      const d = await import(process.argv[1] + '/js/data/dialogues.js');
      console.log(JSON.stringify({ decks: v.DECKS, words: v.WORDS, dialogues: d.DIALOGUES }));
    """
    out = subprocess.run(
        ["node", "--input-type=module", "-e", script, str(ROOT)],
        check=True, capture_output=True, text=True,
    )
    return json.loads(out.stdout)


def numeric_to_marks(syllable):
    """xi3 -> xǐ ; lu:4 -> lǜ ; huan5 -> huan."""
    m = re.match(r"^([a-zA-Zü:]+)([1-5])$", syllable)
    if not m:
        return syllable
    body, tone = m.group(1).replace("u:", "ü").replace("U:", "Ü"), int(m.group(2))
    if tone == 5:
        return body
    lower = body.lower()
    if not any(ch in "aeiouü" for ch in lower):
        return body  # interjections such as m2, ng4, r5
    # Tone placement rules: a/e take the mark; in "ou" the o does; otherwise the last vowel.
    if "a" in lower:
        idx = lower.index("a")
    elif "e" in lower:
        idx = lower.index("e")
    elif "ou" in lower:
        idx = lower.index("o")
    else:
        idx = max(i for i, ch in enumerate(lower) if ch in "aeiouü")
    vowel = lower[idx]
    marked = TONE_MARKS[vowel][tone - 1]
    if body[idx].isupper():
        marked = marked.upper()
    return body[:idx] + marked + body[idx + 1:]


def join_syllables(syllables):
    """Join word syllables, adding an apostrophe before a vowel-initial syllable (Xī'ān)."""
    out = ""
    for i, syl in enumerate(syllables):
        base = unicodedata.normalize("NFD", syl)[:1].lower()
        if i and base in "aeo":
            out += "'"
        out += syl
    return out


def clean_meanings(defs, limit=3, proper=False):
    """Drop dictionary noise (surnames, variants, classifiers) and keep the first few senses."""
    senses = []
    if proper:
        defs = [d.split(",")[0] for d in defs]
    for d in defs:
        for part in d.split(";"):
            part = part.strip()
            if not part or re.match(r"^(surname|variant of|old variant|CL:|see |used in|abbr\. for)", part, re.I):
                continue
            part = re.sub(r"\[[^\]]*\]", "", part)  # strip [pin1 yin1] references
            part = re.sub(r"\s*\([^)]{25,}\)", "", part).strip()  # drop long usage notes
            if part and part not in senses:
                senses.append(part)
    # "classifier indicating ...: some, a few" -> "some, a few"
    senses = [p.split(":", 1)[1].strip() if ":" in p and len(p) > 40 else p for p in senses]
    # Keep the first sense, then add more while the gloss stays tooltip-sized.
    out = senses[:1]
    for sense in senses[1:limit]:
        if len("; ".join(out + [sense])) > 60:
            break
        out.append(sense)
    text = "; ".join(out)
    return text if len(text) <= 70 else text[:67].rsplit(" ", 1)[0] + "…"


def load_hsk(path):
    """simplified -> {pinyin, en, hsk} from complete-hsk-vocabulary."""
    table = {}
    for entry in json.loads(Path(path).read_text(encoding="utf-8")):
        levels = [int(m.group(1)) for lv in entry.get("level", []) if (m := HSK_LEVEL.match(lv))]
        forms = entry["forms"]
        # Prefer a common (lowercase) form that has a usable meaning, e.g. 万 wàn over the surname Mò.
        usable = [f for f in forms if clean_meanings(f["meanings"])] or forms
        form = next((f for f in usable if not f["transcriptions"]["pinyin"][:1].isupper()), usable[0])
        table[entry["simplified"]] = {
            "pinyin": form["transcriptions"]["pinyin"].replace(" ", ""),
            "en": clean_meanings(form["meanings"], proper=form["transcriptions"]["pinyin"][:1].isupper()),
            "hsk": min(levels) if levels else None,
        }
    return table


def load_cedict():
    """simplified -> best entry. Prefers common (lowercase pinyin) senses over names."""
    table = {}
    for e in CcCedict().get_entries():
        proper = e["pinyin"][:1].isupper()
        en = clean_meanings(e["definitions"], proper=proper)
        if not en:
            continue
        current = table.get(e["simplified"])
        if current is None or (current["proper"] and not proper):
            table[e["simplified"]] = {
                "pinyin": join_syllables([numeric_to_marks(s) for s in e["pinyin"].split()]),
                "en": en,
                "proper": proper,
            }
    return table


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--hsk", required=True, help="path to complete-hsk-vocabulary/complete.json")
    args = parser.parse_args()

    app = load_app_data()
    hsk = load_hsk(args.hsk)
    cedict = load_cedict()
    deck_names = {d["id"]: d["name"] for d in app["decks"]}

    deck_words = {}
    for w in app["words"]:
        deck_words.setdefault(w["hanzi"], w)

    # Keep deck words and manual entries whole when splitting sentences.
    jieba.setLogLevel(60)
    for word in list(deck_words) + list(MANUAL):
        jieba.add_word(word, freq=200000)
    for word in hsk:
        jieba.add_word(word)  # make sure every HSK word can be found as one token

    def known(word):
        return (word in deck_words or word in MANUAL or word in hsk or word in cedict
                or numeral_value(word) is not None)

    def entry_for(word):
        if word in deck_words:
            w = deck_words[word]
            entry = {"pinyin": w["pinyin"], "en": w["english"]}
            if not w["deck"].startswith("hsk"):
                entry["topic"] = deck_names[w["deck"]]
        elif word in MANUAL:
            entry = dict(MANUAL[word])
        elif numeral_value(word) is not None:
            pinyin = join_syllables([NUMERAL_PINYIN[ch] for ch in word])
            return {"pinyin": pinyin, "en": f"{numeral_value(word):,} (number)"}
        elif word in hsk:
            entry = {"pinyin": hsk[word]["pinyin"], "en": hsk[word]["en"]}
        else:
            entry = {"pinyin": cedict[word]["pinyin"], "en": cedict[word]["en"]}
        level = hsk.get(word, {}).get("hsk")
        if not level and word in deck_words and deck_words[word]["deck"].startswith("hsk"):
            level = int(deck_words[word]["deck"][3:])  # e.g. 你好: not an official list entry, taught in the HSK 1 deck
        if level:
            entry["hsk"] = level
        return entry

    def longest_match(token):
        """Split an unknown chunk into the longest known words, e.g. 喝咖啡 -> 喝, 咖啡."""
        parts, i = [], 0
        while i < len(token):
            for j in range(min(len(token), i + 6), i, -1):
                if j - i == 1 or known(token[i:j]):
                    parts.append(token[i:j])
                    i = j
                    break
        return parts

    def segment(text):
        """jieba split; unknown multi-character chunks fall back to single characters."""
        tokens = []
        for token in jieba.cut(text, HMM=False):
            if tokens and all(ch in NUMERALS for ch in token + tokens[-1]):
                tokens[-1] += token  # 一 / 百 / 万 -> 一百万
            else:
                tokens.append(token)
        segments = []
        for token in tokens:
            if PUNCT.match(token) or known(token):
                segments.append(token)
            else:
                segments.extend(longest_match(token))
        return segments

    sentences = {}
    for w in app["words"]:
        sentences[w["example"]["hanzi"]] = w["example"]["english"]
    for d in app["dialogues"]:
        for line in d["lines"]:
            sentences[line["hanzi"]] = line["english"]

    words, sentence_out, missing = {}, {}, set()
    for word in deck_words:
        words[word] = entry_for(word)
    for word, info in hsk.items():
        if info["hsk"] and info["hsk"] <= 3:
            words.setdefault(word, entry_for(word))
    for word in MANUAL:
        words.setdefault(word, entry_for(word))
    for text, english in sentences.items():
        segs = segment(text)
        for s in segs:
            if PUNCT.match(s):
                continue
            if known(s):
                words.setdefault(s, entry_for(s))
            else:
                missing.add(s)
        sentence_out[text] = {"en": english, "segments": segs}

    glossary = {
        "version": 1,
        "about": "Word and sentence translations for Hanzi Path tooltips. Edit freely; see tools/build-glossary.py.",
        "sources": [
            "Hanzi Path decks (js/data/vocabulary.js)",
            "complete-hsk-vocabulary by drkameleon (MIT) for HSK 2.0 levels",
            "CC-CEDICT (CC BY-SA 4.0, https://cc-cedict.org) for other definitions",
        ],
        "words": dict(sorted(words.items())),
        "sentences": sentence_out,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(glossary, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(words)} words, {len(sentence_out)} sentences -> {OUT.relative_to(ROOT)}")
    if missing:
        print("No definition for:", " ".join(sorted(missing)), file=sys.stderr)


if __name__ == "__main__":
    main()
