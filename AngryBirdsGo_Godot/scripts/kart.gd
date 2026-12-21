class_name Kart
extends CharacterBody3D
## Angry Birds Go! kart — physics ported from the extracted game data.
## Root scale stays (1,1,1). Meshes live under ModelPivot (GLB chassis +
## procedural wheels/driver visuals). Primary collision = box fitted to the
## measured kart GLB bounds. SensorArea3D = pickups/gates.
## Every numeric physics parameter below is a verbatim source value:
##   CarSpec kart_red_upgrade1 (spec_kart_red_upgrade1.xml),
##   debugtweakables.xml, gameplaytweakables.xml, poweruptweakables.xml,
##   playerscoresystem.xml (decoded under abg_decoded).
## Only unit conversions are applied: lb-ft -> Nm (x1.355817948), km/h -> m/s
## (/3.6), and the 9.81 m/s^2 gravity constant scaled by Gravity_Scale.
## Speed tweakables (Minimum_Speed, Kick_Speed, Drift_Speed_*) are treated
## as km/h, consistent with SpeedCameraSpeeds (100..220) in the same data.
## The integration itself is a minimal Godot CharacterBody3D decomposition
## (forward/lateral velocity + move_and_slide); all constants are source.

signal announce(text: String, color: Color)
signal wrecked

# --- CarSpec kart_red_upgrade1 (m_f* attributes, spec_kart_red_upgrade1.xml) ---
@export var spec_mass: float = 285.0               # m_fMass
@export var spec_inertia: float = 1.65             # m_fInertia (also Player_Car_Inertia)
@export var spec_drag: float = 0.25                # m_fDrag (also Player_Car_Drag)
@export var spec_downforce: float = 1.0            # m_fDownForce
@export var spec_torque_scalar: float = 0.32       # m_fTorqueScalar
@export var spec_steering_speed_scale: float = 4.0 # m_fSteeringSpeedScale
@export var spec_soft_steering: float = 0.35       # m_fSoftSteeringScale (smoothing time constant, s)
@export var spec_max_speed_steer_scale: float = 50.0 # m_fMaxSpeedSteerScale
@export var spec_sliding_ang_accel: float = 3.5    # m_fSlidingTargetAngularAccel (rad/s^2)
@export var spec_sliding_ang_vel: float = 1.6      # m_fSlidingTargetAngularVel (rad/s)
@export var spec_fragility: float = 0.5            # m_fFragility
@export var spec_clutch_limit: float = 800.0       # m_fClutchLimit (wheel-torque cap, Nm)
@export var spec_engine_friction: float = 0.02     # m_fEngineFriction (linear drag coeff)
@export var spec_upper_rev_limit: float = 7900.0   # m_fUpperRevLimit (rpm limiter)
@export var spec_shift_up_rpm: float = 6481.481445 # m_fShiftUpRPM
@export var spec_shift_down_rpm: float = 3703.703613 # m_fShiftDownRPM
@export var spec_first_shift_rpm: float = 3500.0   # m_fFirstShiftRPM (1->2 shift)
@export var spec_gear_change_time: float = 0.04    # m_fGearChangeTime (s, no drive torque)
@export var spec_final_drive: float = 5.538        # m_fFinalDriveRatio
@export var spec_spin_scale: float = 1.0           # m_fSpinScale
@export var gear_ratios: Array = [2.909, 1.944, 1.434, 1.100, 0.868, 0.693] # m_fGearRatio_Gear1..6
# m_fTorqueLbFt_{0,500,...,9000}RPM — engine torque curve (lb-ft)
@export var torque_curve_lbft: Array = [33.599998, 44.799999, 67.199997, 89.599998, 112.0, 123.199997, 134.399994, 134.399994, 136.639999, 120.959999, 107.071999, 99.007996, 91.839996, 85.119995, 77.951996, 71.231995, 58.239998, 44.799999, 0.0]
# Wheels EWheel_FL/FR/RR/RL (identical grips/lock; radii differ per axle)
@export var wheel_peak_grip: float = 0.73          # fPeakGrip (all wheels)
@export var wheel_radius_front: float = 0.25       # fWheelRadius FL/FR
@export var wheel_radius_rear: float = 0.40        # fWheelRadius RR/RL
@export var steering_lock_front: float = 1.05      # fMaxSteeringLock FL/FR (rad, visual steer)

# --- debugtweakables.xml ---
@export var gravity_scale: float = 2.0             # Gameplay/Gravity_Scale
@export var downhill_mode: bool = true             # Controls/Downhill_Mode
@export var minimum_speed_kmh: float = 40.0        # Controls/Minimum_Speed
@export var kick_speed_kmh: float = 15.0           # Controls/Kick_Speed (tow restart speed)
@export var drift_angle_start: float = 0.20        # Powerup/Drift_Angle_Start (rad slip)
@export var drift_angle_stop: float = 0.20         # Powerup/Drift_Angle_Stop (rad slip)
@export var drift_speed_start_kmh: float = 15.0    # Powerup/Drift_Speed_Start
@export var drift_speed_stop_kmh: float = 5.0      # Powerup/Drift_Speed_Stop
@export var drift_forward_factor: float = 4.0      # Powerup/Drift_Forward_Factor (drift grip divisor)
@export var drift_speed_factor: float = 1.2        # Powerup/Drift_Speed_Factor (drift yaw multiplier)
@export var boost_force: float = 20.0              # Controls/Boost_Force (m/s^2 push)
@export var boost_time: float = 3.0                # Gameplay/Boost_Time (s)
@export var steer_rate: float = 1.15               # Controls/Steer_Rate (declared; smoothing uses soft steering)
@export var steer_exponent: float = 1.1            # Controls/Steer_Exponent (input shaping)
@export var ability_holdoff_time: float = 5.0      # Misc/Ability_Holdoff_Time (s, power-up cooldown)

# --- gameplaytweakables.xml ---
@export var nitro_top_up: float = 0.2              # RepPoints/NitroTopUp (fraction of meter)
@export var nitro_consumption_1: float = 5.0       # Nitro/Consumption1 (declared from source)
@export var nitro_consumption_2: float = 12.0      # Nitro/Consumption2 (nitro drain per s on 0..100 meter)
@export var drift_threshold: float = 7.0           # RepPoints/DriftThreshold (drift metres for boost)
@export var crash_duration_player: float = 0.8     # Crash/DurationPlayer (s)
@export var crash_minor_rot_vel: float = 5.0       # Crash/MinorTriggerRotVel (rad/s)
@export var crash_major_rot_vel: float = 6.0       # Crash/MajorTriggerRotVel (rad/s)
@export var crash_minor_snap_vehicle: float = 920.0   # Crash/MinorTriggerSnapVehicle
@export var crash_minor_snap_no_vehicle: float = 1420.0 # Crash/MinorTriggerSnapNoVehicle
@export var crash_major_snap_vehicle: float = 1050.0  # Crash/MajorTriggerSnapVehicle
@export var crash_major_snap_no_vehicle: float = 2100.0 # Crash/MajorTriggerSnapNoVehicle

# --- poweruptweakables.xml (Boost item) + playerscoresystem.xml ---
@export var powerup_boost_duration: float = 15.0   # Duration/Boost (s)
@export var powerup_boost_effect: float = 1.5      # Effect/Boost (torque multiplier)
@export var score_drift_per_meter: float = 20.0    # ScoreCounterDrift/ScorePerMeter
@export var score_in_air_per_meter: float = 20.0   # ScoreCounterInAir/ScorePerMeter (declared)
@export var in_air_min_distance: float = 5.0       # ScoreCounterInAir/MinDistance (m)
@export var jump_points: float = 60.0              # RepPoints/JumpPoints

@export var cruise_mode: bool = true               # mirrors downhill_mode (auto-throttle toggle)
@export var controls_enabled: bool = false

const LBFT_TO_NM: float = 1.355817948              # unit conversion only
const KMH_TO_MS: float = 0.2777777778              # unit conversion only (1/3.6)
const GRAVITY_MS2: float = 9.81                    # unit constant, scaled by gravity_scale

# Public state (HUD polls this)
var forward_speed: float = 0.0
var speed_kmh: float = 0.0
var nitro_meter: float = 50.0                  # 0..100
var brake_in: bool = false
var drift_tier: int = 0
var drift_charge: float = 0.0                  # seconds held this drift
var is_drifting: bool = false
var is_boosting: bool = false
var on_road: bool = true
var score_points: int = 0
var ability_cooldown: float = 0.0
# --- Character / ability state (scripts/character_data.gd) ---
var character_id: String = "Red"
var ability_label: String = "SPEED\nBOOST"
var ability_display_name: String = "SPEED BOOST"
var ability_active: bool = false
var ability_cam_behind: float = 0.0   # CamBehindMod while its timer runs (chase_camera reads this)
var ability_charges: int = 1
var ability_shake_seq: int = 0        # incremented on ability explosions (chase_camera reads this)
var ability_shake_amount: float = 0.0
var brake_light_nodes: Array = []        # {light: OmniLight3D} invisible brake-glow emitters
const BRAKE_FAMILIES := {}               # empty: fallback positions lights from the body AABB
var drift_count: int = 0
var best_drift_tier: int = 0

# Virtual inputs from HUD touch buttons
var virt_steer: float = 0.0
var virt_drift: bool = false
var virt_nitro: bool = false

var _heading: Vector3 = Vector3(0, 0, -1)
var _vy: float = 0.0
var _steer_smooth: float = 0.0
var _drift_hold_time: float = 0.0
var _drift_was_held: bool = false
var _drift_engaged: bool = false   # drift actually engaged during this key hold
var _drift_distance: float = 0.0   # metres travelled while drifting this hold
var _yaw_rate: float = 0.0         # smoothed yaw rate (rad/s)
var _gear_idx: int = 0
var _gear_change_left: float = 0.0
var _engine_rpm: float = 0.0
var _air_distance: float = 0.0     # metres travelled while airborne
var _boost_time_left: float = 0.0
var _boost_accel_now: float = 0.0

var _crash_time_left: float = 0.0
var _crash_spin: float = 0.0
var _crash_cooldown: float = 0.0
var _air_time: float = 0.0
var _was_on_floor: bool = true
var _was_grounded: bool = false
var _air_carry: float = 0.0     # planar speed at take-off
## A landing holds the kart on the road for a moment so it does not bounce.
const LAND_SETTLE := 0.6   # seconds
const LAND_SNAP := 1.6     # metres
const LAUNCH_HOLD := 3.0   # seconds glued to the road after the slingshot
const ROAD_RIDE := 0.6     # kart origin above the road when rolling
var _settle := 0.0
var _glued := 0.0
## A kart left facing against the route swings back on its own (not while the
## player brakes, which is how to reverse on purpose).
const BACK_TURN := 2.8   # rad/s
const BACK_STOP := 30.0  # m/s^2 taken off the speed against the route
var _turning_back := false
var _road_n := Vector3.UP  # the road under the kart while it is glued
var _thrust_n: float = 1000.0
var _drag_k: float = 1.0
var launch_speed: float = LAUNCH_SPEED_MS  # set by the slingshot pull
var launch_yaw := 0.0  # radians off the road, set by the slingshot aim
var _launch_pending: bool = false
# The original kart is a rigid body: it leaves the road at crests and drops
# instead of being pulled down along them.
const LIFT_LOOKAHEAD := 0.12     # s of travel probed ahead
const LIFT_MARGIN := 0.3         # m the road must fall away below the free-flight path
const LIFT_TIME := 0.1           # s without ground snap after lifting off
var _lift_left: float = 0.0
# CCar::GetImpactCamShakeMod (damage.rs): impact speed change, capped at 2,
# decays 3 per second. The camera reads it.
var impact_shake: float = 0.0
# Crash tumble of the model only; the physics body keeps its course.
var _crash_side: float = 1.0
var _crash_roll: bool = false
var _was_on_wall: bool = false
# Ground following (no source values exist for these; tuned by measurement).
const RIDE_HEIGHT := 0.618       # root origin above the road
const GROUND_SNAP := 0.7         # how far the kart is pulled down to stay on the road
const GROUND_PROBE := 1.6        # ray length below the ride height
const KartStats := preload("res://scripts/kart_stats.gd")
# Off: a wall hit keeps only what move_and_slide leaves; nothing turns the
# nose along the wall or hands the speed back.
const WALL_GLANCE_ASSIST := false
# Off: horizontal speed lost in the air stays lost. On, it recovers AIR_KEEP of
# the take-off speed along the route.
const AIR_MOMENTUM_RECOVERY := false
# Anti-deadlock for the listed stretches only (test_track.UNSTICK_ZONES): below
# this speed the kart is eased back onto the route. Faster hits are untouched.
const UNSTICK_SPEED := 11.0       # m/s, the 40 km/h cruise floor
const UNSTICK_TURN := 2.0         # rad/s
# theme005: a near-vertical side face on a diving stretch is not road.
const DIVE_WALL_FALL := false
# Airborne: share of the take-off speed a wall cannot take away, and how fast
# it comes back, along the route.
const AIR_KEEP := 0.75
const AIR_RECOVER := 25.0
# Where the route dives steeper than this, a near-vertical face is a side wall
# to fall past, not road to stand on.
const DIVE_TANGENT_Y := -0.7
const DIVE_WALL_UP_Y := 0.3
# The original drive (CCar::Update, see the Rust port carsim.rs): a constant
# thrust up to Minimum_Speed, which is 40 m/s (not km/h), plus quadratic drag.
# Gravity does the rest on drops. False restores the gearbox model and the
# per-track speed limit.
const ORIGINAL_PACE := true
const CRUISE_SPEED_MS := 40.0    # m_fMinDesiredSpeed, every kart
const THRUST_MAX := 10000.0      # N, scaled by the Acceleration modifier
const DRAG_MAX := 1.0            # m_fDrag, scaled by the TopSpeed modifier
const DRAG_MIN := 0.9           # the Stunt karts list 0.1: 690 km/h downhill here
const LAUNCH_SPEED_MS := 40.0    # slingshot release (original: 30..50 by pull)
const WALL_MIN_UP_Y := 0.12      # surfaces up to ~83 deg from level are road, not wall
# Share of the speed scrubbed by cornering grip that goes back into forward
# speed: 0 = brakes hard in every turn, 1 = turning costs nothing.
const TURN_SPEED_KEEP := 0.72
const WALL_CRASHES := true       # head-on wall hits crash (spin / stop); rescue is manual (R)
const WALL_RIDE_DEGRADE := 0.1  # debugtweakables Wall_Ride_Degrade
const HEAD_ON_COS := 0.82        # steeper than ~55 deg into a wall still crashes
const HEAD_ON_MIN_PAST := 0.5  # route share along a wall needed to realign to it
const BOOST_OVER_LIMIT := 1.15   # nitro and drift boost over the track top speed
# Each power's own margin over the track top speed (our balance, not game data):
# short single bursts go highest, long or shielded powers less.
const POWER_TOP := {
	"chuck_dash": 1.6,      # Yellow: 1 s dash
	"speed_boost": 1.45,    # Red (Blue has 3 charges, see _power_top)
	"inflate_shield": 1.4,  # Orange
	"boomerang": 1.4,       # Green: has to catch it
	"smash": 1.35,          # Big Red
	"shield_float": 1.35,   # Pink
	"egg_projectile": 1.3,  # White, Moustache Pig
	"bomb": 1.3,            # Black
	"minion_defence": 1.25, # Helmet Pig
}
const POWER_TOP_HOLD := 1.0      # s the higher limit lasts after the push ends
# Hang glider over missing road.
# Road this far (m) under the kart counts as the track: a high jump flies above it
# and lands, only a stretch with nothing under it (or a floor much deeper) is a gap.
const GLIDE_ROAD_DEPTH := 70.0
const BANK_UP_Y := 0.87           # road tilted more than ~30 deg is a banked curve
const BANK_REACH := 1.6           # m looked ahead up the bank for its top edge
const BANK_SNAP := 1.6            # stronger hold on the road while banked
var _rail_i := -1          # spline sample while riding a loop, -1 otherwise
var _rail_t := 0.0
var _rail_end := 0
var _rail_side := 0.0
var _rail_speed := 0.0
var _rail_offset := Vector3.ZERO
## Automatic rescue: respawn on the road, dizzy and briefly invincible.
const RESCUE_CRASH_KMH := 100.0  # a major head-on wall crash at this speed or more
const RESCUE_DELAY := 0.35       # s of crash shown before the respawn
const RESCUE_OFF_TIME := 0.4     # s off the map
const RESCUE_STUCK_TIME := 1.2   # s without moving RESCUE_STUCK_DIST
const RESCUE_STUCK_DIST := 3.0   # m
const RESCUE_INVULN := 2.0       # s
const DAZE_TIME := 1.6           # s of stars and wobble
var _rescue_in := -1.0
var _off_time := 0.0
var _stuck_time := 0.0
var _stuck_at := Vector3.ZERO
var _safe_i := 0                 # last route sample driven on road
var _safe_other := Vector3.INF   # last spot on a branch or shortcut, INF on the main line
var _rescue_again := 0.0         # a second rescue soon after moves further ahead
var _rescue_blink := 0.0
var _daze_left := 0.0
var _daze_stars: Node3D = null
## Damage (ours: the source files only give each kart's fragility and the crash
## thresholds, no health). 0..100; every 25 is a phase with weaker stats.
const DAMAGE_MIN_IMPACT := 7.0    # m/s into the wall; softer scrapes do nothing
const DAMAGE_PER_MS := 1.2        # points per m/s above that
const DAMAGE_HIT_MAX := 38.0      # one crash: three of the worst wreck a kart without Strength
const DAMAGE_GAP := 1.0           # s: one collision counts once
const DAMAGE_RAM_MAJOR := 18.0    # rival, hazard or power hit
const DAMAGE_RAM_MINOR := 9.0
## Per phase 0..3: top speed, thrust and steering multipliers.
const DAMAGE_SPEED := [1.0, 0.95, 0.89, 0.82]
const DAMAGE_ACCEL := [1.0, 0.92, 0.84, 0.75]
const DAMAGE_STEER := [1.0, 0.97, 0.93, 0.87]
var damage := 0.0
var _damage_gap := 0.0
var _smoke: GPUParticles3D = null
var _scorched := false
const GLIDE_SIDE_SPEED := 14.0   # m/s the player can move across the route
const GLIDE_MAX_SIDE := 15.0     # m from the route line
const GLIDE_LOOKAHEAD := 25.0    # m along the route
const GLIDE_HEIGHT := 1.5        # m above the route line
var _power_mul: float = 1.0
var _power_left: float = 0.0
var _top_limit: float = 1000.0
var gliding: bool = false
var _glide_i: int = 0
var _glide_side: float = 0.0     # player-chosen offset to the right of the route
var _glider: Node3D = null
const LIMIT_BRAKE := 25.0        # m/s^2 used to ease back down to the limit
var _wheel_spin: float = 0.0
var _land_squash: float = 0.0
var _track: Node = null
# Autotest diagnostics (last physics frame values)
var _dbg_vf: float = 0.0
var _dbg_vr: float = 0.0
var _dbg_acc: float = 0.0
var _dbg_along_g: float = 0.0
var _dbg_top: float = 0.0
var _dbg_want_power: bool = false
var _dbg_grounded: bool = false

@onready var pivot: Node3D = $ModelPivot
@onready var sensor: Area3D = $SensorArea
var wheels: Dictionary = {}        # name -> steer Node3D
var wheel_spinners: Array = []     # nodes rotated around axle
var driver_root: Node3D = null
const DRIVER_HEIGHT := 0.9
## Where each driver sits along the kart (z in ModelPivot space, front is -Z):
## the middle of the flat cockpit floor measured on each chassis model. The
## height comes from the chassis itself (see _seat_driver).
const SEAT_Z := {
	"Red": 0.1, "Yellow": 0.0, "Blue": -0.25, "Black": -0.2, "White": -0.1,
	"Pink": 0.55, "Orange": 0.05, "Green": 0.0, "Big_Red": 0.45,
	"Moustache_Pig": 0.45, "King_Pig": 0.45, "Helmet_Pig": 0.45,
}
## Extra height for karts whose cockpit floor is a deep tub (Hal's body hides him).
const SEAT_LIFT := {"Green": 0.5}
## How far a driver's lowest point sinks below the cockpit floor, as a share of
## its own height (the models are round and have no body or feet).
const SEAT_SINK := 0.14
var _driver_y: float = DRIVER_HEIGHT
# Source effect emitters (scripts/source_fx_data.gd): group -> Array[GPUParticles3D]
var _fx_groups: Dictionary = {}
var _speedboost_was_on: bool = false
var _ability_fx_specs: Dictionary = {}
var _char: Dictionary = {}
var _driver_mats: Array = []
# Ability runtime timers (all durations/values from charxml params via _char)
var _ab_left: float = 0.0
var _accel_left: float = 0.0        # SpeedForce/BoostStrength as accel (force / mass)
var _accel_val: float = 0.0
var _steer_left: float = 0.0
var _steer_mul: float = 1.0
var _cam_left: float = 0.0
var _cam_mod: float = 0.0
var _invuln_left: float = 0.0
var _grav_mul: float = 1.0
var _grav_left: float = 0.0
var _downforce_mul: float = 1.0
var _speed_mul: float = 1.0
var _speed_mul_left: float = 0.0
var _ab_engine_mul: float = 1.0     # Chuck IntegrateScalar (kart-local, see activate_powerup)
var _king_left: float = 0.0
var _king_force_accel: float = 0.0
var _charges_left: int = 1
var _awaiting_refill: bool = false
var _shield_on: bool = false
var _inflate_mul: float = 1.0
var _pending_speed_add: float = 0.0
# Hal's tornado runs along the road ahead of him, circles there, then returns.
const TORNADO_OUT := 0.6    # s to get ahead
const TORNADO_SPIN := 1.6   # s spinning in front
const TORNADO_BACK := 0.8   # s to come back to Hal
const TORNADO_LEAD := 18.0  # m ahead along the road
const FX_SOFT_SIZE := 1.6     # m, biggest quad of a power effect
const FX_SOFT_AMOUNT := 0.25  # share of the source particle count
const BALL_SCALE := 0.6       # Bubbles' rolling ball (mesh is 5 m in radius at 1.45)
const BALL_RADIUS := 1.5
const BALL_CENTER := Vector3(0.0, 0.02, -0.2)
const SCRAPE_MIN_SPEED := 8.0  # m/s along the wall
const BOMB_HOVER := 2.4  # m over the kart
const BOMB_FUSE := 1.1   # s it can be seen before it goes off (source Duration is shorter)
var scraping := false          # rubbing a wall (sfx reads it)
var _scrape_left := 0.0
var _scrape_fx: Node3D
var _scrape_light: OmniLight3D
var _scrape_flash: Sprite3D
var _mark_gap := 0.0
var _projectiles: Array = []        # {node, kind, vel, left/age, params, fwd, spin}
var _shield_mesh: Node3D = null
var _bolder_node: Node3D = null
var _bolder_speedlines: Node3D = null
var _minion_orbit: Node3D = null
var _minion_nodes: Array = []
# Source power meshes (assets/effects/meshes, converted from EFFECTPAK
# fx_mesh/*.xgm + smackables *.xgm with abgtool). Imported ArrayMeshes carry
# no materials, so _add_mesh assigns the converted source textures per surface.
var _mesh_mat_cache: Dictionary = {}
var _king_rig: Node3D = null
var _king_fan_spin: Node3D = null
var _king_vy: float = 0.0
var _king_speed: float = 0.0
var _king_idx: int = 0  # track sample the flight is passing
var _king_t: float = 0.0  # metres past that sample
var _king_h: float = 0.0
var _king_offset := Vector3.ZERO
var _float_left: float = 0.0
var _pink_vy: float = 0.0
var _tunnel_node: Node3D = null
var _tunnel_base: Vector3 = Vector3.ZERO
var _quarter_node: Node3D = null
var _tunnel_phase: float = 0.0


func _ready() -> void:
	add_to_group("kart")
	# Steep hills and banked curves: up_direction follows the road (see
	# _follow_ground), so floor/wall angles are relative to the road surface.
	# The speed read back after moving is capped (see _physics_process), so
	# snap displacement never turns into speed.
	floor_snap_length = GROUND_SNAP
	floor_stop_on_slope = false
	floor_block_on_wall = false
	floor_max_angle = deg_to_rad(65.0)
	safe_margin = 0.05
	_ensure_input()
	_build_visuals()
	preload("res://scripts/blob_shadow.gd").add(self)
	add_child(preload("res://scripts/wind_streaks.gd").new())
	_track = get_tree().get_first_node_in_group("test_track")
	if sensor:
		sensor.area_entered.connect(_on_sensor_area_entered)
	_heading = -global_transform.basis.z
	_heading.y = 0.0
	_heading = _heading.normalized()


