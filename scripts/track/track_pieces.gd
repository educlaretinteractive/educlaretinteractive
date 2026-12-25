class_name TrackPieces extends RefCounted
## The box of track pieces and the pen that draws them. A piece is one function: it lays its stretch of road
## and says whether it fitted. CATALOG tells the assembler (TrackGen) what sort of thing each piece is.

const STEP := Track.STEP
## fam: never two of a family in a row. hard: 0 calm, 3 nasty. w: how often it is drawn when nobody asked for it.
## len: metres, roughly. size: "n" narrow, "w" wide. lay: what TrackDress puts on it. at: biomes that like it more.
const CATALOG := {
	sweep = {say = "sweeper", fam = "turn", hard = 0, w = 1.1, len = 90, size = "", lay = "road"},
	ess = {say = "S-bend", fam = "turn", hard = 0, w = 0.9, len = 135, size = "", lay = "road"},
	hairpin = {say = "hairpin", fam = "turn", hard = 1, w = 0.8, len = 125, size = "", lay = "road"},
	elbow = {say = "elbow", fam = "turn", hard = 1, w = 0.7, len = 82, size = "", lay = "coins"},
	switchback = {say = "switchback", fam = "turn", hard = 2, w = 0.6, len = 330, size = "", lay = "road", at = {canyon = 1.6, frost = 1.6}},
	chicane = {say = "chicane", fam = "turn", hard = 1, w = 0.8, len = 112, size = "", lay = "coins"},
	wallride = {say = "wall ride", fam = "bank", hard = 1, w = 1.0, len = 135, size = "", lay = "coins"},
	offcamber = {say = "off-camber bend", fam = "bank", hard = 2, w = 0.6, len = 125, size = "", lay = "coins"},
	twist = {say = "twister", fam = "bank", hard = 2, w = 0.7, len = 135, size = "", lay = "coins"},
	bowl = {say = "bowl", fam = "field", hard = 0, w = 1.0, len = 150, size = "w", lay = "field"},
	plaza = {say = "smash field", fam = "field", hard = 0, w = 0.7, len = 105, size = "w", lay = "field"},
	pinch = {say = "squeeze", fam = "squeeze", hard = 1, w = 0.9, len = 120, size = "n", lay = "clear"},
	whip = {say = "ambush alley", fam = "squeeze", hard = 2, w = 1.0, len = 190, size = "n", lay = "clear"},
	pulse = {say = "bottleneck", fam = "squeeze", hard = 1, w = 0.9, len = 150, size = "n", lay = "clear"},
	zigzag = {say = "zigzag alley", fam = "squeeze", hard = 3, w = 0.8, len = 150, size = "n", lay = "clear", at = {canyon = 1.6}},
	slot = {say = "slot canyon", fam = "wall", hard = 1, w = 1.0, len = 150, size = "n", lay = "coins", at = {canyon = 2.2, frost = 1.4}},
	gallery = {say = "arch gallery", fam = "wall", hard = 0, w = 0.9, len = 125, size = "", lay = "coins"},
	shelf = {say = "cliff ledge", fam = "edge", hard = 1, w = 1.0, len = 130, size = "n", lay = "clear", at = {canyon = 1.6, frost = 1.5}},
	causeway = {say = "causeway", fam = "edge", hard = 1, w = 0.9, len = 130, size = "n", lay = "clear"},
	viaduct = {say = "viaduct", fam = "bridge", hard = 0, w = 0.7, len = 120, size = "", lay = "road"},
	catwalk = {say = "rope bridge", fam = "bridge", hard = 2, w = 1.0, len = 105, size = "n", lay = "clear", at = {hollow = 1.6, meadow = 1.4}},
	split = {say = "split deck", fam = "holes", hard = 2, w = 0.9, len = 150, size = "w", lay = "clear"},
	stagger = {say = "broken bridge", fam = "holes", hard = 3, w = 0.9, len = 170, size = "", lay = "clear"},
	sinkholes = {say = "sinkhole deck", fam = "holes", hard = 2, w = 0.9, len = 125, size = "w", lay = "clear"},
	stones = {say = "island hop", fam = "air", hard = 2, w = 0.9, len = 170, size = "", lay = "clear"},
	drop = {say = "drop", fam = "drop", hard = 1, w = 0.7, len = 118, size = "", lay = "coins"},
	plunge = {say = "plunge", fam = "drop", hard = 2, w = 0.9, len = 110, size = "", lay = "coins"},
	dip = {say = "dive and climb", fam = "drop", hard = 2, w = 0.9, len = 165, size = "", lay = "coins"},
	crest = {say = "blind crest", fam = "hop", hard = 1, w = 0.9, len = 145, size = "", lay = "coins"},
	rollers = {say = "roller", fam = "hop", hard = 1, w = 0.9, len = 145, size = "", lay = "coins"},
	stairs = {say = "staircase", fam = "air", hard = 1, w = 0.9, len = 120, size = "", lay = "clear", at = {canyon = 1.8}},
	ramp = {say = "ramp", fam = "air", hard = 0, w = 0.8, len = 92, size = "", lay = "coins"},
	gap = {say = "chasm", fam = "air", hard = 1, w = 0.4, len = 115, size = "", lay = "clear"},
	leap = {say = "cliff leap", fam = "air", hard = 2, w = 0.8, len = 145, size = "", lay = "clear"},
	tunnel = {say = "tunnel", fam = "roof", hard = 0, w = 0.4, len = 125, size = "n", lay = "coins"},
	bore = {say = "drop tunnel", fam = "roof", hard = 2, w = 0.7, len = 115, size = "n", lay = "clear"},
	flight = {say = "long flight", fam = "air", hard = 1, w = 1.6, len = 210, size = "", lay = "clear", at = {meadow = 0.0, hollow = 0.0, canyon = 0.0, frost = 0.0}},
	loop = {say = "vertical loop", fam = "roll", hard = 1, w = 1.0, len = 145, size = "", lay = "clear", at = {meadow = 0.0, hollow = 0.0, frost = 0.0, sky = 0.0}},
	freefall = {say = "freefall", fam = "drop", hard = 2, w = 0.8, len = 170, size = "", lay = "clear", at = {meadow = 0.0, hollow = 0.0, sky = 0.0, canyon = 1.4}},
	washboard = {say = "bouncing road", fam = "hop", hard = 1, w = 1.2, len = 130, size = "", lay = "coins", at = {meadow = 0.0, sky = 0.5, frost = 0.0, hollow = 2.0, canyon = 0.6}},
	halfpipe = {say = "half-pipe", fam = "bank", hard = 1, w = 1.2, len = 190, size = "w", lay = "coins", at = {meadow = 0.5, hollow = 0.6}},
	corkscrew = {say = "corkscrew", fam = "roll", hard = 1, w = 1.2, len = 160, size = "", lay = "clear", at = {meadow = 0.0, hollow = 0.0, frost = 0.0, sky = 0.0}},
	spiral = {say = "spiral", fam = "spiral", hard = 1, w = 0.0, len = 260, size = "", lay = "road"},
	fork = {say = "fork", fam = "fork", hard = 0, w = 0.0, len = 300, size = "", lay = "road"},
	detour = {say = "long way round", fam = "fork", hard = 1, w = 0.0, len = 400, size = "", lay = "road"},
	skyway = {say = "high road", fam = "fork", hard = 1, w = 1.0, len = 400, size = "", lay = "road", at = {meadow = 0.6}},
	trident = {say = "three-way split", fam = "fork", hard = 1, w = 0.0, len = 340, size = "", lay = "road"},
}
## What a player can ask for, and the pieces that honour it.
const ASK := {forks = ["fork", "detour", "trident", "skyway"], gaps = ["gap", "leap", "stones"], tunnels = ["tunnel", "bore"], ramps = ["ramp", "stairs"], drops = ["drop", "plunge", "dip"], pinchs = ["pinch", "whip", "pulse", "zigzag"], spirals = ["spiral"], plazas = ["plaza", "bowl"]}
## The shortcuts, by half width.
const CUTS := {burrow = 2.5, plank = 2.3, chute = 3.1, stones = 2.9, slot = 1.8, shelf = 2.3, dive = 2.1, catwalk = 1.7, skyway = 2.6, mine = 3.6}

