"""Agrupa las reapariciones de todas las pruebas por pista, zona y causa."""
import collections, os, re, subprocess, sys

out = ""
for script in ("tests/run_all.sh", "tests/check_routes.sh"):
    args = ["center", "left", "right", "wander"] if script.endswith("run_all.sh") else []
    text = open(script, encoding="utf-8").read().replace('grep -E "^RESULT|SCRIPT ERROR"', 'grep -E "^(RESULT|  resp)|SCRIPT ERROR"')
    tmp = script.replace(".sh", "_full.tmp.sh")
    open(tmp, "w", encoding="utf-8", newline="\n").write(text)
    out += subprocess.run([os.environ.get("GIT_BASH", r"C:\Program Files\Git\bin\bash.exe"), tmp] + args, capture_output=True, text=True).stdout
    os.remove(tmp)

spots = collections.defaultdict(list)
track = ""
for line in out.splitlines():
    if line.startswith("RESULT"):
        track = line.split()[1]
    m = re.match(r"\s+resp@(-?\d+)\[(.*?)\]\((\S+) arc=(\d+) lat=(\S+) gr=(\w)\w* gl=(\w)\w* v=(-?\d+)", line)
    if m:
        ga, why, curve, arc, lat, gr, gl, v = m.groups()
        spots[(track, int(ga) // 80 * 80)].append((why, curve, int(ga), float(lat), gr + gl, int(v)))
total = sum(len(v) for v in spots.values())
print("reapariciones:", total)
for key, ev in sorted(spots.items(), key=lambda kv: -len(kv[1]))[:int(sys.argv[1]) if len(sys.argv) > 1 else 25]:
    why = collections.Counter(e[0] or "?" for e in ev)
    sample = " | ".join("%s ga=%d lat=%.0f %s v=%d %s" % (e[1], e[2], e[3], e[4], e[5], e[0]) for e in ev[:3])
    print(key[0], "n=%d" % len(ev), dict(why), "::", sample)