func _ensure_input() -> void:
	var defs: Dictionary = {
		"steer_left": [KEY_A, KEY_LEFT],
		"steer_right": [KEY_D, KEY_RIGHT],
		"throttle": [KEY_W, KEY_UP],
		"brake": [KEY_S, KEY_DOWN],
		"drift": [KEY_SPACE],
		"nitro": [KEY_SHIFT, KEY_E],
		"powerup": [KEY_F],
		"reset_kart": [KEY_R],
	}
	for action in defs.keys():
		if not InputMap.has_action(action):
			InputMap.add_action(action)
			for k in defs[action]:
				var ev := InputEventKey.new()
				ev.physical_keycode = k
				InputMap.action_add_event(action, ev)


func _mat(color: Color, rough: float = 0.75, emission: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	if emission > 0.0:
		m.emission_enabled = true
		m.emission = color
		m.emission_energy_multiplier = emission
	return m


func _build_visuals() -> void:
	# --- GLB chassis (kart_red_upgrade1): measured AABB 1.47 x 1.85 x 2.78,
	# tall end at glTF +Z... measured: tall/rear at local -Z after node rot,
	# i.e. GLB front faces +Z in glTF space -> rotate pivot child 180 so the
	# kart nose points along -Z (Godot forward). Accessory nodes in this pack
	# are baked at the origin, so only Chassis* meshes are shown; wheels and
	# driver are procedural (they animate: steer + spin), fitted in Stage 2.
	if _char.is_empty():
		_char = (preload("res://scripts/character_data.gd") as GDScript).call("by_id", character_id)
	var glb_path := str(_char.get("glb", "res://assets/karts/propios/kart_sskm_upgrade1.glb"))
	var inst := KartStats.chassis(character_id, glb_path)
	if inst:
		_install_chassis(inst)
	_make_wheels()
	_make_driver()
	_build_ability_visuals()
	_build_source_fx()


## Own karts (assets/karts/propios) carry their own wheels and a Seat marker.
## Physics and hitbox stay the original ones; only the visuals change: the
## model is fitted to the old kart footprint, its wheels spin and steer, and
## the procedural wheels are hidden.
var _own_wheels: Array = []   # {steer, spin, r, front}
var _own_seat: Variant = null # Vector3 in ModelPivot space
var _skid_root: Node3D = null
var _skid_wheels: Array = []   # per rear wheel: ribbon mesh + dust
var _skid_mat: StandardMaterial3D = null
var _skid_ready: bool = false
var _skid_tick: int = 0
const SKID_MAX_PTS := 400
const SKID_LIFE := 20.0
var _own_inst: Node3D = null  # visual GLB currently mounted
var _prev_fs: float = 0.0
var _acc_s: float = 0.0
var _chassis_aabb_size: Vector3 = Vector3.ZERO  # fitted kart body AABB size (used for brake light placement)
var _chassis_aabb_center: Vector3 = Vector3.ZERO  # pivot-space centre of that AABB
var _chassis_code: String = ""                  # GLB family code (kart_<code>_upgradeN.glb)


func _family_code(inst: Node3D) -> String:
	var base := str(inst.scene_file_path).get_file().get_basename()
	if not base.begins_with("kart_"):
		return ""
	var rest := base.trim_prefix("kart_")
	var at := rest.find("_upgrade")
	return rest.substr(0, at) if at > 0 else ""


func _store_chassis_body_box(inst: Node3D, body_box: AABB, has_body: bool, fallback: AABB) -> void:
	var src_box: AABB = body_box if has_body else fallback
	var pbox := AABB()
	var pfirst := true
	for i in 8:
		var corner: Vector3 = inst.transform * src_box.get_endpoint(i)
		if pfirst:
			pbox = AABB(corner, Vector3.ZERO)
			pfirst = false
		else:
			pbox = pbox.expand(corner)
	_chassis_aabb_size = pbox.size
	_chassis_aabb_center = pbox.get_center()


func _install_chassis(inst: Node3D) -> void:
	inst.name = "KartGLB"
	inst.rotation.y = PI
	inst.position = Vector3(0, -0.19, 0)
	_own_wheels.clear()
	_own_seat = null
	_own_inst = null
	if _skid_root != null:  # tyre marks belong to the previous chassis' wheels
		_skid_root.queue_free()
		_skid_root = null
	_skid_wheels.clear()
	_skid_ready = false
	pivot.add_child(inst)
	var box := AABB()
	var body_box := AABB()
	var first := true
	var body_first := true
	var inv := inst.global_transform.affine_inverse()
	var seat_local: Variant = null
	var seat_node := inst.find_child("Seat", true, false) as Node3D
	if seat_node:
		seat_local = inv * seat_node.global_transform.origin
	for mesh: MeshInstance3D in inst.find_children("*", "MeshInstance3D", true, false):
		if mesh.mesh == null:
			continue
		var a: AABB = (inv * mesh.global_transform) * mesh.get_aabb()
		box = a if first else box.merge(a)
		first = false
		if not str(mesh.name).begins_with("Wheel"):
			body_box = a if body_first else body_box.merge(a)
			body_first = false

	if not bool(inst.get_meta("own", false)):
		_store_chassis_body_box(inst, body_box, body_first, box)
		_hide_non_chassis(inst)
		_apply_wheel_visibility()
		_make_brake_lights()
		return

	var fit := 1.0
	if not first:
		fit = minf(1.0, minf(3.2 / maxf(box.size.z, 0.01), 2.0 / maxf(box.size.x, 0.01)))
	inst.scale = Vector3.ONE * fit
	inst.position = Vector3(0, -0.58, 0)  # wheels meet the road under the old hitbox

	# The GLBs already carry the offroad wheels fitted to each kart at its exact
	# axle positions: keep those meshes and only add steer/spin pivots so they
	# can turn and roll at runtime (no re-instantiation of the source wheel).
	for mesh: MeshInstance3D in inst.find_children("Wheel*", "MeshInstance3D", true, false):
		var parent := mesh.get_parent()
		var steer := Node3D.new()
		steer.name = "Steer_" + str(mesh.name)
		steer.position = mesh.position
		parent.add_child(steer)
		parent.remove_child(mesh)
		steer.add_child(mesh)
		mesh.position = Vector3.ZERO
		mesh.rotation = Vector3.ZERO
		mesh.scale = Vector3.ONE
		var ab := mesh.get_aabb()
		var r_local: float = maxf(maxf(ab.size.y, ab.size.z) * 0.5, 0.05)
		_own_wheels.append({"steer": steer, "spin": mesh, "r": r_local * fit,
				"front": str(mesh.name).begins_with("WheelF"),
				"rear": str(mesh.name).begins_with("WheelR")})

	_own_inst = inst
	KartStats.play_glb_anims(inst)
	if seat_local != null:
		_own_seat = inst.transform * (seat_local as Vector3)
	_apply_wheel_visibility()
	_make_brake_lights()

## Tread blocks around the tyre + three cream stripes on each sidewall: a plain tyre spinning looks
## frozen, these make the rolling readable at any speed and on every kart.
func _decorate_wheel(mesh: MeshInstance3D, _fit: float) -> void:
	var ab := mesh.get_aabb()
	var c := ab.get_center()
	var r: float = maxf(ab.size.y, ab.size.z) * 0.5
	var w: float = ab.size.x
	if r < 0.05 or w < 0.02:
		return
	if mesh.mesh != null and mesh.mesh.get_surface_count() > 0:
		for i in mesh.mesh.get_surface_count():
			var sm := mesh.mesh.surface_get_material(i)
			if sm != null and sm.resource_name.begins_with("FAN_"):
				return  # turbine wheel (boats, trains, aircraft): no tread blocks
	if mesh.mesh != null and mesh.mesh.get_faces().size() / 3 > 600:
		return  # a detailed downloaded tyre already shows its own tread
	var tread := StandardMaterial3D.new()
	tread.albedo_color = Color(0.30, 0.31, 0.34)
	tread.roughness = 0.9
	var stripe := StandardMaterial3D.new()
	stripe.albedo_color = Color(0.96, 0.93, 0.82)
	stripe.roughness = 0.6
	for i in 10:
		var a := TAU * i / 10.0
		var b := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(w * 0.62, r * 0.09, r * 0.20)
		b.mesh = bm
		b.material_override = tread
		b.transform = Transform3D(Basis(Vector3.RIGHT, a), c + Vector3(0.0, cos(a), sin(a)) * r * 0.98)
		mesh.add_child(b)
	for side in [-1.0, 1.0]:
		for i in 3:
			var a := TAU * i / 3.0 + 0.5
			var b := MeshInstance3D.new()
			var bm := BoxMesh.new()
			bm.size = Vector3(w * 0.05, r * 0.62, r * 0.13)
			b.mesh = bm
			b.material_override = stripe
			b.transform = Transform3D(Basis(Vector3.RIGHT, a), c + Vector3(side * w * 0.5, cos(a), sin(a)) * Vector3(1.0, r * 0.48, r * 0.48))
			mesh.add_child(b)


func _apply_wheel_visibility() -> void:
	for n in wheels.values():
		(n as Node3D).visible = _own_wheels.is_empty()


func _hide_non_chassis(n: Node) -> void:
	for c in n.get_children():
		if c.name.begins_with("Chassis"):
			if c is GeometryInstance3D:
				(c as GeometryInstance3D).visible = true
		elif c is GeometryInstance3D:
			(c as GeometryInstance3D).visible = false
		_hide_non_chassis(c)


func _make_wheels() -> void:
	# Positions fit the measured GLB bounds (width 1.47, length 2.78):
	# front axle z=-0.98 r=0.28, rear z=+0.98 r=0.38 (CarSpec wheel radii class).
	var defs: Array = [
		["WheelFL", Vector3(-0.70, -0.15, -0.98), 0.28, true],
		["WheelFR", Vector3(0.70, -0.15, -0.98), 0.28, true],
		["WheelRL", Vector3(-0.70, -0.05, 0.98), 0.38, false],
		["WheelRR", Vector3(0.70, -0.05, 0.98), 0.38, false],
	]
	for d in defs:
		var steer_node := Node3D.new()
		steer_node.name = d[0]
		steer_node.position = d[1]
		pivot.add_child(steer_node)
		var spinner := Node3D.new()
		spinner.name = "Spin"
		steer_node.add_child(spinner)
		var tire := MeshInstance3D.new()
		var cyl := CylinderMesh.new()
		cyl.top_radius = d[2]
		cyl.bottom_radius = d[2]
		cyl.height = 0.24
		cyl.radial_segments = 20
		tire.mesh = cyl
		tire.material_override = _mat(Color(0.08, 0.08, 0.09), 0.95)
		tire.rotation.z = PI / 2.0
		spinner.add_child(tire)
		var hub := MeshInstance3D.new()
		var hcyl := CylinderMesh.new()
		hcyl.top_radius = d[2] * 0.45
		hcyl.bottom_radius = d[2] * 0.45
		hcyl.height = 0.26
		hcyl.radial_segments = 12
		hub.mesh = hcyl
		hub.material_override = _mat(Color(0.85, 0.85, 0.88), 0.35)
		hub.rotation.z = PI / 2.0
		spinner.add_child(hub)
		wheels[d[0]] = steer_node
		wheel_spinners.append(spinner)
	_apply_wheel_visibility()


## Invisible neon-red brake glow at each design's rear lamp position: no mesh
## is drawn (the kart's own lamp stays visible); the light only glows red
## while braking and goes back off afterwards.
func _make_brake_lights() -> void:
	_clear_brake_lights()
	var fam: Dictionary = BRAKE_FAMILIES.get(_chassis_code, {})
	if not fam.is_empty() and _own_inst != null:
		# Emitter parented to the chassis in model space (rear face = -Z), so it
		# leans with the suspension and scales with the model fit like the body.
		var cx := float(fam["cx"])
		var cy := float(fam["cy"])
		var z := float(fam["z"])
		for side in [-1.0, 1.0]:
			var holder := Node3D.new()
			holder.name = "BrakeLight"
			holder.position = Vector3(float(side) * cx, cy, z - 0.03)  # just proud of the rear face
			_own_inst.add_child(holder)
			var light := OmniLight3D.new()
			light.name = "Glow"
			light.light_color = Color(1.0, 0.05, 0.05)
			light.omni_range = 3.5
			light.light_energy = 0.0
			light.position = Vector3(0.0, 0.0, -0.06)  # out behind the bumper
			holder.add_child(light)
			brake_light_nodes.append({"light": light})
		return

	# Fallback for GLBs without a measured lamp panel: body-only pivot-space
	# AABB, two emitters at the lower rear corners.
	var c := _chassis_aabb_center
	var half := _chassis_aabb_size * 0.5
	var side_factor := 0.78  # fraction of half-width, near the bumper corners
	var rear_factor := 0.95  # fraction of half-length, on the rear face
	var y := c.y - half.y * 0.80  # low on the body, not floating at mid-height
	var pos_left := Vector3(c.x - half.x * side_factor, y, c.z + half.z * rear_factor)
	var pos_right := Vector3(c.x + half.x * side_factor, y, c.z + half.z * rear_factor)

	for pos: Vector3 in [pos_left, pos_right]:
		var holder := Node3D.new()
		holder.name = "BrakeLight"
		holder.position = pos
		pivot.add_child(holder)
		var light := OmniLight3D.new()
		light.name = "Glow"
		light.light_color = Color(1.0, 0.05, 0.05)
		light.omni_range = 3.5
		light.light_energy = 0.0
		light.position = Vector3(0.0, 0.02, 0.06)
		holder.add_child(light)
		brake_light_nodes.append({"light": light})


func _clear_brake_lights() -> void:
	for b: Dictionary in brake_light_nodes:
		var l: Variant = b.get("light")
		if l == null or not is_instance_valid(l):
			continue
		var holder := (l as Node).get_parent()
		if holder != null and is_instance_valid(holder):
			if holder.get_parent() != null:
				holder.get_parent().remove_child(holder)
			holder.queue_free()
	brake_light_nodes.clear()


func _make_driver() -> void:
	driver_root = Node3D.new()
	driver_root.name = "Driver"
	driver_root.position = Vector3(0, DRIVER_HEIGHT, 0.35)
	pivot.add_child(driver_root)
	_seat_driver("Red")


## The racer's own model; the bird meshes look along +Z, the kart drives along -Z.
func _seat_driver(cid: String) -> void:
	var path := "res://assets/menu/bird_%s.glb" % cid.to_lower()
	if driver_root == null or not ResourceLoader.exists(path):
		return
	for old in driver_root.get_children():
		old.queue_free()
	var bird: Node3D = (load(path) as PackedScene).instantiate()
	bird.rotation.y = PI - 1.15  # head turned a little, so the face shows
	driver_root.add_child(bird)
	_fit_driver(bird, cid)
	# Unshaded in the menu scene; lit here so it reads as round from behind.
	for mesh: MeshInstance3D in bird.find_children("*", "MeshInstance3D", true, false):
		for i in mesh.mesh.get_surface_count():
			var lit := mesh.get_active_material(i).duplicate() as BaseMaterial3D
			lit.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL
			lit.roughness = 0.9
			lit.emission_enabled = true
			lit.emission_texture = lit.albedo_texture
			lit.emission_energy_multiplier = 0.3
			mesh.set_surface_override_material(i, lit)


## Sits the model in the cockpit: centred across the kart and at this driver's
## seat, its lowest point a little below the floor found under that spot.
func _fit_driver(bird: Node3D, cid: String) -> void:
	var seat_z: float = float(SEAT_Z.get(cid, 0.35))
	var floor_y := _cockpit_floor(seat_z) + float(SEAT_LIFT.get(cid, 0.0))
	if _own_seat != null:
		seat_z = (_own_seat as Vector3).z
		floor_y = (_own_seat as Vector3).y - 0.12
	var box := AABB()
	var first := true
	for mesh: MeshInstance3D in bird.find_children("*", "MeshInstance3D", true, false):
		var a: AABB = (bird.global_transform.affine_inverse() * mesh.global_transform) * mesh.get_aabb()
		box = a if first else box.merge(a)
		first = false
	if first:
		return
	# AABB in the bird's own (unrotated) space; turn it into driver_root space.
	var corners := PackedVector3Array()
	for i in 8:
		corners.append(bird.transform * box.get_endpoint(i))
	var lo := corners[0]
	var hi := corners[0]
	for c in corners:
		lo = lo.min(c)
		hi = hi.max(c)
	var height := hi.y - lo.y
	bird.position = Vector3(-(lo.x + hi.x) * 0.5, -lo.y - height * SEAT_SINK, -(lo.z + hi.z) * 0.5)
	driver_root.position = Vector3(0.0, floor_y, seat_z)
	_driver_y = floor_y


## Top of the chassis at x = 0 and the given z (ModelPivot space), found by a
## ray straight down through the chassis meshes. Falls back to the old height.
func _cockpit_floor(z: float) -> float:
	var best := -INF
	var to_pivot := pivot.global_transform.affine_inverse()
	for n in pivot.get_children():
		if not str(n.name).begins_with("KartGLB"):
			continue
		for mesh: MeshInstance3D in (n as Node).find_children("*", "MeshInstance3D", true, false):
			if not mesh.is_visible_in_tree() or mesh.mesh == null:
				continue
			var xf: Transform3D = to_pivot * mesh.global_transform
			var inv := xf.affine_inverse()
			var hit: Dictionary = mesh.mesh.generate_triangle_mesh().intersect_ray(
					inv * Vector3(0.0, 4.0, z), (inv.basis * Vector3.DOWN).normalized())
			if not hit.is_empty():
				best = maxf(best, (xf * (hit["position"] as Vector3)).y)
	return best if best > -INF else DRIVER_HEIGHT - 0.6


## --- Source effects (decoded XOX XMLs in scripts/source_fx_data.gd) ---
## Visuals only: physics constants/logic above are untouched. Mapping notes:
## - SpawnRate >= 0 = continuous (amount = rate x life); < 0 = one-shot burst
##   of abs(rate) particles, restarted by its trigger below.
## - Size/Scale semantics in the source engine are not documented in the data.
##   Raw Size x Scale gives 10-75 m quads for several emitters (kart is 2.8 m),
##   so large Scale values (>3) are read as deci-multipliers (x/10) and quad
##   dimensions are clamped to 12 m. Small scales (<=3) are used verbatim.
##   Negative scale signs (flip/shrink-through-zero in source) use abs().
## - Dampening <= 0 maps to 0 (source uses negative values for expanding dust).
func _build_source_fx() -> void:
	# preload (not the SourceFXData class_name) so headless runs work even
	# before the editor has refreshed the global script class cache.
	var data: Dictionary = (preload("res://scripts/source_fx_data.gd") as GDScript).call("sets")
	_ability_fx_specs = ((preload("res://scripts/ability_fx_data.gd") as GDScript).call("sets") as Dictionary).duplicate(true)
	for gname in _ability_fx_specs:
		for spec: Dictionary in _ability_fx_specs[gname]:
			spec["soft"] = true
	for gname in _ability_fx_specs.keys():
		data[gname] = _ability_fx_specs[gname]
	for group_name in data.keys():
		var arr: Array = []
		for spec in data[group_name]:
			var p: GPUParticles3D = _make_fx_emitter(spec)
			pivot.add_child(p)
			arr.append(p)
		_fx_groups[group_name] = arr


func _fx_factor(s: float) -> float:
	if s == 0.0:
		return 1.0
	var a: float = absf(s)
	return a if a <= 3.0 else a / 10.0


func _v3(a: Array) -> Vector3:
	return Vector3(float(a[0]), float(a[1]), float(a[2]))


func _make_fx_emitter(spec: Dictionary) -> GPUParticles3D:
	var tex: Texture2D = load("res://assets/effects/%s.png" % str(spec["tex"]))
	var life: float = maxf(float(spec["life"]), 0.05)
	var rate: float = float(spec["rate"])
	var burst: bool = rate < 0.0
	var size: Array = spec["size"]
	var scale_arr: Array = spec["scale"]
	var fsx: float = _fx_factor(float(scale_arr[0]))
	var fsy: float = _fx_factor(float(scale_arr[1]))
	var soft: bool = spec.get("soft", false)
	var cap: float = FX_SOFT_SIZE if soft else 12.0
	var qw: float = clampf(float(size[0]) * fsx, 0.02, cap)
	var qh: float = clampf(float(size[1]) * fsy, 0.02, cap)

	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if bool(spec["additive"]) else BaseMaterial3D.BLEND_MODE_MIX
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	mat.vertex_color_use_as_albedo = true
	mat.albedo_color = Color(1, 1, 1, 0.5 if soft else 1.0)
	# puffs that drift up to the camera fade out instead of covering the screen
	mat.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_ALPHA
	mat.distance_fade_min_distance = 4.0
	mat.distance_fade_max_distance = 9.0
	mat.albedo_texture = tex
	mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	var rows: int = int(spec["anim_rows"])
	var cols: int = int(spec["anim_cols"])
	var anim_speed: float = float(spec["anim_speed"])
	if rows * cols > 1:
		mat.particles_anim_enabled = true
		mat.particles_anim_h_frames = cols
		mat.particles_anim_v_frames = rows
		mat.particles_anim_loop = anim_speed > 1.0

	var quad := QuadMesh.new()
	quad.size = Vector2(qw, qh)
	quad.material = mat

	var pm := ParticleProcessMaterial.new()
	var pos: Vector3 = _v3(spec["pos"])
	var pos_delta: Vector3 = _v3(spec["pos_delta"])
	if pos_delta.length_squared() > 0.000001:
		pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
		pm.emission_box_extents = pos_delta.abs()
	var vel: Vector3 = _v3(spec["vel"])
	var vel_delta: Vector3 = _v3(spec["vel_delta"])
	var speed: float = vel.length()
	var delta_len: float = vel_delta.length()
	if speed > 0.01:
		pm.direction = vel / speed
		pm.spread = clampf(rad_to_deg(atan2(delta_len, speed)), 0.0, 90.0)
	elif delta_len > 0.01:
		pm.direction = Vector3.UP
		pm.spread = 90.0
	pm.initial_velocity_min = maxf(0.0, speed - delta_len)
	pm.initial_velocity_max = speed + delta_len
	pm.gravity = _v3(spec["acc"])
	var damp: float = float(spec["damp"])
	pm.damping_min = clampf(damp, 0.0, 8.0) if damp > 0.0 else 0.0
	pm.damping_max = pm.damping_min
	pm.particle_flag_align_y = bool(spec["vel_orient"])
	var rot: float = float(spec["rot"])
	var rot_delta: float = float(spec["rot_delta"])
	pm.angle_min = rot - rot_delta * 0.5
	pm.angle_max = rot + rot_delta * 0.5
	pm.lifetime_randomness = clampf(float(spec["life_delta"]) / life * 0.5, 0.0, 1.0)
	if anim_speed > 0.0 and rows * cols > 1:
		pm.anim_speed_min = anim_speed
		pm.anim_speed_max = anim_speed
	# Scale-over-life curve (uniform; Y-axis ratio, the dominant axis here).
	var end_arr: Variant = spec["scale_end"]
	if end_arr != null:
		var fey: float = _fx_factor(float((end_arr as Array)[1]))
		var ratio: float = clampf(fey / maxf(fsy, 0.001), 0.0, 1.3 if soft else 4.0)
		var mid_t: float = clampf(float(spec["scale_mid"]), 0.01, 1.0)
		var curve := Curve.new()
		curve.add_point(Vector2(0.0, 1.0))
		curve.add_point(Vector2(mid_t, ratio))
		curve.add_point(Vector2(1.0, ratio))
		var ct := CurveTexture.new()
		ct.curve = curve
		pm.scale_curve = ct
	# Colour ramp: Start -> Mid (at MidColourTime, plateau to MidColourTimeEnd) -> End.
	var grad := Gradient.new()
	var c0: Array = spec["c0"]
	var c1: Array = spec["c1"]
	var c2: Array = spec["c2"]
	var t1: float = clampf(float(spec["c1_t"]), 0.0, 1.0)
	grad.set_color(0, Color(float(c0[0]), float(c0[1]), float(c0[2]), float(c0[3])))
	grad.set_offset(0, 0.0)
	grad.set_color(1, Color(float(c2[0]), float(c2[1]), float(c2[2]), float(c2[3])))
	grad.set_offset(1, 1.0)
	grad.add_point(t1, Color(float(c1[0]), float(c1[1]), float(c1[2]), float(c1[3])))
	var t2v: Variant = spec["c1_t2"]
	if t2v != null:
		grad.add_point(clampf(float(t2v), t1, 1.0), Color(float(c1[0]), float(c1[1]), float(c1[2]), float(c1[3])))
	var gt := GradientTexture1D.new()
	gt.gradient = grad
	pm.color_ramp = gt

	var p := GPUParticles3D.new()
	p.name = "FX_%s" % str(spec["name"])
	p.amount = maxi(1, int(round(absf(rate) * life))) if not burst else maxi(1, int(round(-rate)))
	if soft:
		p.amount = maxi(1, int(round(p.amount * FX_SOFT_AMOUNT)))
	p.lifetime = life
	p.one_shot = burst
	if burst:
		p.explosiveness = 1.0
	p.position = pos
	p.process_material = pm
	p.draw_pass_1 = quad
	p.visibility_aabb = AABB(Vector3(-15, -15, -15), Vector3(30, 30, 30))
	p.emitting = false
	return p


func _set_group_emitting(group_name: String, on: bool) -> void:
	if not _fx_groups.has(group_name):
		return
	for node in _fx_groups[group_name]:
		(node as GPUParticles3D).emitting = on


func _restart_group(group_name: String) -> void:
	if not _fx_groups.has(group_name):
		return
	for node in _fx_groups[group_name]:
		(node as GPUParticles3D).restart()


## Attach a fresh copy of an ability FX group's emitters to any node
## (projectiles, explosion points). Returns the lifetime to keep it alive.
func _attach_fx(group_name: String, host: Node3D) -> float:
	if not _ability_fx_specs.has(group_name):
		return 0.5
	var life: float = 0.5
	for spec in _ability_fx_specs[group_name]:
		var p: GPUParticles3D = _make_fx_emitter(spec)
		p.emitting = true
		host.add_child(p)
		life = maxf(life, float(spec["life"]) * 2.0 + 0.5)
	return life


func _spawn_temp_fx(group_name: String, pos: Vector3) -> void:
	var host := Node3D.new()
	_world_root().add_child(host)
	host.global_position = pos
	var life: float = _attach_fx(group_name, host)
	_projectiles.append({"node": host, "kind": "fx_temp", "left": life})


func _world_root() -> Node:
	var root: Node = get_parent()
	if root == null:
		root = get_tree().current_scene
	return root


## --- Source ability meshes (EFFECTPAK fx_mesh/*.xgm converted to OBJ via
## abgtool; textures converted from the source .xgt files into the same
## folder). Godot's OBJ import leaves surfaces material-less, so materials
## are assigned here per surface: "solid" = lit prop, "alpha" = unshaded
## transparent FX layer (source MP_preMultiAlpha/BP_*DepthOff materials),
## "add" = unshaded additive (source MP_Additive/BP_Additive materials),
## "bubble" = transparent double-sided shield film. Particle positions and
## scales below are the ModelName emitters from the decoded ability FX XMLs
## (Size x _fx_factor(Scale), the same scale convention as _make_fx_emitter).
func _mesh_mat(tex: String, mode: String) -> StandardMaterial3D:
	var key := tex + "|" + mode
	if _mesh_mat_cache.has(key):
		return _mesh_mat_cache[key]
	var m := StandardMaterial3D.new()
	var tex_path := "res://assets/effects/meshes/%s.png" % tex
	if ResourceLoader.exists(tex_path):
		m.albedo_texture = load(tex_path)
	match mode:
		"solid":
			m.roughness = 0.75
		"alpha":
			m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
			m.cull_mode = BaseMaterial3D.CULL_DISABLED
		"add":
			m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
			m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
			m.cull_mode = BaseMaterial3D.CULL_DISABLED
		"bubble":
			m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			m.albedo_color = Color(1.0, 1.0, 1.0, 0.55)
			m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
			m.cull_mode = BaseMaterial3D.CULL_DISABLED
	_mesh_mat_cache[key] = m
	return m


## mats: [tex, mode] for a single-surface mesh, or [[tex, mode], ...] per surface.
func _add_mesh(parent: Node, obj_name: String, mats: Array, pos: Vector3, scl: Vector3) -> Node3D:
	var holder := Node3D.new()
	holder.position = pos
	holder.scale = scl
	parent.add_child(holder)
	var path := "res://assets/effects/meshes/%s.obj" % obj_name
	if not ResourceLoader.exists(path):
		push_warning("[POWERFX] missing mesh res://assets/effects/meshes/%s.obj" % obj_name)
		return holder
	var res: Resource = load(path)
	if res is Mesh:
		var mi := MeshInstance3D.new()
		mi.mesh = res as Mesh
		if not mats.is_empty() and mats[0] is Array:
			for si in (res as Mesh).get_surface_count():
				var pair: Array = mats[mini(si, mats.size() - 1)]
				mi.set_surface_override_material(si, _mesh_mat(str(pair[0]), str(pair[1])))
		elif not mats.is_empty():
			mi.material_override = _mesh_mat(str(mats[0]), str(mats[1]))
		holder.add_child(mi)
	elif res is PackedScene:
		holder.add_child((res as PackedScene).instantiate())
	return holder


## --- Ability visuals from source meshes: Stella shield bubble mesh
## (PinkAbility BubbleShield), BubblesBolder ball + speedlines (Orange),
## Helmet minion helmets (MinionPigHelmet.xgm), King Pig balloon/fan rig
## (KingPigAbility FanBlades/FanBladesCage/Balloon_Set_* emitters). ---
func _build_ability_visuals() -> void:
	# StellaShieldBubble_FX.xgm: 5.05 m bubble; scaled to ShieldRadius in
	# the shield_float branch (diameter = 2 x ShieldRadius).
	_shield_mesh = _add_mesh(pivot, "stellashieldbubble_fx",
		[["vfx_Bubble_IBL", "bubble"], ["vfx_StellaShield", "bubble"]],
		Vector3(0, 0.5, 0), Vector3.ONE)
	_shield_mesh.name = "ShieldBubble"
	_shield_mesh.visible = false
	# BubblesBolder.xgm (Orange): ball at source Size 1.45, speedlines layer
	# spins on X at the source ModelRotationVelocity 720 deg/s.
	_bolder_node = _make_ball()
	_bolder_node.name = "BubblesBolder"
	_bolder_node.position = Vector3(0, BALL_RADIUS - 0.618, 0)  # bottom on the road
	pivot.add_child(_bolder_node)
	_bolder_speedlines = _bolder_node.get_node("Lines")
	_bolder_node.visible = false
	# Helmet minions: MinionPigHelmet.xgm (CorporalPig_Helmet + ShieldBubble).
	_minion_orbit = Node3D.new()
	_minion_orbit.name = "MinionOrbit"
	pivot.add_child(_minion_orbit)
	for i in 3:
		var mn := _add_mesh(_minion_orbit, "minionpighelmet",
			[["Corporal_pig_d", "solid"], ["vfx_StellaShield", "bubble"]],
			Vector3.ZERO, Vector3.ONE)
		_minion_nodes.append(mn)
	_minion_orbit.visible = false
	_layout_minions()
	# King Pig rig (KingPigAbility): 4 balloon sets at the source emitter
	# positions (Scale 0.2 x _fx_factor(2) = 0.4), fan cage at (0,-0.5,0)
	# (0.8 x _fx_factor(5) = 0.4), spinning fan blades at (0,-0.6,0)
	# (0.5 x _fx_factor(5) = 0.25, ModelRotationVelocity y 2160 deg/s).
	_king_rig = Node3D.new()
	_king_rig.name = "KingRig"
	pivot.add_child(_king_rig)
	var balloon_pos: Array = [
		Vector3(-0.8, -0.65, 0.9), Vector3(-1.1, -0.65, -0.9),
		Vector3(0.8, -0.65, 0.9), Vector3(1.1, -0.65, -0.9)]
	for i in balloon_pos.size():
		var b := _add_mesh(_king_rig, "kingpigballoon", ["KingPigBalloon_IBL", "solid"],
			balloon_pos[i], Vector3.ONE * 0.4)
		b.rotation.y = deg_to_rad(30.0 if i % 2 == 0 else -30.0)  # ModelRotationVelocityDelta y 30
	_add_mesh(_king_rig, "kingpigfancage", ["vfx_KingBalloonFan", "solid"],
		Vector3(0, -0.5, 0), Vector3.ONE * 0.4)
	_king_fan_spin = Node3D.new()
	_king_fan_spin.name = "KingFanSpin"
	_king_fan_spin.position = Vector3(0, -0.6, 0)
	_king_rig.add_child(_king_fan_spin)
	_add_mesh(_king_fan_spin, "kingpigfan", ["vfx_KingBalloonFan", "solid"],
		Vector3.ZERO, Vector3.ONE * 0.25)
	_king_rig.visible = false


## Bubbles' inflated ball: "Spin" turns as it rolls, "Lines" are the speed lines.
func _make_ball() -> Node3D:
	var root := Node3D.new()
	var spin := Node3D.new()
	spin.name = "Spin"
	root.add_child(spin)
	_add_mesh(spin, "bubblesbolder", ["Orange_bird_d", "solid"], -BALL_CENTER * BALL_SCALE, Vector3.ONE * BALL_SCALE)
	var lines := _add_mesh(root, "bubblesbolder_speedlines", ["vfx_SpeedWindStrip_v2", "add"],
			-BALL_CENTER * BALL_SCALE, Vector3.ONE * BALL_SCALE)
	lines.name = "Lines"
	return root


## The kart is hidden while its driver is a ball.
var _ball_hid: Array = []
func _roll_ball(delta: float) -> void:
	var rolling: bool = _bolder_node != null and _bolder_node.visible
	if rolling and _ball_hid.is_empty():
		for child in pivot.get_children():
			if child is Node3D and child != _bolder_node and not child is GPUParticles3D and child.visible:
				child.visible = false
				_ball_hid.append(child)
	elif not rolling and not _ball_hid.is_empty():
		for child in _ball_hid:
			if is_instance_valid(child):
				child.visible = true
		_ball_hid.clear()
	if rolling:
		(_bolder_node.get_node("Spin") as Node3D).rotate_x(-forward_speed * delta / BALL_RADIUS)


## The same source meshes as the player's power, for a rival to wear.
func power_visual(kind: String, cid: String) -> Node3D:
	var root := Node3D.new()
	match kind:
		"speed_boost":
			_add_mesh(root, "redboostwindtunnel" if cid == "Red" else "boostwindtunnel",
					["vfx_SpeedWindStrip" if cid == "Red" else "vfx_SpeedWindStrip_v2", "add"], Vector3(0, 0.5, 2.0), Vector3.ONE)
		"chuck_dash":
			_add_mesh(root, "chuckboostwindtunnel", ["vfx_SpeedWindStrip_v2", "add"], Vector3(0, -0.1, 2.2), Vector3.ONE)
		"shield_float":
			_add_mesh(root, "stellashieldbubble_fx", [["vfx_Bubble_IBL", "bubble"], ["vfx_StellaShield", "bubble"]],
					Vector3(0, 0.5, 0), Vector3.ONE * 0.95)
		"inflate_shield":
			var ball := _make_ball()
			ball.name = "Ball"
			root.add_child(ball)
		"minion_defence":
			for i in 3:
				var at := Vector3(2.2, 0.8, 0).rotated(Vector3.UP, TAU * i / 3.0)
				_add_mesh(root, "minionpighelmet", [["Corporal_pig_d", "solid"], ["vfx_StellaShield", "bubble"]], at, Vector3.ONE)
		"king_wind":
			for at: Vector3 in [Vector3(-0.8, -0.3, 0.9), Vector3(-1.1, -0.3, -0.9), Vector3(0.8, -0.3, 0.9), Vector3(1.1, -0.3, -0.9)]:
				_add_mesh(root, "kingpigballoon", ["KingPigBalloon_IBL", "solid"], at, Vector3.ONE * 0.4)
			_add_mesh(root, "kingpigfancage", ["vfx_KingBalloonFan", "solid"], Vector3(0, -0.2, 0), Vector3.ONE * 0.4)
		"bomb":
			_add_mesh(root, "bombsbomb", ["Bomb_dif", "solid"], Vector3(0, BOMB_HOVER, 0), Vector3.ONE)
		"smash":
			for side in [-1.2, 1.2]:
				_add_mesh(root, "lightning_sm", ["vfx_Crown_IBL", "add"], Vector3(side, 2.2, 0), Vector3.ONE)
	return root


## What a rival throws: White's egg, Moustache's TNT or Hal's tornado.
func shot_visual(cid: String) -> Node3D:
	var holder := Node3D.new()
	if cid == "Green":
		_tornado_layers(holder, [], [])
	elif cid == "White":
		_add_mesh(holder, "matildaegg_whole", ["vfx_MatildaEgg", "solid"], Vector3.ZERO, Vector3.ONE)
		_attach_fx("white_flight", holder)
	else:
		_add_mesh(holder, "moustachepig_tnt", ["vfx_TNT_dif", "solid"], Vector3.ZERO, Vector3.ONE)
		_attach_fx("moustache_flight", holder)
	return holder


## Explosion of a rival's power, the same one the player's makes.
func power_burst(cid: String, at: Vector3) -> void:
	match cid:
		"Black": _burst_black(at)
		"White": _burst_white(at)
		"Moustache_Pig": _burst_moustache(at)
		"Big_Red": _burst_bigred(at)
		"Green": _spawn_temp_fx("hal_ability", at)


## Wind tunnel behind the kart for the speed powers (RedAbility
## WindTunnelFullCar / TheBluesAbility WindTunnel + QuarterShockwave /
## ChuckAbility WindTunnel emitters). One looping layer cycling backwards
## at the source emitter velocity; visibility gated in _update_visuals.
func _ensure_tunnel() -> void:
	var kind := str(_char.get("kind", ""))
	var mesh_name := ""
	var tex := ""
	var base_pos := Vector3(0, 0.5, 2.0)
	if kind == "speed_boost" and character_id == "Red":
		mesh_name = "redboostwindtunnel"
		tex = "vfx_SpeedWindStrip"
	elif kind == "speed_boost":
		mesh_name = "boostwindtunnel"
		tex = "vfx_SpeedWindStrip_v2"
	elif kind == "chuck_dash":
		mesh_name = "chuckboostwindtunnel"
		tex = "vfx_SpeedWindStrip_v2"
		base_pos = Vector3(0, -0.1, 2.2)
	if mesh_name == "":
		return
	if _tunnel_node and is_instance_valid(_tunnel_node) and str(_tunnel_node.get_meta("kind", "")) == character_id:
		return
	if _tunnel_node and is_instance_valid(_tunnel_node):
		_tunnel_node.queue_free()
	if _quarter_node and is_instance_valid(_quarter_node):
		_quarter_node.queue_free()
		_quarter_node = null
	_tunnel_node = _add_mesh(pivot, mesh_name, [tex, "add"], base_pos, Vector3.ONE)
	_tunnel_base = base_pos
	_tunnel_node.name = "AbilityTunnel"
	_tunnel_node.set_meta("kind", character_id)
	_tunnel_node.visible = false
	_tunnel_phase = 0.0
	if kind == "speed_boost" and character_id == "Blue":
		_quarter_node = _add_mesh(pivot, "quartershockwave", ["vfx_cloud_dif", "alpha"],
			Vector3(0, 0.5, 2.0), Vector3.ONE)
		_quarter_node.name = "QuarterShockwave"
		_quarter_node.visible = false


## Transient source-mesh burst (explosion shockwaves/domes, egg halves,
## TNT fragments, lightning). specs items:
## {mesh, mats, pos, scale, vel, angvel(deg/s), life, grow (end scale
## multiplier, 1 = static), gravity}
func _spawn_mesh_burst(pos: Vector3, specs: Array) -> void:
	var host := Node3D.new()
	_world_root().add_child(host)
	host.global_position = pos
	host.set_meta("kind", "mesh_burst")
	var parts: Array = []
	var life: float = 0.5
	for s in specs:
		var holder := _add_mesh(host, str(s["mesh"]), s.get("mats", []),
			s.get("pos", Vector3.ZERO), s["scale"])
		parts.append({"node": holder, "vel": s.get("vel", Vector3.ZERO),
			"angvel": s.get("angvel", Vector3.ZERO), "grow": float(s.get("grow", 1.0)),
			"s0": holder.scale, "gravity": bool(s.get("gravity", false))})
		life = maxf(life, float(s.get("life", 0.5)))
	_projectiles.append({"node": host, "kind": "mesh_burst", "left": life, "age": 0.0, "parts": parts})


func _rand_dir_up(amt: float) -> Vector3:
	return Vector3(randf_range(-amt, amt), amt, randf_range(-amt, amt))


## BlackAbility (highest): ShockwaveCloud + dome + BombShockwave ring.
## Bomb going off: a fireball from the source explosion flipbook turning to
## smoke, a flash, and the source shockwave ring on the ground.
func _burst_black(pos: Vector3, carried := false) -> void:
	var host := Node3D.new()
	# carried: the player's own blast travels with the kart, or it is left behind
	(self if carried else _world_root()).add_child(host)
	host.global_position = pos
	var flash := _boom_sprite("vfx_flareglow_flip", 7.0)
	flash.frame = 5
	flash.modulate = Color(1.0, 0.85, 0.45)
	host.add_child(flash)
	host.create_tween().tween_property(flash, "modulate:a", 0.0, 0.22)
	for i in 6:  # one big ball in the middle, five smaller ones around it
		var ball := _boom_sprite("vfx_explosion_v1_flip", 4.2 if i == 0 else 2.4)
		var out := Vector3.ZERO
		if i > 0:
			out = Vector3(1.7, 0.0, 0.0).rotated(Vector3.UP, TAU * i / 5.0) + Vector3.UP * (i % 2) * 0.9
		ball.position = out * 0.4
		ball.render_priority = 1 if i == 0 else 0
		host.add_child(ball)
		var life := 0.75 if i == 0 else 0.55 + 0.05 * i
		var tween := host.create_tween().set_parallel()
		tween.tween_property(ball, "frame", 15, life)
		tween.tween_property(ball, "position", out * 1.3, life).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
		tween.tween_property(ball, "pixel_size", ball.pixel_size * 1.35, life)
		tween.tween_property(ball, "modulate:a", 0.0, life * 0.35).set_delay(life * 0.65)
	_spawn_mesh_burst(pos, [{"mesh": "bombshockwave", "mats": ["vfx_cloud_dif", "alpha"],
			"pos": Vector3(0, -1.6, 0), "scale": Vector3.ONE * 0.6, "life": 0.45, "grow": 2.0}])
	host.create_tween().tween_callback(host.queue_free).set_delay(0.9)


## One 4x4 flipbook billboard, `size` metres a frame.
func _boom_sprite(tex: String, size: float) -> Sprite3D:
	var sprite := Sprite3D.new()
	sprite.texture = load("res://assets/effects/%s.png" % tex)
	sprite.hframes = 4
	sprite.vframes = 4
	sprite.pixel_size = size / (sprite.texture.get_width() / 4.0)
	sprite.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sprite.shaded = false
	return sprite


## WhiteAbilityImpact: MatildaEgg_Top/Bottom halves (vel up 10 +-20,
## rotvel y 360 / z -1080, life 2) + shockwave dome.
func _burst_white(pos: Vector3) -> void:
	var specs: Array = []
	for halves in ["matildaegg_top", "matildaegg_bottom"]:
		specs.append({"mesh": halves, "mats": ["vfx_MatildaEgg", "solid"],
			"pos": Vector3(0, 1, 0), "scale": Vector3.ONE,
			"vel": _rand_dir_up(20.0), "angvel": Vector3(0, 360, -1080),
			"life": 2.0, "gravity": true})
	specs.append({"mesh": "bombshockwavedome", "mats": ["vfx_cloud_dif_v2", "alpha"],
		"pos": Vector3(0.5, 0.5, 0.5), "scale": Vector3.ONE * 2.0, "life": 0.3, "grow": 1.5})
	_spawn_mesh_burst(pos, specs)


## MoustachePigAbilityImpact: dome + 8x smck_TNT_frag01 bits (vel up 20
## +-25, rotvel x 360 / z 1080, life 0.65) + BombShockwave ring.
func _burst_moustache(pos: Vector3) -> void:
	var specs: Array = [
		{"mesh": "bombshockwavedome", "mats": ["vfx_cloud_dif_v2", "alpha"],
			"pos": Vector3(0, 0.25, 0), "scale": Vector3.ONE * 1.5, "life": 0.3, "grow": 0.4},
		{"mesh": "bombshockwave", "mats": ["vfx_cloud_dif", "alpha"],
			"pos": Vector3(0, 0.15, 0), "scale": Vector3.ONE, "life": 0.5, "grow": 2.5}]
	for i in 8:
		specs.append({"mesh": "smcktntfrag01", "mats": ["wood_box", "solid"],
			"pos": Vector3.ZERO, "scale": Vector3.ONE * 1.15,
			"vel": Vector3(randf_range(-25.0, 25.0), randf_range(0.0, 45.0), randf_range(-25.0, 25.0)),
			"angvel": Vector3(360, 0, 1080) + Vector3(randf_range(-180.0, 180.0), randf_range(-180.0, 180.0), randf_range(-180.0, 180.0)),
			"life": 0.85, "gravity": true})
	_spawn_mesh_burst(pos, specs)


## BigRedAbilityImpact: Lightning + Lightning_sm bolts + BombShockwave
## WindStrips_Low ring (rotvel y 1080, life 0.5).
func _burst_bigred(pos: Vector3) -> void:
	_spawn_mesh_burst(pos, [
		{"mesh": "lightning", "mats": ["vfx_Crown_IBL", "add"],
			"pos": Vector3.ZERO, "scale": Vector3.ONE, "life": 0.5},
		{"mesh": "lightning_sm", "mats": ["vfx_Crown_IBL", "add"],
			"pos": Vector3(1.5, 3.0, 0.5), "scale": Vector3.ONE * 1.5, "life": 0.3},
		{"mesh": "lightning_sm", "mats": ["vfx_Crown_IBL", "add"],
			"pos": Vector3(-1.5, 3.0, -0.5), "scale": Vector3.ONE * 1.5, "life": 0.3},
		{"mesh": "bombshockwave", "mats": ["vfx_cloud_dif", "alpha"],
			"pos": Vector3.ZERO, "scale": Vector3.ONE * 0.4, "life": 0.5, "grow": 2.0,
			"angvel": Vector3(0, 1080, 0)}])


func _layout_minions() -> void:
	# ShieldRadius / ShieldElevation from Helmet_Pig params when selected;
	# defaults are those same source values (2.3 / 0.49).
	var radius: float = 2.3
	var elev: float = 0.49
	if not _char.is_empty() and str(_char.get("kind", "")) == "minion_defence":
		var prm: Dictionary = _char["params"]
		radius = float(prm.get("ShieldRadius", radius))
		elev = float(prm.get("ShieldElevation", elev))
	if _minion_orbit:
		_minion_orbit.position = Vector3(0, elev, 0)
	for i in _minion_nodes.size():
		var a: float = TAU * float(i) / float(maxi(_minion_nodes.size(), 1))
		(_minion_nodes[i] as Node3D).position = Vector3(cos(a) * radius, 0, sin(a) * radius)


func _reset_ability_state() -> void:
	_ab_left = 0.0
	_accel_left = 0.0
	_accel_val = 0.0
	_steer_left = 0.0
	_steer_mul = 1.0
	_cam_left = 0.0
	_cam_mod = 0.0
	ability_cam_behind = 0.0
	_invuln_left = 0.0
	_grav_mul = 1.0
	_grav_left = 0.0
	_downforce_mul = 1.0
	_speed_mul = 1.0
	_speed_mul_left = 0.0
	_ab_engine_mul = 1.0
	_king_left = 0.0
	_king_force_accel = 0.0
	_king_speed = 0.0
	_float_left = 0.0
	_pink_vy = 0.0
	_shield_on = false
	_inflate_mul = 1.0
	_pending_speed_add = 0.0
	ability_active = false
	_awaiting_refill = false
	_charges_left = int(_char.get("charges_max", 1))
	ability_charges = _charges_left
	for pr in _projectiles:
		if is_instance_valid(pr.get("node")):
			(pr["node"] as Node).queue_free()
	_projectiles.clear()
	if _shield_mesh:
		_shield_mesh.visible = false
	if _bolder_node:
		_bolder_node.visible = false
	if _minion_orbit:
		_minion_orbit.visible = false
	if _king_rig:
		_king_rig.visible = false
	if _tunnel_node:
		_tunnel_node.visible = false
	if _quarter_node:
		_quarter_node.visible = false


## Swap driver/kart to another character: apply its CarSpec scalars (torque
## curve + gears are identical in every spec, see character_data.gd), swap the
## GLB chassis, recolour the procedural driver. Collision box and the rest of
## the Stage-1 physics are untouched; only spec scalars change.
func set_character(cid: String) -> void:
	var data: Dictionary = (preload("res://scripts/character_data.gd") as GDScript).call("by_id", cid)
	if data.is_empty():
		return
	_char = data
	character_id = cid
	var spec: Dictionary = data["spec"]
	spec_mass = float(spec["mass"])
	spec_inertia = float(spec["inertia"])
	spec_drag = float(spec["drag"])
	spec_downforce = float(spec["downforce"])
	spec_torque_scalar = float(spec["torque_scalar"])
	spec_steering_speed_scale = float(spec["steering_speed_scale"])
	spec_soft_steering = float(spec["soft_steering"])
	spec_max_speed_steer_scale = float(spec["max_speed_steer_scale"])
	spec_sliding_ang_accel = float(spec["sliding_ang_accel"])
	spec_sliding_ang_vel = float(spec["sliding_ang_vel"])
	spec_fragility = float(spec["fragility"])
	spec_clutch_limit = float(spec["clutch_limit"])
	spec_engine_friction = float(spec["engine_friction"])
	spec_upper_rev_limit = float(spec["upper_rev_limit"])
	spec_shift_up_rpm = float(spec["shift_up_rpm"])
	spec_shift_down_rpm = float(spec["shift_down_rpm"])
	spec_first_shift_rpm = float(spec["first_shift_rpm"])
	spec_gear_change_time = float(spec["gear_change_time"])
	spec_final_drive = float(spec["final_drive"])
	spec_spin_scale = float(spec["spin_scale"])
	gear_ratios = [spec["gear1"], spec["gear2"], spec["gear3"], spec["gear4"], spec["gear5"], spec["gear6"]]
	wheel_peak_grip = float(spec["wheel_peak_grip"])
	wheel_radius_front = float(spec["wheel_radius_front"])
	wheel_radius_rear = float(spec["wheel_radius_rear"])
	steering_lock_front = float(spec["steering_lock_front"])
	ability_label = str(data.get("label", "ABILITY"))
	ability_display_name = ability_label.replace("\n", " ")
	# swap chassis GLB
	for c in pivot.get_children():
		if str(c.name).begins_with("KartGLB"):
			pivot.remove_child(c)
			c.queue_free()
	var glb_path := str(data.get("glb", ""))
	var inst := KartStats.chassis(cid, glb_path)
	if inst:
		_install_chassis(inst)
	_seat_driver(cid)
	# driver recolour (visual only)
	var dcol: Array = data.get("driver_color", [0.85, 0.12, 0.10])
	for m in _driver_mats:
		(m as StandardMaterial3D).albedo_color = Color(float(dcol[0]), float(dcol[1]), float(dcol[2]))
	_layout_minions()
	_reset_ability_state()
	print("[CHAR] selected %s (%s) mass=%s glb=%s fallback=%s" % [cid, str(data.get("ability_name", "")), spec["mass"], glb_path, str(data.get("glb_fallback"))])


func _physics_process(delta: float) -> void:
	if delta <= 0.0:
		return  # paused (time_scale 0): the maths below divides by delta
	_tick_rescue(delta)
	if _update_glider(delta):
		return
	_follow_ground(delta)
	if ORIGINAL_PACE and _launch_pending and controls_enabled:
		_launch_pending = false
		var mods: Dictionary = KartStats.level_mods(character_id)
		_thrust_n = THRUST_MAX * minf(float(mods.get("Acceleration", 0.1)), 1.0)
		_drag_k = DRAG_MAX * maxf(float(mods.get("TopSpeed", 1.0)), DRAG_MIN)
		var road: Vector3 = _heading
		if _track and _track.has_method("nearest_index"):  # a spawn can face off the route
			road = _track.tangents[_track.call("nearest_index", global_position)]
			road = road.rotated(Vector3.UP, launch_yaw)
			var flat := Vector3(road.x, 0.0, road.z)
			if flat.length_squared() > 0.001:
				_heading = flat.normalized()
		velocity = road * launch_speed
		_vy = velocity.y
	_lift_left = maxf(0.0, _lift_left - delta)
	impact_shake = maxf(0.0, impact_shake - 3.0 * delta)
	var grounded := is_on_floor() and not _on_dive_wall() and _lift_left <= 0.0 and _float_left <= 0.0
	# --- read inputs ---
	var steer_in: float = 0.0
	var throttle_in: bool = false
	var drift_held: bool = false
	var nitro_held: bool = false
	brake_in = false
	if controls_enabled:
		steer_in = Input.get_axis("steer_left", "steer_right") + virt_steer
		steer_in = clampf(steer_in, -1.0, 1.0)
		throttle_in = Input.is_action_pressed("throttle")
		brake_in = Input.is_action_pressed("brake")
		drift_held = Input.is_action_pressed("drift") or virt_drift
		nitro_held = Input.is_action_pressed("nitro") or virt_nitro
		if Input.is_action_just_pressed("powerup"):
			activate_powerup()
		if Input.is_action_just_pressed("reset_kart") and _king_left <= 0.0 and not is_wrecked():
			reset_to_road()
	# King Pig balloons: hands-off flight for Duration (4 s). Player inputs
	# (steering, throttle, brake, drift, nitro) are ignored; the kart
	# auto-steers along the road and holds the locked set speed until it
	# settles back to the ground (see king_wind in activate_powerup).
	if _king_left > 0.0:
		steer_in = 0.0  # CKingPigAbility ignores steering
		throttle_in = true
		brake_in = false
		drift_held = false
		nitro_held = false
	# Drift key: holding engages a powerslide; releasing after an engaged
	# drift grants the drift boost. No timing constant: engagement decides.
	if drift_held and not _drift_was_held:
		_drift_engaged = false
		_drift_distance = 0.0
		_drift_hold_time = 0.0
	if not drift_held and _drift_was_held:
		if grounded and _crash_time_left <= 0.0 and _king_left <= 0.0 and _drift_engaged:
			_release_drift()
	_drift_was_held = drift_held

	# --- state timers ---
	_crash_cooldown = maxf(0.0, _crash_cooldown - delta)
	var cd_before: float = ability_cooldown
	ability_cooldown = maxf(0.0, ability_cooldown - delta)
	if cd_before > 0.0 and ability_cooldown <= 0.0 and _awaiting_refill:
		_awaiting_refill = false
		_charges_left = int(_char.get("charges_max", 1))
		ability_charges = _charges_left
	_boost_time_left = maxf(0.0, _boost_time_left - delta)
	_accel_left = maxf(0.0, _accel_left - delta)
	_steer_left = maxf(0.0, _steer_left - delta)
	_cam_left = maxf(0.0, _cam_left - delta)
	ability_cam_behind = _cam_mod if _cam_left > 0.0 else 0.0
	_invuln_left = maxf(0.0, _invuln_left - delta)
	_grav_left = maxf(0.0, _grav_left - delta)
	if _grav_left <= 0.0:
		_grav_mul = 1.0
		_downforce_mul = 1.0
	_speed_mul_left = maxf(0.0, _speed_mul_left - delta)
	if _speed_mul_left <= 0.0:
		_speed_mul = 1.0
	_king_left = maxf(0.0, _king_left - delta)
	_king_vy = 0.0  # height comes from the track path, see _king_step
	_float_left = maxf(0.0, _float_left - delta)
	_pink_vy = _pink_vertical_speed() if _float_left > 0.0 else 0.0
	if _ab_left > 0.0:
		_ab_left -= delta
		if _ab_left <= 0.0:
			_end_ability()
	_gear_change_left = maxf(0.0, _gear_change_left - delta)
	if _crash_time_left > 0.0:
		_crash_time_left = maxf(0.0, _crash_time_left - delta)

	if _update_loop(delta, steer_in, nitro_held):
		return

	# --- steering (CarSpec soft steering / speed scales; Steer_Exponent shaping) ---
	var steer_shaped: float = signf(steer_in) * pow(absf(steer_in), steer_exponent)
	_steer_smooth = lerpf(_steer_smooth, steer_shaped, 1.0 - exp(-delta / spec_soft_steering))
	var speed_abs: float = absf(forward_speed)
	var reversing: bool = forward_speed < 0.0 and brake_in  # only a wanted reverse inverts
	var drift_speed_threshold_ms: float = (drift_speed_stop_kmh if _drift_engaged else drift_speed_start_kmh) * KMH_TO_MS
	var want_drift: bool = drift_held and grounded and speed_abs > drift_speed_threshold_ms and steer_in != 0.0 and _crash_time_left <= 0.0
	var speed_factor: float = spec_steering_speed_scale / (spec_steering_speed_scale + speed_abs / spec_max_speed_steer_scale)
	var yaw_target: float = _steer_smooth * spec_sliding_ang_vel * speed_factor \
			* float(DAMAGE_STEER[damage_phase()])
	if _steer_left > 0.0:
		yaw_target *= _steer_mul  # charxml SteeringMultiplier (Red/Blue 0.75)
	if want_drift:
		yaw_target *= drift_speed_factor
	if reversing:
		yaw_target = -yaw_target
	if _crash_time_left > 0.0:
		_yaw_rate = _crash_spin
		_crash_spin = move_toward(_crash_spin, 0.0, spec_sliding_ang_accel * delta)
	elif want_drift:
		_yaw_rate = move_toward(_yaw_rate, yaw_target, (spec_sliding_ang_accel / spec_inertia) * delta)
	else:
		_yaw_rate = yaw_target
	var route_dir := _route_to_return_to(grounded and not brake_in)
	if route_dir != Vector3.ZERO:
		var turn: float = _heading.signed_angle_to(route_dir, Vector3.UP)
		var side: float = -signf(turn)
		if absf(turn) > 2.4 and steer_in != 0.0:
			side = signf(steer_in)  # almost straight back: the player picks the side
		_yaw_rate = side * BACK_TURN
		var against: float = -velocity.dot(route_dir)
		if against > 0.0:
			velocity += route_dir * minf(against, BACK_STOP * delta)
	if absf(_yaw_rate) > 0.001 and (speed_abs > 0.0 or controls_enabled):
		_heading = _heading.rotated(Vector3.UP, -_yaw_rate * delta).normalized()

	# --- decompose velocity into forward/lateral (grounded: along slope basis) ---
	var up_ref: Vector3 = get_floor_normal() if grounded else Vector3.UP
	var fwd3: Vector3 = _heading - up_ref * _heading.dot(up_ref)
	fwd3 = fwd3.normalized() if fwd3.length_squared() > 0.001 else -global_transform.basis.z
	var right3: Vector3 = up_ref.cross(-fwd3).normalized()
	if right3.length_squared() < 0.001:
		right3 = global_transform.basis.x
	var vf: float = velocity.dot(fwd3)
	var vr: float = velocity.dot(right3)

	# --- road / offroad state ---
	on_road = true
	if _track and _track.has_method("is_on_road"):
		on_road = bool(_track.call("is_on_road", global_position))
	# Tyre grip limit (peakGrip x gravity, scaled by Gravity_Scale/DownForce):
	# caps lateral grip and braking with no invented rates. No top-speed or
	# off-road caps exist in the source data, so none are applied.
	# NOTE: three light-kart CarSpecs store NEGATIVE m_fDownForce (-0.7). Used
	# directly that makes the grip cap negative (impossible), so the magnitude
	# is the multiplier here; the sign convention is undocumented in the data.
	# Pink DownforceMultiplier (0.5) applies on top while her shield is up.
	var grip_accel_cap: float = wheel_peak_grip * GRAVITY_MS2 * gravity_scale * absf(spec_downforce) * _downforce_mul
	var nitro_on: bool = false
	if controls_enabled and nitro_held and nitro_meter > 0.0 and _crash_time_left <= 0.0 and grounded:
		nitro_on = true
		nitro_meter = maxf(0.0, nitro_meter - nitro_consumption_2 * delta)
	is_boosting = _boost_time_left > 0.0 or nitro_on or _accel_left > 0.0 or (_ab_left > 0.0 and str(_char.get("kind", "")) == "chuck_dash")

	# --- longitudinal forces (CarSpec torque curve / gears / drag) ---
	var engine_on: bool = controls_enabled and _crash_time_left <= 0.0
	_dbg_top = 0.0  # no source top-speed value; field kept for autotest harness
	_dbg_along_g = 0.0
	_dbg_acc = 0.0
	_dbg_want_power = false
	_dbg_grounded = grounded
	if grounded:
		if controls_enabled:
			# Slope gravity projected on the surface (Gravity_Scale 2.0;
			# Pink GravityMultiplier 0.75 while her shield is up).
			var gvec := Vector3(0, -GRAVITY_MS2 * gravity_scale * _grav_mul, 0)
			var along_g: float = (gvec - up_ref * gvec.dot(up_ref)).dot(fwd3)
			_dbg_along_g = along_g
			vf += along_g * delta
			if _pending_speed_add != 0.0:  # Hal boomerang catch (AddSpeedOnTrigger)
				vf += _pending_speed_add
				_pending_speed_add = 0.0
		else:
			vf = move_toward(vf, 0.0, grip_accel_cap * delta)  # parked: brake at grip limit
		var want_power: bool = engine_on and (cruise_mode or throttle_in or is_boosting or nitro_on)
		_dbg_want_power = want_power
		if want_power and not brake_in:
			var acc: float = _engine_accel(vf, nitro_on)
			if _accel_left > 0.0:
				acc = maxf(acc, _accel_val)  # ability SpeedForce/BoostStrength over mass
			if _speed_mul_left > 0.0:
				acc *= _speed_mul  # King_Pig SpeedMultiplier 1.15
			if _ab_engine_mul != 1.0:
				acc *= _ab_engine_mul  # Chuck IntegrateScalar 3 (kart-local)
			if _boost_time_left > 0.0:
				acc = maxf(acc, boost_force)
			if ORIGINAL_PACE:  # original thrust; powers push up to their own cap
				var hurt: float = DAMAGE_SPEED[damage_phase()]
				var pace: float = _track.race_pace if _track != null else 1.0
				var cruise: float = CRUISE_SPEED_MS * pace * hurt * (_speed_mul if _speed_mul_left > 0.0 else 1.0)
				# Gate on the whole speed: a kart sliding sideways is not slow.
				var travel: float = signf(vf) * Vector2(vf, vr).length()
				acc = _thrust_n * pace * clampf(cruise - travel, 0.01, 1.0) / spec_mass if travel < cruise else 0.0
				var power: bool = _accel_left > 0.0 or _ab_engine_mul > 1.0
				var cap: float = CRUISE_SPEED_MS * pace * hurt * (_power_top(str(_char.get("kind", ""))) if power else BOOST_OVER_LIMIT)
				if travel < cap:
					# Each power pushes with its own force (charxml SpeedForce /
					# BoostStrength); Boost_Force is only for nitro, pads and Chuck.
					if nitro_on or _boost_time_left > 0.0 or _ab_engine_mul > 1.0:
						acc = maxf(acc, boost_force)
					if _accel_left > 0.0:
						acc = maxf(acc, _accel_val)
			acc *= float(DAMAGE_ACCEL[damage_phase()])
			_dbg_acc = acc
			vf += acc * delta
			# Downhill_Mode floor at Controls/Minimum_Speed while on road.
			if downhill_mode and cruise_mode and on_road \
						and Vector2(vf, vr).length() < minimum_speed_kmh * KMH_TO_MS:
				vf = maxf(vf, minimum_speed_kmh * KMH_TO_MS)  # only a near-stopped kart
		if engine_on and brake_in:
			if vf > 0.0:
				vf = maxf(0.0, vf - grip_accel_cap * delta)
			else:
				vf -= _engine_accel(vf, false) * delta  # reverse drive (gear-1 torque)
		# Drag: quadratic CarSpec drag + linear engine friction (both source).
		if ORIGINAL_PACE:
			vf -= _drag_k * vf * absf(vf) / spec_mass * delta
		else:
			vf -= (spec_drag * vf * absf(vf) / spec_mass + spec_engine_friction * vf) * delta
		if _crash_time_left > 0.0:
			vf = move_toward(vf, 0.0, grip_accel_cap * delta)
		if _king_left > 0.0:
			vf = _king_speed  # locked set speed: slope/drag/throttle ignored in flight
	else:
		if _king_left > 0.0:
			_vy = _king_vy  # balloon lift holds altitude (see _king_vertical_speed)
			vf = _king_speed  # locked set speed while airborne
		elif _float_left > 0.0:
			_vy = _pink_vy  # Stella float holds FloatHeight (see _pink_vertical_speed)
			if _accel_left > 0.0:
				vf += _accel_val * delta  # her boost must still push while floating
		else:
			_vy -= GRAVITY_MS2 * gravity_scale * _grav_mul * delta
			if ORIGINAL_PACE:  # the body drag acts in the air too
				vf -= _drag_k * vf * absf(vf) / spec_mass * delta
				_vy -= _drag_k * _vy * absf(_vy) / spec_mass * delta

	# --- lateral grip / drift ---
	# Grip is an acceleration cap (peakGrip x gravity), lowered by
	# Drift_Forward_Factor while powersliding. Drift state comes from the
	# source slip-angle/speed thresholds; score is ScorePerMeter x distance.
	is_drifting = false
	if grounded and _crash_time_left <= 0.0:
		var slip: float = atan2(absf(vr), maxf(absf(vf), 1.0))
		if want_drift and slip > drift_angle_start:
			is_drifting = true
			_drift_engaged = true
			_drift_hold_time += delta
			drift_charge = _drift_hold_time
			var dist: float = Vector3(velocity.x, 0, velocity.z).length() * delta
			_drift_distance += dist
			score_points += int(score_drift_per_meter * dist)
		var lat_cap: float = grip_accel_cap
		if is_drifting or (want_drift and slip > drift_angle_stop):
			lat_cap /= drift_forward_factor
		else:
			_drift_hold_time = 0.0
			drift_charge = 0.0
		var vr_in: float = vr
		vr = move_toward(vr, 0.0, lat_cap * delta)
		if vf > 0.0 and not brake_in:
			vf = sqrt(vf * vf + (vr_in * vr_in - vr * vr) * TURN_SPEED_KEEP)
	elif not grounded:
		_air_time += delta
		_air_distance += Vector3(velocity.x, 0, velocity.z).length() * delta

	# Leaving a crest or ramp keeps the vertical speed the slope gave.
	if _was_grounded and not grounded and _king_left <= 0.0 and _float_left <= 0.0:
		_vy = velocity.y - GRAVITY_MS2 * gravity_scale * _grav_mul * delta
	_was_grounded = grounded
	floor_snap_length = 0.0 if not grounded else (BANK_SNAP if up_direction.y < BANK_UP_Y else GROUND_SNAP)
	_settle = maxf(0.0, _settle - delta)
	_glued = maxf(0.0, _glued - delta)
	if _settle > 0.0:
		floor_snap_length = LAND_SNAP

	# --- per-track top speed (ground and air; King Pig flight keeps its own) ---
	if not ORIGINAL_PACE and _king_left <= 0.0 and _track and _track.has_method("top_speed_kmh"):
		var limit: float = float(_track.call("top_speed_kmh")) * KMH_TO_MS \
				* KartStats.speed_factor(character_id)
		_power_left = maxf(0.0, _power_left - delta)
		var kind := str(_char.get("kind", ""))
		if _accel_left > 0.0 or (_ab_left > 0.0 and kind == "chuck_dash"):
			_power_mul = _power_top(kind)
			_power_left = POWER_TOP_HOLD
		var over := BOOST_OVER_LIMIT if is_boosting else 1.0
		if _power_left > 0.0:
			over = maxf(over, _power_mul)
		limit *= over
		# A zone factor raises the track limit; it does not stack with a boost.
		if _track.has_method("limit_factor"):
			var zone: float = float(_track.call("limit_factor", global_position))
			limit = maxf(limit, limit / over * zone)
		_top_limit = limit
		var planar := Vector2(vf, vr)
		if planar.length() > limit:
			planar = planar.limit_length(maxf(limit, planar.length() - LIMIT_BRAKE * delta))
			vf = planar.x
			vr = planar.y

	if _king_left <= 0.0:
		var held: Vector2 = _hold_on_track(fwd3, right3, vf, vr, not grounded)
		vf = held.x
		vr = held.y

	# --- recompose velocity and move ---
	var prev_velocity: Vector3 = velocity
	var prev_vy: float = _vy
	_dbg_vf = vf
	_dbg_vr = vr
	forward_speed = vf
	if _king_left > 0.0:
		# Autopilot flight velocity: clean horizontal travel along the
		# (auto-steered) heading at the locked set speed plus the balloon
		# vertical speed. The grounded slope-basis decomposition is
		# bypassed entirely, so no slope lateral slide is carried into
		# the flight and speed/height follow the source params only.
		_vy = _king_vy
		velocity = _heading * _king_speed + Vector3.UP * _vy
	elif grounded:
		if _float_left > 0.0:
			_vy = _pink_vy
			velocity = fwd3 * vf + right3 * vr + Vector3.UP * _vy
		else:
			_vy = -3.0
			# Tangential drive + small press into the slope; move_and_slide
			# cancels the normal component so the kart follows the surface.
			velocity = fwd3 * vf + right3 * vr - up_ref * 3.0
			var free: Vector3 = fwd3 * vf + right3 * vr
			if up_ref.y > 0.75 and _settle <= 0.0 and _road_falls_away(free):
				velocity = free
				_vy = free.y
				_lift_left = LIFT_TIME
				_was_grounded = false
				floor_snap_length = 0.0
	else:
		var fh: Vector3 = _heading
		var rh: Vector3 = Vector3.UP.cross(-fh).normalized()
		velocity = fh * vf + rh * vr
		velocity.y = _vy
	if _king_left > 0.0:
		# Balloon flight phases through everything and rides the track path.
		_king_step(delta)
	else:
		# Next frame decomposes the post-slide velocity, so walls kill speed.
		# The press into the road is not travel speed: counting it let a kart
		# scraping a wall gain speed every frame.
		var intended: float = velocity.length()
		if grounded and _float_left <= 0.0:
			intended = (velocity - up_ref * velocity.dot(up_ref)).length()
		var wanted: Vector3 = velocity
		move_and_slide()
		# Snap/depenetration displacement must never add speed.
		velocity = get_real_velocity().limit_length(intended)
		# Falling speed must not turn into ground speed above the track limit.
		if not ORIGINAL_PACE and _track and _track.has_method("top_speed_kmh"):
			var planar_out := Vector2(velocity.x, velocity.z).limit_length(
					maxf(_top_limit, float(_track.call("top_speed_kmh")) * KMH_TO_MS
						* KartStats.speed_factor(character_id) * BOOST_OVER_LIMIT))
			velocity.x = planar_out.x
			velocity.z = planar_out.y
		_free_snag(wanted, delta)
	if _settle > 0.0 and _king_left <= 0.0 and _float_left <= 0.0:
		_hold_landing()
	speed_kmh = Vector3(velocity.x, 0, velocity.z).length() * 3.6
	forward_speed = velocity.dot(fwd3)

	# --- landing (ScoreCounterInAir MinDistance + RepPoints JumpPoints) ---
	var now_grounded: bool = is_on_floor() and _king_left <= 0.0
	var landed_after: float = _air_time if now_grounded and not _was_on_floor else 0.0
	if now_grounded and not _was_on_floor:
		_land_squash = clampf(absf(prev_vy) / 18.0, 0.0, 1.0)
		if _air_distance >= in_air_min_distance:
			score_points += int(jump_points)
			announce.emit("AIRBORNE! +%d" % int(jump_points), Color(0.6, 0.95, 1.0))
		_air_time = 0.0
		_air_distance = 0.0
		_vy = -3.0
		if landed_after > 0.15:  # a real fall, not a seam in the mesh
			_settle = LAND_SETTLE
			up_direction = get_floor_normal()  # align at once, not over several frames
			_hold_landing()
	if not now_grounded and _was_on_floor:
		_air_time = 0.0
		_air_distance = 0.0
	_was_on_floor = now_grounded

	if _king_left <= 0.0:
		if WALL_GLANCE_ASSIST:
			_ride_walls(prev_velocity)
		if AIR_MOMENTUM_RECOVERY:
			_keep_air_momentum(prev_velocity, delta)
		_unstick(delta)

	# --- impact shake: walls and hard landings ---
	var touching_wall := false
	# Road contact is not an impact: only walls, and landing after real airtime.
	for i in get_slide_collision_count():
		var nrm_s: Vector3 = get_slide_collision(i).get_normal()
		var into: float = -prev_velocity.dot(nrm_s)
		var is_wall: bool = nrm_s.dot(up_direction) <= cos(floor_max_angle)
		if is_wall and into > 6.0 and not _was_on_wall:
			impact_shake = maxf(impact_shake, minf(0.5 * into, 2.0))
		elif not is_wall and landed_after > 0.35 and into > 14.0:
			# Hard landing: a lighter jolt than a wall.
			impact_shake = maxf(impact_shake, clampf((into - 14.0) / 12.0, 0.3, 1.0))
		if is_wall and into > DAMAGE_MIN_IMPACT and _invuln_left <= 0.0 and controls_enabled:
			take_damage(minf((into - DAMAGE_MIN_IMPACT) * DAMAGE_PER_MS, DAMAGE_HIT_MAX))
		touching_wall = touching_wall or is_wall
		if is_wall and nrm_s.y > -0.5 and (prev_velocity - nrm_s * prev_velocity.dot(nrm_s)).length() > SCRAPE_MIN_SPEED:
			_scrape_left = 0.15  # contacts come and go along a rough wall
			_place_scrape(get_slide_collision(i).get_position(), nrm_s, prev_velocity)
			_scratch_wall(get_slide_collision(i).get_position(), nrm_s, prev_velocity)
	_was_on_wall = touching_wall  # scraping along a wall shakes only once

	# --- crashes (wall impacts; Crash snap triggers / (mass x fragility)) ---
	if WALL_CRASHES and _king_left <= 0.0 and _crash_cooldown <= 0.0 and _crash_time_left <= 0.0 and _invuln_left <= 0.0:
		var floor_cos: float = cos(floor_max_angle)
		var minor_impact: float = crash_minor_snap_no_vehicle / (spec_mass * spec_fragility)
		var major_impact: float = crash_major_snap_no_vehicle / (spec_mass * spec_fragility)
		for i in get_slide_collision_count():
			var col := get_slide_collision(i)
			var nrm: Vector3 = col.get_normal()
			if nrm.dot(up_direction) > floor_cos:
				continue  # floor contact, not a crash (leaning walls do crash)
			var impact: float = -prev_velocity.dot(nrm)
			if impact >= minor_impact and not _on_shortcut():
				_start_crash(nrm, prev_velocity, impact >= major_impact)
				if impact >= major_impact and _is_head_on(prev_velocity, nrm) \
						and prev_velocity.length() >= RESCUE_CRASH_KMH * KMH_TO_MS:
					_rescue_in = RESCUE_DELAY
				break
	# No automatic tow: the source data has no tow duration (TowThreshold is
	# a RepPoints value), so rescue is manual via reset_to_road (R key).

	_scrape_left = maxf(0.0, _scrape_left - delta)
	scraping = _scrape_left > 0.0 and controls_enabled and _crash_time_left <= 0.0
	if _scrape_fx:
		for p in _scrape_fx.get_children():
			if p is GPUParticles3D:
				(p as GPUParticles3D).emitting = scraping
		# the contact point flickers, lights the wall and rattles the view
		_scrape_light.visible = scraping
		_scrape_flash.visible = scraping
		if scraping:
			_scrape_light.light_energy = randf_range(2.0, 4.5)
			_scrape_flash.frame = randi_range(0, 15)
			_scrape_flash.pixel_size = randf_range(0.7, 1.3) * 4.0 / _scrape_flash.texture.get_width()
			impact_shake = maxf(impact_shake, 0.3)
	_mark_gap = maxf(0.0, _mark_gap - delta)
	_tick_projectiles(delta)
	_align_body(delta, now_grounded)
	_update_visuals(delta, steer_in)


## Scratches left on the wall: a bright streak over a dark one, fading away.
func _scratch_wall(at: Vector3, normal: Vector3, travel: Vector3) -> void:
	if _mark_gap > 0.0 or _crash_time_left > 0.0:
		return
	_mark_gap = 0.04
	var along := (travel - normal * travel.dot(normal)).normalized()
	var up := normal.cross(along).normalized()
	var basis := Basis(along, up, along.cross(up))
	var holder := Node3D.new()
	_world_root().add_child(holder)
	holder.global_transform = Transform3D(basis, at + normal * 0.06)
	for layer: Array in [[Vector2(1.6, 0.42), Color(0.06, 0.04, 0.03, 0.85), 0.0], [Vector2(1.3, 0.12), Color(1.0, 0.82, 0.45, 0.9), 0.01]]:
		var mat := StandardMaterial3D.new()
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		mat.albedo_color = layer[1]
		mat.albedo_texture = load("res://assets/effects/vfx_spark.png")
		var quad := QuadMesh.new()
		quad.size = layer[0]
		# the spark texture is a vertical streak: lay it along the wall
		quad.size = Vector2(quad.size.y, quad.size.x)
		quad.material = mat
		var mark := MeshInstance3D.new()
		mark.mesh = quad
		mark.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mark.position = Vector3(0.0, randf_range(-0.12, 0.12), layer[2] * (1.0 if basis.z.dot(normal) > 0.0 else -1.0))
		mark.rotation.z = PI / 2.0
		holder.add_child(mark)
		var tween := holder.create_tween()
		tween.tween_interval(1.6)
		tween.tween_property(mat, "albedo_color:a", 0.0, 0.8)
	holder.create_tween().tween_callback(holder.queue_free).set_delay(2.5)


## Sparks and smoke where the kart rubs, thrown backwards: the textures of the
## source kart-contact effect (surface_fx/kartcontact_kart.xml). The source has
## no effect of its own for walls.
func _place_scrape(at: Vector3, normal: Vector3, travel: Vector3) -> void:
	if _scrape_fx == null:
		_scrape_fx = Node3D.new()
		_scrape_fx.top_level = true
		add_child(_scrape_fx)
		_scrape_fx.add_child(_scrape_emitter("vfx_spark", 130, 0.45, Vector2(0.17, 0.95), 18.0, Color(1.0, 0.8, 0.35), true))
		_scrape_fx.add_child(_scrape_emitter("vfx_dust_puff", 22, 0.6, Vector2(1.2, 1.2), 4.0, Color(0.9, 0.84, 0.74, 0.65), false))
		_scrape_light = OmniLight3D.new()
		_scrape_light.light_color = Color(1.0, 0.6, 0.2)
		_scrape_light.omni_range = 5.0
		_scrape_fx.add_child(_scrape_light)
		_scrape_flash = _boom_sprite("vfx_flareglow_flip", 1.0)
		_scrape_flash.modulate = Color(1.0, 0.75, 0.3)
		_scrape_fx.add_child(_scrape_flash)
	var along := travel - normal * travel.dot(normal)
	_scrape_fx.global_transform = Transform3D(Basis.looking_at(along.normalized()), at + normal * 0.15)


func _scrape_emitter(tex: String, amount: int, life: float, size: Vector2, speed: float, color: Color, spark: bool) -> GPUParticles3D:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if spark else BaseMaterial3D.BLEND_MODE_MIX
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED if spark else BaseMaterial3D.BILLBOARD_PARTICLES
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.vertex_color_use_as_albedo = true
	mat.albedo_texture = load("res://assets/effects/%s.png" % tex)
	var quad := QuadMesh.new()
	quad.size = size
	quad.material = mat
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(0, 0.35, 1)  # +Z is behind the travel direction
	pm.spread = 25.0
	pm.initial_velocity_min = speed * 0.5
	pm.initial_velocity_max = speed
	pm.gravity = Vector3(0, -18.0 if spark else 2.0, 0)
	pm.color = color
	var fade := Gradient.new()
	fade.set_color(0, Color.WHITE)
	fade.set_color(1, Color(1, 1, 1, 0))
	var ramp := GradientTexture1D.new()
	ramp.gradient = fade
	pm.color_ramp = ramp
	var p := GPUParticles3D.new()
	p.amount = amount
	p.lifetime = life
	p.process_material = pm
	p.draw_pass_1 = quad
	p.visibility_aabb = AABB(Vector3(-15, -15, -15), Vector3(30, 30, 30))
	if spark:  # streaks along their own path
		p.transform_align = GPUParticles3D.TRANSFORM_ALIGN_Z_BILLBOARD_Y_TO_VELOCITY
	p.emitting = false
	return p


func _release_drift() -> void:
	# Drift boost uses the source Boost_Time/Boost_Force pair (the only boost
	# duration/force in the data) once the drift reaches DriftThreshold metres.
	if _drift_distance >= drift_threshold:
		_boost_time_left = maxf(_boost_time_left, boost_time)
		_boost_accel_now = boost_force
		drift_count += 1
		announce.emit("DRIFT BOOST!", Color(1.0, 0.65, 0.2))
	_drift_distance = 0.0
	_drift_hold_time = 0.0
	drift_charge = 0.0


## Loops: at the source gravity a kart cannot coast up a 200 m loop, and the
## inverted road reads as a wall. Inside the track's loop zones the kart is
## carried along the spline on the road surface; left/right still steers.
var _shortcut_rail: Dictionary = {}

func _rail_points() -> Array:
	return _track.samples if _shortcut_rail.is_empty() else _shortcut_rail.points

func _rail_up(i:int) -> Vector3:
	return _track.call("normal_at",i) if _shortcut_rail.is_empty() else _shortcut_rail.normals[i]

func _update_loop(delta: float, steer: float, nitro_held: bool) -> bool:
	if _track == null or _king_left > 0.0 or not controls_enabled:
		_rail_i = -1
		return false
	if _rail_i < 0:
		if not _track.has_method("loop_end"):
			return false
		_shortcut_rail={}
		var i: int = -1
		var end: int = -1
		if _track.get("shortcut_rails") is Array:
			for rail in _track.shortcut_rails:
				if global_position.distance_to(rail.points[0])>26.0: continue
				var best:=INF
				for k in range(mini(10,rail.points.size()-1)):
					var d:=global_position.distance_to(rail.points[k])
					if d<best and d<float(rail.widths[k])+1:
						best=d
						i=k
						end=rail.points.size()-1
						_shortcut_rail=rail
		if i<0:
			i=_track.call("nearest_index",global_position)
			end=_track.call("loop_end",i)
			if end<0 or global_position.distance_to(_track.samples[i])>float(_track.call("half_width",i))+4.0:
				return false
			if (_track.samples[i]-global_position).dot(_track.tangents[i])>0.0:
				i=maxi(i-1,0)
		var route:Array=_rail_points()
		_rail_i=i
		_rail_end=end
		var seg:Vector3=route[i+1]-route[i]
		_rail_t=clampf((global_position-route[i]).dot(seg)/seg.length_squared(),0,1)
		var at: Array = _rail_frame()
		_rail_side = (global_position - (at[0] as Vector3)).dot(at[3])
		_rail_offset = global_position - ((at[0] as Vector3) + (at[3] as Vector3) * _rail_side
				+ (at[2] as Vector3) * RIDE_HEIGHT)
		_rail_speed = velocity.length()

	var boosted: bool = _boost_time_left > 0.0 or _accel_left > 0.0
	if nitro_held and nitro_meter > 0.0 and _crash_time_left <= 0.0:
		nitro_meter = maxf(0.0, nitro_meter - nitro_consumption_2 * delta)
		boosted = true
	is_boosting = boosted
	var goal: float = CRUISE_SPEED_MS * float(DAMAGE_SPEED[damage_phase()]) \
			* (BOOST_OVER_LIMIT if boosted else 1.0)
	_rail_speed = move_toward(_rail_speed, goal, (25.0 if _rail_speed < goal else 8.0) * delta)

	var rail_path:=_rail_points()
	var left: float = _rail_speed * delta
	while left > 0.0:
		var length: float = maxf(rail_path[_rail_i].distance_to(rail_path[_rail_i + 1]), 0.01)
		var rest: float = (1.0 - _rail_t) * length
		if left < rest:
			_rail_t += left / length
			break
		left -= rest
		_rail_i += 1
		_rail_t = 0.0
		if _rail_i >= _rail_end:
			break
	var done: bool = _rail_i >= _rail_end
	if done:
		_rail_i = _rail_end - 1
		_rail_t = 1.0
	var frame: Array = _rail_frame()
	var fwd: Vector3 = frame[1]
	var up: Vector3 = frame[2]
	var right: Vector3 = frame[3]
	var side_max: float = float(_track.call("half_width", _rail_i) if _shortcut_rail.is_empty() else _shortcut_rail.widths[_rail_i]) * 0.7
	_rail_side = clampf(_rail_side + steer * GLIDE_SIDE_SPEED * delta, -side_max, side_max)
	var on_line: Vector3 = (frame[0] as Vector3) + right * _rail_side
	# Sit on the real surface where there is one (the spline floats a little).
	var q := PhysicsRayQueryParameters3D.create(on_line + up * 2.0, on_line - up * 3.0, 1, [get_rid()])
	var hit: Dictionary = get_world_3d().direct_space_state.intersect_ray(q)
	if not hit.is_empty() and not _shortcut_rail.get("flight",false):
		on_line = hit.position
	_rail_offset *= exp(-8.0 * delta)
	global_position = on_line + up * RIDE_HEIGHT + _rail_offset
	global_transform.basis = global_transform.basis.slerp(
			Basis(right, up, -fwd), 1.0 - exp(-14.0 * delta)).orthonormalized()

	velocity = fwd * _rail_speed
	var flat := Vector3(fwd.x, 0.0, fwd.z)
	if flat.length_squared() > 0.04:
		_heading = flat.normalized()
	up_direction = up
	_vy = velocity.y
	forward_speed = _rail_speed
	speed_kmh = _rail_speed * 3.6
	on_road = true
	is_drifting = false
	_drift_was_held = false
	_crash_time_left = maxf(0.0, _crash_time_left - delta)
	_was_grounded = true
	_was_on_floor = true
	_air_time = 0.0
	_air_distance = 0.0
	if done:
		_rail_i = -1
	_tick_projectiles(delta)
	_update_visuals(delta, steer)
	return true


## [position, forward, up, right] on a smooth curve through the spline.
func _rail_frame() -> Array:
	var s: Array = _rail_points()
	var i: int = _rail_i
	var p0: Vector3 = s[maxi(i - 1, 0)]
	var p1: Vector3 = s[i]
	var p2: Vector3 = s[i + 1]
	var p3: Vector3 = s[mini(i + 2, s.size() - 1)]
	var pos: Vector3 = p1.cubic_interpolate(p2, p0, p3, _rail_t)
	var next: Vector3 = p1.cubic_interpolate(p2, p0, p3, _rail_t + 0.05)
	var fwd: Vector3 = (next - pos).normalized()
	var n: Vector3 = (_rail_up(i) as Vector3).lerp(
			_rail_up(i+1), _rail_t)
	var right: Vector3 = fwd.cross(n).normalized()
	var up: Vector3 = right.cross(fwd).normalized()
	return [pos, fwd, up, right]


func _power_top(kind: String) -> float:
	if str(_char.get("id", "")) == "Blue":
		return 1.3  # three charges
	return float(POWER_TOP.get(kind, BOOST_OVER_LIMIT))


## Over a stretch with no road the hang glider opens, follows the route and
## closes above solid road. Returns true while it is flying the kart.
## 0 sound, 1..3 damaged, 4 wrecked.
func damage_phase() -> int:
	return mini(int(damage / 25.0), 3) if damage < 100.0 else 3


func is_wrecked() -> bool:
	return damage >= 100.0


## Fragile CarSpecs take more, the Strength upgrade up to 55 % less.
func take_damage(points: float) -> void:
	if points <= 0.0 or is_wrecked() or _damage_gap > 0.0:
		return
	_damage_gap = DAMAGE_GAP
	var id: String = KartStats.kart_id(character_id)
	var levels: int = KartStats.entries(id, "Strength").size()
	var armour: float = 0.55 * KartStats.level_of(id, "Strength") / maxf(levels - 1, 1.0) if levels > 0 else 0.0
	if _track != null and _track.has_method("damage_factor"):
		points *= _track.damage_factor()
	var before: int = damage_phase()
	damage = minf(100.0, damage + points * clampf(spec_fragility / 0.5, 0.5, 1.5) * (1.0 - armour))
	if is_wrecked():
		_wreck()
	elif damage_phase() > before:
		announce.emit(["", "DENTED!", "DAMAGED!", "ALMOST WRECKED!"][damage_phase()], Color(1.0, 0.6, 0.25))
	_show_damage()


## The kart blows up and only rolls to a stop until the race is restarted.
func _wreck() -> void:
	controls_enabled = false
	_rail_i = -1
	_rescue_in = -1.0
	_boost_time_left = 0.0
	_accel_left = 0.0
	is_boosting = false
	_spawn_temp_fx("black_ability", global_position)
	ability_shake_amount = 1.0
	ability_shake_seq += 1
	announce.emit("KART DESTROYED!", Color(1.0, 0.25, 0.2))
	wrecked.emit()


## Small dark puffs rising from the engine, kept low so the road stays visible.
func _make_smoke() -> GPUParticles3D:
	var smoke := GPUParticles3D.new()
	smoke.amount = 14
	smoke.lifetime = 0.7
	smoke.local_coords = true  # stays over the engine at any speed
	smoke.position = Vector3(0.0, 0.8, 0.0)
	smoke.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var move := ParticleProcessMaterial.new()
	move.direction = Vector3.UP
	move.spread = 20.0
	move.initial_velocity_min = 1.0
	move.initial_velocity_max = 1.8
	move.gravity = Vector3.ZERO
	move.scale_min = 0.5
	move.scale_max = 0.9
	var fade := Gradient.new()
	fade.set_color(0, Color(0.15, 0.15, 0.15, 0.75))
	fade.set_color(1, Color(0.45, 0.45, 0.45, 0.0))
	var ramp := GradientTexture1D.new()
	ramp.gradient = fade
	move.color_ramp = ramp
	smoke.process_material = move
	var look := StandardMaterial3D.new()
	look.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	look.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	look.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	look.vertex_color_use_as_albedo = true
	look.billboard_keep_scale = true
	look.albedo_texture = preload("res://assets/effects/vfx_dust_puff.png")
	var quad := QuadMesh.new()
	quad.size = Vector2(0.7, 0.7)
	quad.material = look
	smoke.draw_pass_1 = quad
	return smoke


## Smoke from the third phase on; a wreck is scorched.
func _show_damage() -> void:
	var smoking: bool = damage >= 50.0
	if smoking and _smoke == null and pivot:
		_smoke = _make_smoke()
		pivot.add_child(_smoke)
	elif not smoking and _smoke != null:
		_smoke.queue_free()
		_smoke = null
	if is_wrecked() != _scorched and pivot:
		_scorched = is_wrecked()
		var soot: StandardMaterial3D = null
		if _scorched:
			soot = StandardMaterial3D.new()
			soot.albedo_color = Color(0.05, 0.04, 0.03, 0.65)
			soot.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		for m in pivot.find_children("*", "MeshInstance3D", true, false):
			(m as MeshInstance3D).material_overlay = soot


## Watches for a hard crash, leaving the map and getting wedged.
func _tick_rescue(delta: float) -> void:
	_tick_daze(delta)
	_damage_gap = maxf(0.0, _damage_gap - delta)
	_rescue_again = maxf(0.0, _rescue_again - delta)
	if _track == null or not _track.has_method("has_road") or not controls_enabled \
			or _king_left > 0.0 or _rail_i >= 0:
		_rescue_in = -1.0
		_off_time = 0.0
		_stuck_time = 0.0
		_stuck_at = global_position
		if _rail_i >= 0:
			_safe_i = _rail_i
		return
	if _rescue_in >= 0.0:
		_rescue_in -= delta
		if _rescue_in < 0.0:
			_rescue()
		return
	var i: int = _track.call("nearest_index", global_position)
	var to_route: Vector3 = global_position - (_track.samples[i] as Vector3)
	# Off the map only when airborne, away from every route of the level and
	# with no ground at all below: shortcuts leave the main line by far.
	var off := false
	if not gliding and not is_on_floor() and _track.call("route_at", global_position, 12.0, 40.0).is_empty():
		var below := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP,
				global_position + Vector3.DOWN * GLIDE_ROAD_DEPTH, 1, [get_rid()])
		off = get_world_3d().direct_space_state.intersect_ray(below).is_empty()
	if off:
		_off_time += delta
	else:
		_off_time = 0.0
	# Progress along the route: the respawn goes here, never far back.
	var near: bool = Vector2(to_route.x, to_route.z).length() <= float(_track.call("half_width", i)) + 4.0 			and absf(to_route.y) < 15.0
	if _crash_time_left <= 0.0:
		if near:
			_safe_i = i
			_safe_other = Vector3.INF
		elif is_on_floor() and _on_other_route(i):
			_safe_other = global_position
	# Wedged: trying to drive and going nowhere.
	var trying: bool = (cruise_mode or Input.is_action_pressed("throttle")) \
			and not Input.is_action_pressed("brake")
	if not trying or gliding or _crash_time_left > 0.0 \
			or global_position.distance_to(_stuck_at) > RESCUE_STUCK_DIST:
		_stuck_at = global_position
		_stuck_time = 0.0
	else:
		_stuck_time += delta
	if _off_time >= RESCUE_OFF_TIME or _stuck_time >= RESCUE_STUCK_TIME:
		_rescue()


