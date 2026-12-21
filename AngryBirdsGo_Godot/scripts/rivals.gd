extends Node3D
## Rival karts. They follow the racing line (no physics body) with the player's
## thrust, drag, slope and gravity, brake for corners, rubber-band around the
## player like CRaceAI (band limited to 0.8) and use their own bird's power.
## Attacks are aimed once, so they can be dodged; an icon shows where they are.

const RIDE := 0.24         # kart model origin above the road
const ACCEL := 14.0
const LAUNCH_DELAY := 0.3  # debugtweakables AISlingshotMaxDelay
const FIRST_POWER := 4.0   # Initial_Ability_Delay
const RAM_DURATION := 1.5  # Ram_Duration
const MERCY := 5.0         # seconds without attacks after the player is hit
# One rival of each: slow (longest line), medium (sometimes the shortcut) and
# fast (shortest line). PACE is the share of the player's top speed.
enum Tier { SLOW, MEDIUM, FAST }
const PACE := [0.86, 0.95, 1.04]
const BAND := [0.08, 0.12, 0.15]  # how hard each one rubber-bands to the player

var make_model: Callable   # cid -> Node3D (the hub's kart builder)

var _track: Node
var _kart: Node3D
var _main: Dictionary = {}  # the player's route: pts, half, tan, cum, len
var _length := 0.0
var _cars: Array[Dictionary] = []
var _running := false
var _finished := 0
var _player_lap := 0
var _player_last := 0.0
var _mercy := 0.0
var _shots: Array[Dictionary] = []  # eggs, boomerangs and blasts in the world
var _slings: Array[Node3D] = []
const Sling := preload("res://scripts/sling.gd")
const KartStats := preload("res://scripts/kart_stats.gd")


const Layout := preload("res://scripts/abk_layout.gd")

var _marks: Control


func _ready() -> void:
	add_to_group("rivals")
	var layer := CanvasLayer.new()
	layer.layer = 3
	add_child(layer)
	_marks = Control.new()
	_marks.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_marks.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_marks.draw.connect(_draw_marks)
	layer.add_child(_marks)


func clear() -> void:
	for c: Dictionary in _cars:
		(c.node as Node3D).queue_free()
	_cars.clear()
	for frame in _slings:
		frame.queue_free()
	_slings.clear()
	for shot: Dictionary in _shots:
		(shot.node as Node3D).queue_free()
	_shots.clear()
	_mercy = 0.0
	_running = false
	_finished = 0


func count() -> int:
	return _cars.size()


## Lines the rivals up beside the player. skill 0..1 sets their top speed.
func setup(track: Node, kart: Node3D, cids: Array, skill: float, laps: int) -> void:
	clear()
	_track = track
	_kart = kart
	var main_half := PackedFloat32Array()
	for i in (track.samples as Array).size():
		main_half.append(track.half_width(i))
	var custom: bool = track.track_id.begins_with("custom:")
	var main_up: Array = []
	if custom:
		for i in track.samples.size(): main_up.append(track.normal_at(i))
	_main = _line(track.samples, main_half, main_up)
	_length = _main.len
	var options: Array[Dictionary] = []
	for points: Array in track.race_lines.values():
		var pts: Array = []
		var half := PackedFloat32Array()
		var ups: Array = []
		for point: Array in points:
			if custom: ups.append(point[2])
			pts.append(point[0])
			half.append(float(point[1]) if float(point[1]) > 0.0 else 8.0)
		options.append(_line(pts, half, ups))
	if options.is_empty():
		options.append(_main)
	options.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.len < b.len)
	_player_lap = 0
	_player_last = 0.0
	var tiers: Array = [Tier.SLOW, Tier.MEDIUM, Tier.FAST]
	if cids.size() == 1:
		tiers = [Tier.FAST]
	elif cids.size() == 2:
		tiers = [Tier.MEDIUM, Tier.FAST]
	tiers.shuffle()
	var player_top: float = track.top_speed_kmh() / 3.6 * KartStats.speed_factor(kart.character_id)
	var lanes := [-5.0, 5.0, -10.0, 10.0, -15.0]
	for i in cids.size():
		var node: Node3D = make_model.call(cids[i])
		add_child(node)
		preload("res://scripts/blob_shadow.gd").add(node)
		var tier: int = tiers[i % tiers.size()]
		var line: Dictionary = options[0]  # FAST: the shortcut
		if tier == Tier.SLOW:
			line = options[-1]
		elif tier == Tier.MEDIUM and randf() < 0.5:
			line = _main
		var top: float = player_top * track.race_pace * float(PACE[tier]) * (1.0 + (skill - 0.5) * 0.04)
		_cars.append({"node": node, "cid": cids[i], "s": 0.0, "u": 0.0, "fly": 1.0, "lane": lanes[i % lanes.size()],
			"tier": tier, "line": line, "goal": line.len * laps - (0.0 if track.is_loop() else 30.0),
			"speed": 0.0, "vy": 0.0, "lift": 0.0, "air": false, "aim": 0.0, "top": top, "wait": 0.0,
			"spin": 0.0, "place": 0, "y": NAN, "home": lanes[i % lanes.size()],
			"power": CharacterData.by_id(cids[i]), "cooldown": FIRST_POWER + randf_range(0.0, 4.0),
			"boost": 0.0, "mul": 1.0, "shield": 0.0, "fuse": 0.0, "ram": 0.0,
			"ram_wait": randf_range(3.0, 8.0),
			"tag": _label(node)})
		_add_sling(_cars[-1], Sling.RIVAL_SLOTS[(i if cids.size() > 1 else 1) % 3])


