#!/usr/bin/env python3
"""Parse the Misr words Egyptian (.apkg) deck into a compact dictionary JSON + clean audio files."""

import html
import json
import os
import re
import sqlite3
import sys
import tempfile
import zipfile
from collections import Counter, defaultdict

APKG_PATH = sys.argv[1] if len(sys.argv) > 1 else (
    "/home/antigravity/.gemini/jetski/brain/832cc42672a4f1828b78e3045653be03/"
    "browser_sandbox/downloads/Misr_words_Egyptian.apkg"
)
OUT_DIR = sys.argv[2] if len(sys.argv) > 2 else "/home/antigravity/kalamak-masry/public"
AUDIO_DIR = os.path.join(OUT_DIR, "audio")
DATA_DIR = os.path.join(OUT_DIR, "data")

DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670\u0640]")
AR_PUNCT_RE = re.compile(r"[^\u0621-\u064A\s]")
SOUND_RE = re.compile(r"\[sound:([^\]]+)\]")
SUP_RE = re.compile(r"<sup[^>]*>(.*?)</sup>", re.IGNORECASE | re.DOTALL)
TAG_RE = re.compile(r"<[^>]+>")
PAREN_RE = re.compile(r"\(([^()]+)\)")

GRAMMAR_CODE_RE = re.compile(r"^(\d+(?:\.\d+)?[a-z]\d*|i\d+)$", re.IGNORECASE)


def normalize_arabic(text: str) -> str:
    """Strip diacritics, normalize alef/ya/ta-marbuta/hamza carriers for forgiving search."""
    s = DIACRITICS_RE.sub("", text)
    s = re.sub(r"[أإآٱ]", "ا", s)
    s = s.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    s = AR_PUNCT_RE.sub(" ", s)
    return re.sub(r"\s+", " ", s).strip()


def strip_diacritics(text: str) -> str:
    return DIACRITICS_RE.sub("", text).strip()


def to_franco(ro: str) -> str:
    """Convert ECAV linguistic romanization into natural Egyptian Franco-Arabic (Arabizi)."""
    if not ro:
        return ""
    s = ro
    # Replace superscript epenthetic schwa marker
    s = s.replace("ə", "e")
    replacements = [
        ("ʔ", "2"),
        ("ɧ", "7"),
        ("š", "sh"),
        ("Š", "Sh"),
        ("ɣ", "gh"),
        ("Ɣ", "Gh"),
        ("ž", "j"),
        ("Ž", "J"),
        ("x", "kh"),
        ("X", "Kh"),
        ("ʈ", "t"),
        ("ȿ", "s"),
        ("ɖ", "d"),
        ("ʐ", "z"),
        ("ł", "l"),
        ("ā", "aa"),
        ("á", "a"),
        ("ī", "ee"),
        ("í", "i"),
        ("ū", "oo"),
        ("ú", "u"),
        ("ē", "e"),
        ("é", "e"),
        ("ō", "o"),
        ("‘", "2"),
        ("’", "2"),
    ]
    for src, dst in replacements:
        s = s.replace(src, dst)
    # Collapse awkward triple letters
    s = re.sub(r"([aeiou])\1{2,}", r"\1\1", s)
    return re.sub(r"\s+", " ", s).strip()


def to_simple(ro: str) -> str:
    """Convert ECAV linguistic romanization into plain English-friendly phonetics."""
    if not ro:
        return ""
    s = ro
    s = s.replace("ə", "e")
    # Handle 3ayn (ع) cleanly: drop before a vowel at start, use ' mid-word before vowel, else 'a'
    s = re.sub(r"(^|[\s\-])3(?=[aāáeēéiīíoōóuūú])", r"\1", s)
    s = re.sub(r"3(?=[aāáeēéiīíoōóuūú])", "'", s)
    s = s.replace("3", "a")
    replacements = [
        ("ʔ", "'"),
        ("ɧ", "h"),
        ("š", "sh"),
        ("Š", "Sh"),
        ("ɣ", "gh"),
        ("Ɣ", "Gh"),
        ("ž", "j"),
        ("Ž", "J"),
        ("x", "kh"),
        ("X", "Kh"),
        ("ʈ", "t"),
        ("ȿ", "s"),
        ("ɖ", "d"),
        ("ʐ", "z"),
        ("ł", "l"),
        ("ā", "aa"),
        ("á", "a"),
        ("ī", "ee"),
        ("í", "i"),
        ("ū", "oo"),
        ("ú", "u"),
        ("ē", "e"),
        ("é", "e"),
        ("ō", "o"),
        ("‘", "'"),
        ("’", "'"),
    ]
    for src, dst in replacements:
        s = s.replace(src, dst)
    # Remove leading/trailing apostrophe and collapse redundant aa/ee
    s = re.sub(r"(^|[\s\-])'", r"\1", s)
    s = re.sub(r"'([\s,.;!?]|$)", r"\1", s)
    s = re.sub(r"([aeiou])\1{2,}", r"\1\1", s)
    return re.sub(r"\s+", " ", s).strip()