func _has_road_here(i: int) -> bool:
	return not _track.call("is_gap", i) and _track.call("has_road", i) and _track.call("has_road", i + 1)


## Past the road's edge where there is road: holes in the road belong to the
## hang glider, falling off the side belongs to the rescue.
func _off_the_side(i: int) -> bool:
	var lateral: float = absf((global_position - (_track.samples[i] as Vector3)).dot(_track.rights[i]))
	return _has_road_here(i) and lateral > float(_track.call("half_width", i)) + 1.0


## On a shortcut or branch: its walls are close to the road, so a hit there
## scrapes and damages but does not crash (the player asked for this).
func _on_shortcut() -> bool:
	if _track == null or not _track.has_method("nearest_index"):
		return false
	# the route closest to the kart is not the main line (shortcuts can run inside
	# the wide area of the main road, so being near the main line proves nothing)
	var hit: Dictionary = _track.call("route_at", global_position, 14.0, 12.0)
	if hit.is_empty():
		return false
	var p: Vector3 = hit["point"]
	var j: int = _track.call("nearest_index", p)
	return p.distance_to(_track.samples[j] as Vector3) > 8.0


## Driving (or jumping) along a branch or shortcut instead of the main line.
func _on_other_route(i: int) -> bool:
	var to: Vector3 = global_position - (_track.samples[i] as Vector3)
	if Vector2(to.x, to.z).length() <= float(_track.call("half_width", i)) + 4.0 and absf(to.y) < 15.0:
		return false
	return not _track.call("route_at", global_position, 8.0, 30.0).is_empty()


