extends Node
## Everything a designer would tune: cast, karts, biomes and the season's events.

const CAST := {
	juno = {name = "Juno", title = "Desert courier", power = "Slingdash", does = "Bolts forward and bowls rivals over", color = Color("f0a35e"), pitch = 1.25},
	moss = {name = "Moss", title = "Sleepy gardener", power = "Overgrow", does = "Becomes a rolling hedge nothing can stop", color = Color("8db04a"), pitch = 0.72},
	pipa = {name = "Pipa", title = "Pond champion", power = "Riptide", does = "Sends a wave down the road ahead", color = Color("f2557d"), pitch = 1.4},
	rook = {name = "Rook", title = "Clockwork tinkerer", power = "Ricochet", does = "Armours up: walls fling him faster", color = Color("6b8599"), pitch = 0.85},
	tack = {name = "Tack", title = "Scrapyard king", power = "Junk Drop", does = "Dumps bouncing tyres on whoever is behind", color = Color("e2542f"), pitch = 1.0},
	luma = {name = "Luma", title = "Lamplighter", power = "Moonglide", does = "Spreads her wings, floats and pulls in screws", color = Color("a57fd6"), pitch = 1.55},
	bruno = {name = "Bruno", title = "Quarry cub", power = "Big Bang", does = "Blows up and flings nearby rivals away", color = Color("e8503a"), pitch = 0.8, cost = 500},
	trix = {name = "Trix", title = "Stage magician", power = "Triple Trick", does = "Splits into three and sweeps the road", color = Color("46c46a"), pitch = 1.35, cost = 800},
	olli = {name = "Olli", title = "River diver", power = "Bubble Up", does = "Lifts the rivals ahead in bubbles", color = Color("4ab8e8"), pitch = 1.15, cost = 1100},
	kiko = {name = "Kiko", title = "Jungle postman", power = "Boomerang", does = "Throws one that clears the way and comes back", color = Color("f2b01e"), pitch = 1.3, cost = 1500},
	dot = {name = "Dot", title = "Iceberg nanny", power = "Egg Drop", does = "Leaves bursting eggs on the road behind", color = Color("7a8ae8"), pitch = 1.5, cost = 2000},
}
const KARTS := {   # seven per world; each world's first one is free
	crate = {name = "Special Delivery", env = "meadow", cost = 0, stats = [1.0, 1.0, 1.0, 1.0], note = "A fruit crate with ambition"},
	gt = {name = "Green Flash", env = "meadow", cost = 600, stats = [1.01, 0.97, 0.99, 1.3], note = "Long bonnet, short temper"},
	hotrod = {name = "Hot Potato", env = "meadow", cost = 900, stats = [0.99, 1.08, 1.05, 0.95], note = "All engine, some seat"},
	roadster = {name = "Red Ribbon", env = "meadow", cost = 1400, stats = [1.03, 0.98, 1.04, 1.1], note = "Polished twice a day"},
	streamliner = {name = "Silver Spoon", env = "meadow", cost = 2200, stats = [1.02, 1.12, 1.0, 1.1], note = "Slips through the air"},
	formula = {name = "Blue Streak", env = "meadow", cost = 3000, stats = [1.05, 1.06, 1.06, 1.0], note = "Built for one thing"},
	comet = {name = "Tin Comet", env = "meadow", cost = 3600, stats = [1.07, 1.04, 1.02, 0.95], note = "Technically never flew"},
	jeep = {name = "Mud Puppy", env = "hollow", cost = 0, stats = [1.0, 1.0, 1.0, 1.0], note = "Goes where the road gave up"},
	log = {name = "Old Growth", env = "hollow", cost = 600, stats = [1.01, 0.97, 0.99, 1.3], note = "Three hundred rings, no brakes"},
	barrow = {name = "Barrow Knight", env = "hollow", cost = 900, stats = [0.99, 1.08, 1.05, 0.95], note = "Turns on a sixpence"},
	buggy = {name = "Roll Cage Ralph", env = "hollow", cost = 1400, stats = [1.03, 0.98, 1.04, 1.1], note = "Bounces and asks for more"},
	tractor = {name = "Plough Boy", env = "hollow", cost = 2200, stats = [1.02, 1.12, 1.0, 1.1], note = "Pulls like a mule"},
	boulder = {name = "Bedrock", env = "hollow", cost = 3000, stats = [1.05, 1.06, 1.06, 1.0], note = "Carved, not built"},
	crusher = {name = "Rubble Trouble", env = "hollow", cost = 3600, stats = [1.07, 1.04, 1.02, 0.95], note = "Rocks move for it"},
	wedge = {name = "Sunset Wedge", env = "canyon", cost = 0, stats = [1.0, 1.0, 1.0, 1.0], note = "Ankle height, sky ambitions"},
	muscle = {name = "Night Howler", env = "canyon", cost = 600, stats = [1.01, 0.97, 0.99, 1.3], note = "Two stripes, no manners"},
	dune = {name = "Dune Skimmer", env = "canyon", cost = 900, stats = [0.99, 1.08, 1.05, 0.95], note = "Flag up, chin down"},
	drifter = {name = "Sideways Sally", env = "canyon", cost = 1400, stats = [1.03, 0.98, 1.04, 1.1], note = "Never goes straight"},
	lowrider = {name = "Velvet Crawl", env = "canyon", cost = 2200, stats = [1.02, 1.12, 1.0, 1.1], note = "Scrapes in style"},
	scorpion = {name = "Stinger", env = "canyon", cost = 3000, stats = [1.05, 1.06, 1.06, 1.0], note = "Mind the tail"},
	rocket = {name = "Loop Rocket", env = "canyon", cost = 3600, stats = [1.07, 1.04, 1.02, 0.95], note = "Lit before you sit"},
	snowmobile = {name = "Frost Hopper", env = "frost", cost = 0, stats = [1.0, 1.0, 1.0, 1.0], note = "Skis first, questions later"},
	sled = {name = "Holly Sled", env = "frost", cost = 600, stats = [1.01, 0.97, 0.99, 1.3], note = "Still full of presents"},
	plow = {name = "Snow Shover", env = "frost", cost = 900, stats = [0.99, 1.08, 1.05, 0.95], note = "Clears its own lane"},
	tub = {name = "Bath Time", env = "frost", cost = 1400, stats = [1.03, 0.98, 1.04, 1.1], note = "Slippery when dry"},
	skiracer = {name = "Slalom King", env = "frost", cost = 2200, stats = [1.02, 1.12, 1.0, 1.1], note = "Edges like a razor"},
	snowcat = {name = "Snow Cat", env = "frost", cost = 3000, stats = [1.05, 1.06, 1.06, 1.0], note = "Climbs anything white"},
	bobsled = {name = "Ice Bullet", env = "frost", cost = 3600, stats = [1.07, 1.04, 1.02, 0.95], note = "No steering, all nerve"},
	biplane = {name = "Barn Stormer", env = "sky", cost = 0, stats = [1.0, 1.0, 1.0, 1.0], note = "Two wings, one prayer"},
	paperplane = {name = "Fold Runner", env = "sky", cost = 600, stats = [1.01, 0.97, 0.99, 1.3], note = "Made in maths class"},
	balloon = {name = "Basket Case", env = "sky", cost = 900, stats = [0.99, 1.08, 1.05, 0.95], note = "Lighter than it looks"},
	copter = {name = "Whirly Bird", env = "sky", cost = 1400, stats = [1.03, 0.98, 1.04, 1.1], note = "Spins above its station"},
	kettle = {name = "Boiling Point", env = "sky", cost = 2200, stats = [1.02, 1.12, 1.0, 1.1], note = "Whistles past everyone"},
	saucer = {name = "Visitor", env = "sky", cost = 3000, stats = [1.05, 1.06, 1.06, 1.0], note = "Not from around here"},
	jetfighter = {name = "Cloud Cutter", env = "sky", cost = 3600, stats = [1.07, 1.04, 1.02, 0.95], note = "Leaves a white line"},
}
const STAT_NAMES := ["Top speed", "Push-off", "Handling", "Weight"]
const UPGRADE_COST := [120, 260, 480, 800, 1300]
const UPGRADE_STEP := 0.018
const UPGRADE_GAIN := [1.0, 2.2, 1.4, 3.0]