def clean_html_text(raw: str) -> str:
    s = html.unescape(raw)
    s = SOUND_RE.sub("", s)
    s = re.sub(r"<br\s*/?>", " ", s, flags=re.IGNORECASE)
    s = re.sub(r"</?div[^>]*>", " ", s, flags=re.IGNORECASE)
    s = s.replace("\xa0", " ")
    return re.sub(r"\s+", " ", s).strip()


def parse_romanized(raw: str):
    """Extract clean romanization + grammar tags + verb pattern codes."""
    s = html.unescape(raw)
    tags = []
    verb_pattern = None

    def repl_sup(m):
        nonlocal verb_pattern
        val = TAG_RE.sub("", m.group(1)).strip()
        if not val:
            return ""
        if val == "ə":
            return "ə"
        inner = val.strip("[]() ").strip()
        if inner:
            if GRAMMAR_CODE_RE.match(inner):
                verb_pattern = inner.lower()
            else:
                tags.append(inner)
        return ""

    s = SUP_RE.sub(repl_sup, s)
    s = SOUND_RE.sub("", s)
    s = TAG_RE.sub("", s)
    s = s.replace("\xa0", " ")
    # Remove stray inline bracket codes not inside sup
    s = re.sub(r"\s+", " ", s).strip()
    return s, verb_pattern, tags


def extract_plural_or_alt(ar: str, ro: str):
    """Split trailing parenthetical plural/variant forms like 'مَوْلود (مَوَليد)' cleanly."""
    ar_main, ar_alt = ar, ""
    ro_main, ro_alt = ro, ""

    m_ar = re.match(r"^([^()]+?)\s*\(([^()]+)\)\s*$", ar)
    if m_ar:
        left = m_ar.group(1).strip()
        right = m_ar.group(2).strip()
        # Only split if inside parens contains Arabic letters (plural/fem/alt form)
        if re.search(r"[\u0621-\u064A]", right):
            ar_main, ar_alt = left, right
            m_ro = re.match(r"^([^()]+?)\s*\(([^()]+)\)\s*$", ro)
            if m_ro:
                ro_main = m_ro.group(1).strip()
                ro_alt = m_ro.group(2).strip()

    # Also handle slash forms like "يوم / أيّام" (usually from 3amiya)
    if not ar_alt and " / " in ar_main and len(ar_main.split(" / ")) == 2:
        left, right = [x.strip() for x in ar_main.split(" / ", 1)]
        if len(left.split()) <= 2 and len(right.split()) <= 2:
            ar_main, ar_alt = left, right
            if " / " in ro_main and len(ro_main.split(" / ")) == 2:
                ro_main, ro_alt = [x.strip() for x in ro_main.split(" / ", 1)]

    return ar_main, ar_alt, ro_main, ro_alt


def is_sentence_entry(ar_main: str, en: str, verb_pattern) -> bool:
    if verb_pattern:
        return False
    plain_ar = strip_diacritics(ar_main)
    if plain_ar.endswith((".", "!", "?", "؟", "…")):
        return True
    if len(plain_ar.split()) >= 4:
        return True
    en_clean = re.sub(r"\s*\(\d+\)\s*$", "", en).strip()
    if en_clean and en_clean[-1] in ".!?" and len(en_clean.split()) >= 4:
        return True
    return False