func _rescue() -> void:
	var last: int = _track.samples.size() - 1
	var branch: Dictionary = {}
	if _safe_other != Vector3.INF and _rescue_again <= 0.0:
		branch = _track.call("route_at", _safe_other, 12.0, 30.0)
	if branch.is_empty():
		var j: int = clampi(_safe_i + (3 if _rescue_again > 0.0 else 0), 0, last)
		while j < last and not _track.call("has_road", j):
			j += 1
		_safe_i = j
		global_position = _track.samples[j]
		reset_to_road()
	else:
		reset_to_road(_track.call("route_transform", branch))
	_safe_other = Vector3.INF
	_rescue_in = -1.0
	_off_time = 0.0
	_stuck_time = 0.0
	_stuck_at = global_position
	_rescue_again = 5.0
	_invuln_left = RESCUE_INVULN
	_rescue_blink = RESCUE_INVULN
	_daze_left = DAZE_TIME
	announce.emit("DIZZY!", Color(1.0, 0.9, 0.3))


## Stars circling the driver and a blink while the rescue invincibility lasts.
func _tick_daze(delta: float) -> void:
	_daze_left = maxf(0.0, _daze_left - delta)
	_rescue_blink = maxf(0.0, _rescue_blink - delta)
	if pivot:
		pivot.visible = _rescue_blink <= 0.0 or fmod(_rescue_blink, 0.2) > 0.07
	if _daze_left > 0.0 and _daze_stars == null:
		_daze_stars = Node3D.new()
		add_child(_daze_stars)
		for k in 3:
			var star := Sprite3D.new()
			star.texture = preload("res://assets/effects/vfx_star.png")
			star.billboard = BaseMaterial3D.BILLBOARD_ENABLED
			star.pixel_size = 0.004
			star.position = Vector3(cos(TAU * k / 3.0), 0.0, sin(TAU * k / 3.0)) * 0.7
			_daze_stars.add_child(star)
	if _daze_stars:
		_daze_stars.visible = _daze_left > 0.0
		_daze_stars.position = Vector3(0.0, 1.5, 0.0)
		_daze_stars.rotate_y(9.0 * delta)