var rng := RandomNumberGenerator.new()
var spec: Dictionary
var limit := 2                   ## the hardest piece this course may use
var pos := Vector3.ZERO; var yaw := 0.0; var slope := 0.0; var hw := 6.0
var gauge := 6.0                 ## this piece's ordinary half width
var shut := 0.7; var grow := 1.2; var bend := 0.03   ## how fast width and slope may change per step
var P := PackedVector3Array(); var YW := PackedFloat32Array(); var CV := PackedFloat32Array(); var HW := PackedFloat32Array(); var FL := PackedInt32Array()
var LI := PackedFloat32Array(); var BK := PackedFloat32Array(); var CA := PackedFloat32Array(); var CB := PackedFloat32Array()
var grid := {}
var spans: Array[Dictionary] = []

## "chasm, 2 ramps, 3 rollers" for the menus.
static func words(kinds: Dictionary) -> String:
	var out := []
	for k in kinds: if CATALOG[k].fam != "fork": out.append(CATALOG[k].say if kinds[k] == 1 else "%d %ss" % [kinds[k], CATALOG[k].say])
	return ", ".join(out).replace("dive and climbs", "dives and climbs")

# ---------------------------------------------------------------- the pen
func _place(k: String, tries := 6) -> bool:
	var n := P.size(); var keep := [pos, yaw, slope, hw]; var spn := spans.size()
	for t in tries:
		shut = 0.7; grow = 1.2; bend = 0.03
		if call("_" + k, 1.0 if rng.randf() < 0.5 else -1.0): spans.append({kind = k, a = n * STEP, b = P.size() * STEP}); return true
		pos = keep[0]; yaw = keep[1]; slope = keep[2]; hw = keep[3]; spans.resize(spn)
		for i in range(n, P.size()): grid[_cell(P[i])].erase(i)
		for a in [P, YW, CV, HW, FL, LI, BK, CA, CB]: a.resize(n)
	return false

