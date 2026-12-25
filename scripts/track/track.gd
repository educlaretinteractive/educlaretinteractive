class_name Track extends RefCounted
## A finished course as pure data: one main path plus shortcut paths, and everything lying on them.
## `s` is horizontal distance along a path, `lat` is metres to the right of its centre.

const STEP := 2.0
## HOP throws a fast kart into the air. HOLE: part of the deck is missing, from ca to cb. LEDGE: solid ground, but the
## open side is a cliff. WALL: rock stands tall on that side. ARCH and ROPE only change how the road is dressed.
enum { GAP = 1, TUNNEL = 2, BRIDGE = 4, OPEN_L = 8, OPEN_R = 16, LIP = 32, FORK = 64, HOP = 128, HOLE = 256, LEDGE = 512, WALL_L = 1024, WALL_R = 2048, ARCH = 4096, ROPE = 8192, ROLL = 16384, LOOP = 32768 }
const ROLL_R := 7.0
const LOOP_R := 12.0       ## a vertical loop stands twice this high
const LOOP_SIDE := 7.0     ## how far it swings aside where it crosses itself               ## metres from the road to the axis a corkscrew turns about

class Path extends RefCounted:
	var id := 0
	var p := PackedVector3Array()     ## centre of the surface
	var r := PackedVector3Array()     ## one metre to the right measured flat, rising with the bank
	var yaw := PackedFloat32Array()
	var slope := PackedFloat32Array() ## dy per horizontal metre
	var curv := PackedFloat32Array()  ## radians per metre, left is positive
	var hw := PackedFloat32Array()    ## half width
	var flags := PackedInt32Array()
	var ca := PackedFloat32Array()    ## missing deck, metres across, where flags has HOLE
	var cb := PackedFloat32Array()
	var length := 0.0
	var from_s := 0.0                 ## where a shortcut leaves and rejoins the main path
	var to_s := 0.0
	var kind := ""
	var rank := 0                     ## 1 for the second way through a three-way split
	# last sampled frame, filled by at(); reused so six karts do not allocate every tick
	var P: Vector3; var R: Vector3; var Y: float; var K: float; var W: float; var G: float; var F: int

	func at(s: float) -> void:
		var n := p.size()
		var x := clampf(s / STEP, 0.0, n - 1.001); var i := int(x); var f := x - i
		P = p[i].lerp(p[i + 1], f); R = r[i].lerp(r[i + 1], f); Y = lerp_angle(yaw[i], yaw[i + 1], f)
		K = lerpf(curv[i], curv[i + 1], f); W = lerpf(hw[i], hw[i + 1], f); G = lerpf(slope[i], slope[i + 1], f); F = flags[i]

	## How the road at s is bent out of its flat line (a corkscrew or a vertical loop). Looks only: the simulation stays flat.
	func warp(s: float) -> Transform3D:
		var x := clampf(s / STEP, 0.0, p.size() - 1.001); var i := int(x); if not flags[i] & ROLL: return Transform3D.IDENTITY
		var a := i; while a > 0 and flags[a - 1] & ROLL: a -= 1
		var b := i; while b < p.size() - 1 and flags[b + 1] & ROLL: b += 1
		if flags[i] & LOOP:
			var f := clampf((x - a) / maxf(b - a, 1.0), 0.0, 1.0); var th := TAU * f; var fwd := Vector3(-sin(yaw[i]), slope[i], -cos(yaw[i])).normalized(); var side := r[i].normalized(); var up := side.cross(fwd).normalized()
			var base := p[i].lerp(p[i + 1], x - i); var out := fwd * LOOP_R * sin(th) + up * LOOP_R * (1.0 - cos(th)) + side * LOOP_SIDE * sin(th) * pow(sin(PI * f), 2.0)
			var tip := Basis(side, atan2(TAU * LOOP_R * sin(th), (b - a) * STEP + TAU * LOOP_R * cos(th)))
			return Transform3D(tip, base + out - tip * base)
		var axis := p[i].lerp(p[i + 1], x - i) + Vector3.UP * ROLL_R; var turn := TAU * smoothstep(0.0, 1.0, clampf((x - a) / maxf(b - a, 1.0), 0.0, 1.0))
		var roll := Basis(Vector3(-sin(yaw[i]), slope[i], -cos(yaw[i])).normalized(), turn)
		return Transform3D(roll, axis - roll * axis)
	func point(s: float, lat := 0.0, up := 0.0) -> Vector3:
		at(s); return P + R * lat + normal() * up
	func normal() -> Vector3:
		return R.cross(Vector3(-sin(Y), G, -cos(Y))).normalized()
	func basis_at(s: float) -> Basis:
		at(s); var u := normal(); return Basis(R.normalized(), u, R.cross(u).normalized())
	## The missing strip of deck at s, as (from, to) metres across; (0, 0) when the deck is whole.
	func hole(s: float) -> Vector2:
		var x := clampf(s / STEP, 0.0, p.size() - 1.001); var i := int(x); if not flags[i] & HOLE: return Vector2.ZERO
		var j := i + 1 if flags[i + 1] & HOLE else i; return Vector2(lerpf(ca[i], ca[j], x - i), lerpf(cb[i], cb[j], x - i))
	## The drivable strip at s on the side of the hole that `lat` is nearer to, as (from, to).
	func strip(s: float, lat: float) -> Vector2:
		at(s); var c := hole(s); var w := W; if c.y <= c.x: return Vector2(-w, w)
		var i := int(s / STEP) + 1; while i < flags.size() and flags[i] & HOLE: c = Vector2(minf(c.x, ca[i]), maxf(c.y, cb[i])); i += 1   # the hole at its widest, not its tip
		return Vector2(c.y, w) if c.x + w < 2.0 or (w - c.y >= 2.0 and lat > (c.x + c.y) * 0.5) else Vector2(-w, c.x)
	## Nearest s to a world point by scanning, for changing lanes. Returns (s, lat).
	func locate(q: Vector3) -> Vector2:
		var best := 0; var bd := INF
		for i in p.size():
			var d := Vector2(q.x - p[i].x, q.z - p[i].z).length_squared()
			if d < bd: bd = d; best = i
		var s := best * STEP
		for _i in 2: at(s); s = clampf(s + (q.x - P.x) * -sin(Y) + (q.z - P.z) * -cos(Y), 0.0, length)
		at(s); return Vector2(s, (q.x - P.x) * cos(Y) - (q.z - P.z) * sin(Y))

class Item extends RefCounted:
	var kind := ""; var path := 0; var s := 0.0; var lat := 0.0; var h := 0.0; var r := 0.8
	var stack := -1; var alive := true; var phase := 0.0; var index := -1; var back := 0.0

var spec := {}
var seed := 0
var mood := ""
var paths: Array[Path] = []          ## 0 is the main path
var items: Array[Item] = []
var features: Array[Dictionary] = [] ## {kind, fam, a, b} spans on the main path
var finish_s := 0.0
var start_s := 34.0
var report := {}
var buckets := []                    ## [path][int(s / 10)] -> items

func main() -> Path: return paths[0]
## Name of the piece the main road is on at s, "" between pieces.
func piece(s: float) -> String:
	for f in features: if s >= f.a and s < f.b: return f.kind
	return ""
func progress(path: int, s: float) -> float:
	if path == 0: return s
	var b := paths[path]; return lerpf(b.from_s, b.to_s, clampf(s / b.length, 0, 1))
func index_items() -> void:
	buckets.clear()
	for p in paths:
		var row := []; row.resize(int(p.length / 10.0) + 2)
		for i in row.size(): row[i] = []
		buckets.append(row)
	for it in items: buckets[it.path][int(it.s / 10.0)].append(it)