## A route with its distances and directions worked out.
func _line(pts: Array, half: PackedFloat32Array, ups: Array) -> Dictionary:
	var n := pts.size()
	var loop: bool = _track.is_loop()
	var cum := PackedFloat32Array([0.0])
	for i in range(1, n):
		cum.append(cum[i - 1] + (pts[i] as Vector3).distance_to(pts[i - 1]))
	var tan: Array[Vector3] = []
	for i in n:
		var prev: Vector3 = pts[(i - 1 + n) % n if loop else maxi(i - 1, 0)]
		var next: Vector3 = pts[(i + 1) % n if loop else mini(i + 1, n - 1)]
		tan.append((next - prev).normalized() if prev.distance_to(next) > 0.01 else Vector3(0, 0, -1))
	var length: float = cum[-1] + ((pts[0] as Vector3).distance_to(pts[-1]) if loop else 0.0)
	var rails := PackedByteArray()
	if not ups.is_empty():
		rails.resize(n)
		for zone in _track.loop_zones_for(pts, tan, ups):
			for idx in range(zone.x, zone.y): rails[idx] = 1
	return {"rails":rails, "up":ups, "pts": pts, "half": half, "tan": tan, "cum": cum, "len": length}


## Each rival gets its own ramp where it waits, and starts seated on it.
func _add_sling(c: Dictionary, slot: int) -> void:
	var plan: Dictionary = Sling.plan(_track, get_world_3d().direct_space_state)
	var xf: Transform3D = plan.frames[slot]
	var frame := Sling.make_frame(self, xf, plan.width)
	Sling.fit_kart(frame, c.node)
	Sling.stretch(frame, Sling.SEAT)
	_slings.append(frame.root)
	var seat := Vector3(0.0, Sling.ramp_height(Sling.SEAT) + RIDE, Sling.SEAT)
	c["frame"] = frame
	c["from"] = float(plan.s)
	c["seat"] = xf * Transform3D(Basis(Vector3.RIGHT, atan(Sling.SLOPE)), seat)
	c.s = float(plan.s)
	c.u = c.s
	c.lane = plan.offsets[slot]
	c.home = clampf(c.lane, -10.0, 10.0)
	(c.node as Node3D).global_transform = c.seat


func launch(player_ratio: float) -> void:
	for c: Dictionary in _cars:
		c.speed = 30.0 + 20.0 * clampf(randf_range(0.6, 1.0), 0.0, 1.0)
		c.wait = randf_range(0.0, LAUNCH_DELAY)
		c.fly = 0.0
	_running = true


## 1 = leading.
func position_of_player() -> int:
	var ahead := 0
	var mine := _player_distance()
	for c: Dictionary in _cars:
		if c.place > 0 or c.u > mine:
			ahead += 1
	return ahead + 1