def main():
    os.makedirs(AUDIO_DIR, exist_ok=True)
    os.makedirs(DATA_DIR, exist_ok=True)

    # Clear old audio files so output stays reproducible
    for f in os.listdir(AUDIO_DIR):
        if f.endswith(".mp3"):
            os.unlink(os.path.join(AUDIO_DIR, f))

    with zipfile.ZipFile(APKG_PATH, "r") as z:
        media_map = json.loads(z.read("media").decode("utf-8"))
        # Reverse map: filename -> zip member key
        fname_to_key = {v: k for k, v in media_map.items()}

        with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as tf:
            tf.write(z.read("collection.anki21"))
            db_path = tf.name

        try:
            conn = sqlite3.connect(db_path)
            models = {
                int(k): v["name"].strip()
                for k, v in json.loads(conn.execute("SELECT models FROM col").fetchone()[0]).items()
            }
            # Preserve Anki card/note creation order within decks
            notes = conn.execute("SELECT id, mid, flds, tags FROM notes ORDER BY id ASC").fetchall()
            conn.close()
        finally:
            os.unlink(db_path)

        # Build sorted topic list
        section_set = set()
        for _, mid, flds, _ in notes:
            parts = flds.split("\x1f")
            sec = clean_html_text(parts[10]) if len(parts) > 10 else ""
            if not sec:
                sec = "00 Everyday Essentials"
            section_set.add(sec)

        sorted_sections = sorted(section_set)
        topic_id_by_name = {}
        topics = []
        for idx, sec in enumerate(sorted_sections):
            m = re.match(r"^(\d+)\s+(.+)$", sec)
            code = m.group(1) if m else f"{idx:02d}"
            title = m.group(2) if m else sec
            topic_id_by_name[sec] = idx
            topics.append({"id": idx, "code": code, "name": title, "count": 0})

        entries = []
        audio_written = 0
        seen_audio_by_orig = {}

        # Sort notes by (section_id, original id) so ECAV ordering is crystal clear
        def note_sort_key(row):
            parts = row[2].split("\x1f")
            sec = clean_html_text(parts[10]) if len(parts) > 10 else ""
            if not sec:
                sec = "00 Everyday Essentials"
            return (topic_id_by_name[sec], row[0])

        notes_sorted = sorted(notes, key=note_sort_key)

        for nid, mid, flds, raw_tags in notes_sorted:
            parts = flds.split("\x1f")
            ar_raw = parts[0] if len(parts) > 0 else ""
            ro_raw = parts[1] if len(parts) > 1 else ""
            en_raw = parts[2] if len(parts) > 2 else ""
            au_raw = parts[3] if len(parts) > 3 else ""
            sec_raw = parts[10] if len(parts) > 10 else ""

            # Find audio filename (in field 3 or embedded in field 2)
            m_snd = SOUND_RE.search(au_raw) or SOUND_RE.search(en_raw) or SOUND_RE.search(ar_raw)
            audio_orig = m_snd.group(1) if m_snd else None

            ar_clean = clean_html_text(TAG_RE.sub("", ar_raw))
            ro_clean, verb_pattern, gtags = parse_romanized(ro_raw)
            en_clean = clean_html_text(TAG_RE.sub("", en_raw))
            sec_clean = clean_html_text(sec_raw) or "00 Everyday Essentials"
            topic_id = topic_id_by_name[sec_clean]

            ar_main, ar_alt, ro_main, ro_alt = extract_plural_or_alt(ar_clean, ro_clean)

            # Separate trailing sense numbers like "alive (1)" so display stays super clean
            sense_num = None
            m_sense = re.match(r"^(.+?)\s*\((\d+)\)\s*$", en_clean)
            en_display = en_clean
            if m_sense and len(m_sense.group(1).strip()) > 0:
                en_display = m_sense.group(1).strip()
                sense_num = int(m_sense.group(2))

            kind = "s" if is_sentence_entry(ar_main, en_display, verb_pattern) else ("v" if verb_pattern else "w")
            if topic_id == 56 and kind == "w" and en_display.lower().startswith("to "):
                kind = "v"

            entry_id = len(entries) + 1
            has_audio = 0
            audio_id = None
            if audio_orig and audio_orig in fname_to_key:
                if audio_orig in seen_audio_by_orig:
                    audio_id = seen_audio_by_orig[audio_orig]
                    has_audio = 1
                else:
                    zip_key = fname_to_key[audio_orig]
                    out_path = os.path.join(AUDIO_DIR, f"{entry_id}.mp3")
                    with open(out_path, "wb") as fp:
                        fp.write(z.read(zip_key))
                    seen_audio_by_orig[audio_orig] = entry_id
                    audio_id = entry_id
                    has_audio = 1
                    audio_written += 1

            topics[topic_id]["count"] += 1

            # Compact keys keep dictionary.json small & fast to parse offline!
            item = {
                "i": entry_id,
                "a": ar_main,            # vocalized Arabic headword
                "p": strip_diacritics(ar_main),  # unvocalized Arabic (for display toggle)
                "e": en_display,         # English gloss
                "t": topic_id,           # topic ID
                "k": kind,               # 'w' word, 'v' verb, 's' sentence/phrase
            }
            if ar_alt:
                item["pl"] = ar_alt      # plural / alt Arabic
            if ro_main:
                item["r"] = ro_main      # ECAV linguistic romanization
                item["f"] = to_franco(ro_main)   # Franco-Arabic
                item["m"] = to_simple(ro_main)   # Simple English-friendly phonetics
            if ro_alt:
                item["plr"] = ro_alt     # plural romanization
            if verb_pattern:
                item["vp"] = verb_pattern
            if gtags:
                item["g"] = gtags
            if sense_num is not None:
                item["sn"] = sense_num
            if has_audio and audio_id != entry_id:
                item["au"] = audio_id    # only store when audio file id differs from entry id
            elif not has_audio:
                item["au"] = 0
            entries.append(item)

    # Link example sentences to word/verb entries!
    # Strategy:
    # 1) Direct adjacency: sentences appearing immediately after a word/verb in the same topic
    #    (skipping intervening sentences until next non-sentence headword, capped at 3)
    # 2) Token match across all sentences in the same topic (fallback up to 2 extra matches)
    sentences_by_topic = defaultdict(list)
    for e in entries:
        if e["k"] == "s":
            norm_s = normalize_arabic(e["a"])
            tokens = set(norm_s.split())
            sentences_by_topic[e["t"]].append((e["i"], norm_s, tokens))

    STOP_WORDS = {"في", "من", "الي", "علي", "عن", "مع", "هو", "هي", "انا", "انت", "ده", "دي", "دا", "لا", "ما", "مش", "يا", "و", "او", "ان", "كل", "بس", "كان"}

    # Pass 1: adjacency linking
    ex_links = defaultdict(list)
    cur_head_id = None
    cur_topic = None
    for e in entries:
        if e["k"] != "s":
            cur_head_id = e["i"]
            cur_topic = e["t"]
        else:
            if cur_head_id is not None and e["t"] == cur_topic:
                # Verify adjacency makes sense (word stem or gloss overlap, or very first verb example)
                head = entries[cur_head_id - 1]
                h_norm = normalize_arabic(head["a"])
                s_norm = normalize_arabic(e["a"])
                h_first = h_norm.split()[0] if h_norm else ""
                stem_ok = (len(h_first) >= 2 and h_first[:3] in s_norm)
                en_words = {w for w in re.findall(r"[a-z]+", head["e"].lower()) if len(w) >= 3 and w not in {"the", "and", "for", "with", "one", "not", "you", "your"}}
                s_en_words = set(re.findall(r"[a-z]+", e["e"].lower()))
                en_ok = bool(en_words & s_en_words)
                if (stem_ok or en_ok) and len(ex_links[cur_head_id]) < 4:
                    ex_links[cur_head_id].append(e["i"])

    # Pass 2: token overlap inside same topic for words that still have < 2 examples
    for e in entries:
        if e["k"] == "s" or len(ex_links[e["i"]]) >= 2:
            continue
        h_norm = normalize_arabic(e["a"])
        words = [w for w in h_norm.split() if len(w) >= 3 and w not in STOP_WORDS]
        if not words or len(words) > 2:
            continue
        target = words[0]
        target_no_al = target[2:] if target.startswith("ال") and len(target) >= 5 else target
        for sid, s_norm, s_tokens in sentences_by_topic[e["t"]]:
            if sid in ex_links[e["i"]]:
                continue
            matched = (
                target in s_tokens
                or f"ال{target_no_al}" in s_tokens
                or target_no_al in s_tokens
            )
            if matched:
                ex_links[e["i"]].append(sid)
                if len(ex_links[e["i"]]) >= 3:
                    break

    linked_count = 0
    for e in entries:
        if ex_links[e["i"]]:
            e["ex"] = ex_links[e["i"]]
            linked_count += 1

    # Also build quick metadata
    payload = {
        "meta": {
            "title": "Kalamak",
            "source": "Misr words Egyptian (AnkiWeb 2079748341) — ECAV & 3amiya",
            "sourceUrl": "https://ankiweb.net/shared/info/2079748341",
            "count": len(entries),
            "audioCount": audio_written,
            "topicsCount": len(topics),
        },
        "topics": topics,
        "entries": entries,
    }

    out_json = os.path.join(DATA_DIR, "dictionary.json")
    with open(out_json, "w", encoding="utf-8") as fp:
        json.dump(payload, fp, ensure_ascii=False, separators=(",", ":"))

    json_size = os.path.getsize(out_json)
    kind_counts = Counter(e["k"] for e in entries)
    plural_count = sum(1 for e in entries if "pl" in e)
    vp_count = sum(1 for e in entries if "vp" in e)

    print(f"Wrote {out_json} ({json_size / 1e6:.2f} MB uncompressed)")
    print(f"Audio files written: {audio_written}")
    print(f"Entries: {len(entries)} | Kinds: {dict(kind_counts)}")
    print(f"With plural/alt: {plural_count} | With verb pattern: {vp_count} | With linked examples: {linked_count}")
    print(f"Topics: {len(topics)}")
    print("\nSample entries:")
    for e in entries[100:108]:
        print(" ", json.dumps(e, ensure_ascii=False))
    print("\nSample with linked examples:")
    shown = 0
    for e in entries:
        if e.get("ex") and e.get("vp"):
            print(" ", json.dumps(e, ensure_ascii=False))
            print("    EX:", [entries[sid - 1]["a"] + " — " + entries[sid - 1]["e"] for sid in e["ex"]])
            shown += 1
            if shown >= 3:
                break


if __name__ == "__main__":
    main()
