extends Node
## Headless check that every night stands up on its own and can be won.
##
##   godot --headless --fixed-fps 120 --path . res://tests/LevelCheck.tscn -- --night=1 --tries=40
##
## Leave out --night to check them all. Exits with code 1 if any night fails.

const GAME := preload("res://scenes/Game.tscn")

var _tries := 40
var _failed := false
## Starting spots of Snuffs that outlived a lost playthrough, to show what makes a night hard.
var _survivors := {}
var _rng := RandomNumberGenerator.new()


func _ready() -> void:
	Progress.saving = false
	_rng.seed = 1
	var first := 0
	var last := Levels.NIGHTS.size() - 1
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--night="):
			first = int(arg.get_slice("=", 1)) - 1
			last = first
		elif arg.begins_with("--tries="):
			_tries = int(arg.get_slice("=", 1))
	for night in range(first, last + 1):
		await _check(night)
	get_tree().quit(1 if _failed else 0)


func _open(night: int) -> Game:
	var game: Game = GAME.instantiate()
	game.night = night
	add_child(game)
	return game


func _check(night: int) -> void:
	var label := "Night %2d %-20s" % [night + 1, Levels.NIGHTS[night].name]
	# 1. Left alone for six seconds, nothing should move or break.
	var game := _open(night)
	var start := {}
	for body: Breakable in game.bodies.get_children():
		start[body] = body.position
	var count := start.size()
	for i in 720:
		await get_tree().physics_frame
	var drift := 0.0
	for body: Breakable in game.bodies.get_children():
		drift = maxf(drift, body.position.distance_to(start[body]))
	var stands := game.bodies.get_child_count() == count and drift < 6.0
	game.free()

	# 2. Play it many times with roughly aimed shots, as a person would.
	var wins := {}
	_survivors = {}
	var won := 0
	for i in _tries:
		var used := await _playthrough(night)
		if used > 0:
			won += 1
			wins[used] = wins.get(used, 0) + 1
	var par: int = Levels.NIGHTS[night].par
	var best: int = wins.keys().min() if won > 0 else 0
	var ok := stands and won > 0 and best <= par
	_failed = _failed or not ok
	print("%s %s  drift %.1f px  won %d/%d  wins by seeds used %s  par %d  survivors %s" % [
		"ok  " if ok else "FAIL", label, drift, won, _tries, wins, par, _survivors])


## Returns the number of seeds used to win, or 0 for a loss.
func _playthrough(night: int) -> int:
	var game := _open(night)
	var homes := {}
	for body in game.bodies.get_children():
		if body is Snuff:
			homes[body] = body.position.round()
	var result := [false, 0, false]
	game.night_over.connect(func(did_win: bool, used: int) -> void:
		result[0] = true
		result[1] = used
		result[2] = did_win)
	var trick_at := -1.0
	for frame in 120 * 60:
		await get_tree().physics_frame
		if result[0]:
			break
		if game.phase == Game.Phase.AIMING and game.launcher.is_ready():
			var plan := _plan_shot(game)
			trick_at = plan[1]
			game.launcher.fling(plan[0])
		elif trick_at > 0.0:
			trick_at -= 1.0 / 120.0
			if trick_at <= 0.0:
				game.use_trick()
	if not result[2]:
		for snuff in homes:
			if is_instance_valid(snuff) and not snuff.is_queued_for_deletion():
				_survivors[homes[snuff]] = _survivors.get(homes[snuff], 0) + 1
	game.free()
	return result[1] if result[2] else 0


## Tries many imagined shots at one target, keeps a good one, then adds some human error.
## Returns [pull, seconds until the trick, or -1 for no trick].
func _plan_shot(game: Game) -> Array:
	var targets: Array[Vector2] = []
	for body in game.bodies.get_children():
		if body is Snuff or body is Cracker:
			targets.append(body.position)
	var target: Vector2 = targets[_rng.randi() % targets.size()]
	var kind := game.launcher.kind
	var best := [Vector2(-140, 40), -1.0]
	var best_miss := INF
	for i in 220:
		var speed := _rng.randf_range(850.0, Launcher.MAX_PULL * Launcher.POWER)
		var angle := _rng.randf_range(-0.2, 1.15)
		var pull := Vector2(-cos(angle), sin(angle)) * speed / Launcher.POWER
		var trick := _rng.randf_range(0.25, 1.5) if kind in ["samara", "cobble"] and _rng.randf() < 0.75 else -1.0
		var result := _imagine(game, kind, pull, trick, target)
		if result[0] < best_miss:
			best_miss = result[0]
			best = [pull, trick if kind != "kernel" else result[1]]
		if best_miss < 14.0:
			break
	best[0] = best[0].rotated(_rng.randf_range(-0.015, 0.015)) * _rng.randf_range(0.99, 1.01)
	return best


## Follows a shot through empty air, stopping at rock or ground. Returns [closest miss, when].
func _imagine(game: Game, kind: String, pull: Vector2, trick: float, target: Vector2) -> Array:
	var radius: float = FlungSeed.KINDS[kind].radius
	var p := game.launcher.position + pull
	var v := -pull * Launcher.POWER
	var g := 980.0
	var miss := INF
	var when := 0.0
	for step in 150:
		var now := step / 60.0
		if trick > 0.0 and now >= trick:
			trick = -1.0
			if kind == "samara":
				v = Vector2(maxf(v.x * 1.15, 620.0), -430.0)
				g *= 0.6
			else:
				v = Vector2(v.x * 0.08, maxf(v.y, 0.0) + 1250.0)
		v.y += g / 60.0
		p += v / 60.0
		if p.distance_to(target) < miss:
			miss = p.distance_to(target)
			when = now
		if p.y > Ground.TOP - radius:
			break
		for rock in game.ground.rocks:
			if rock.grow(radius).has_point(p):
				return [miss, when]
	return [miss, when]
