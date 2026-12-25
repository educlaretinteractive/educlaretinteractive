"""Finds `if a: if b: x` followed by elif/else: GDScript ties that branch to the inner `if`.
usage: python tools/lint_else.py [--fix]   exits 1 when something is found"""
import glob, os, re, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
def split_colon(s):                                   # index after the first block colon outside brackets and strings
    d = 0; q = None; i = 0
    while i < len(s):
        c = s[i]
        if q: 
            if c == "\\": i += 1
            elif c == q: q = None
        elif c in "\"'": q = c
        elif c in "([{": d += 1
        elif c in ")]}": d -= 1
        elif c == "#": return -1
        elif c == ":" and d == 0: return i + 1
        i += 1
    return -1
def code(s):                                          # blank out strings so words inside them do not count
    return re.sub(r'"(?:\\.|[^"\\])*"', lambda m: '"' + "_" * (len(m.group(0)) - 2) + '"', s)
bad = 0
for f in glob.glob(root + "/scripts/**/*.gd", recursive=True) + glob.glob(root + "/tools/*.gd"):
    L = open(f, newline="").read().split("\n"); out = []; i = 0
    while i < len(L):
        l = L[i]; ind = re.match(r"\t*", l).group(0); body = l[len(ind):]; k = i + 1
        while k < len(L) and not L[k].strip(): k += 1
        nxt = L[k] if k < len(L) else ""
        if re.match(r"(if|elif|else|for|while)\b", body) and re.match(re.escape(ind) + r"(elif|else)\b", nxt):
            c = split_colon(body); rest = body[c:].strip() if c > 0 else ""
            if rest and re.search(r"(^|[;:]\s*)(if|for|while)\s", code(rest)):
                bad += 1; print(os.path.relpath(f, root), i + 1, body[:110])
                if "--fix" in sys.argv: out += [ind + body[:c], ind + "\t" + rest]; i += 1; continue
        out.append(l); i += 1
    if "--fix" in sys.argv and out != L: open(f, "w", newline="").write("\n".join(out))
sys.exit(1 if bad and "--fix" not in sys.argv else 0)
