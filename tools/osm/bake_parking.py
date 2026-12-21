"""Extract explicit roadside rules; no inference from tariff zones."""
import glob
import json
import math
import xml.etree.ElementTree as ET
from pathlib import Path

root = Path(__file__).resolve().parents[2]
ways, nodes, areas = {}, {}, {}
for file in sorted(glob.glob(str(root / "tools/osm/tiles/*.osm"))):
    tree = ET.parse(file)
    for el in tree.getroot():
        if el.tag == "node":
            nodes[el.get("id")] = (float(el.get("lon")), float(el.get("lat")))
        elif el.tag == "way":
            tags = {t.get("k"): t.get("v") for t in el.findall("tag")}
            if "highway" in tags and any(k.startswith("parking:") for k in tags):
                ways[el.get("id")] = ([n.get("ref") for n in el.findall("nd")], tags)
            if (tags.get("amenity") == "parking" and tags.get("parking") == "street_side"
                    and tags.get("access") == "yes" and tags.get("fee") in ("yes", "no")
                    and not any("conditional" in k for k in tags)
                    and not any(k in tags for k in ("permit", "disabled", "reservation", "motorcar", "parking_space"))):
                areas[el.get("id")] = ([n.get("ref") for n in el.findall("nd")], tags)

kx = 111320 * math.cos(math.radians(46.068)) * 3
rows = []
for wid, (refs, tags) in sorted(ways.items()):
    if any(n not in nodes for n in refs):
        continue  # Never join across missing geometry.
    sides = {}
    for side in ("left", "right"):
        def value(suffix, default=""):
            return tags.get("parking:" + side + suffix,
                            tags.get("parking:both" + suffix, default))
        kind = value("")
        orientation = value(":orientation")
        restriction = value(":restriction")
        access = value(":access", tags.get("access", ""))
        condition = value(":condition", tags.get("parking:condition:" + side,
                          tags.get("parking:condition:both", "")))
        # Reserved/conditional geometry must not become generic public spaces.
        conditional = any("conditional" in k for k in tags if k.startswith("parking:"))
        if kind == "no" or restriction in ("no_parking", "no_stopping") or access in ("private", "no", "customers", "permit") or condition in ("private", "residents", "customers", "no_parking", "no_stopping") or conditional:
            sides[side] = {"allow": False}
        elif kind in ("lane", "street_side", "on_street") and orientation == "parallel" and access in ("", "yes", "public") and condition in ("", "free", "ticket") and restriction == "":
            sides[side] = {"allow": True, "fee": value(":fee")}
        elif kind:
            sides[side] = {"allow": False}  # Separate or unknown layouts excluded.
    if sides:
        rows.append({"id": wid, "name": tags.get("name", ""), "sides": sides,
                     "pts": [[round((nodes[n][0]-13.196)*kx, 1),
                              round((46.084-nodes[n][1])*110540*3, 1)] for n in refs]})
curbs = []
for wid, (refs, tags) in sorted(areas.items()):
    if len(refs)<4 or refs[0]!=refs[-1] or any(n not in nodes for n in refs):
        continue
    pts = [[round((nodes[n][0]-13.196)*kx,1),round((46.084-nodes[n][1])*110540*3,1)] for n in refs]
    curbs.append({"id":wid,"fee":tags["fee"],"pts":pts})
out = {"source": "© OpenStreetMap contributors, ODbL; local tiles", "roads": rows, "curbs":curbs}
(root / "js/parking-data.js").write_text("window.GTT_PARKING_DATA=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("Roadside rules:", len(rows))
print("Mapped street-side areas:",len(curbs))