var _flight: Dictionary = {}
var _flight_choice := 0.0

# Steer through a shared launch, then guide the last third onto the chosen deck.
func _custom_flight(delta: float) -> bool:
	if _flight.is_empty():
		if not controls_enabled: return false
		for zone in _track.custom_flights:
			var rel: Vector3 = global_position-zone.start
			var ahead := rel.dot(zone.axis)
			var limit: float = zone.half * (2.0 if zone.split else 1.0)
			if ahead < -.25 or ahead > 7.0 or absf(rel.y)>6.0 or absf(rel.dot(zone.side))>limit+1.0: continue
			if velocity.dot(zone.axis)<2.0: continue
			_flight=zone
			_flight_choice=rel.dot(zone.side)
			_glide_side=_flight_choice
			_set_gliding(true)
			_boost_time_left=0.0
			_accel_left=0.0
			is_boosting=false
			is_drifting=false
			_drift_was_held=false
			announce.emit("Elige izquierda o derecha" if zone.split else "ALA DELTA",Color("79ffd7"))
			break
	if _flight.is_empty(): return false
	var zone := _flight
	var axis:Vector3=zone.axis
	var side:Vector3=zone.side
	var speed:float=40.0*_track.race_pace
	var x:=maxf(0.,(global_position-Vector3(zone.start)).dot(axis))+speed*delta
	var t:=clampf(x/zone.length,0.,1.)
	var steer:=clampf(Input.get_axis("steer_left","steer_right")+virt_steer,-1.,1.)
	var span:float=zone.half*(2.0 if zone.split else .65)
	if not zone.split or t<.61:
		_flight_choice=clampf(_flight_choice+steer*GLIDE_SIDE_SPEED*delta,-span,span)
	var target:=_flight_choice
	if zone.split:
		target=lerpf(target,span if target>=0 else -span,smoothstep(.60,.96,t))
	_glide_side=move_toward(_glide_side,target,22.*delta)
	var pos:Vector3=zone.start.lerp(zone.end,t)+side*_glide_side
	pos.y+=RIDE_HEIGHT+(-.5*5.4*pow(zone.length/40.,2))*t*(t-1.)
	velocity=(pos-global_position)/maxf(delta,.0001)
	global_position=pos
	_heading=axis
	_vy=velocity.y
	up_direction=Vector3.UP
	forward_speed=speed
	speed_kmh=speed*3.6
	_was_on_floor=false
	_was_grounded=false
	_tick_projectiles(delta)
	_align_body(delta,false)
	_update_visuals(delta,steer)
	if t>=1.:
		_set_gliding(false)
		velocity=axis*speed+Vector3.DOWN*2.
		_vy=-2.
	return true


