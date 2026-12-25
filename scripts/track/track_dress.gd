class_name TrackDress extends RefCounted
## Decides what lies on the road: pickups, breakables, boost pads and each biome's own hazard.

const BREAK := {meadow = ["hay", "crate", "melon"], canyon = ["barrel", "crate", "barrel"], hollow = ["crystal", "crate", "crystal"], frost = ["snowman", "crate", "barrel"]}
const HAZARD := {sky = "gust", meadow = "honey", canyon = "roller", hollow = "mush", frost = "ice"}
const RADIUS := {button = 1.1, spark = 1.3, clock = 1.4, pad = 1.9, honey = 2.2, gust = 2.4, ice = 2.8, mush = 1.3, roller = 1.0, hay = 0.85, crate = 0.8, melon = 0.75, barrel = 0.75, crystal = 0.85, snowman = 0.8}

static func _add(t: Track, kind: String, path: int, s: float, lat: float, h := 0.0, stack := -1) -> Track.Item:
	var i := Track.Item.new(); i.kind = kind; i.path = path; i.s = s; i.lat = lat; i.h = h; i.r = RADIUS[kind]; i.stack = stack; t.items.append(i); return i

static func place_items(t: Track, rng: RandomNumberGenerator) -> void:
	var m := t.main(); var biome: String = t.spec.biome; var s := 96.0; var last := ""; var n := 0; var smash: bool = t.spec.get("kind", "") == "smash"; var end := t.finish_s - 40.0
	for i in range(17, m.p.size()):                         # a run-up boost before every chasm and big crest, so it can always be cleared
		var jump := m.flags[i] & Track.GAP and not m.flags[i - 1] & Track.GAP; if not jump and not m.flags[i] & Track.HOP: continue
		var again := false; for q in range(2, 17): again = again or m.flags[i - q] & (Track.GAP | Track.HOP) != 0
		if again and not jump: continue
		var at := i * Track.STEP - (12.0 if again else 30.0); m.at(at); for l in ([-1.0, 0.0, 1.0] if jump else [0.0]): _add(t, "pad", 0, at, l * minf(3.6, m.W - 1.4))
	while s < end:
		var f := {}; for q in t.features: if s + 4.0 >= q.a and s + 4.0 < q.b: f = q; break
		var lay: String = TrackPieces.CATALOG[f.kind].lay if f else "road"
		if lay == "clear" and not smash:                      # nothing in the way, only a line of buttons that shows the way through
			var lane := 0.0
			while s < minf(f.b, end):
				m.at(s); if not m.F & Track.GAP: var q := m.strip(s, lane); lane = (q.x + q.y) * 0.5; _add(t, "button", 0, s, lane)
				s += 8.0
			last = ""; continue
		if lay == "field":                                    # rows of things to smash, right across
			s = maxf(s, f.a + 26.0); var row := 0
			while s < minf(f.b - 14.0, end):
				m.at(s); var room := m.W - 2.0; var l := -room + rng.randf() * 2.5
				if row % 3 == 2:
					for k in 5: _add(t, "button", 0, s + k * 2.0, room * sin(k * 0.9 + row))
				else:
					while l <= room:
						if rng.randf() < 0.62: _pile(t, BREAK[Data.BIOMES[biome].get("look", biome)][rng.randi() % 3], 0, s + rng.randf_range(-3, 3), l, 1 + rng.randi() % 3)
						l += rng.randf_range(3.2, 5.0)
				row += 1; s += 11.0
			_add(t, "spark", 0, s, 0.0); s = f.b + 6.0; last = ""; continue
		m.at(s); var w := m.W; var busy := 0
		for q in range(-12, 62, 6): m.at(s + q); busy |= m.F
		m.at(s)
		if busy & (Track.GAP | Track.LIP):
			for k in 5: m.at(s + k * 5); if not m.F & Track.GAP: _add(t, "button", 0, s + k * 5, 0.0, 0.0)
			s += 40.0; continue
		var room := w - 1.6; var roll := rng.randf(); var pick := "coins"
		if w < 3.2: pick = "line"
		elif lay == "coins": pick = "pad" if roll < 0.2 and last != "pad" else "spark" if roll < 0.32 and last != "spark" else "hazard" if roll < 0.46 and last != "hazard" and w > 4.4 else "coins"
		elif roll < 0.24 and last != "wall": pick = "wall"
		elif roll < 0.42 and last != "hazard": pick = "hazard"
		elif roll < 0.55 and last != "pad": pick = "pad"
		elif roll < 0.66 and last != "spark": pick = "spark"
		if smash and (pick != "hazard" or rng.randf() < 0.6): pick = "trail" if pick == "line" or lay == "clear" or rng.randf() < 0.4 else "wall"      # smash courses are wall to wall targets
		last = pick; n += 1
		var br: String = BREAK[Data.BIOMES[biome].get("look", biome)][rng.randi() % 3]
		match pick:
			"line": for k in 5: _add(t, "button", 0, s + k * 4, 0)
			"coins":
				var base := rng.randf_range(-room, room) * 0.7; var amp := rng.randf_range(-1, 1) * room * 0.6
				for k in 7: _add(t, "button", 0, s + k * 4.0, clampf(base + amp * sin(k * 0.8), -room, room))
			"trail":                                              # a weaving line of targets to chain
				var base := rng.randf_range(-room, room) * 0.6; var amp := rng.randf_range(-1, 1) * room * 0.6; for k in (6 if smash else 5): m.at(s + k * 6.0); if not m.F & Track.GAP: _pile(t, br, 0, s + k * 6.0, clampf(base + amp * sin(k * 0.7), -room, room), 1 + rng.randi() % 3)
				m.at(s)
			"wall":
				var gap := rng.randf_range(-room, room) * 0.8; var l := -room
				while l <= room:
					if absf(l - gap) > 1.7: _pile(t, br, 0, s + 12, l, 1 + int(rng.randf() < 0.45))
					l += 1.75
				for k in 3: _add(t, "button", 0, s + 8 + k * 4, gap)
			"hazard":
				var hz: String = HAZARD[biome]
				for k in (3 if hz != "roller" else 2): var it := _add(t, hz, 0, s + k * 13.0, rng.randf_range(-room, room)); it.phase = rng.randf() * TAU
			"pad": _add(t, "pad", 0, s + 6, rng.randf_range(-room, room) * 0.7)
			"spark":
				_add(t, "spark", 0, s + 6, rng.randf_range(-room, room) * 0.8)
		if n % 5 == 4: _add(t, "clock", 0, s + 20, rng.randf_range(-room, room) * 0.8)
		s += rng.randf_range(34, 46) if not smash else rng.randf_range(16, 22) if pick != "trail" else 40.0
	for p in range(1, t.paths.size()):                      # a shortcut pays more, but asks for a cleaner line
		var b := t.paths[p]; _add(t, "spark", p, b.length * 0.8, 0.0)
		for k in 6: var q := b.length * (0.2 + 0.1 * k); b.at(q); if not b.F & Track.GAP: _add(t, "button", p, q, 0.0)
		if b.rank == 1: for k in [0.3, 0.62]: _add(t, "pad", p, b.length * k, 0.0)
		match b.kind:
			"chute": for k in 3: _pile(t, BREAK[Data.BIOMES[biome].get("look", biome)][k % 3], p, b.length * (0.34 + 0.13 * k), [-1.6, 1.6, 0.0][k], 1)
			"burrow": _pile(t, "crate", p, b.length * 0.5, 1.2, 1)
			"plank": _add(t, "pad", p, b.length * 0.46 - 22.0, 0.0)
			"stones": _add(t, "pad", p, b.length * 0.36 - 20.0, 0.0)
	if smash: for it in t.items: if it.kind in RaceSim.SMASH and it.kind != "roller": it.r *= 1.25

static func _pile(t: Track, kind: String, p: int, s: float, lat: float, high: int) -> void:
	var id := t.items.size(); if kind == "snowman" or kind == "crystal": high = 1
	for k in high: _add(t, kind, p, s, lat, k * {hay = 1.2, crate = 0.98, melon = 0.8, barrel = 1.08}.get(kind, 1.0), id)