func _cell(v: Vector3) -> Vector2i: return Vector2i(floori(v.x / 32.0), floori(v.z / 32.0))

## Appends a stretch turning `turn` radians in all, left positive. `bank` tilts it by hand, left turns positive.
## False when it comes too close to an earlier stretch.
func _run(length: float, turn: float, sl: float, w: float, flags := 0, bank := NAN) -> bool:
	if sl < 0.0 and not flags & (Track.GAP | Track.ROLL): sl *= Data.BIOMES[spec.get("biome", "meadow")].pitch
	var n := maxi(3, roundi(length / STEP)); var ease := clampf(14.0 / length, 0.12, 0.5); var k0 := turn / (n * STEP * (1.0 - ease))
	var to := minf(w, 0.55 / maxf(absf(k0), 0.001))                   # a wide bend may not fold over its own inside edge
	for i in n:
		var u := (i + 0.5) / n; var k := k0 * smoothstep(0, 1, minf(u, 1 - u) / ease)
		slope += clampf(sl - slope, -bend, bend); hw += clampf(to - hw, -shut, grow)
		var j := P.size(); var c := _cell(pos)
		for dx in range(-2, 3): for dz in range(-2, 3):
			for o: int in grid.get(c + Vector2i(dx, dz), []):
				if j - o < 34: continue
				var d := Vector2(P[o].x - pos.x, P[o].z - pos.z).length()
				if d > HW[o] + hw + 17.0: continue
				if P[o].y - pos.y < 13.0 or (flags | FL[o]) & (Track.TUNNEL | Track.GAP | Track.LEDGE | Track.WALL_L | Track.WALL_R | Track.ROPE): return false
				FL[o] |= Track.BRIDGE
		P.append(pos); YW.append(yaw); CV.append(k); HW.append(hw); FL.append(flags); LI.append(0.0); BK.append(bank); CA.append(0.0); CB.append(0.0)
		if not grid.has(c): grid[c] = []
		grid[c].append(j)
		yaw += k * STEP; pos += Vector3(-sin(yaw), slope, -cos(yaw)) * STEP
	return true

