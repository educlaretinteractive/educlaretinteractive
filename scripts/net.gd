class_name Net extends Node
## The line to the relay. It keeps the room's players and hands race messages on; everything received is checked first.
signal changed
signal go(course: String, players: Array)
const SERVER := "wss://rattlebox-relay.educlaret.workers.dev"   ## server/worker.js, deployed
var ws: WebSocketPeer; var room := ""; var id := -1; var peers: Array = []; var about := {}; var note := ""
var states := {}; var shots: Array = []; var ready_ids := {}; var started := false

func server() -> String: var s := OS.get_environment("RALLY_SERVER"); return s if s != "" else SERVER
func live() -> bool: return ws != null
func host() -> bool: return not peers.is_empty() and id == peers[0]
func join(code: String) -> void:
	leave(); room = code; ws = WebSocketPeer.new(); note = "Connecting..."
	if ws.connect_to_url(server() + "/room/" + code) != OK: ws = null; note = "That server address does not work"
	changed.emit()
func leave() -> void:
	if ws: ws.close()
	ws = null; room = ""; id = -1; peers = []; about = {}; states = {}; shots = []; ready_ids = {}; note = ""; changed.emit()
func send(m: Dictionary) -> void: if ws and ws.get_ready_state() == WebSocketPeer.STATE_OPEN: ws.send_text(JSON.stringify(m))
func hello() -> void: send({t = "me", driver = Game.data.driver, karts = Game.data.kart_for})
func start(course: String) -> void:
	var players := peers.map(func(p): return _player(p)); send({t = "go", course = course, players = players}); _begin(course, players)
func _player(p: int) -> Dictionary:
	var a: Dictionary = {driver = Game.data.driver, karts = Game.data.kart_for} if p == id else about.get(p, {})
	return {peer = p, driver = a.get("driver", "juno"), karts = a.get("karts", {})}
func _begin(course: String, players: Array) -> void: states = {}; shots = []; started = false; go.emit(course, players)
func ready_up() -> void: ready_ids[id] = true; send({t = "ready"}); _check()
func _check() -> void:                                                    # the host fires the gun once everyone has the course loaded
	if host() and not started and peers.all(func(p): return ready_ids.has(p)): started = true; send({t = "start"})

func _process(_dt: float) -> void:
	if ws == null: return
	ws.poll(); var st := ws.get_ready_state()
	if st == WebSocketPeer.STATE_CLOSED:
		var why := "Lost the room" if id >= 0 else "Could not reach the server, or the room is full"; leave(); note = why; changed.emit(); return
	while ws != null and ws.get_available_packet_count() > 0:
		var m = JSON.parse_string(ws.get_packet().get_string_from_utf8())
		if m is Dictionary: _got(m)
func _got(m: Dictionary) -> void:
	var from := int(m.get("from", -1))
	match m.get("t"):
		"hi": id = int(m.id); note = ""; changed.emit()
		"peers":
			if m.get("ids") is Array: peers = m.ids.map(func(x): return int(x)); hello(); _check(); changed.emit()
		"me":
			if Data.CAST.has(m.get("driver")) and m.get("karts") is Dictionary: about[from] = {driver = m.driver, karts = m.karts}; changed.emit()
		"go":
			if from == peers.front() and m.get("course") in Data.CUP and m.get("players") is Array and m.players.all(func(p): return p is Dictionary and p.get("peer") is float and Data.CAST.has(p.get("driver")) and p.get("karts") is Dictionary): ready_ids = {}; _begin(m.course, m.players)
		"ready": ready_ids[from] = true; _check()
		"start": if from == peers.front(): started = true
		"s": if _sound(m): states[from] = m
		"fire": shots.append(from)
## A race packet must be all finite numbers in the right places before it touches the simulation.
func _sound(m: Dictionary) -> bool:
	for k in ["p", "s", "lat", "yaw", "x", "y", "z", "vx", "vy", "vz", "boost", "stun", "dazed", "active", "drift", "ft", "steer"]:
		if not (m.get(k) is float and is_finite(m[k])): return false
	return m.get("g") is bool and m.get("fin") is bool and m.get("ab") is String