## A power exploding: rivals in range spin and lose speed.
func blast(at: Vector3, radius: float) -> void:
	for c: Dictionary in _cars:
		if c.shield <= 0.0 and (c.node as Node3D).global_position.distance_to(at) <= radius:
			c.spin = 2.0  # charxml SpinTime
			c.speed *= 0.3


func _player_distance() -> float:
	if _track == null:
		return 0.0
	var at: int = _track.nearest_index(_kart.global_position)
	var here: float = _main.cum[at]
	if _track.is_loop():
		if here < _player_last - _length * 0.5:
			_player_lap += 1
		elif here > _player_last + _length * 0.5:
			_player_lap -= 1
	_player_last = here
	return _player_lap * _length + here


func _index_at(line: Dictionary, dist: float) -> int:
	return maxi(0, (line.cum as PackedFloat32Array).bsearch(dist, false) - 1)


func _pose(c: Dictionary, delta: float) -> void:
	var line: Dictionary = c.line
	var path: Array = line.pts
	var n := path.size()
	var loop: bool = _track.is_loop()
	var dist: float = fposmod(c.s, line.len) if loop else clampf(c.s, 0.0, line.len)
	var i := _index_at(line, dist)
	var j := (i + 1) % n if loop else mini(i + 1, n - 1)
	var a: Vector3 = path[i]
	var b: Vector3 = path[j]
	var span := maxf(a.distance_to(b), 0.01)
	var base := a.lerp(b, clampf((dist - line.cum[i]) / span, 0.0, 1.0))
	var fwd: Vector3 = (line.tan[i] as Vector3).lerp(line.tan[j], clampf((dist - line.cum[i]) / span, 0.0, 1.0))
	var limit: float = line.half[i] * 0.6
	if span>50.0 and not _track.custom_flights.is_empty():
		for zone in _track.custom_flights:
			if a.distance_to(zone.start)>zone.half+1.: continue
			var t:=clampf((dist-line.cum[i])/span,0.,1.)
			var rise:float=2.7*pow(zone.length/40.,2)
			var pos:Vector3=base+zone.side*clampf(c.lane,-limit,limit)
			pos.y+=RIDE+rise*t*(1.-t)
			var nose:Vector3=b-a+Vector3.UP*rise*(1.-2.*t)
			c.y=pos.y
			c.vy=0.
			c.air=true
			_glide(c,true)
			_apply_pose(c,Transform3D(Basis.looking_at(nose),pos))
			return
	if not line.rails.is_empty() and line.rails[i]:
		var t := clampf((dist - line.cum[i]) / span, 0.0, 1.0)
		var up: Vector3 = line.up[i].lerp(line.up[j], t).normalized()
		var basis := Basis.looking_at(fwd.normalized(), up)
		var surface := base + basis.x * clampf(c.lane, -limit, limit)
		var ray := PhysicsRayQueryParameters3D.create(surface + basis.y * 2.0,
				surface - basis.y * 3.0, 1, [_kart.get_rid()])
		var contact := get_world_3d().direct_space_state.intersect_ray(ray)
		if not contact.is_empty(): surface = contact.position
		var origin := surface + basis.y * RIDE
		c.y = origin.y
		c.vy = 0.0
		c.air = false
		_glide(c, false)
		_apply_pose(c, Transform3D(basis, origin), basis.y)
		return
	var flat := Vector3(fwd.x, 0.0, fwd.z).normalized()
	var pos := base + flat.cross(Vector3.UP) * clampf(c.lane, -limit, limit)
	var from_y: float = pos.y + 8.0 if is_nan(c.y) else maxf(c.y, pos.y) + 3.0
	var q := PhysicsRayQueryParameters3D.create(Vector3(pos.x, from_y, pos.z), Vector3(pos.x, from_y - 40.0, pos.z), 1)
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if not hit.is_empty() and _track.track_id.begins_with("theme004_") and pos.y - hit.position.y > _track.flight_floor_depth():
		hit = {}
	var floor_y: float = pos.y if hit.is_empty() else hit.position.y + RIDE
	_fall(c, floor_y, delta, hit.is_empty())
	pos.y = c.y
	_glide(c, c.air and (hit.is_empty() or c.y - floor_y > 6.0))
	var nose: Vector3 = fwd.normalized()
	if c.air:
		var rise := clampf(c.vy / maxf(c.speed, 10.0), -0.6, 0.6)
		nose = (flat + Vector3.UP * rise).normalized()
	_apply_pose(c, Transform3D(Basis.looking_at(nose), pos))


