extends SceneTree
## A stand-in for server/worker.js on this computer, for testing and LAN play:  godot --headless --script tools/relay.gd -- 8787
var tcp := TCPServer.new(); var peers := {}    # id -> WebSocketPeer (one room is enough here)
func _initialize() -> void:
	var a := OS.get_cmdline_user_args(); tcp.listen(int(a[0]) if a.size() else 8787)
func _send(to: int, m: Dictionary) -> void: if peers[to].get_ready_state() == WebSocketPeer.STATE_OPEN: peers[to].send_text(JSON.stringify(m))
var waiting: Array[WebSocketPeer] = []
func _process(_dt: float) -> bool:
	while tcp.is_connection_available(): var w := WebSocketPeer.new(); w.accept_stream(tcp.take_connection()); waiting.append(w)
	for w in waiting.duplicate():
		w.poll()
		if w.get_ready_state() == WebSocketPeer.STATE_CONNECTING: continue
		waiting.erase(w)
		var id := 0; while peers.has(id): id += 1
		if w.get_ready_state() != WebSocketPeer.STATE_OPEN or id > 3: w.close(); continue
		peers[id] = w; _send(id, {t = "hi", id = id}); _roster()
	for id in peers.keys():
		var w: WebSocketPeer = peers[id]; w.poll()
		if w.get_ready_state() == WebSocketPeer.STATE_CLOSED: peers.erase(id); _roster(); continue
		while w.get_available_packet_count() > 0:
			var m = JSON.parse_string(w.get_packet().get_string_from_utf8())
			if m is Dictionary: m.from = id; for o in peers: if o != id: _send(o, m)
	return false
func _roster() -> void: var ids := peers.keys(); ids.sort(); for id in peers: _send(id, {t = "peers", ids = ids})
