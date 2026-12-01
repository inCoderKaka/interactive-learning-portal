import csv, json, os, sys, re
B = sys.argv[1]; portal = json.load(open(sys.argv[2])); out = sys.argv[3]
CO = {  # portal company id -> dataset folder
 "google":"google","amazon":"amazon","meta":"meta","microsoft":"microsoft","apple":"apple","netflix":"netflix","uber":"uber",
 "adobe":"adobe","intuit":"intuit","goldman":"goldman-sachs","morgan-stanley":"morgan-stanley","deshaw":"de-shaw",
 "nvidia":"nvidia","linkedin":"linkedin","salesforce":"salesforce","oracle":"oracle","atlassian":"atlassian","walmart":"walmart-labs",
 "qualcomm":"qualcomm","broadcom":"broadcom","crowdstrike":"crowdstrike","cisco":"cisco",
 "stripe":"stripe","databricks":"databricks","airbnb":"airbnb","coinbase":"coinbase","snowflake":"snowflake","rubrik":"rubrik",
 "rippling":"rippling","glean":"glean","openai":"openai","anthropic":"anthropic",
 "flipkart":"flipkart","phonepe":"phonepe","razorpay":"razorpay","swiggy":"swiggy","zomato":"zomato","meesho":"meesho","cred":"cred",
 "groww":"groww","zepto":"zepto","dream11":"dream11","juspay":"juspay",
 "tower":"tower-research","imc":"imc","jump":"jump-trading","millennium":"millennium","squarepoint":"squarepoint-capital","worldquant":"worldquant","vmware":"vmware","deepmind":"deepmind","postman":"postman","doordash":"doordash","graviton":"graviton","citadel":"citadel","optiver":"optiver","jane-street":"jane-street","two-sigma":"two-sigma",
}
FILES = ["thirty-days","three-months","six-months","more-than-six-months","all"]
D = {"Easy":"E","Medium":"M","Hard":"H"}
res = {"snapshot":"2026-07-12","co":{},"t":{}}
for cid, folder in CO.items():
    seen = {}
    allfreq = {}
    for bi, f in enumerate(FILES):
        p = os.path.join(B, folder, f + ".csv")
        if not os.path.exists(p): continue
        for row in csv.DictReader(open(p)):
            try: lc = int(row["ID"])
            except: continue
            fr = float(row["Frequency %"].rstrip("%") or 0)
            if f == "all": allfreq[lc] = fr
            if bi < 4 and lc not in seen: seen[lc] = (min(bi,3), fr)
            if lc not in res["t"] and str(lc) not in portal:
                slug = row["URL"].rstrip("/").split("/")[-1]
                res["t"][lc] = [slug, row["Title"], D.get(row["Difficulty"],"M")]
    for lc, fr in allfreq.items():
        if lc not in seen: seen[lc] = (3, fr)
    rows = []
    for lc,(b,fr) in seen.items():
        rows.append([lc, b, round(allfreq.get(lc, fr))])
    recent = [r for r in rows if r[1] < 3]
    older = sorted([r for r in rows if r[1] == 3], key=lambda r: -r[2])[:max(60, 150 - len(recent)) if len(recent) < 150 else 60]
    keep = sorted(recent + older, key=lambda r: (r[1], -r[2]))
    res["co"][cid] = keep
# drop titles not referenced
used = {r[0] for v in res["co"].values() for r in v}
res["t"] = {k:v for k,v in res["t"].items() if k in used}
json.dump(res, open(out,"w"), separators=(",",":"))
tot = sum(len(v) for v in res["co"].values())
inport = sum(1 for v in res["co"].values() for r in v if str(r[0]) in portal)
print("entries", tot, "in portal", inport, "missing titles", len(res["t"]), "bytes", os.path.getsize(out))
for c,v in res["co"].items(): print(c, len(v), sum(1 for r in v if r[1]<3), end=" | ")