func _apply_pose(c: Dictionary, road: Transform3D, lift_axis := Vector3.UP) -> void:
	var node: Node3D = c.node
	if c.has("fly") and c.fly < 1.0:
		road = (c.seat as Transform3D).interpolate_with(road, c.fly)
		road.origin.y += Sling.ARC * 4.0 * c.fly * (1.0 - c.fly)
	road.origin += lift_axis * float(c.lift)
	node.global_transform = road
	if c.spin > 0.0:
		node.rotate_object_local(Vector3.UP, c.spin * TAU)


## Speed the next 40 m of the spline allow (v = sqrt(grip * radius)).
func _corner_limit(line: Dictionary, dist: float) -> float:
	var here := _index_at(line, fposmod(dist, line.len))
	var there := _index_at(line, fposmod(dist + 40.0, line.len))
	var u: Vector3 = line.tan[here]
	var v: Vector3 = line.tan[there]
	var turn := Vector2(u.x, u.z).angle_to(Vector2(v.x, v.z))
	if absf(turn) < 0.05:
		return 80.0
	return maxf(28.0, sqrt(40.0 * 40.0 / absf(turn)))


func _physics_process(delta: float) -> void:
	if not _running:
		return
	var mine := _player_distance()
	for c: Dictionary in _cars:
		if c.wait > 0.0:
			c.wait -= delta
			continue
		if c.fly < 1.0:  # off the ramp: the same hop as the player's
			c.fly = minf(1.0, c.fly + delta / Sling.FLIGHT_TIME)
			c.s = float(c.from) + Sling.FLY * c.fly
			c.u = c.s
			c.y = NAN
			c.air = false
			Sling.twang(c.frame, Sling.SEAT, c.fly * Sling.FLIGHT_TIME)
			if c.fly >= 1.0:
				Sling.stretch(c.frame, -0.6)
			_pose(c, delta)
			continue
		var band := clampf((mine - c.u) / 100.0, -0.8, 0.8)
		var target: float = minf(c.top * (1.0 + band * float(BAND[c.tier])), _corner_limit(c.line, c.s))
		_tick_power(c, delta, mine)
		if c.boost > 0.0:
			target *= c.mul
		target = _tick_ram(c, delta, mine, target)
		if c.place > 0:
			target = 0.0
		c.spin = maxf(0.0, c.spin - delta)
		_drive(c, target, delta)
		c.s += c.speed * delta
		c.u = c.s / float(c.line.len) * _length  # progress in the player's metres
		# King Pig's balloons carry him up while the power lasts
		var up := 0.0
		if c.boost > 0.0 and str(c.power.kind) == "king_wind":
			up = float(c.power.params.get("TargetHeight", 10.0))
		c.lift = move_toward(float(c.lift), up, 12.0 * delta)
		if c.place == 0 and c.s >= float(c.goal) - 2.0:
			_finished += 1
			c.place = _finished
		_pose(c, delta)
		_bump(c)
	_mercy = maxf(0.0, _mercy - delta)
	_tick_shots(delta)


## The player's drive: thrust up to the wanted speed, gravity along the slope
## and body drag; no thrust in the air. Above the wanted speed it brakes.
func _drive(c: Dictionary, target: float, delta: float) -> void:
	var v: float = c.speed
	var drag: float = _kart._drag_k * v * v / _kart.spec_mass
	if not c.air:
		var i := _index_at(c.line, fposmod(c.s, c.line.len))
		var fall: float = -(c.line.tan[i] as Vector3).normalized().y
		v += _kart.GRAVITY_MS2 * _kart.gravity_scale * fall * delta
		if v < target:
			var thrust: float = _kart._thrust_n * clampf(target - v, 0.01, 1.0) / _kart.spec_mass
			v += thrust * (3.0 if c.boost > 0.0 else 1.0) * delta
		else:
			v = move_toward(v, target, ACCEL * 0.5 * delta)
	v -= drag * delta
	if target > 0.0 and c.spin <= 0.0:
		v = maxf(v, 10.0)  # never stuck on a climb
	else:
		v = move_toward(v, target, ACCEL * delta)
	c.speed = maxf(v, 0.0)


