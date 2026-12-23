class_name Field
extends RefCounted
## The gadgets on a night's green, and the rules for how they steer a seed.
## The flying seed, the aiming dots and the automated tests all use this, so they always agree.

const GRAVITY := 980.0

var rocks: Array[Rect2] = []
var wells: Array[Well] = []
var gusts: Array[Gust] = []
var drums: Array[Drum] = []
var drifters: Array[Drifter] = []
var motes: Array[Mote] = []
## Seconds since the night began. Drifting stones move to this clock.
var clock := 0.0


## Turns the level format's angles (0 right, 90 up, 180 left) into a direction.
static func heading(degrees: float) -> Vector2:
	return Vector2.from_angle(-deg_to_rad(degrees))


## What the gadgets do to a seed at `at` moving at `velocity` over the next `delta` seconds.
## Returns [position, velocity, gadget], where gadget is the Well or Drum that acted, or null.
func steer(at: Vector2, velocity: Vector2, radius: float, delta: float) -> Array:
	for gust in gusts:
		if gust.area.has_point(at):
			velocity += gust.push * delta
	for drum in drums:
		if drum.will_bounce(at, velocity, radius, delta):
			return [at, drum.bounce(velocity), drum]
	for well in wells:
		if well.will_enter(at, velocity, delta):
			var out := well.pass_through(at, velocity)
			return [out[0], out[1], well]
	return [at, velocity, null]


## Follows a seed through open air until it meets the ground, rock or a drifting stone.
## Blocks and Snuffs are ignored. Each step is [time, position, jumped]; `jumped` marks a well exit.
func trace(kind: String, from: Vector2, velocity: Vector2, radius: float, seconds: float, step := 1.0 / 120.0, trick_at := -1.0) -> Array:
	var path := []
	var at := from
	var pull_down := 1.0
	var time := 0.0
	while time < seconds:
		if trick_at > 0.0 and time >= trick_at:
			trick_at = -1.0
			velocity = FlungSeed.trick_velocity(kind, velocity)
			pull_down = FlungSeed.trick_gravity(kind)
		var steered := steer(at, velocity, radius, step)
		at = steered[0]
		velocity = steered[1]
		velocity.y += GRAVITY * pull_down * step
		at += velocity * step
		time += step
		path.append([time, at, steered[2] is Well])
		if at.y > Ground.TOP - radius:
			break
		if _hits_stone(at, radius, clock + time):
			break
	return path


func _hits_stone(at: Vector2, radius: float, when: float) -> bool:
	for rock in rocks:
		if at.distance_to(at.clamp(rock.position, rock.end)) < radius:
			return true
	for drifter in drifters:
		var rect := drifter.rect_at(when)
		if at.distance_to(at.clamp(rect.position, rect.end)) < radius:
			return true
	return false