func _update_glider(delta: float) -> bool:
	if _track == null or not _track.has_method("has_road") or _king_left > 0.0 or _rail_i >= 0:
		_set_gliding(false)
		return false
	if _track.track_id.begins_with("custom:") and not _track.custom_flights.is_empty():
		if _custom_flight(delta): return true
		if not gliding: return false
	var count: int = _track.samples.size()
	var depth: float = _track.flight_floor_depth() if _track.has_method("flight_floor_depth") else GLIDE_ROAD_DEPTH
	var below := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP,
			global_position + Vector3.DOWN * depth, 1)
	below.exclude = [get_rid()]
	var road_below: bool = not get_world_3d().direct_space_state.intersect_ray(below).is_empty()
	if not gliding:
		var i: int = _track.call("nearest_index", global_position)
		# Over a listed hole the ledge far below must not keep the glider shut.
		var gap: bool = _track.has_method("is_gap") and _track.call("is_gap", i)
		if is_on_floor() or (road_below and not gap):
			return false
		if _on_other_route(i) or _off_the_side(i):
			return false  # _tick_rescue respawns on the road instead
		var fallen: bool = global_position.y < _track.samples[i].y - 10.0  # off the edge
		if not fallen and (i >= count - 1 or (_track.call("has_road", i) and _track.call("has_road", i + 1))):
			return false
		_glide_i = i
		_glide_side = (global_position - _track.samples[i]).dot(_track.rights[i])
		# Nothing that speeds the kart up survives into the flight.
		_boost_time_left = 0.0
		_accel_left = 0.0
		_power_left = 0.0
		is_boosting = false
		_drift_was_held = false
		is_drifting = false
		_set_gliding(true)
		announce.emit("GLIDER!", Color(0.55, 1.0, 0.85))
	while _glide_i < count - 1 and (_track.samples[_glide_i + 1] - global_position).dot(_track.tangents[_glide_i + 1]) < 0.0:
		_glide_i += 1
	if road_below and _track.call("has_road", _glide_i) and _track.call("has_road", _glide_i + 1) and _track.call("has_road", _glide_i + 2):
		_set_gliding(false)
		_vy = -3.0
		return false
	# Never aim at a route point already passed: over a long hole the kart would
	# circle back to it forever.
	var j := _glide_i
	# Lookahead is measured on the ground plane: the flight height alone must not
	# satisfy it and leave the aim point almost under the kart.
	while j < count - 1 and (Vector2(_track.samples[j].x - global_position.x,
			_track.samples[j].z - global_position.z).length() < GLIDE_LOOKAHEAD
			or (_track.samples[j] - global_position).dot(_track.tangents[j]) <= 0.0):
		j += 1
	# Left/right is the only control: it picks the line across the route.
	var steer: float = 0.0
	if controls_enabled:
		steer = clampf(Input.get_axis("steer_left", "steer_right") + virt_steer, -1.0, 1.0)
	var side_max: float = minf(GLIDE_MAX_SIDE, float(_track.call("half_width", j)) * 0.8)
	_glide_side = clampf(_glide_side + steer * GLIDE_SIDE_SPEED * delta, -side_max, side_max)
	var aim: Vector3 = _track.samples[j] + _track.rights[j] * _glide_side + Vector3.UP * GLIDE_HEIGHT
	var flat := Vector3(aim.x - global_position.x, 0.0, aim.z - global_position.z)
	var speed: float = float(_track.call("glide_speed_kmh")) * KMH_TO_MS
	if flat.length_squared() > 1.0:
		_heading = _heading.slerp(flat.normalized(), 1.0 - exp(-4.0 * delta)).normalized()
	# Climb or sink at the rate that reaches the aim point's height on arrival.
	var climb: float = (aim.y - global_position.y) * speed / maxf(flat.length(), 8.0)
	_vy = move_toward(velocity.y, clampf(climb, -30.0, 30.0), 60.0 * delta)
	velocity = _heading * speed + Vector3.UP * _vy
	forward_speed = speed
	speed_kmh = speed * 3.6
	global_position += velocity * delta  # no collisions in the air over a gap
	_was_on_floor = false
	_was_grounded = false
	up_direction = Vector3.UP
	_tick_projectiles(delta)
	_align_body(delta, false)
	_update_visuals(delta, steer)
	return true


func _set_gliding(on: bool) -> void:
	gliding = on
	if not on: _flight = {}
	if on and _glider == null:
		_glider = _make_glider()
		add_child(_glider)
	if _glider:
		_glider.visible = on


## Our own simple glider: a swept two-tone sail on two struts.
func _make_glider() -> Node3D:
	var root := Node3D.new()
	root.name = "Glider"
	var nose := Vector3(0, 2.5, -1.3)
	var keel := Vector3(0, 2.4, 0.7)
	for side in [-1.0, 1.0]:
		var tip := Vector3(2.6 * side, 2.15, 1.0)
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for v in [nose, tip, keel]:
			st.add_vertex(v)
		var sail := MeshInstance3D.new()
		sail.mesh = st.commit()
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.1, 0.75, 0.65) if side < 0.0 else Color(0.95, 0.95, 0.9)
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		sail.material_override = mat
		root.add_child(sail)
		var strut := MeshInstance3D.new()
		var rod := CylinderMesh.new()
		rod.top_radius = 0.04
		rod.bottom_radius = 0.04
		rod.height = 1.9
		strut.mesh = rod
		strut.position = Vector3(0.45 * side, 1.5, 0.0)
		strut.rotation = Vector3(0, 0, -0.45 * side)
		root.add_child(strut)
	return root


## The side edges of the track, flat or banked, are a plain invisible limit:
## the kart can drive the whole curve, and at the end of the surface only the
## speed going further out is removed. No bounce, no crash, no drop.
## Takes and returns (forward, lateral) speed.
func _hold_on_track(fwd: Vector3, right: Vector3, vf: float, vr: float, airborne: bool) -> Vector2:
	var keep := Vector2(vf, vr)
	if _track == null or not _track.has_method("nearest_index"):
		return keep
	var move: Vector3 = fwd * vf + right * vr
	var i: int = _track.call("nearest_index", global_position)
	# Outward = across the route, on whichever side the kart is moving to.
	var out: Vector3 = _track.rights[i]
	out -= up_direction * out.dot(up_direction)
	if out.length_squared() < 0.001:
		return keep
	out = out.normalized()
	if move.dot(out) < 0.0:
		out = -out
	var outward: float = move.dot(out)
	var probe: Vector3 = global_position + out * (BANK_REACH + outward * 0.08)
	if outward < 0.5 or _road_at(probe, airborne):
		return keep
	# A wall ahead at crash speed: hit it instead of being steered away.
	if WALL_CRASHES and outward >= crash_minor_snap_no_vehicle / (spec_mass * spec_fragility) \
			and _wall_between(global_position, probe):
		return keep
	# Already off the route's surface (a real gap): leave it to the glider.
	if not _road_at(global_position, airborne):
		return keep
	var along: Vector3 = move - out * outward
	if along.length_squared() < 1.0:
		return keep
	along = along.normalized() * move.length()
	var flat := Vector3(along.x, 0.0, along.z)
	if flat.length_squared() > 1.0:
		# Turn the nose gradually: snapping it reads as a jolt.
		_heading = _heading.slerp(flat.normalized(),
				1.0 - exp(-10.0 * get_physics_process_delta_time())).normalized()
	return Vector2(along.dot(fwd), along.dot(right))


func _wall_between(from: Vector3, to: Vector3) -> bool:
	var lift: Vector3 = up_direction * 0.3
	var q := PhysicsRayQueryParameters3D.create(from + lift, to + lift, 1, [get_rid()])
	var hit: Dictionary = get_world_3d().direct_space_state.intersect_ray(q)
	return not hit.is_empty() and (hit.normal as Vector3).dot(up_direction) <= cos(floor_max_angle)


## True if there is drivable surface under this point (along the kart's up).
func _road_at(pos: Vector3, airborne: bool) -> bool:
	var depth: float = 25.0 if airborne else RIDE_HEIGHT + 2.5
	var q := PhysicsRayQueryParameters3D.create(pos + up_direction * 1.5,
			pos - up_direction * depth, 1)
	q.exclude = [get_rid()]
	var hit: Dictionary = get_world_3d().direct_space_state.intersect_ray(q)
	return not hit.is_empty() and (hit.normal as Vector3).y > WALL_MIN_UP_Y


## The collision mesh has edges that stop the kart dead on banked road. If it
## lost most of its speed while touching nothing but road, step over the edge.
func _free_snag(wanted: Vector3, delta: float) -> void:
	if wanted.length() < 6.0 or get_real_velocity().length() > wanted.length() * 0.6:
		return
	for i in get_slide_collision_count():
		var nrm: Vector3 = get_slide_collision(i).get_normal()
		if nrm.dot(up_direction) <= cos(floor_max_angle):
			return  # a real wall
	var along: Vector3 = wanted - up_direction * wanted.dot(up_direction)
	var motion: Vector3 = along * delta
	for lift in [0.15, 0.3, 0.5]:
		var raised: Transform3D = global_transform.translated(up_direction * lift)
		if not test_move(raised, motion):
			global_position = raised.origin + motion
			velocity = along
			return


## Off the ground a wall may stop the kart, and nothing drives it forward up
## there: give the take-off speed back along the route instead of dropping it.
func _keep_air_momentum(vel_before: Vector3, delta: float) -> void:
	if is_on_floor() and not _on_dive_wall():
		_air_carry = Vector2(velocity.x, velocity.z).length()
		return
	if _float_left > 0.0 or _track == null or not _track.has_method("nearest_index"):
		return
	_air_carry = maxf(_air_carry, Vector2(vel_before.x, vel_before.z).length())
	var planar := Vector2(velocity.x, velocity.z)
	var want: float = _air_carry * AIR_KEEP
	if planar.length() >= want:
		return
	var fwd: Vector3 = _track.tangents[_track.call("nearest_index", global_position)]
	planar = planar.move_toward(Vector2(fwd.x, fwd.z).normalized() * want, AIR_RECOVER * delta)
	velocity.x = planar.x
	velocity.z = planar.y


func _unstick(delta: float) -> void:
	if not controls_enabled or _crash_time_left > 0.0 or gliding:
		return
	if _track == null or not _track.has_method("unstick_zone") \
			or not _track.call("unstick_zone", global_position):
		return
	if Vector2(velocity.x, velocity.z).length() >= UNSTICK_SPEED:
		return
	var i: int = mini(_track.call("nearest_index", global_position) + 2, _track.samples.size() - 1)
	var to: Vector3 = _track.samples[i] - global_position
	to.y = 0.0
	if to.length_squared() < 1.0:
		return
	var turn: float = _heading.signed_angle_to(to.normalized(), Vector3.UP)
	_heading = _heading.rotated(Vector3.UP,
			clampf(turn, -UNSTICK_TURN * delta, UNSTICK_TURN * delta)).normalized()
	velocity.x = _heading.x * UNSTICK_SPEED
	velocity.z = _heading.z * UNSTICK_SPEED


func _on_dive_wall() -> bool:
	if not DIVE_WALL_FALL or not is_on_floor() or _track == null or not _track.has_method("nearest_index"):
		return false
	if get_floor_normal().y >= DIVE_WALL_UP_Y:
		return false
	return _track.tangents[_track.call("nearest_index", global_position)].y < DIVE_TANGENT_Y


## True when the kart drives into the surface rather than along it.
func _is_head_on(vel: Vector3, normal: Vector3) -> bool:
	var v := Vector3(vel.x, 0.0, vel.z)
	var n := Vector3(normal.x, 0.0, normal.z)
	if v.length_squared() < 1.0 or n.length_squared() < 0.01:
		return false
	return -v.normalized().dot(n.normalized()) > HEAD_ON_COS


## A glancing hit on a steep curve turns the kart along it instead of
## bouncing it: keep the speed (less Wall_Ride_Degrade) and follow the curve.
func _ride_walls(vel_before: Vector3) -> void:
	for i in get_slide_collision_count():
		var nrm: Vector3 = get_slide_collision(i).get_normal()
		if nrm.dot(up_direction) > cos(floor_max_angle) or nrm.y > WALL_MIN_UP_Y:
			continue  # road
		var n := Vector3(nrm.x, 0.0, nrm.z).normalized()
		var before := Vector3(vel_before.x, 0.0, vel_before.z)
		if n == Vector3.ZERO or before.dot(n) >= 0.0 or (WALL_CRASHES and _is_head_on(before, nrm)):
			continue
		var along := before.slide(n).normalized()
		if _track and _track.has_method("nearest_index"):
			var ti: int = _track.call("nearest_index", global_position)
			var fwd_t: Vector3 = _track.tangents[ti]
			var past: Vector3 = Vector3(fwd_t.x, 0.0, fwd_t.z).normalized().slide(n)
			# A face square across the route leaves almost nothing to follow, on
			# the hit and on every tick the kart then slides along it: turning to
			# either direction throws it sideways. Keep the heading and the plain
			# slide from move_and_slide.
			if past.length() < HEAD_ON_MIN_PAST:
				continue
			if _is_head_on(before, nrm):
				along = past.normalized()
		var speed: float = before.length() * (1.0 - WALL_RIDE_DEGRADE * -before.normalized().dot(n))
		velocity = along * speed + Vector3.UP * minf(velocity.y, 0.0)
		_heading = along
		forward_speed = speed
		return


## Tilt up_direction toward the road under the kart, so a steep or banked
## road stays "floor" instead of being hit as a wall.
## True when the road ahead drops under the path gravity alone would give.
func _road_falls_away(vel: Vector3) -> bool:
	var space := get_world_3d().direct_space_state
	var here := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP,
			global_position + Vector3.DOWN * 3.0, 1, [get_rid()])
	var now: Dictionary = space.intersect_ray(here)
	if now.is_empty():
		return false
	var t := LIFT_LOOKAHEAD
	var p: Vector3 = global_position + Vector3(vel.x, 0.0, vel.z) * t
	var free_y: float = global_position.y + vel.y * t \
			- 0.5 * GRAVITY_MS2 * gravity_scale * _grav_mul * t * t
	var ahead := PhysicsRayQueryParameters3D.create(Vector3(p.x, global_position.y + 6.0, p.z),
			Vector3(p.x, free_y - 20.0, p.z), 1, [get_rid()])
	var hit: Dictionary = space.intersect_ray(ahead)
	if hit.is_empty():
		return true
	var stuck_y: float = (hit.position as Vector3).y + global_position.y - (now.position as Vector3).y
	return free_y - stuck_y > LIFT_MARGIN


func _follow_ground(delta: float) -> void:
	var target := Vector3.UP
	var query := PhysicsRayQueryParameters3D.create(global_position + up_direction * 0.5,
			global_position - up_direction * (RIDE_HEIGHT + GROUND_PROBE), 1)
	query.exclude = [get_rid()]
	var hit: Dictionary = get_world_3d().direct_space_state.intersect_ray(query)
	if not hit.is_empty():
		var n: Vector3 = hit.normal
		# Ignore walls and sharp jumps in the normal (kerbs, mesh edges).
		if n.y > WALL_MIN_UP_Y and n.dot(up_direction) > 0.7:
			target = n
	# Avoid unstable cross products in slerp for almost parallel floor normals.
	var current_up := up_direction.normalized()
	var goal_up := target.normalized()
	var weight := 1.0 - exp(-15.0 * delta)
	if absf(current_up.dot(goal_up)) > 0.999:
		up_direction = current_up.lerp(goal_up, weight).normalized() if current_up.dot(goal_up) > 0 else goal_up
	else:
		up_direction = current_up.slerp(goal_up, weight).normalized()


## Keeps a kart that has just landed on the road: back onto it if it came off,
## and without the part of its speed that points away from it.
func _hold_landing() -> void:
	if _glued > 0.0:
		_stick_to_road()
	if not is_on_floor():
		apply_floor_snap()
	if is_on_floor():
		var away: float = velocity.dot(get_floor_normal())
		if away > 0.0:
			velocity -= get_floor_normal() * away


## The slingshot throws the kart at full speed onto slopes that drop away
## faster than it can fall: for the first moments it is put back on the road.
func hold_launch() -> void:
	_glued = LAUNCH_HOLD
	_settle = LAUNCH_HOLD
	var down := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP,
			global_position + Vector3.DOWN * 10.0, 1)
	down.exclude = [get_rid()]
	var under := get_world_3d().direct_space_state.intersect_ray(down)
	_road_n = Vector3.UP if under.is_empty() else (under.normal as Vector3)
	_stick_to_road()


func _stick_to_road() -> void:
	var ray := PhysicsRayQueryParameters3D.create(global_position + _road_n,
			global_position - _road_n * 12.0, 1)
	ray.exclude = [get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(ray)
	if hit.is_empty() or (hit.normal as Vector3).dot(_road_n) < 0.5:
		return  # a real gap or a wall: leave it be
	var normal: Vector3 = hit.normal
	_road_n = normal  # followed from frame to frame: some starts are 75 degrees
	up_direction = normal
	var gap: float = (global_position - (hit.position as Vector3)).dot(normal) - ROAD_RIDE
	if gap > 0.05:
		global_position -= normal * gap
		var speed := velocity.length()
		var along := velocity.slide(normal)
		if along.length() > 0.1:
			velocity = along.normalized() * speed
			_vy = velocity.y
	floor_snap_length = LAND_SNAP
	apply_floor_snap()


## The flat direction of the route while the kart has to turn back to it
## (from 100 degrees off until it is within 45), else zero.
func _route_to_return_to(allowed: bool) -> Vector3:
	if not allowed or not controls_enabled or _crash_time_left > 0.0 or _king_left > 0.0 			or _float_left > 0.0 or _track == null or not _track.has_method("nearest_index"):
		_turning_back = false
		return Vector3.ZERO
	var tangent: Vector3 = _track.tangents[_track.call("nearest_index", global_position)]
	var flat := Vector3(tangent.x, 0.0, tangent.z)
	if flat.length() < 0.3:
		return Vector3.ZERO  # vertical part of a loop
	flat = flat.normalized()
	var facing: float = _heading.dot(flat)
	if facing < -0.2:
		_turning_back = true
	elif facing > 0.7:
		_turning_back = false
	return flat if _turning_back else Vector3.ZERO


func _engine_accel(speed_ms: float, boosted: bool) -> float:
	# CarSpec drive: torque curve (lb-ft) x gear x final drive x TorqueScalar,
	# capped by ClutchLimit, delivered at the rear wheel radius. Gear shifts
	# use the source RPM thresholds and GearChangeTime (no torque mid-shift).
	var ratio: float = float(gear_ratios[_gear_idx]) * spec_final_drive
	_engine_rpm = absf(speed_ms) / wheel_radius_rear * ratio * 60.0 / TAU
	if _gear_change_left <= 0.0:
		var up_rpm: float = spec_first_shift_rpm if _gear_idx == 0 else spec_shift_up_rpm
		if _gear_idx < gear_ratios.size() - 1 and _engine_rpm > up_rpm:
			_gear_idx += 1
			_gear_change_left = spec_gear_change_time
		elif _gear_idx > 0 and _engine_rpm < spec_shift_down_rpm:
			_gear_idx -= 1
			_gear_change_left = spec_gear_change_time
	if _gear_change_left > 0.0 or _engine_rpm > spec_upper_rev_limit:
		return 0.0
	var wheel_torque_nm: float = _torque_at_rpm(_engine_rpm) * LBFT_TO_NM * spec_torque_scalar * ratio
	wheel_torque_nm = minf(wheel_torque_nm, spec_clutch_limit)
	if boosted:
		wheel_torque_nm *= powerup_boost_effect
	return wheel_torque_nm / wheel_radius_rear / spec_mass


func _torque_at_rpm(rpm: float) -> float:
	# Linear interpolation of the CarSpec torque curve (500 rpm samples).
	var n: int = torque_curve_lbft.size()
	var f: float = clampf(rpm / 500.0, 0.0, float(n - 1))
	var i: int = mini(int(floor(f)), n - 2)
	return lerpf(float(torque_curve_lbft[i]), float(torque_curve_lbft[i + 1]), f - float(i))


func _start_crash(normal: Vector3, vel: Vector3, major: bool) -> void:
	_crash_roll = major
	impact_shake = 2.0
	_crash_cooldown = crash_duration_player  # Crash/DurationPlayer
	_crash_time_left = crash_duration_player
	var side: float = signf(Vector3.UP.cross(vel).dot(normal))
	if side == 0.0:
		side = 1.0
	var rot_vel: float = crash_major_rot_vel if major else crash_minor_rot_vel
	# Every hard hit stuns; only a near head-on one also spins the kart.
	_crash_spin = side * rot_vel * spec_spin_scale if _is_head_on(vel, normal) else 0.0
	_crash_side = side
	_drift_hold_time = 0.0
	drift_tier = 0
	_restart_group("crash")  # destructible_kart_damaged (KartDamaged) burst
	announce.emit("CRASH!", Color(1.0, 0.4, 0.3))


func _p(pname: String, def: float = 0.0) -> float:
	if _char.is_empty():
		return def
	return float((_char["params"] as Dictionary).get(pname, def))

## King Pig flight: advance along the track spline at the locked speed, at
## TargetHeight above it, so the flight can never leave the mapped road. The
## entry offset fades out, the last second lands, and a flight that would end
## over a gap holds on until there is road again.
func _king_step(delta: float) -> void:
	var path: Array = _track.get("samples") if _track else []
	var n: int = path.size()
	if n < 2:
		_king_left = 0.0
		return
	var loop: bool = bool(_track.call("is_loop"))
	var last: int = n - 1
	_king_t += _king_speed * delta
	var seg: float = 0.0
	for guard in n:
		var next: int = (_king_idx + 1) % n if loop else mini(_king_idx + 1, last)
		seg = (path[_king_idx] as Vector3).distance_to(path[next])
		if _king_t < seg or (not loop and _king_idx >= last):
			break
		_king_t -= seg
		_king_idx = next
	var ahead: int = (_king_idx + 1) % n if loop else mini(_king_idx + 1, last)
	var a: Vector3 = path[_king_idx]
	var b: Vector3 = path[ahead]
	var base: Vector3 = a.lerp(b, clampf(_king_t / maxf(seg, 0.01), 0.0, 1.0))
	if not loop and _king_idx >= last - 2:
		_king_left = minf(_king_left, 0.5)  # open course: land before the end
	# The spline runs metres above the asphalt in places: land on the road
	# itself, and keep flying while there is none under here or just ahead.
	var road_y: float = _king_road_y(base)
	if _king_left <= 1.0 and (loop or _king_idx < last - 2):
		if is_nan(road_y) or is_nan(_king_road_y(b)):
			_king_left = 1.0
	_king_offset *= exp(-3.0 * delta)
	var cruise_part: float = clampf(_king_left, 0.0, 1.0)
	var ground_h: float = 0.0 if is_nan(road_y) else road_y - base.y
	var target_h: float = lerpf(ground_h, _p("TargetHeight", 10.0), cruise_part)
	_king_h = move_toward(_king_h, target_h, 30.0 * delta)
	var next_pos: Vector3 = base + _king_offset + Vector3.UP * (_king_h + 0.618)
	velocity = (next_pos - global_position) / delta
	var flat := Vector3(b.x - a.x, 0.0, b.z - a.z)
	if flat.length_squared() > 0.0001:
		var turn: float = _heading.signed_angle_to(flat.normalized(), Vector3.UP)
		_heading = _heading.rotated(Vector3.UP, turn * minf(1.0, 6.0 * delta)).normalized()
	_vy = velocity.y
	global_position = next_pos


## Height of the asphalt under a spline point, NAN over a gap.
func _king_road_y(at: Vector3) -> float:
	var q := PhysicsRayQueryParameters3D.create(at + Vector3.UP * 5.0, at + Vector3.DOWN * 30.0, 1)
	q.exclude = [get_rid()]
	var hit: Dictionary = get_world_3d().direct_space_state.intersect_ray(q)
	return NAN if hit.is_empty() else float((hit.position as Vector3).y)


## Pink (Stella) float: vertical speed holding FloatHeight (3 m, source
## charxml) above the road under the kart for the ability Duration,
## climbing at most FloatHeight/FloatTime (the source rise rate).
func _pink_vertical_speed() -> float:
	var space := get_world_3d().direct_space_state
	var q := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP * 5.0, global_position + Vector3(0, -40.0, 0), 1)
	q.exclude = [get_rid()]
	var hit: Dictionary = space.intersect_ray(q)
	var target_y: float = global_position.y
	if not hit.is_empty():
		target_y = float(hit.position.y) + _p("FloatHeight", 3.0) + 0.618
	var climb_cap: float = _p("FloatHeight", 3.0) / maxf(_p("FloatTime", 1.0), 0.01)
	# Asymmetric clamp: rises are capped by the source climb rate, but
	# descents back to FloatHeight are fast (a -4 m/s cap at racing speed
	# carried the kart straight past its landing and off the track).
	return clampf((target_y - global_position.y) * 2.0, -25.0, climb_cap)