## A take-off: the last `n` rows rise to `height` and stop dead.
func _lip(height: float, n: int, sl := -0.1) -> bool:
	if not _run(n * STEP, 0, sl, hw): return false
	for i in n: LI[-n + i] = height * pow((i + 1.0) / n, 1.25)
	FL[-1] |= Track.LIP; return true
## Leaves out the deck between `a` and `b` metres across, for `n` rows from `back` rows ago.
func _hole(back: int, n: int, a: float, b: float) -> void:
	for i in range(P.size() - back, P.size() - back + n):
		CA[i] = maxf(a, -HW[i] - 1.0); CB[i] = minf(b, HW[i] + 1.0); FL[i] |= Track.HOLE
		if a <= -HW[i]: FL[i] |= Track.OPEN_L
		if b >= HW[i]: FL[i] |= Track.OPEN_R

func _r(a: float, b: float) -> float: return rng.randf_range(a, b)
func _w(f := 1.0) -> float: return gauge * f * _r(0.92, 1.08)
func _sl() -> float: return -_r(0.10, 0.17) * spec.steep
func _open(f: int) -> int: return f if limit >= 2 else 0          # a calm course keeps its rails

# ---------------------------------------------------------------- bends
func _sweep(d: float) -> bool: var a := _r(0.8, 1.75); return _run(a * _r(42, 66), d * a, _sl(), _w()) and _run(_r(14, 34), 0, _sl(), _w())
func _ess(d: float) -> bool:
	for i in rng.randi_range(3, 4): if not _run(_r(34, 46), d * _r(0.7, 1.0) * (1 if i % 2 == 0 else -1), _sl(), _w(0.9)): return false
	return true
func _hairpin(d: float) -> bool: var a := _r(2.4, 2.95); return _run(24, 0, -0.08, _w(1.15)) and _run(a * _r(26, 32), d * a, -0.09, _w(1.25)) and _run(24, 0, _sl(), _w())
func _elbow(d: float) -> bool: var a := _r(1.3, 1.6); return _run(26, 0, _sl(), _w(0.75)) and _run(a * 28.0, d * a, -0.07, _w(1.3)) and _run(18, 0, _sl(), _w(0.75))
func _switchback(d: float) -> bool:
	for i in rng.randi_range(2, 3): if not (_run(_r(34, 52), 0, -0.13, _w(0.8)) and _run(2.8 * 27.0, d * 2.8 * (1 if i % 2 == 0 else -1), -0.09, _w(1.15))): return false
	return _run(20, 0, _sl(), _w())
func _chicane(d: float) -> bool:
	for i in rng.randi_range(4, 5): if not _run(23, d * (0.38 if i == 0 else 0.62) * (1 if i % 2 == 0 else -1), _sl(), minf(4.6, _w(0.8))): return false
	return _run(16, 0, _sl(), _w())
func _spiral(d: float) -> bool: var w := _r(4.4, 7.0); return _run(20, 0, -0.12, w) and _run(TAU * 34, d * 5.6, -0.125, w, Track.BRIDGE) and _run(24, 0, -0.1, _w())

# ---------------------------------------------------------------- tilted road
func _wallride(d: float) -> bool: var a := _r(1.8, 2.7); return _run(24, 0, _sl(), 5.4) and _run(a * _r(36, 44), d * a, -0.11, _r(4.8, 6.2), 0, d * _r(0.55, 0.7)) and _run(22, 0, _sl(), _w())
func _offcamber(d: float) -> bool:
	for i in 3: var s := d * (1 if i % 2 == 0 else -1); if not _run(_r(38, 48), s * _r(0.6, 0.85), _sl(), _r(5.0, 7.0), 0, -s * 0.17): return false
	return true