## Height with the player's gravity: the kart stays on the road while the road
## does not fall away faster than it can, flies off crests and lands flat.
func _fall(c: Dictionary, floor_y: float, delta: float, gap: bool) -> void:
	if is_nan(c.y) or delta <= 0.0:
		c.y = floor_y
		c.vy = 0.0
		c.air = false
		return
	c.vy -= _kart.GRAVITY_MS2 * _kart.gravity_scale * delta
	var next: float = c.y + c.vy * delta
	# like the player, small dips don't lift it off the road
	if next <= floor_y or (not c.air and not gap and next - floor_y < _kart.ROAD_RIDE):
		c.vy = clampf((floor_y - c.y) / delta, -60.0, 12.0)
		c.y = floor_y
		c.air = gap
	else:
		c.y = next
		c.air = true


## The player's glider on a rival while it crosses a gap.
func _glide(c: Dictionary, on: bool) -> void:
	if on and not c.has("glider"):
		c.glider = _kart._make_glider()
		(c.node as Node3D).add_child(c.glider)
	if c.has("glider"):
		(c.glider as Node3D).visible = on


func _tick_power(c: Dictionary, delta: float, mine: float) -> void:
	c.boost = maxf(0.0, c.boost - delta)
	c.shield = maxf(0.0, c.shield - delta)
	_wear(c, delta)
	(c.tag as Node3D).visible = false  # icons, not words
	var node: Node3D = c.node
	var power: Dictionary = c.power
	var p: Dictionary = power.params
	if c.fuse > 0.0:  # bomb / smash going off
		c.fuse -= delta
		if c.fuse <= 0.0:
			_blast_player(node.global_position, float(p.get("Radius", 12.0)) * 0.45, c.cid)
		return
	c.cooldown -= delta
	if c.cooldown > 0.0 or c.spin > 0.0 or c.place > 0:
		return
	var lead: float = c.u - mine  # positive: this rival is ahead
	var used := true
	match str(power.kind):
		"speed_boost", "chuck_dash":
			_boost(c, maxf(float(p.Duration), 1.5), 1.35)
		"shield_float", "inflate_shield", "minion_defence", "king_wind":
			_boost(c, minf(float(p.Duration), 6.0), 1.2)
			c.shield = c.boost
		"bomb":  # Bomb only: primes, then goes off where he is
			used = _mercy <= 0.0 and node.global_position.distance_to(_kart.global_position) < float(p.Radius) * 0.6
			if used:
				c.fuse = 1.3  # time to get away
		"smash":  # Terence: a charge at where the player is now
			used = _mercy <= 0.0 and c.ram <= 0.0 and lead > -14.0 and lead < 10.0
			if used:
				_start_ram(c)
				c.ram = RAM_DURATION * 1.6
				_boost(c, c.ram, 1.25)
		"egg_projectile":
			used = _mercy <= 0.0 and lead > 4.0 and lead < 40.0
			if used:
				_shoot("egg", c)
		"boomerang":
			used = _mercy <= 0.0 and lead < -4.0 and lead > -45.0
			if used:
				_shoot("boomerang", c)
	if used:
		var burst: String = str(power.get("fx_burst", ""))
		if burst != "":
			_kart._spawn_temp_fx(burst, node.global_position)
		if power.kind == "smash":
			_kart.power_burst(c.cid, node.global_position)
		c.cooldown = randf_range(9.0, 15.0)