func _apply_cam() -> void:
	# CamBehindMod (min level) held for CamBehindTime s if present, else the
	# ability Duration; read by chase_camera as extra metres behind the kart.
	_cam_mod = _p("CamBehindMod")
	_cam_left = _p("CamBehindTime", _p("Duration"))


func _consume_charge() -> void:
	_charges_left -= 1
	if _charges_left <= 0:
		_awaiting_refill = true
		var reuse: float = float(_char.get("reuse_delay", -1.0))
		ability_cooldown = reuse if reuse >= 0.0 else ability_holdoff_time
	elif float(_char.get("reuse_delay", -1.0)) >= 0.0:
		ability_cooldown = float(_char["reuse_delay"])  # Blue: 0.9 s between charges
	ability_charges = _charges_left


func _end_ability() -> void:
	ability_active = false
	_ab_engine_mul = 1.0
	_shield_on = false
	if _shield_mesh:
		_shield_mesh.visible = false
	if _bolder_node:
		_bolder_node.visible = false
	if _minion_orbit:
		_minion_orbit.visible = false
	if _king_rig:
		_king_rig.visible = false
	if _tunnel_node:
		_tunnel_node.visible = false
	if _quarter_node:
		_quarter_node.visible = false
	_inflate_mul = 1.0
	var fx_end := str(_char.get("fx_end", ""))
	if fx_end != "":
		_restart_group(fx_end)
	# Source end-of-ability mesh pops (PinkAbilityEnd bubble / Bubbles
	# scaledown ball) at the kart, after the quad burst above.
	if fx_end == "pink_end" and _shield_mesh:
		_spawn_mesh_burst(global_position, [
			{"mesh": "stellashieldbubble_fx", "mats": [["vfx_Bubble_IBL", "bubble"], ["vfx_StellaShield", "bubble"]],
				"pos": Vector3(0, 0.5, 0), "scale": Vector3.ONE * (_p("ShieldRadius", 4.7) / 2.525),
				"life": 0.25, "grow": 1.2}])
	elif fx_end == "bubbles_scaledown" and _bolder_node:
		_spawn_mesh_burst(global_position, [
			{"mesh": "bubblesbolder", "mats": ["Orange_bird_d", "solid"],
				"pos": Vector3(0, BALL_RADIUS - 0.618, 0), "scale": Vector3.ONE * BALL_SCALE, "life": 0.45, "grow": 0.25}])


## Character ability (charxml Ability params, applied verbatim; forces are
## accelerations = force / CarSpec mass). Damage/Radius/Spin vs opponents has
## no targets in this single-kart build (no AI yet): explosions still burst
## their source FX, shake the camera and apply the source self-boost.
## Replaces the Stage-1 Boost item. Cooldown = charxml ReuseDelay/ReuseDelays
## when present, else Misc/Ability_Holdoff_Time (5 s). ChargeCount charges
## refill when the cooldown after the last charge elapses.
func activate_powerup() -> void:
	if gliding:
		return  # no powers while on the glider
	if ability_cooldown > 0.0 or not controls_enabled or _crash_time_left > 0.0:
		return
	if _char.is_empty() or _charges_left <= 0:
		return
	var kind := str(_char.get("kind", ""))
	var fwd: Vector3 = _heading
	var up3: Vector3 = global_transform.basis.y.normalized()
	_consume_charge()
	ability_active = true
	match kind:
		"speed_boost":  # Red RedSpeedBoost / Blue BlueSpeedBoost
			_ab_left = _p("Duration")
			_accel_val = _p("SpeedForce") / spec_mass
			_accel_left = _p("EffectDuration", _ab_left)
			_steer_mul = _p("SteeringMultiplier", 1.0)
			_steer_left = _ab_left
			_ensure_tunnel()
			_apply_cam()
			announce.emit(ability_display_name + "!", Color(1.0, 0.9, 0.4))
		"chuck_dash":  # Yellow SpeedBoost: IntegrateScalar 3 x engine accel for 1 s.
			# SlowMoScalar 2.5 is stored in the params but NOT applied as a global
			# time-scale: with no other actors it would only slow this kart.
			_ab_left = _p("Duration")
			_ab_engine_mul = _p("IntegrateScalar", 1.0)
			_ensure_tunnel()
			_apply_cam()
			announce.emit("CHUCK DASH!", Color(1.0, 0.85, 0.2))
		"shield_float":  # Pink StellaDefence: bubble shield, float, reduced gravity/downforce
			_ab_left = _p("Duration")
			_accel_val = _p("BoostStrength") / spec_mass
			_accel_left = _p("BoostDuration", _ab_left)
			_invuln_left = _p("ShieldInvulnTime")
			_grav_mul = _p("GravityMultiplier", 1.0)
			_grav_left = _ab_left
			_downforce_mul = _p("DownforceMultiplier", 1.0)
			_shield_on = true
			if _shield_mesh:
				# StellaShieldBubble_FX mesh is 5.05 m across; scale so its
				# radius equals the source ShieldRadius param (4.7 m).
				_shield_mesh.scale = Vector3.ONE * (_p("ShieldRadius", 4.7) / 2.525)
				_shield_mesh.visible = true
			# Sustained float at FloatHeight for the whole Duration
			# (climb rate FloatHeight/FloatTime, both source values).
			_float_left = _ab_left
			_vy = maxf(_vy, _p("FloatHeight") / maxf(_p("FloatTime", 1.0), 0.01))
			velocity.y = _vy
			_apply_cam()
			announce.emit("BUBBLE SHIELD!", Color(1.0, 0.6, 0.9))
		"inflate_shield":  # Orange BubblesInflateAbility: invulnerable inflate + boost
			_ab_left = _p("Duration")
			_accel_val = _p("BoostStrength") / spec_mass
			_accel_left = _p("BoostDuration", _ab_left)
			_invuln_left = _p("ShieldInvulnTime")
			_shield_on = true
			if _bolder_node:
				# BubblesBolder_ScaleUp/BubblesBolder emitters: ball mesh at
				# source Size 1.45 (speedlines layer spins at 720 deg/s).
				_bolder_node.visible = true
			_apply_cam()
			announce.emit("INFLATE!", Color(1.0, 0.6, 0.15))
		"king_wind":  # King_Pig: balloons lift to TargetHeight, hands-off flight at a locked set speed, phases through everything, then settles back
			_ab_left = _p("Duration")
			_speed_mul = _p("SpeedMultiplier", 1.0)
			_speed_mul_left = _ab_left
			_king_left = _ab_left
			_king_force_accel = _p("SteeringForce") / spec_mass
			# Set speed for the flight: current speed x SpeedMultiplier
			# (1.15), floored at the source Minimum_Speed so a flight
			# triggered near a standstill still travels.
			_king_speed = maxf(absf(forward_speed) * _speed_mul, minimum_speed_kmh * KMH_TO_MS)
			if _track and _track.has_method("nearest_index"):
				_king_idx = _track.call("nearest_index", global_position)
				_king_offset = global_position - (_track.get("samples")[_king_idx] as Vector3)
				_king_offset.y = 0.0
				_king_t = 0.0
				_king_h = 0.0
			if _king_rig:
				_king_rig.visible = true
			_apply_cam()
			_restart_group(str(_char.get("fx_burst", "")))
			announce.emit("ROYAL WIND!", Color(0.7, 1.0, 0.6))
		"minion_defence":  # Helmet_Pig: 3 orbiting shield minions + boost (ShieldInvulnTime 0: no invuln)
			_ab_left = _p("Duration")
			_accel_val = _p("BoostStrength") / spec_mass
			_accel_left = _p("BoostDuration")
			if _minion_orbit:
				_minion_orbit.visible = true
			_apply_cam()
			_restart_group(str(_char.get("fx_burst", "")))
			announce.emit("MINION DEFENCE!", Color(0.6, 0.9, 0.5))
		"smash":  # Big_Red TerenceRage: ground smash + self boost, shockwave FX
			_ab_left = _p("Duration")
			_accel_val = _p("BoostStrength") / spec_mass
			_accel_left = _p("BoostDuration")
			_restart_group(str(_char.get("fx_burst", "")))
			_restart_group(str(_char.get("fx_burst2", "")))
			_burst_bigred(global_position - up3 * 0.618)
			get_tree().call_group("rivals", "blast", global_position, _p("Radius", 12.0))
			ability_shake_amount = 0.22
			ability_shake_seq += 1
			announce.emit("TERENCE RAGE!", Color(1.0, 0.45, 0.3))
		"bomb":  # Black Bomb: priming bomb drops behind, explodes after Duration (0.5 s)
			_ab_left = maxf(_p("Duration"), BOMB_FUSE)
			_spawn_bomb()
			announce.emit("BOMB!", Color(1.0, 0.7, 0.3))
		"egg_projectile":  # White Matilda / Moustache TNT: ballistic egg/TNT, explodes on ground hit
			_ab_left = _p("Duration")
			var spawn_pos: Vector3 = global_position + up3 * _p("SpawnPositionAbove") - fwd * _p("SpawnPositionBehind")
			var vel: Vector3 = fwd * _p("ForwardSpeed") + up3 * _p("UpwardSpeed")
			_spawn_egg(spawn_pos, vel)
			_restart_group(str(_char.get("fx_burst", "")))
			announce.emit("EGG BOMB!" if character_id == "White" else "TNT!", Color(1.0, 0.85, 0.5))
		"boomerang":  # Green Hal: boomerang out (AddSpeedOnTrigger speed), homes back, catch adds speed + boost
			_ab_left = TORNADO_OUT + TORNADO_SPIN + TORNADO_BACK
			_spawn_boomerang(global_position + up3 * 1.0 + fwd * 1.0, fwd)
			announce.emit("BOOMERANG!", Color(0.5, 1.0, 0.5))
		_:
			_ab_left = _p("Duration")
			announce.emit(ability_display_name + "!", Color.WHITE)


## A rival's ram (major = false) or power (major = true). False if it did nothing.
## False start off the slingshot: the kart lands dizzy and runs slow a moment.
## Not a crash: that would brake it to a stop.
func stall() -> void:
	impact_shake = 2.0
	_daze_left = DAZE_TIME
	_speed_mul = 0.55
	_speed_mul_left = 2.5
	_restart_group("crash")


func hit(away: Vector3, major: bool) -> bool:
	if not controls_enabled or gliding or _king_left > 0.0 or _invuln_left > 0.0 or _crash_cooldown > 0.0:
		return false
	_start_crash(away, velocity, major)
	take_damage(DAMAGE_RAM_MAJOR if major else DAMAGE_RAM_MINOR)
	velocity *= 0.45 if major else 0.75
	velocity += away * (4.0 if major else 9.0)
	return true


func _explode_at(pos: Vector3, group_name: String, shake: float) -> void:
	get_tree().call_group("rivals", "blast", pos, _p("Radius", 8.0))
	# Source crash-style burst at a world point + self boost params (Black/
	# White/Moustache carry BoostStrength/BoostDuration; others pass 0).
	_spawn_temp_fx(group_name, pos)
	ability_shake_amount = shake
	ability_shake_seq += 1
	if _p("BoostStrength") > 0.0:
		_accel_val = _p("BoostStrength") / spec_mass
		_accel_left = _p("BoostDuration")


## The bomb hovers over Bomb, rides along and goes off right there.
func _spawn_bomb() -> void:
	var holder := Node3D.new()
	add_child(holder)
	holder.position = Vector3.UP * BOMB_HOVER
	_add_mesh(holder, "bombsbomb", ["Bomb_dif", "solid"], Vector3.ZERO, Vector3.ONE)
	_attach_fx("black_priming", holder)
	_projectiles.append({"node": holder, "kind": "bomb", "left": maxf(_p("Duration"), BOMB_FUSE), "age": 0.0})


func _spawn_egg(pos: Vector3, vel: Vector3) -> void:
	var holder := Node3D.new()
	_world_root().add_child(holder)
	holder.global_position = pos
	if character_id == "White":
		# MatildaEgg_Whole.xgm (also the smackables projectile mesh).
		_add_mesh(holder, "matildaegg_whole", ["vfx_MatildaEgg", "solid"], Vector3.ZERO, Vector3.ONE)
	else:  # MoustachePig_TNT.xgm projectile mesh
		_add_mesh(holder, "moustachepig_tnt", ["vfx_TNT_dif", "solid"], Vector3.ZERO, Vector3.ONE)
	var flight_group := "white_flight" if character_id == "White" else "moustache_flight"
	_attach_fx(flight_group, holder)
	# Held at the kart for ReleaseDelay (source: White 0.5 s, Moustache
	# 0.7 s), then launched: the tick code adds the kart's velocity at
	# release to ForwardSpeed/UpwardSpeed, so a fast kart's egg still
	# travels forward instead of dropping behind it.
	_projectiles.append({"node": holder, "kind": "egg", "vel": vel, "age": 0.0,
		"held": _p("ReleaseDelay"), "spin": _p("ObjectSpinSpeed"),
		"impact": ("white_impact" if character_id == "White" else "moustache_impact")})


func _spawn_boomerang(pos: Vector3, fwd: Vector3) -> void:
	var holder := Node3D.new()
	_world_root().add_child(holder)
	holder.global_position = pos
	# Hal boomerang blade (boss_hal_boomerang.xgm, Hal_boomerang texture)
	# carrying the HalAbility tornado mesh layers: HalTornado core
	# (Tornado_Core emitter: pos y-1, Size 0.5, rotvel y 1080),
	# HalTornado_windstrip (Tornado_WindStrips: pos y-0.5, rotvel y 1080),
	# HalTornado_v3 feathers (TornadoFeathers: pos y-1, rotvel y 360).
	var spin_nodes: Array = []
	var spin_speeds: Array = []
	_tornado_layers(holder, spin_nodes, spin_speeds)
	_attach_fx("hal_ability", holder)
	_projectiles.append({"node": holder, "kind": "boomerang", "age": 0.0, "fwd": fwd,
		"spin_nodes": spin_nodes, "spin_speeds": spin_speeds})
	holder.global_position = _tornado_point(0.0)