func _twist(d: float) -> bool:
	if not _run(16, 0, -0.1, 4.6): return false
	for i in 4: if not _run(_r(22, 28), d * 0.12 * (1 if i % 2 == 0 else -1), -0.14, 4.4, Track.BRIDGE, d * 0.48 * (1 if i % 2 == 0 else -1)): return false
	return _run(20, 0, _sl(), _w())

# ---------------------------------------------------------------- wide open
func _plaza(d: float) -> bool: grow = 1.6; return _run(_r(72, 96), d * _r(0.1, 0.5), -0.09, _r(13.5, 19.0)) and _run(18, 0, _sl(), _w(1.3))
func _bowl(d: float) -> bool: grow = 1.6; var a := _r(1.3, 2.1); return _run(26, 0, -0.1, 11) and _run(a * _r(60, 72), d * a, -0.10, _r(12.5, 16.0), 0, d * _r(0.26, 0.36)) and _run(16, 0, _sl(), _w(1.3))

# ---------------------------------------------------------------- squeezes: always out of something wide
func _pinch(d: float) -> bool:
	grow = 1.6; var w := _r(1.2, 1.9); if not (_run(28, 0, _sl(), _r(9.5, 13)) and _run(34, 0, _sl(), w)): return false
	return _run(_r(14, 32), d * _r(0.1, 0.35), _sl(), w) and _run(24, 0, _sl(), _w(1.3))
## A huge field that slams into an alley, which spits you off a cliff.
func _whip(_d: float) -> bool:
	grow = 2.4; if not _run(44, 0, -0.1, _r(15, 19)): return false
	shut = 1.3; var w := _r(1.2, 1.6); if not (_run(30, 0, -0.12, w) and _run(_r(14, 24), 0, -0.12, w)): return false
	grow = 3.2; return _run(10, 0, -0.1, 9) and _lip(1.4, 5) and _run(54, 0, -0.36, _r(12, 15)) and _run(26, 0, -0.1, _w(1.2))
func _pulse(d: float) -> bool:
	shut = 1.1; grow = 1.5
	for i in rng.randi_range(3, 4): if not (_run(_r(22, 28), d * 0.2 * (1 if i % 2 == 0 else -1), _sl(), _r(8.5, 11)) and _run(_r(20, 24), 0, _sl(), _r(1.4, 2.1))): return false
	return _run(18, 0, _sl(), _w(1.2))
func _zigzag(d: float) -> bool:
	var w := _r(1.9, 2.5); if not _run(30, 0, _sl(), w): return false
	for i in rng.randi_range(4, 5): if not _run(28, d * (0.4 if i == 0 else 0.8) * (1 if i % 2 == 0 else -1), -0.11, w, Track.WALL_L | Track.WALL_R): return false
	return _run(20, 0, _sl(), _w(1.3))

# ---------------------------------------------------------------- walls and edges
func _slot(d: float) -> bool:
	var f := Track.WALL_L | Track.WALL_R; if not _run(18, 0, _sl(), 4.0): return false
	for i in 3: if not _run(_r(34, 46), d * _r(0.45, 0.85) * (1 if i % 2 == 0 else -1), _sl(), _r(2.5, 4.4), f): return false
	return _run(18, 0, _sl(), _w(1.2))
func _gallery(d: float) -> bool: return _run(16, 0, _sl(), 5.0) and _run(_r(80, 110), d * _r(0.4, 1.1), _sl(), _r(3.8, 5.2), Track.WALL_L | Track.WALL_R | Track.ARCH) and _run(16, 0, _sl(), _w())
func _shelf(d: float) -> bool:
	var f := Track.LEDGE | (Track.WALL_L | _open(Track.OPEN_R) if d > 0 else Track.WALL_R | _open(Track.OPEN_L)); if not _run(18, 0, _sl(), 4.0): return false
	return _run(_r(80, 116), d * _r(0.4, 0.95), _sl(), _r(3.0, 4.0), f) and _run(18, 0, _sl(), _w(1.2))
