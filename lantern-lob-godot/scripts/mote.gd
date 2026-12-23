class_name Mote
extends Node2D
## A power-up floating in the air. A seed that flies through it takes its gift.

const KINDS := {
	"ember": {"title": "Ember", "color": Color("ff9a4d")},
	"echo": {"title": "Echo", "color": Color("c79bff")},
}
const REACH := 34.0

var kind := "ember"
var _time := 0.0


func _process(delta: float) -> void:
	_time += delta
	queue_redraw()


func _draw() -> void:
	var color: Color = KINDS[kind].color
	var bob := Vector2(0, sin(_time * 2.2) * 5.0)
	Ink.glow(self, bob, 74, Color(color, 0.55))
	for i in 8:
		var a := TAU * i / 8.0 + _time * 0.4
		Ink.shape(self, Ink.ellipse(bob + Vector2.from_angle(a) * 21.0, 13, 7, a, 14), color.darkened(0.12 if i % 2 == 0 else 0.0))
	Ink.disc(self, bob, 19, Ink.PAPER)
	if kind == "ember":
		var flame := Ink.curve(bob + Vector2(0, -15), bob + Vector2(12, -3), bob + Vector2(12, 12), bob + Vector2(0, 12), 10)
		flame.append_array(Ink.curve(bob + Vector2(0, 12), bob + Vector2(-12, 12), bob + Vector2(-9, 0), bob + Vector2(0, -15), 10).slice(1, 10))
		Ink.shape(self, flame, Color("e2543a"))
		Ink.disc(self, bob + Vector2(0, 6), 4.5, Ink.FLAME)
	else:
		for i in 3:
			Ink.disc(self, bob + Vector2(-9 + i * 9, 5 - (i % 2) * 11), 5.0, Color("6a3fa8"))