## Where the tornado is `age` seconds after the throw: on the road, measured
## from Hal along the route, so he can neither outrun it nor catch it early.
func _tornado_point(age: float) -> Vector3:
	var back_at: float = TORNADO_OUT + TORNADO_SPIN
	var lead: float = TORNADO_LEAD * smoothstep(0.0, TORNADO_OUT, age) 			* (1.0 - smoothstep(back_at, back_at + TORNADO_BACK, age))
	if _track == null or not _track.has_method("nearest_index"):
		return global_position + _heading * lead + Vector3.UP
	var path: Array = _track.samples
	var n: int = path.size()
	var loop: bool = _track.is_loop()
	var at: int = _track.nearest_index(global_position)
	# how far past sample `at` the kart already is, plus the lead
	var left: float = lead + (global_position - (path[at] as Vector3)).dot((_track.tangents[at] as Vector3).normalized())
	var k: int = at
	while left < 0.0 and (loop or k > 0):
		var prev: int = (k - 1 + n) % n
		left += (path[k] as Vector3).distance_to(path[prev])
		k = prev
	for step in n:
		if not loop and k >= n - 1:
			break
		var next: int = (k + 1) % n
		var seg: float = (path[k] as Vector3).distance_to(path[next])
		if left <= seg:
			break
		left -= seg
		k = next
	var b: int = (k + 1) % n if loop else mini(k + 1, n - 1)
	var point: Vector3 = (path[k] as Vector3).lerp(path[b],
			clampf(left / maxf((path[k] as Vector3).distance_to(path[b]), 0.01), 0.0, 1.0))
	# weave across the road while it spins, fading in and out with the lead
	var weave: float = sin(age * 4.0) * minf(float(_track.half_width(k)) * 0.45, 3.5) * (lead / TORNADO_LEAD)
	var side: Vector3 = _track.rights[k]
	point += side.normalized() * weave
	var ray := PhysicsRayQueryParameters3D.create(point + Vector3.UP * 3.0, point + Vector3.DOWN * 12.0, 1)
	ray.exclude = [get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(ray)
	if not hit.is_empty() and (hit.normal as Vector3).y > 0.3:
		point = hit.position
	return point + Vector3.UP * 1.3


func _tornado_layers(holder: Node3D, spin_nodes: Array, spin_speeds: Array) -> void:
	_add_mesh(holder, "halboomerang", ["Hal_boomerang", "solid"], Vector3.ZERO, Vector3.ONE)
	var layers: Array = [
		["haltornado", "vfx_cloud_dif", Vector3(0, -1, 0), 0.35, 1080.0],
		["haltornado_windstrip", "vfx_cloud_dif", Vector3(0, -0.5, 0), 0.35, 1080.0],
		["haltornado_v3", "vfx_tornado_feathers", Vector3(0, -1, 0), 0.3, 360.0]]
	for layer in layers:
		var pivot_n := Node3D.new()
		pivot_n.position = layer[2]
		holder.add_child(pivot_n)
		_add_mesh(pivot_n, str(layer[0]), [str(layer[1]), "alpha"], Vector3.ZERO, Vector3.ONE * float(layer[3]))
		spin_nodes.append(pivot_n)
		spin_speeds.append(float(layer[4]))


func _tick_projectiles(delta: float) -> void:
	if _projectiles.is_empty():
		return
	var space := get_world_3d().direct_space_state
	for i in range(_projectiles.size() - 1, -1, -1):
		var pr: Dictionary = _projectiles[i]
		var node: Node3D = pr.get("node")
		if not is_instance_valid(node):
			_projectiles.remove_at(i)
			continue
		var kind := str(pr.get("kind", ""))
		if kind == "fx_temp":
			pr["left"] = float(pr["left"]) - delta
			if float(pr["left"]) <= 0.0:
				node.queue_free()
				_projectiles.remove_at(i)
		elif kind == "mesh_burst":
			pr["left"] = float(pr["left"]) - delta
			pr["age"] = float(pr["age"]) + delta
			var blife: float = maxf(float(pr["left"]), 0.001)
			for part in pr.get("parts", []):
				var pn: Node3D = part["node"]
				if not is_instance_valid(pn):
					continue
				var pvel: Vector3 = part["vel"]
				if bool(part["gravity"]):
					pvel.y -= GRAVITY_MS2 * gravity_scale * delta
					part["vel"] = pvel
				pn.position += pvel * delta
				var av: Vector3 = part["angvel"]
				pn.rotation += Vector3(deg_to_rad(av.x), deg_to_rad(av.y), deg_to_rad(av.z)) * delta
				var grow: float = float(part["grow"])
				if grow != 1.0:
					var frac: float = clampf(float(pr["age"]) / maxf(blife + float(pr["age"]), 0.001), 0.0, 1.0)
					pn.scale = (part["s0"] as Vector3) * lerpf(1.0, grow, frac)
			if float(pr["left"]) <= 0.0:
				node.queue_free()
				_projectiles.remove_at(i)
		elif kind == "bomb":
			pr["left"] = float(pr["left"]) - delta
			pr["age"] = float(pr["age"]) + delta
			node.scale = Vector3.ONE * (1.0 + 0.18 * absf(sin(float(pr["age"]) * 14.0)))  # about to blow
			if float(pr["left"]) <= 0.0:
				_explode_at(node.global_position, "", 0.20)
				_burst_black(node.global_position, true)
				announce.emit("BOOM!", Color(1.0, 0.6, 0.25))
				node.queue_free()
				_projectiles.remove_at(i)
		elif kind == "egg":
			if float(pr.get("held", 0.0)) > 0.0:
				pr["held"] = float(pr["held"]) - delta
				var up_h: Vector3 = global_transform.basis.y.normalized()
				node.global_position = global_position + up_h * _p("SpawnPositionAbove") - _heading * _p("SpawnPositionBehind")
				if float(pr["held"]) <= 0.0:
					pr["vel"] = Vector3(velocity.x, 0.0, velocity.z) + _heading * _p("ForwardSpeed") + up_h * _p("UpwardSpeed")
				continue
			var vel: Vector3 = pr["vel"]
			vel.y -= GRAVITY_MS2 * gravity_scale * delta  # world gravity (Gravity_Scale 2.0)
			node.global_position += vel * delta
			node.rotation.x += float(pr["spin"]) * delta  # ObjectSpinSpeed
			pr["vel"] = vel
			pr["age"] = float(pr["age"]) + delta
			var hit_ground: bool = false
			var q := PhysicsRayQueryParameters3D.create(node.global_position + Vector3.UP * 0.5, node.global_position + Vector3(0, -0.6, 0), 1)
			q.exclude = [get_rid()]
			if not space.intersect_ray(q).is_empty():
				hit_ground = true
			if hit_ground or float(pr["age"]) > 10.0:  # 10 s failsafe only; ground hit is the trigger
				_explode_at(node.global_position, str(pr["impact"]), 0.16)
				if character_id == "White":
					_burst_white(node.global_position)
				else:
					_burst_moustache(node.global_position)
				announce.emit("BOOM!", Color(1.0, 0.6, 0.25))
				node.queue_free()
				_projectiles.remove_at(i)
		elif kind == "boomerang":
			pr["age"] = float(pr["age"]) + delta
			var age: float = float(pr["age"])
			node.global_position = _tornado_point(age)
			node.rotation.y += 12.0 * delta  # visual spin (no spin-speed param for Hal)
			# HalAbility tornado layers spin at their source rotvels.
			var spin_nodes: Array = pr.get("spin_nodes", [])
			var spin_speeds: Array = pr.get("spin_speeds", [])
			for si in spin_nodes.size():
				var sp: Node3D = spin_nodes[si]
				if is_instance_valid(sp):
					sp.rotation.y += deg_to_rad(float(spin_speeds[si])) * delta
			if age >= TORNADO_OUT + TORNADO_SPIN + TORNADO_BACK:  # back with Hal
				_pending_speed_add += _p("AddSpeedOnTrigger")
				_accel_val = _p("BoostStrength") / spec_mass
				_accel_left = _p("BoostDuration")
				announce.emit("BOOMERANG BOOST!", Color(0.5, 1.0, 0.5))
				node.queue_free()
				_projectiles.remove_at(i)


func _place_on_surface(xf: Transform3D) -> void:
	# Spline points float 1-2.5 units above the road surface (verified
	# against both the visual and collision GLBs), so place by raycast:
	# origin rests on the surface at the hitbox bottom offset (0.618),
	# basis aligned to the surface normal with the spline heading.
	var origin: Vector3 = xf.origin
	var heading_h: Vector3 = -xf.basis.z
	heading_h.y = 0.0
	heading_h = heading_h.normalized() if heading_h.length_squared() > 0.001 else Vector3(0, 0, -1)
	var space := get_world_3d().direct_space_state
	var query := PhysicsRayQueryParameters3D.create(origin + Vector3.UP * 3.0, origin + Vector3(0, -12.0, 0), 1)
	query.exclude = [get_rid()]
	var hit: Dictionary = space.intersect_ray(query)
	if hit.is_empty():
		global_transform = xf
		return
	var n: Vector3 = (hit.normal as Vector3).normalized()
	if n.y < 0.3:
		global_transform = Transform3D(xf.basis, Vector3(origin.x, float(hit.position.y) + 0.618, origin.z))
		return
	var fwd: Vector3 = heading_h - n * heading_h.dot(n)
	fwd = fwd.normalized() if fwd.length_squared() > 0.001 else heading_h
	var right: Vector3 = n.cross(-fwd).normalized()
	global_transform = Transform3D(Basis(right, n, -fwd), (hit.position as Vector3) + n * 0.618)


func reset_to_road(at: Variant = null) -> void:
	if _track == null or not _track.has_method("nearest_road_transform"):
		return
	var xf: Transform3D
	if at != null:
		xf = at
	else:
		xf = _track.call("nearest_road_transform", global_position)
		if _track.has_method("route_at") and _on_other_route(_track.call("nearest_index", global_position)):
			xf = _track.call("route_transform", _track.call("route_at", global_position, 8.0, 30.0))
	_place_on_surface(xf)
	_heading = -global_transform.basis.z
	_heading.y = 0.0
	_heading = _heading.normalized()
	velocity = -global_transform.basis.z * kick_speed_kmh * KMH_TO_MS  # Controls/Kick_Speed
	_vy = 0.0
	_set_gliding(false)
	up_direction = Vector3.UP
	_rail_i = -1
	_was_grounded = false
	_drift_hold_time = 0.0
	drift_tier = 0
	_crash_time_left = 0.0
	_crash_cooldown = crash_duration_player
	_restart_group("respawn")  # kart_fx_kartrespawn burst


func place_at_spawn(xf: Transform3D) -> void:
	_place_on_surface(xf)
	_heading = -global_transform.basis.z
	_heading.y = 0.0
	_heading = _heading.normalized()
	velocity = Vector3.ZERO
	_vy = 0.0
	_set_gliding(false)
	_power_left = 0.0
	up_direction = Vector3.UP
	_rail_i = -1
	_safe_i = 0
	_safe_other = Vector3.INF
	damage = 0.0
	_damage_gap = 0.0
	_show_damage()
	_rescue_in = -1.0
	_rescue_again = 0.0
	_rescue_blink = 0.0
	_daze_left = 0.0
	_off_time = 0.0
	_stuck_time = 0.0
	# Nothing of the previous run or track may carry over.
	forward_speed = 0.0
	_gear_idx = 0
	_gear_change_left = 0.0
	_engine_rpm = 0.0
	_yaw_rate = 0.0
	_steer_smooth = 0.0
	_drift_engaged = false
	_drift_was_held = false
	is_drifting = false
	is_boosting = false
	_air_time = 0.0
	_air_distance = 0.0
	_air_carry = 0.0
	_settle = 0.0
	_glued = 0.0
	_turning_back = false
	_was_on_floor = false
	_top_limit = 0.0
	_was_grounded = false
	_nitro_reset()
	_reset_ability_state()
	ability_cooldown = 0.0
	_crash_time_left = 0.0
	_boost_time_left = 0.0
	_drift_hold_time = 0.0
	drift_tier = 0
	_restart_group("respawn")  # kart_fx_kartrespawn burst


func _nitro_reset() -> void:
	nitro_meter = 50.0


func full_reset(spawn: Transform3D) -> void:
	place_at_spawn(spawn)
	_launch_pending = true  # race start only, not respawns
	score_points = 0
	drift_count = 0
	best_drift_tier = 0
	ability_cooldown = 0.0


func _align_body(delta: float, grounded: bool) -> void:
	var up_ref: Vector3 = get_floor_normal() if grounded else Vector3.UP
	var f: Vector3 = _heading - up_ref * _heading.dot(up_ref)
	if f.length_squared() < 0.001:
		return
	f = f.normalized()
	var z_axis: Vector3 = -f
	var x_axis: Vector3 = up_ref.cross(z_axis).normalized()
	if x_axis.length_squared() < 0.001:
		return
	var target := Basis(x_axis, up_ref, z_axis)
	var w: float = 1.0 - exp(-12.0 * delta) if grounded else 1.0 - exp(-3.0 * delta)
	global_transform.basis = global_transform.basis.slerp(target, w).orthonormalized()


## Tread print texture, one of five patterns per kart (bars, chevrons, ribs, knobs, double groove),
## soft-edged and grainy so the strip reads as rubber on the road, not as a flat rectangle.
func _skid_texture(variant: int) -> ImageTexture:
	var tw := 32
	var th := 64
	var img := Image.create(tw, th, false, Image.FORMAT_RGBA8)
	var rng := RandomNumberGenerator.new()
	rng.seed = 11 + variant
	for y in th:
		for x in tw:
			var u: float = (x + 0.5) / tw
			var edge: float = smoothstep(0.0, 0.25, u) * smoothstep(0.0, 0.25, 1.0 - u)
			var pat := 1.0
			match variant % 5:
				0:
					pat = 0.55 + 0.45 * (1.0 if int(y / 8) % 2 == 0 else 0.0)
				1:
					var v: float = fposmod(float(y) / 16.0 + absf(u - 0.5) * 1.4, 1.0)
					pat = 0.5 + 0.5 * (1.0 if v < 0.5 else 0.0)
				2:
					pat = 0.5 + 0.5 * (1.0 if int(u * 7.0) % 2 == 0 else 0.0)
				3:
					pat = 0.5 + 0.5 * (1.0 if (int(u * 4.0) + int(y / 8)) % 2 == 0 else 0.0)
				_:
					var d: float = absf(u - 0.5)
					pat = 0.45 + 0.55 * (1.0 if (d > 0.1 and d < 0.28) else 0.0)
			var grain: float = rng.randf_range(0.6, 1.0)
			img.set_pixel(x, y, Color(1, 1, 1, clampf(edge * pat * grain, 0.0, 1.0)))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _soft_dot() -> GradientTexture2D:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	t.width = 64
	t.height = 64
	return t


func _skid_setup() -> void:
	_skid_ready = true
	_skid_root = Node3D.new()
	_skid_root.name = "SkidMarks"
	_skid_root.top_level = true
	add_child(_skid_root)
	var h: int = absi(String(_own_inst.scene_file_path).hash()) if _own_inst != null else 0
	var variant: int = h % 5
	var tints := [Color(0.035, 0.035, 0.04), Color(0.10, 0.065, 0.04), Color(0.03, 0.05, 0.10), Color(0.07, 0.07, 0.07), Color(0.04, 0.08, 0.05)]
	_skid_mat = StandardMaterial3D.new()
	_skid_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_skid_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_skid_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_skid_mat.vertex_color_use_as_albedo = true
	_skid_mat.albedo_texture = _skid_texture(variant)
	_skid_mat.albedo_color = tints[int(h / 5) % 5]
	var dust_tex := _soft_dot()
	var dust_mat := StandardMaterial3D.new()
	dust_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	dust_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	dust_mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	dust_mat.vertex_color_use_as_albedo = true
	dust_mat.albedo_texture = dust_tex
	var ramp := Gradient.new()
	ramp.set_color(0, Color(0.78, 0.72, 0.6, 0.5))
	ramp.set_color(1, Color(0.78, 0.72, 0.6, 0.0))
	var grow := Curve.new()
	grow.add_point(Vector2(0.0, 0.35))
	grow.add_point(Vector2(1.0, 1.0))
	var skid_pick: Array = []
	for w: Dictionary in _own_wheels:
		if bool(w.get("rear", false)):
			skid_pick.append(w)
	if skid_pick.is_empty():
		for w: Dictionary in _own_wheels:
			if not bool(w["front"]):
				skid_pick.append(w)
	var n := 0
	for w: Dictionary in skid_pick:
		if n >= 2:
			break
		n += 1
		var im := ImmediateMesh.new()
		var mi := MeshInstance3D.new()
		mi.mesh = im
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_skid_root.add_child(mi)
		var r: float = float(w["r"])
		var half: float = clampf(r * 0.75 * 0.95, 0.05, 0.4)
		var dust := CPUParticles3D.new()
		dust.emitting = false
		dust.amount = 40
		dust.lifetime = 2.0
		dust.local_coords = false
		dust.direction = Vector3.UP
		dust.spread = 80.0
		dust.initial_velocity_min = 0.7
		dust.initial_velocity_max = 2.2
		dust.gravity = Vector3(0, -0.4, 0)
		dust.damping_min = 1.0
		dust.damping_max = 2.0
		dust.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
		dust.emission_sphere_radius = maxf(half, 0.08)
		dust.color_ramp = ramp
		dust.scale_amount_min = 0.8
		dust.scale_amount_max = 2.5
		dust.scale_amount_curve = grow
		var qm := QuadMesh.new()
		qm.size = Vector2(r * 0.9, r * 0.9)
		qm.material = dust_mat
		dust.mesh = qm
		_skid_root.add_child(dust)
		_skid_wheels.append({"w": w, "im": im, "half": half, "pts": [], "last": null, "dist": 0.0, "dust": dust, "dirty": false})


## Tyre marks: a continuous ribbon behind each rear wheel, as wide as that kart's tyre, with its own tread
## pattern and tint, plus dust kicked out to the sides while drifting, sliding or braking hard.
func _update_skid(_delta: float) -> void:
	if _own_wheels.is_empty():
		return
	if not _skid_ready:
		_skid_setup()
	var now := Time.get_ticks_msec() * 0.001
	var side_slip: float = absf(velocity.dot(global_transform.basis.x))
	var slipping: bool = is_on_floor() and (is_drifting or side_slip > 3.0 or (_acc_s < -35.0 and absf(forward_speed) > 12.0))
	var space := get_world_3d().direct_space_state
	_skid_tick += 1
	for sw: Dictionary in _skid_wheels:
		var wd: Dictionary = sw["w"]
		var pts: Array = sw["pts"]
		var dust := sw["dust"] as CPUParticles3D
		var wp: Vector3 = (wd["steer"] as Node3D).global_position
		var hit: Dictionary = {}
		if slipping:
			var q := PhysicsRayQueryParameters3D.create(wp + Vector3.UP * 0.6, wp + Vector3.DOWN * 2.2, 1)
			q.exclude = [get_rid()]
			hit = space.intersect_ray(q)
		if hit.is_empty():
			dust.emitting = false
			if sw["last"] != null:
				pts.append(null)  # break the ribbon
				sw["last"] = null
				sw["dirty"] = true
		else:
			var pt: Vector3 = hit["position"]
			var nrm: Vector3 = hit["normal"]
			dust.global_position = pt + nrm * 0.05
			dust.emitting = true
			var last: Variant = sw["last"]
			if last == null:
				sw["last"] = pt
				sw["dist"] = 0.0
				sw["fresh"] = true
			else:
				var d: Vector3 = pt - (last as Vector3)
				var ln := d.length()
				if ln > 0.05:
					var dir: Vector3 = (d - nrm * d.dot(nrm)).normalized()
					var side: Vector3 = nrm.cross(dir).normalized() * float(sw["half"])
					var off: Vector3 = nrm * 0.025
					if bool(sw.get("fresh", false)):
						pts.append({"l": (last as Vector3) - side + off, "r": (last as Vector3) + side + off, "born": now, "v": 0.0})
						sw["fresh"] = false
					sw["dist"] = float(sw["dist"]) + ln
					pts.append({"l": pt - side + off, "r": pt + side + off, "born": now, "v": float(sw["dist"])})
					sw["last"] = pt
					sw["dirty"] = true
		while not pts.is_empty() and (pts[0] == null or now - float((pts[0] as Dictionary)["born"]) > SKID_LIFE or pts.size() > SKID_MAX_PTS):
			pts.pop_front()
			sw["dirty"] = true
		if bool(sw["dirty"]) or _skid_tick % 6 == 0:
			_skid_rebuild(sw, now)
			sw["dirty"] = false


func _skid_rebuild(sw: Dictionary, now: float) -> void:
	var im := sw["im"] as ImmediateMesh
	im.clear_surfaces()
	var strips: Array = []
	var cur: Array = []
	for p in (sw["pts"] as Array):
		if p == null:
			if cur.size() >= 2:
				strips.append(cur)
			cur = []
		else:
			cur.append(p)
	if cur.size() >= 2:
		strips.append(cur)
	for strip: Array in strips:
		im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP, _skid_mat)
		for p: Dictionary in strip:
			var age: float = now - float(p["born"])
			var a: float = 0.85 * clampf(1.0 - maxf(age - 4.0, 0.0) / (SKID_LIFE - 4.0), 0.0, 1.0)
			var v: float = float(p["v"])
			im.surface_set_color(Color(1, 1, 1, a))
			im.surface_set_uv(Vector2(0.0, v))
			im.surface_add_vertex(p["l"])
			im.surface_set_color(Color(1, 1, 1, a))
			im.surface_set_uv(Vector2(1.0, v))
			im.surface_add_vertex(p["r"])
		im.surface_end()


func _update_visuals(delta: float, steer_in: float) -> void:
	_wheel_spin += forward_speed * delta
	for node in wheels.values():
		(node as Node3D).rotation.y = lerpf((node as Node3D).rotation.y, -steer_in * 0.42, 1.0 - exp(-10.0 * delta))
	for spinner in wheel_spinners:
		(spinner as Node3D).rotation.x = -_wheel_spin / 0.33
	for w: Dictionary in _own_wheels:
		if bool(w["front"]):
			var st := w["steer"] as Node3D
			st.rotation.y = lerpf(st.rotation.y, -steer_in * 0.42, 1.0 - exp(-10.0 * delta))
		(w["spin"] as Node3D).rotation.x = _wheel_spin / float(w["r"])
	var acc: float = (forward_speed - _prev_fs) / maxf(delta, 0.001)
	_prev_fs = forward_speed
	_acc_s = lerpf(_acc_s, clampf(acc, -60.0, 60.0), 1.0 - exp(-6.0 * delta))
	# --- brake lights: invisible emitters at the rear lamps, red light while braking ---
	var braking: bool = brake_in and forward_speed > 0.0
	for b: Dictionary in brake_light_nodes:
		var glow: OmniLight3D = b["light"] as OmniLight3D
		if glow == null or not is_instance_valid(glow):
			continue
		glow.light_energy = 5.0 if braking else 0.0
	_update_skid(delta)
	if driver_root:
		var bob: float = sin(Time.get_ticks_msec() * 0.012) * 0.015 * minf(1.0, absf(forward_speed) / 20.0)
		driver_root.position.y = _driver_y + bob
		driver_root.rotation.z = lerpf(driver_root.rotation.z, -steer_in * 0.18, 1.0 - exp(-8.0 * delta))
	# --- source effects gating (visuals only; no physics state changes) ---
	var fx_cont := str(_char.get("fx_cont", ""))
	if fx_cont != "":
		_set_group_emitting(fx_cont, ability_active and _ab_left > 0.0)
	var fx_cont2 := str(_char.get("fx_cont2", ""))
	if fx_cont2 != "":
		_set_group_emitting(fx_cont2, ability_active and _ab_left > 0.0)
	if _shield_on and _shield_mesh and str(_char.get("kind", "")) == "shield_float":
		_shield_mesh.visible = ability_active
	if _minion_orbit and str(_char.get("kind", "")) == "minion_defence":
		_minion_orbit.visible = ability_active
		_minion_orbit.rotation.y += deg_to_rad(_p("ShieldSpeed", 600.0)) * delta  # source ShieldSpeed 600 (deg/s, like other rotvels)
	# Source mesh layers: wind tunnels stream backwards while the speed
	# powers are active (source emitter velocity z -1.5 in FX space =
	# backwards past the kart here), King Pig fan spins at its source
	# 2160 deg/s rotvel, Bubbles speedlines at 720 deg/s on X.
	var kind_vis := str(_char.get("kind", ""))
	var tunnel_on: bool = ability_active and (kind_vis == "speed_boost" or kind_vis == "chuck_dash")
	if _tunnel_node and is_instance_valid(_tunnel_node):
		_tunnel_node.visible = tunnel_on
		if tunnel_on:
			_tunnel_phase = fmod(_tunnel_phase + delta * 1.5, 2.37)
			_tunnel_node.position = _tunnel_base + Vector3(0, 0, _tunnel_phase)
	if _quarter_node and is_instance_valid(_quarter_node):
		_quarter_node.visible = tunnel_on and character_id == "Blue"
		if _quarter_node.visible:
			_quarter_node.position = Vector3(0, 0.5, 2.0 + fmod(_tunnel_phase * 4.0, 2.37))
			_quarter_node.rotation.y += delta * 2.0
	if _king_rig and _king_left > 0.0:
		_king_rig.visible = true
		_king_rig.position.y = sin(Time.get_ticks_msec() * 0.002) * 0.15
		if _king_fan_spin:
			_king_fan_spin.rotation.y += deg_to_rad(2160.0) * delta
	elif _king_rig:
		_king_rig.position.y = 0.0
	if _bolder_node and _bolder_node.visible and _bolder_speedlines:
		_bolder_speedlines.rotation.x += deg_to_rad(720.0) * delta
	_roll_ball(delta)
	_set_group_emitting("drift", is_drifting and _crash_time_left <= 0.0)
	_set_group_emitting("powerdrift", _boost_time_left > 0.0 and _crash_time_left <= 0.0)
	_set_group_emitting("speedboost", is_boosting and _crash_time_left <= 0.0)
	if is_boosting and not _speedboost_was_on:
		_restart_group("speedboost_burst")
	_speedboost_was_on = is_boosting
	var grounded_vis: bool = is_on_floor() and _king_left <= 0.0
	_set_group_emitting("trail", grounded_vis and forward_speed > 1.0 and _crash_time_left <= 0.0)
	_set_group_emitting("contact", grounded_vis and not on_road and absf(forward_speed) > 2.0 and _crash_time_left <= 0.0)
	_land_squash = maxf(0.0, _land_squash - delta * 3.5)
	if pivot:
		var sq: float = 1.0 - _land_squash * 0.18
		pivot.scale = Vector3(1.0 + (1.0 - sq) * 0.5, sq, 1.0 + (1.0 - sq) * 0.5) * _inflate_mul
		var tumble := Vector3.ZERO
		var hop := 0.0
		if _crash_time_left > 0.0:
			var p: float = 1.0 - _crash_time_left / crash_duration_player
			var turn: float = _crash_side * TAU * smoothstep(0.0, 1.0, p)
			tumble.y = turn  # spin out
			if _crash_roll:
				tumble.z = turn  # barrel roll on a hard hit
			hop = sin(p * PI) * (1.3 if _crash_roll else 0.35)
		if _daze_left > 0.0:  # groggy sway after a rescue
			tumble.z += sin(_daze_left * 14.0) * 0.18 * (_daze_left / DAZE_TIME)
			tumble.y += sin(_daze_left * 9.0) * 0.22 * (_daze_left / DAZE_TIME)
		pivot.rotation = tumble
		# offroad rumble
		if not on_road and is_on_floor() and absf(forward_speed) > 2.0:
			pivot.position.y = hop + randf_range(-0.03, 0.03)
		else:
			pivot.position.y = hop


func _on_sensor_area_entered(area: Area3D) -> void:
	if not controls_enabled:
		return
	if area.is_in_group("nitro_can"):
		nitro_meter = minf(100.0, nitro_meter + nitro_top_up * 100.0)  # RepPoints/NitroTopUp
		announce.emit("+NITRO", Color(0.45, 0.8, 1.0))
		if area.has_method("collect"):
			area.call("collect")
	elif area.is_in_group("hazard"):
		if _king_left <= 0.0 and _invuln_left <= 0.0 and _crash_cooldown <= 0.0:
			var away := Vector3(global_position.x - area.global_position.x, 0.0, global_position.z - area.global_position.z)
			_start_crash(away.normalized(), velocity, true)
			take_damage(DAMAGE_RAM_MAJOR)
			velocity *= 0.35
			area.call("collect")
	elif area.is_in_group("seed"):
		score_points += 10
		area.call("collect")
	elif area.is_in_group("coin"):
		score_points += 10  # ScoreCounterCollectedObject/ScoreCoin
		if area.has_method("collect"):
			area.call("collect")
	elif area.is_in_group("custom_drop"):
		if gliding or _rail_i>=0 or _lift_left>0 or _king_left>0 or _crash_time_left>0: return
		if velocity.dot(area.global_basis.z)<12.0 or not (_was_grounded or is_on_floor()): return
		# Carry entry velocity over the crest without a boost.
		_vy=velocity.y
		_lift_left=.19
		_settle=0.0
		_glued=0.0
		_was_grounded=false
		floor_snap_length=0.0
	elif area.is_in_group("custom_kick"):
		if gliding or _rail_i>=0 or _lift_left>0 or _king_left>0 or _crash_time_left>0: return
		var f:=area.global_basis.z
		if velocity.dot(f)<4.0: return
		var impulse:float=clampf(velocity.dot(f)*.17,5.0,7.5) * _track.race_pace
		velocity+=area.global_basis.y*impulse
		_vy=velocity.y
		_lift_left=.24
		_settle=0.0
		_glued=0.0
		_was_grounded=false
		floor_snap_length=0.0
		announce.emit("MINI SALTO",Color.ORANGE)
	elif area.is_in_group("boost_pad"):
		_boost_time_left = maxf(_boost_time_left, boost_time)  # Gameplay/Boost_Time
		_boost_accel_now = maxf(_boost_accel_now, boost_force)  # Controls/Boost_Force
		score_points += 50  # ScoreCounterHitBoostPad/Score
		announce.emit("BOOST!", Color(1.0, 0.65, 0.2))
	elif area.is_in_group("checkpoint"):
		var idx: int = int(area.get_meta("checkpoint_index", -1))
		if idx >= 0 and area.has_method("on_checkpoint_hit"):
			area.call("on_checkpoint_hit", idx)