func _causeway(d: float) -> bool:
	var f := Track.LEDGE | _open(Track.OPEN_L | Track.OPEN_R); if not _run(18, 0, _sl(), 4.8): return false
	for i in 3: if not _run(_r(38, 50), d * _r(0.2, 0.4) * (1 if i % 2 == 0 else -1), _sl(), _r(3.4, 5.0), f): return false
	return _run(16, 0, _sl(), _w())
func _viaduct(d: float) -> bool: return _run(14, 0, _sl(), _w()) and _run(_r(80, 116), d * _r(0.5, 1.3), -0.11, _w(), Track.BRIDGE) and _run(14, 0, _sl(), _w())
func _catwalk(_d: float) -> bool:
	var w := _r(1.7, 2.3); var f := Track.BRIDGE | Track.ROPE | _open(Track.OPEN_L | Track.OPEN_R); var l := _r(26, 38)
	return _run(24, 0, -0.1, w) and _run(l, 0, -0.24, w, f) and _run(l, 0, 0.04, w, f) and _run(20, 0, _sl(), _w(1.2))

# ---------------------------------------------------------------- decks with pieces missing
func _split(d: float) -> bool:
	if not (_run(24, 0, -0.1, 8.5) and _run(52, 0, -0.12, 8.5, Track.BRIDGE)): return false
	for i in 20: var u := (i + 0.5) / 20.0; var h := 3.0 * minf(1.0, minf(u, 1 - u) * 5.0); _hole(23 - i, 1, -h, h)
	if not (_run(48, 0, -0.12, 8.0, Track.BRIDGE) and _run(28, 0, -0.12, 8.0, Track.BRIDGE)): return false
	_hole(14, 12, -99.0 if d > 0 else -1.5, 1.5 if d > 0 else 99.0)
	return _run(20, 0, _sl(), _w())
func _stagger(d: float) -> bool:
	if not _run(28, 0, -0.1, 5.6): return false
	for i in 3:
		var s := d * (1 if i % 2 == 0 else -1); if not _run(66, 0, -0.13, 5.6, Track.BRIDGE): return false
		_hole(14, 10, -99.0 if s > 0 else -0.3, 0.3 if s > 0 else 99.0)
	return _run(20, 0, _sl(), _w())
func _sinkholes(d: float) -> bool:
	if not (_run(22, 0, -0.1, 8.0) and _run(96, d * 0.25, -0.12, 8.5, Track.BRIDGE)): return false
	for i in 6:
		var at: float = [0.0, -4.6, 4.8, 0.6, 5.0, -4.8][i] * d; var n := rng.randi_range(4, 5)
		for k in n: var h := 2.7 * sqrt(1.0 - pow((k + 0.5) / n * 2.0 - 1.0, 2.0)); _hole(45 - i * 7 - k, 1, at - h, at + h)
	return _run(18, 0, _sl(), _w())

# ---------------------------------------------------------------- up and down
func _drop(d: float) -> bool: return _run(18, 0, -0.05, _w()) and _run(_r(56, 78), d * _r(0, 0.3), -0.42 * minf(1.1, spec.steep), _w(1.05)) and _run(34, 0, -0.08, _w())
func _plunge(_d: float) -> bool: bend = 0.06; return _run(16, 0, 0.02, _w()) and _run(_r(44, 58), 0, -0.64, _w(0.9)) and _run(42, 0, -0.08, _w(1.2))
func _dip(d: float) -> bool:
	bend = 0.045; if not (_run(12, 0, -0.1, _w()) and _run(_r(38, 50), 0, -0.46, _w()) and _run(_r(34, 40), d * 0.15, 0.24, _w(0.8))): return false
	FL[-1] |= Track.HOP; return _run(54, 0, -0.34, _w(1.2)) and _run(24, 0, -0.09, _w())