## Shows the rival's own power on it while it lasts.
func _wear(c: Dictionary, delta: float) -> void:
	var on: bool = c.boost > 0.0 or c.shield > 0.0 or c.fuse > 0.0
	var node: Node3D = c.node
	if on and not c.has("aura"):
		c.aura = _kart.power_visual(str(c.power.kind), str(c.cid))
		node.add_child(c.aura)
		c.hidden = []
	if not c.has("aura"):
		return
	var aura: Node3D = c.aura
	# wind trails of a rival against the lens would fill the screen
	var cam := get_viewport().get_camera_3d()
	var near: bool = cam != null and str(c.power.kind) in ["speed_boost", "chuck_dash"] \
			and cam.global_position.distance_to(node.global_position) < 11.0
	aura.visible = on and not near
	match str(c.power.kind):
		"minion_defence":
			aura.rotate_y(3.0 * delta)
		"inflate_shield":  # it rolls as a ball in place of its kart
			var ball: Node3D = aura.get_node("Ball")
			ball.position.y = _kart.BALL_RADIUS - RIDE
			(ball.get_node("Spin") as Node3D).rotate_x(-float(c.speed) * delta / _kart.BALL_RADIUS)
			if on and (c.hidden as Array).is_empty():
				for child in node.get_children():
					if child is Node3D and child != aura and child.visible:
						child.visible = false
						c.hidden.append(child)
			elif not on:
				for child in c.hidden:
					child.visible = true
				c.hidden.clear()


func _boost(c: Dictionary, time: float, mul: float) -> void:
	c.boost = time
	c.mul = mul


## Now and then a rival close by swerves at the player. Returns its target speed.
func _tick_ram(c: Dictionary, delta: float, mine: float, target: float) -> float:
	var lead: float = c.u - mine
	if c.ram > 0.0:
		c.ram -= delta
		c.lane = move_toward(c.lane, c.aim, 6.0 * delta)  # aimed once: dodge it
		return maxf(10.0, _kart.velocity.length() - lead * 2.0)
	c.lane = move_toward(c.lane, c.home, 3.0 * delta)
	c.ram_wait -= delta
	if c.ram_wait <= 0.0 and _mercy <= 0.0 and c.spin <= 0.0 and c.place == 0 and lead > -10.0 and lead < 8.0 \
			and (c.node as Node3D).global_position.distance_to(_kart.global_position) < 20.0:
		_start_ram(c)
		c.ram_wait = randf_range(7.0, 12.0)
	return target


func _start_ram(c: Dictionary) -> void:
	c.ram = RAM_DURATION
	c.aim = _lane_of(_kart.global_position, c.line, c.s) + randf_range(-2.0, 2.0)


## How far right of the racing line `at` is, near route distance `s`.
func _lane_of(at: Vector3, line: Dictionary, s: float) -> float:
	var i := _index_at(line, fposmod(s, line.len))
	var flat := Vector3(line.tan[i].x, 0.0, line.tan[i].z).normalized()
	return (at - (line.pts[i] as Vector3)).dot(flat.cross(Vector3.UP))


func _hurt_player(away: Vector3, major: bool, who: String) -> void:
	away.y = 0.0
	if _kart.hit(away.normalized(), major):
		_mercy = MERCY


func _blast_player(at: Vector3, radius: float, who: String) -> void:
	_kart.power_burst(who, at)
	var away := _kart.global_position - at
	if away.length() <= radius:
		_hurt_player(away, true, who)


func _shoot(kind: String, c: Dictionary) -> void:
	var node: Node3D = _kart.shot_visual(str(c.cid))
	add_child(node)
	node.global_position = (c.node as Node3D).global_position + Vector3.UP * (0.4 if kind == "egg" else 0.8)
	_shots.append({"kind": kind, "node": node, "who": str(c.cid), "life": 8.0 if kind == "egg" else 3.0,
		"s": float(c.s), "line": c.line, "lane": _lane_of(_kart.global_position, c.line, c.s) + randf_range(-3.5, 3.5),
		"speed": _kart.velocity.length() + 16.0})


## A point over the road at route distance `s`, `lane` metres to the right.
func _on_road(line: Dictionary, s: float, lane: float, from: Vector3) -> Vector3:
	var dist: float = fposmod(s, line.len) if _track.is_loop() else clampf(s, 0.0, line.len)
	var i := _index_at(line, dist)
	var j: int = (i + 1) % line.pts.size() if _track.is_loop() else mini(i + 1, line.pts.size() - 1)
	var a: Vector3 = line.pts[i]
	var b: Vector3 = line.pts[j]
	var flat := Vector3(line.tan[i].x, 0.0, line.tan[i].z).normalized()
	var pos := a.lerp(b, clampf((dist - line.cum[i]) / maxf(a.distance_to(b), 0.01), 0.0, 1.0))
	var limit: float = line.half[i] * 0.8
	pos += flat.cross(Vector3.UP) * clampf(lane, -limit, limit)
	var top: float = maxf(from.y, pos.y) + 3.0
	var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(
			Vector3(pos.x, top, pos.z), Vector3(pos.x, top - 30.0, pos.z), 1))
	if not hit.is_empty():
		pos.y = hit.position.y
	return pos + Vector3.UP * 0.9


