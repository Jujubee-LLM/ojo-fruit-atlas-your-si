#!/usr/bin/env python3
"""
从全量知乎知识库（330 条）生成每种水果的「口味印象」。

用法：
  python3 tools/build-zhihu-notes.py

输入：src/data/zhihu-knowledge-base.json（312 条回答 + 18 篇文章）
输出：src/data/zhihu-fruit-notes.json、src/data/zhihu-knowledge-meta.json

说明：口味印象是聚合/改写的概括，不复制原文；中间页不标注来源，
首页与结果页展示可点击的原文引用。
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KB = os.path.join(ROOT, "src/data/zhihu-knowledge-base.json")
FRUITS = os.path.join(ROOT, "src/stores/fruitsData.ts")
OUT_NOTES = os.path.join(ROOT, "src/data/zhihu-fruit-notes.json")
OUT_META = os.path.join(ROOT, "src/data/zhihu-knowledge-meta.json")
OUT_AUDIT = os.path.join(ROOT, "src/data/zhihu-fruit-notes.audit.json")

TRAITS = [
    "开朗", "活泼", "随和", "热情", "温柔", "细腻", "敏感", "理性", "务实", "简单",
    "直接", "独立", "慢热", "浪漫", "专一", "坚定", "乐观", "善良", "真诚", "大方",
    "内敛", "倔强", "好奇", "有主见", "幽默", "安静", "重感情", "追求完美", "童心",
    "爽快", "洒脱", "认真", "踏实", "自由", "反差萌", "恋旧", "知足", "外冷内热",
]

FLAVOR = {
    "Sweet": "清甜", "Very Sweet": "蜜甜", "Sour": "微酸", "Tart": "酸甜", "Tangy": "酸爽",
    "Citrus": "柑橘香", "Berry": "莓果香", "Tropical": "热带果香", "Aromatic": "香气足",
    "Floral": "花香", "Earthy": "泥土感", "Musky": "麝香", "Creamy": "奶香", "Rich": "浓郁",
    "Intense": "浓烈", "Mellow": "柔和", "Mild": "清淡", "Crisp": "清爽", "Watery": "水润",
    "Wine-like": "酒香", "Nutty": "坚果香", "Savory": "咸鲜", "Bitter": "微苦",
    "Astringent": "涩感", "Zesty": "辛香", "Sharp": "锐利", "Complex": "层次丰富",
}
TEXTURE = {
    "Crisp": "爽脆", "Crunchy": "脆爽", "Juicy": "多汁", "Soft": "柔软", "Tender": "细嫩",
    "Smooth": "顺滑", "Creamy": "绵密", "Buttery": "奶油般", "Custardy": "蛋奶般",
    "Dense": "紧实", "Firm": "硬实", "Fibrous": "纤维感", "Chewy": "有嚼劲",
    "Jammy": "果酱感", "Jelly": "果冻感", "Gelatinous": "胶质感", "Velvety": "丝绒感",
    "Pulpy": "果肉感", "Refreshing": "清爽", "Grainy": "颗粒感", "Gritty": "沙沙感",
    "Seedy": "带籽感", "Watery": "水润", "Mushy": "软糯", "Sticky": "黏糯",
    "Popping": "爆汁", "Fuzzy": "带绒毛", "Hard": "硬", "Hollow": "空心", "Oily": "油润",
}


def parse_fruit_tags(source):
    tags = {}
    for block in re.split(r"\n  \{\n", source):
        match = re.search(r"id:\s*'([^']+)'", block)
        if not match:
            continue
        fruit_id = match.group(1)

        def arr(label):
            m = re.search(label + r":\s*\[([^\]]*)\]", block)
            return re.findall(r"'([^']+)'", m.group(1)) if m else []

        tags[fruit_id] = (arr("flavorTags"), arr("textureTags"))
    return tags


def main():
    with open(KB, encoding="utf-8") as f:
        kb = json.load(f)
    with open(FRUITS, encoding="utf-8") as f:
        tags = parse_fruit_tags(f.read())

    by_fruit = {}
    for item in kb["items"]:
        for fruit_id in item.get("fruits", []):
            by_fruit.setdefault(fruit_id, []).append(item)

    notes = {}
    audit = []
    for fruit_id, items in by_fruit.items():
        texts = [item.get("text", "") for item in items]
        joined = " ".join(texts)
        counts = {t: joined.count(t) for t in TRAITS}
        top = [t for t, c in sorted(counts.items(), key=lambda x: -x[1]) if c > 0][:2]
        flavor, texture = tags.get(fruit_id, ([], []))
        flavor_zh = [FLAVOR.get(x, x) for x in flavor[:2]]
        texture_zh = [TEXTURE.get(x, x) for x in texture[:2]]

        if top:
            note = "常被形容为" + "、".join(top)
            tail = []
            if flavor_zh:
                tail.append("偏爱" + "、".join(flavor_zh))
            if texture_zh:
                tail.append("偏爱" + "、".join(texture_zh) + "的口感")
            if tail:
                note += "；" + "；".join(tail)
            notes[fruit_id] = note + "。"
        elif flavor_zh or texture_zh:
            parts = []
            if flavor_zh:
                parts.append("偏爱" + "、".join(flavor_zh))
            if texture_zh:
                parts.append("偏爱" + "、".join(texture_zh) + "的口感")
            notes[fruit_id] = "在社区讨论里常被提起，" + "；".join(parts) + "。"

        if fruit_id in notes:
            audit.append(
                {
                    "id": fruit_id,
                    "knowledgeCount": len(items),
                    "traits": [{"trait": t, "count": counts[t]} for t in top],
                    "note": notes[fruit_id],
                    "sampleUrls": [item.get("url") for item in items[:2] if item.get("url")],
                }
            )

    with open(OUT_NOTES, "w", encoding="utf-8") as f:
        json.dump(notes, f, ensure_ascii=False, indent=1)

    with open(OUT_AUDIT, "w", encoding="utf-8") as f:
        json.dump(
            {
                "knowledgeTotal": kb.get("total", len(kb["items"])),
                "fruits": sorted(audit, key=lambda x: -x["knowledgeCount"]),
            },
            f,
            ensure_ascii=False,
            indent=1,
        )

    meta = {
        "source": kb.get("source", "知乎"),
        "knowledgeTotal": kb.get("total", len(kb["items"])),
        "answers": sum(1 for i in kb["items"] if i.get("kind") == "answer"),
        "articles": sum(1 for i in kb["items"] if i.get("kind") == "article"),
        "fruitsWithNotes": len(notes),
        "generatedBy": "tools/build-zhihu-notes.py",
    }
    with open(OUT_META, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)

    print(json.dumps(meta, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