func _crest(d: float) -> bool:
	bend = 0.045; if not (_run(26, 0, -0.16, _w()) and _run(24, d * 0.1, 0.17, _w(0.8))): return false
	FL[-1] |= Track.HOP; return _run(62, 0, -0.38, _w(1.3)) and _run(30, 0, -0.09, _w())
func _rollers(d: float) -> bool:
	bend = 0.06; if not _run(18, 0, -0.18, _w()): return false
	for i in rng.randi_range(3, 4):
		if not _run(16, d * 0.1, 0.11, _w(0.9)): return false
		FL[-1] |= Track.HOP; if not _run(26, 0, -0.33, _w()): return false
	return _run(18, 0, -0.1, _w())
func _flight(_d: float) -> bool:                         # Air: off a lip and a long way down to the next rock
	if not (_run(32, 0, -0.12, 6.5) and _lip(2.5, 5, -0.12)): return false
	return _run(_r(90, 130), 0, -0.22, 9.5, Track.GAP) and _run(52, 0, -0.18, 9.5)
func _loop(_d: float) -> bool:                           # over the top and back down; only how it looks, like the corkscrew
	if not _run(40, 0, -0.14, 6.0): return false
	return _run(64, 0, -0.08, 4.5, Track.ROLL | Track.LOOP | Track.BRIDGE) and _run(40, 0, -0.12, 6.0)
func _freefall(_d: float) -> bool:                       # the road stops and picks up again far below, falling as steeply as the kart does
	bend = 0.09; if not (_run(36, 0, -0.14, 6.0) and _lip(0.8, 4, -0.14)): return false
	return _run(_r(30, 38), 0, -0.95, 10.0, Track.GAP) and _run(56, 0, -0.62, 11.0) and _run(46, 0, -0.1, _w(1.2))
func _washboard(d: float) -> bool:                       # short irregular decks, each ending in a kick
	bend = 0.09; if not _run(20, 0, -0.16, _w()): return false
	for i in rng.randi_range(4, 6):
		if not (_run(_r(8, 14), d * _r(-0.12, 0.12), -0.2, _w(_r(0.8, 1.2))) and _lip(_r(0.45, 0.8), 3, -0.16) and _run(6, 0, -0.3, _w())): return false
	return _run(24, 0, -0.1, _w())
func _halfpipe(d: float) -> bool:                        # wall, to wall, to wall
	if not _run(22, 0, _sl(), 7.0): return false
	for i in 3:
		if not _run(_r(42, 54), d * _r(0.5, 0.8) * (1.0 if i % 2 == 0 else -1.0), -0.16, 7.5, 0, d * 0.6 * (1.0 if i % 2 == 0 else -1.0)): return false
	return _run(22, 0, _sl(), _w())
func _corkscrew(_d: float) -> bool:                      # Stunt: the road turns a full roll; only how it looks, the kart drives it straight
	if not _run(36, 0, -0.14, 5.5): return false
	return _run(100, 0, -0.16, 5.5, Track.ROLL | Track.BRIDGE) and _run(36, 0, -0.1, 6.0)
func _stairs(d: float) -> bool:
	if not _run(16, 0, -0.1, _w()): return false
	for i in rng.randi_range(3, 4): if not (_run(8, d * 0.08, -0.18, _w()) and _lip(_r(1.4, 2.0), 9, -0.2)): return false
	return _run(40, 0, -0.17, _w(1.2))

# ---------------------------------------------------------------- take-offs and roofs
func _ramp(_d: float) -> bool: return _run(34, 0, -0.1, _w()) and _lip(_r(1.5, 2.1), 5) and _run(46, 0, -0.2, _w(1.2))
func _gap(_d: float) -> bool:
	var w := _r(4.4, 7.5); return _run(40, 0, -0.11, w) and _lip(2.2, 5) and _run(_r(12, 16) + 2.0 * spec.steep, 0, -0.17, w * 1.15, Track.GAP) and _run(44, 0, -0.17, w * 1.15)