func _tick_shots(delta: float) -> void:
	for shot: Dictionary in _shots.duplicate():
		var node: Node3D = shot.node
		shot.life -= delta
		var done: bool = shot.life <= 0.0
		match str(shot.kind):
			"egg":  # waits on the road; goes off when driven into
				if node.global_position.distance_to(_kart.global_position) < 2.4:
					_blast_player(node.global_position, 5.0, shot.who)
					done = true
			"boomerang":  # runs down the road in its lane: steer out of it
				shot.s += float(shot.speed) * delta
				node.global_position = _on_road(shot.line, shot.s, shot.lane, node.global_position)
				node.rotate_y(20.0 * delta)
				if node.global_position.distance_to(_kart.global_position) < 2.0:
					_hurt_player(_kart.velocity, true, shot.who)
					done = true
		if done:
			node.queue_free()
			_shots.erase(shot)


## Everything that is about to hit: where it is and whose power it is.
func _threats() -> Array:
	var list: Array = []
	if not _running or _track == null:
		return list
	for c: Dictionary in _cars:
		if c.fuse > 0.0 or c.ram > 0.0:
			list.append([(c.node as Node3D).global_position, str(c.cid)])
	for shot: Dictionary in _shots:
		if (shot.node as Node3D).global_position.distance_to(_kart.global_position) < 35.0:
			list.append([(shot.node as Node3D).global_position, str(shot.who)])
	return list


## A ring with the power's symbol, and an arrow towards where it comes from.
func _draw_marks() -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var view := _marks.size
	for threat: Array in _threats():
		var local: Vector3 = cam.global_transform.affine_inverse() * (threat[0] as Vector3)
		var dir := Vector2(local.x, local.z).normalized()  # behind the camera points down
		var at := view * 0.5 + Vector2(dir.x * view.x * 0.33, dir.y * view.y * 0.32)
		var pulse := 1.0 + 0.08 * sin(Time.get_ticks_msec() * 0.012)
		_marks.draw_colored_polygon(PackedVector2Array([at + dir * 68.0 * pulse,
				at + dir.rotated(0.5) * 42.0, at + dir.rotated(-0.5) * 42.0]), Color(1.0, 0.45, 0.1))
		_marks.draw_circle(at, 40.0 * pulse, Color(1.0, 0.45, 0.1), true, -1.0, true)
		_marks.draw_circle(at, 33.0 * pulse, Color(0.08, 0.1, 0.16), true, -1.0, true)
		var icon := Layout.sprite("UICharacters/ability_%s.png" % (threat[1] as String).to_lower())
		if icon:
			var box := icon.get_size()
			box *= 50.0 * pulse / maxf(box.x, box.y)
			_marks.draw_texture_rect(icon, Rect2(at - box * 0.5, box), false)


func _process(_delta: float) -> void:
	_marks.queue_redraw()


func _label(parent: Node3D) -> Label3D:
	var tag := Label3D.new()
	tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	tag.position = Vector3.UP * 2.6
	tag.pixel_size = 0.012
	tag.outline_size = 12
	tag.modulate = Color(1.0, 0.85, 0.3)
	parent.add_child(tag)
	return tag


func _bump(c: Dictionary) -> void:
	var node: Node3D = c.node
	var away := _kart.global_position - node.global_position
	if absf(away.y) > 2.0:
		return
	away.y = 0.0
	var gap := away.length()
	if gap >= 2.2 or gap < 0.01 or c.place > 0:
		return
	var push := away / gap
	if c.ram > 0.0:
		c.ram = 0.0
		_hurt_player(push, str(c.power.kind) == "smash", c.cid)
	_kart.velocity += push * (2.2 - gap) * 5.0
	c.lane -= push.dot(node.global_transform.basis.x) * 0.3
	c.speed *= 0.995