## Achievements: id, name, how to get it.
const AWARDS := [["win", "First Past the Post", "Win a race"], ["perfect", "Three of a Kind", "Earn three stars on an event"], ["wrecker", "Sorry About That", "Knock out a rival"], ["show", "Show Off", "Land five tricks in one event"],
	["smash", "Demolition Crew", "Score 8000 in one smash event"], ["rich", "Screw Loose", "Hold 2000 screws"], ["garage", "Collector", "Own ten karts"], ["daily", "Regular", "Win stars on the daily course three days running"], ["tour", "World Tour", "Earn a star in all five worlds"], ["cup", "Champion", "Win the Rattlebox Cup"]]
const CUP := ["m1", "c1", "h1", "f1", "a1"]          # one race in each world
const POINTS := [10, 7, 4, 2]
const BIOMES := {
	meadow = {phys = {grip = 1.25, drag = 0.9, turn = 1.0, g = 1.0, air = 1.0, glide = 0, brake = 1.0, drift = 1.0, bump = 0, trick = 1.0}, width = 1.15, pitch = 1.3, must = ["skyway", "tunnel"], pieces = {turn = 1.0, holes = 0.0, air = 0.3, edge = 0.4, roof = 1.4}, kerb = "8a5a9a", name = "Speedway", rule = "A wide smooth road by the sea: full speed, sharp grip", ground = "grass", cliff = "rock", road = "soil",
		g1 = Color("4f9c33"), g2 = Color("86c23e"), rock = Color("5d93a6"), dirt = Color("a9845c"), road_c = Color("d9ac52"), paint = Color("fff3d6"), blade = Color("78c23f"), blade2 = Color("c4dd58"),
		top = Color("2a7fe0"), hor = Color("c6e4ff"), low = Color("c4dcc0"), sun = Color("fff0cf"), sun_e = 2.0, amb = 0.85, fog = Color("cfe4ee"), fog_d = 0.0009, grade = [Color("2f6f8f"), Color("ffe6bf")], sun_dir = Vector3(-34, 128, 0), cloud = 0.35, stars = 0.0, aurora = 0.0, ridge = Color("7fb3a6"),
		amp = 15.0, rise = 24.0, terrace = 0.0, music = "race_day", trees = [["tree_a", 1.0, 6.0], ["tree_b", 0.45, 6.0], ["tree_c", 0.5, 6.0], ["poplar", 0.4, 5.0], ["bush", 0.9, 3.4], ["rock_a", 0.16, 3.5], ["rock_c", 0.16, 3.5]], small = ["flowers", "bush", "rock_e"], big = ["mill", "barn", "hive", "cottage", "mill"], grass = 1.0},
	canyon = {phys = {grip = 1.15, drag = 1.0, turn = 1.16, g = 0.95, air = 1.6, glide = 0, brake = 1.1, drift = 1.0, bump = 0, trick = 1.8}, width = 0.95, pitch = 1.43, must = ["loop", "skyway", "corkscrew"], pieces = {bank = 3.0, spiral = 2.0, air = 1.6, drop = 1.5, roof = 1.3, roll = 1.3, squeeze = 0.8}, kerb = "e2432a", name = "Stunt", rule = "Desert half-pipes, corkscrews and jumps: tricks pay far more", ground = "sand", cliff = "cliff", road = "gravel",
		g1 = Color("d9895a"), g2 = Color("ecb67e"), rock = Color("c2603f"), dirt = Color("cf8552"), road_c = Color("e0aa55"), paint = Color("fff0d2"), blade = Color("b9a552"), blade2 = Color("d9b860"),
		top = Color("1f86c4"), hor = Color("ffdcb4"), low = Color("e09a62"), sun = Color("ffe0b4"), sun_e = 2.1, amb = 1.05, fog = Color("f0c6a0"), fog_d = 0.0017, grade = [Color("4a4a8a"), Color("ffd9a0")], sun_dir = Vector3(-27, 215, 0), cloud = 0.25, stars = 0.0, aurora = 0.0, ridge = Color("b5674a"),
		amp = 12.0, rise = 46.0, terrace = 7.5, music = "race_canyon", trees = [["mesa", 0.3, 10.0], ["rock_b", 0.45, 4.0], ["rock_d", 0.45, 4.0], ["deadtree", 0.4, 4.5], ["cactus_a", 0.8, 4.0], ["cactus_b", 0.6, 3.4], ["sage", 1.3, 3.2]], small = ["sage", "rock_b", "cactus_b"], big = ["mesa", "rockarch", "watertower", "mesa"], grass = 0.3},
	hollow = {phys = {grip = 0.7, drag = 1.14, turn = 0.97, g = 1.08, air = 0.8, glide = 0, brake = 1.0, drift = 1.0, bump = 1.0, trick = 1.0}, width = 1.4, pitch = 1.43, must = ["skyway", "washboard"], pieces = {wall = 2.5, roof = 2.0, holes = 0.5, field = 1.0, squeeze = 1.6, edge = 1.3, turn = 0.8}, kerb = "8a5a34", name = "Rocky Road", air = "canyon", rule = "Loose stones between tall cliffs: less grip, and knocks that punish light karts", ground = "grass", cliff = "rock", road = "gravel",
		g1 = Color("4d7a2e"), g2 = Color("77a13c"), rock = Color("41748f"), dirt = Color("8a6038"), road_c = Color("a9733f"), paint = Color("fff0d2"), blade = Color("6ea838"), blade2 = Color("b9cf55"),
		top = Color("2f78c8"), hor = Color("c9e0ee"), low = Color("b9c9b0"), sun = Color("ffedc4"), sun_e = 2.0, amb = 0.8, fog = Color("c3d8e0"), fog_d = 0.001, grade = [Color("2f6f8f"), Color("ffe6bf")], sun_dir = Vector3(-38, 70, 0), cloud = 0.3, stars = 0.0, aurora = 0.0, ridge = Color("5f93a8"),
		amp = 24.0, rise = 52.0, terrace = 7.0, music = "race_canyon", trees = [["goldtree", 0.7, 6.0], ["rock_b", 0.7, 4.0], ["rock_d", 0.7, 4.0], ["rock_a", 0.4, 3.5], ["bush", 0.5, 3.4]], small = ["shroom_b", "fern", "shroom_c"], big = ["shroom_a", "glowtree", "stumphouse"], grass = 0.9},
	frost = {phys = {grip = 0.45, drag = 0.93, turn = 0.9, g = 1.0, air = 1.0, glide = 0, brake = 0.55, drift = 1.5, bump = 0, trick = 1.0}, width = 1.3, pitch = 1.82, must = ["skyway", "plunge"], pieces = {turn = 1.8, bank = 2.0, holes = 0.0, drop = 2.2, field = 1.6, edge = 0.0, wall = 0.6}, kerb = "d23a2a", name = "Sub Zero", rule = "Snow and ice: slide, drift, brake early", ground = "snow", cliff = "rock", road = "snow",
		g1 = Color("ffffff"), g2 = Color("dcecff"), rock = Color("6f86b0"), dirt = Color("b4cbe2"), road_c = Color("d6e6f8"), paint = Color("ff8f3a"), blade = Color("c9dcea"), blade2 = Color("eef6ff"),
		top = Color("2a62c4"), hor = Color("cfe4fb"), low = Color("a9bfe6"), sun = Color("ffd0a4"), sun_e = 2.15, amb = 1.4, fog = Color("b4c8e8"), fog_d = 0.0017, grade = [Color("2f4a9a"), Color("ffd8d0")], sun_dir = Vector3(-21, 150, 0), cloud = 0.12, stars = 0.5, aurora = 0.7, ridge = Color("6d8cc4"),
		amp = 18.0, rise = 40.0, terrace = 0.0, music = "race_frost", trees = [["pine_a", 1.3, 5.0], ["pine_b", 1.0, 4.2], ["pine_c", 0.14, 5.0], ["icespike", 0.25, 4.2], ["rock_a", 0.2, 3.6], ["rock_c", 0.2, 3.6]], small = ["pine_b", "rock_e"], big = ["icespike", "cabin", "pine_a"], grass = 0.12},
	sky = {phys = {grip = 1.0, drag = 0.96, turn = 1.0, g = 0.6, air = 2.2, glide = 8.0, brake = 0.8, drift = 1.0, bump = 0, trick = 1.3}, width = 0.9, pitch = 1.56, must = ["flight", "skyway"], pieces = {air = 1.4, hop = 1.3, drop = 1.5, roof = 0.0, wall = 0.4, field = 1.4, squeeze = 1.5, edge = 1.5, bank = 1.4}, kerb = "7a5236", name = "Air", look = "meadow", sink = 34.0, rule = "Thin air: long glides, and rings that throw you higher", ground = "snow", cliff = "rock", road = "cobble",
		g1 = Color("eef4ff"), g2 = Color("ffffff"), rock = Color("4f8fb4"), dirt = Color("8a6a48"), road_c = Color("b98446"), paint = Color("fff3d6"), blade = Color("78c23f"), blade2 = Color("c4dd58"),
		top = Color("1c5fd0"), hor = Color("bfe0ff"), low = Color("eaf4ff"), sun = Color("fff0cf"), sun_e = 2.0, amb = 0.85, fog = Color("dcecff"), fog_d = 0.0009, grade = [Color("2f6f8f"), Color("ffe6bf")], sun_dir = Vector3(-34, 128, 0), cloud = 0.7, stars = 0.0, aurora = 0.0, ridge = Color("7fb3a6"),
		amp = 15.0, rise = 24.0, terrace = 0.0, music = "race_day", trees = [["pillar", 0.14, 28.0], ["airship", 0.025, 30.0], ["rock_e", 1.0, 0.0]], small = ["rock_e"], big = ["airship"], grass = 0.0}
}
## Each biome has two courses and four events. A course is only its words and its seed.
const EVENTS := [
	{id = "m1", biome = "meadow", kind = "race", name = "Clover Dash", seed = 11, prompt = "easy sunny honey meadow with a smash field, a squeeze and a shortcut", rivals = 0.30, prize = 150},
	{id = "m2", biome = "meadow", kind = "smash", name = "Hay Day", seed = 11, prompt = "easy sunny honey meadow with a smash field, a squeeze and a shortcut", goals = [4000, 7000, 10000], prize = 160},
	{id = "m3", biome = "meadow", kind = "race", name = "Windmill Mile", seed = 23, prompt = "flowing honey meadow with windmill, a tunnel, rollers, a bowl and two shortcuts", rivals = 0.24, prize = 200},
	{id = "m4", biome = "meadow", kind = "duel", name = "Duel: Pipa", foe = "pipa", seed = 23, prompt = "flowing honey meadow with windmill, a tunnel, rollers, a bowl and two shortcuts", rivals = 0.36, prize = 250},
	{id = "c1", biome = "canyon", kind = "race", name = "Red Rattle", seed = 31, prompt = "red canyon with a chasm, a gorge, a ledge and two shortcuts", rivals = 0.55, prize = 220},
	{id = "c2", biome = "canyon", kind = "rush", name = "Beat the Dust", seed = 31, prompt = "red canyon with a chasm, a gorge, a ledge and two shortcuts", goals = [4, 14, 22], prize = 240},
	{id = "c3", biome = "canyon", kind = "race", name = "Mesa Breaker", seed = 47, prompt = "wild canyon with two chasms, two drops, a rope bridge and two shortcuts", rivals = 0.46, prize = 280},
	{id = "c4", biome = "canyon", kind = "duel", name = "Duel: Tack", foe = "tack", seed = 47, prompt = "wild canyon with two chasms, two drops, a rope bridge and two shortcuts", rivals = 0.46, prize = 320},
	{id = "h1", biome = "hollow", kind = "race", name = "Sporelight", seed = 53, prompt = "rocky mushroom valley with an arch, stepping stones and two shortcuts", rivals = 0.54, prize = 300},
	{id = "h2", biome = "hollow", kind = "smash", name = "Crystal Crash", seed = 53, prompt = "rocky mushroom valley with an arch, stepping stones and two shortcuts", goals = [2500, 4500, 7000], prize = 320},
	{id = "h3", biome = "hollow", kind = "race", name = "Boulder Run", seed = 61, prompt = "technical mushroom forest with a spiral, a tunnel, a twist, a broken deck and two shortcuts", rivals = 0.52, prize = 360},
	{id = "h4", biome = "hollow", kind = "duel", name = "Duel: Luma", foe = "luma", seed = 61, prompt = "technical mushroom forest with a spiral, a tunnel, a twist, a broken deck and two shortcuts", rivals = 0.85, prize = 420},
	{id = "f1", biome = "frost", kind = "race", name = "Lantern Run", seed = 71, prompt = "snowy mountain with lanterns, a drop tunnel, a ridge and two shortcuts", rivals = 0.74, prize = 400},
	{id = "f2", biome = "frost", kind = "rush", name = "Cold Snap", seed = 71, prompt = "snowy mountain with lanterns, a drop tunnel, a ridge and two shortcuts", goals = [1, 10, 17], prize = 420},
	{id = "f3", biome = "frost", kind = "race", name = "Avalanche Alley", seed = 8008, prompt = "wild snow mountain with three drops, two ramps, a rope bridge, a funnel and three shortcuts", rivals = 0.62, prize = 480},
	{id = "f4", biome = "frost", kind = "duel", name = "Duel: Rook", foe = "rook", seed = 8008, prompt = "wild snow mountain with three drops, two ramps, a rope bridge, a funnel and three shortcuts", rivals = 0.60, prize = 600},
	{id = "a1", biome = "sky", kind = "race", name = "Cloud Hop", seed = 71, prompt = "flowing sky with two chasms, two ramps and a shortcut", rivals = 0.30, prize = 320},
	{id = "a2", biome = "sky", kind = "smash", name = "Kite Smash", seed = 71, prompt = "flowing sky with two chasms, two ramps and a shortcut", goals = [2500, 4500, 6500], prize = 320},
	{id = "a3", biome = "sky", kind = "rush", name = "Jet Stream", seed = 83, prompt = "wild sky with three drops, two ramps and two shortcuts", goals = [12.0, 8.0, 4.0], prize = 360},
]
## One new course a day, the same for everybody: the place, the words and the kind all come out of the date.
static func daily(day: int) -> Dictionary:
	var r := RandomNumberGenerator.new(); r.seed = day * 7919; var b: String = BIOMES.keys()[day % 5]; var kind: String = ["race", "smash", "rush"][day % 3]
	var bag := ["two chasms", "a spiral", "a tunnel", "two drops", "a squeeze", "a gorge", "a ledge", "a rope bridge", "rollers", "a bowl", "a funnel", "an arch"]; for i in range(bag.size() - 1, 0, -1): var j := r.randi() % (i + 1); var x: String = bag[i]; bag[i] = bag[j]; bag[j] = x
	return {id = "daily", day = day, biome = b, kind = kind, name = course_name(b, day), seed = 100000 + day, prize = 260, goals = [1, 10, 18] if kind == "rush" else [], prompt = "%s %s with %s, %s and two shortcuts" % [["flowing", "technical", "wild"][r.randi() % 3], {meadow = "honey meadow", canyon = "stunt desert", hollow = "rocky mushroom valley", frost = "snowy mountain", sky = "open sky"}[b], bag[0], bag[1]]}
static func course_name(biome: String, from: int) -> String:
	var r := RandomNumberGenerator.new(); r.seed = from; var a: Array = {sky = ["Cirrus", "Kite", "Zephyr", "Nimbus"], meadow = ["Clover", "Honey", "Bumble", "Barley"], canyon = ["Rust", "Ember", "Coyote", "Copper"], hollow = ["Spore", "Glow", "Velvet", "Moth"], frost = ["Lantern", "Icicle", "Drift", "Aurora"]}[biome]; return a[r.randi() % 4] + " " + ["Run", "Rattle", "Mile", "Tumble", "Dash", "Chute", "Ramble", "Plunge"][r.randi() % 8]
static func course(e: Dictionary) -> Dictionary:
	var sp := Planner.read(e.prompt); sp.biome = e.biome; sp.seed = e.seed; if e.kind == "smash": sp.kind = "smash"
	return sp