func _leap(_d: float) -> bool:
	bend = 0.08; var w := _r(4.0, 6.0); return _run(42, 0, -0.12, w) and _lip(1.7, 5) and _run(_r(24, 30), 0, -0.5, 9, Track.GAP) and _run(44, 0, -0.34, 11) and _run(26, 0, -0.1, _w(1.2))
func _stones(d: float) -> bool:
	if not _run(40, 0, -0.12, 6.0): return false
	for i in 3:
		if not (_lip(0.7, 3, -0.12) and _run(_r(8, 11), 0, -0.16, hw, Track.GAP) and _run(_r(20, 26), d * 0.1, -0.12, [5.4, 4.2, 6.0][i], Track.BRIDGE)): return false
	return _run(30, 0, _sl(), _w(1.2))
func _tunnel(d: float) -> bool: var w := _r(3.6, 5.6); return _run(20, 0, _sl(), w) and _run(_r(70, 110), d * _r(0.3, 1.1), _sl(), w, Track.TUNNEL) and _run(16, 0, _sl(), _w())
func _bore(d: float) -> bool: var w := _r(2.0, 2.6); return _run(26, 0, _sl(), w) and _run(_r(56, 80), d * _r(0, 0.5), -0.34, w, Track.TUNNEL) and _run(24, 0, -0.09, _w(1.3))

# ---------------------------------------------------------------- choices: the road swings round a hill, the shortcuts do not
## The main road swings out one way and then the other; a high road ramps up and goes straight over the top of it,
## and a second one climbs higher still, weaving across the first.
func _skyway(d: float) -> bool:
	if not _run(24, 0, -0.1, clampf(_w(1.1), 5.5, 9.0)): return false
	var g := -0.12; var from := P.size() - 1; var w := clampf(gauge, 4.5, 10.0); var a := _r(0.75, 0.95); var leg := _r(18, 30)
	for side: float in [d, -d]:
		if not (_run(a * 32, side * a, g, w, Track.FORK) and _run(leg, 0, g, w, Track.FORK) and _run(2 * a * 34, -2 * side * a, g, w, Track.FORK)
			and _run(leg, 0, g, w, Track.FORK) and _run(a * 32, side * a, g, w, Track.FORK)): return false
	var to := P.size() - 1
	if not _run(30, 0, g, clampf(_w(1.1), 5.5, 9.0)): return false
	for r in 2: spans.append({kind = "_cut", a = from, b = to, rank = r, sky = true})
	return true
func _fork(d: float) -> bool: return _around(d, _r(0.92, 1.12), _r(26, 44), [0])
func _detour(d: float) -> bool: return _around(d, _r(1.2, 1.38), _r(42, 64), [0])
func _trident(d: float) -> bool: return _around(d, _r(1.1, 1.24), _r(40, 52), [0, 1])
func _around(d: float, a: float, leg: float, ranks: Array) -> bool:
	if not _run(24, 0, -0.1, clampf(_w(1.1), 5.5, 9.0)): return false
	var g := -0.12; var from := P.size() - 1; var w := clampf(gauge, 4.5, 12.0)
	if not (_run(a * 32, d * a, g, w, Track.FORK) and _run(leg, 0, g, w * _r(0.8, 1.3), Track.FORK) and _run(2 * a * 34, -2 * d * a, g, w * _r(0.8, 1.3), Track.FORK)
		and _run(leg, 0, g, w * _r(0.8, 1.3), Track.FORK) and _run(a * 32, d * a, g, clampf(w, 5.0, 9.0), Track.FORK)): return false
	var to := P.size() - 1
	if not _run(30, 0, g, clampf(_w(1.1), 5.5, 9.0)): return false
	for r in ranks: spans.append({kind = "_cut", a = from, b = to, rank = r})
	return true
