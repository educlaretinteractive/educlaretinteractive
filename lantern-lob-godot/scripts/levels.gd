class_name Levels
extends RefCounted
## Every night in the game, as plain data.
##
## "build" entries are listed bottom to top. x is the centre, bottom is height above the ground:
##   ["reed" | "clay" | "glass" | "iron", x, bottom, width, height]   a block
##   ["wheel", x, bottom, diameter]                          a round clay wheel
##   ["snuff" | "big" | "cracker", x, bottom]                a Snuff, a big Snuff, firecrackers
##   ["rock", x, bottom, width, height]                      solid stone that never moves
##
## Gadgets. Here the height is the centre, and angles are 0 right, 90 up, 180 left, 270 down:
##   ["wells", x, height, angle, x, height, angle]           a pair of moon wells and the way each faces
##   ["gust", x, height, width, tall, angle, strength]       wind; gravity is 980, for comparison
##   ["drum", x, height, width, angle]                       a bouncy drum and the way its skin faces
##   ["drift", x, height, width, tall, dx, dy, seconds]      a stone swaying dx, dy each way
##   ["mote", "ember" | "echo", x, height]                   a power-up to fly through
##
## "charms" fills the satchel ("sight", "band", "giant"), and "tip" is shown with the first seed.
## "par" is the number of seeds that earns three lanterns. One more earns two, any more earns one.

const CHAPTERS: Array[Dictionary] = [
	{"name": "Dusk", "first": 0, "count": 10},
	{"name": "Deep Night", "first": 10, "count": 10},
]

const NIGHTS: Array[Dictionary] = [
	{
		"name": "First Flicker", "seeds": ["burr", "burr", "burr"], "par": 1,
		"build": [
			["reed", 1040, 0, 24, 110], ["reed", 1190, 0, 24, 110], ["snuff", 1115, 0],
			["reed", 1115, 110, 200, 24], ["snuff", 1115, 134],
		],
	},
	{
		"name": "Two Porches", "seeds": ["burr", "burr", "burr", "burr"], "par": 2,
		"build": [
			["reed", 930, 0, 24, 90], ["reed", 1050, 0, 24, 90], ["reed", 990, 90, 160, 24], ["snuff", 990, 114],
			["reed", 1260, 0, 24, 130], ["reed", 1400, 0, 24, 130], ["snuff", 1330, 0], ["reed", 1330, 130, 190, 24],
			["glass", 1275, 154, 20, 80], ["glass", 1385, 154, 20, 80], ["snuff", 1330, 154], ["reed", 1330, 234, 160, 20],
		],
	},
	{
		"name": "Over the Shoulder", "seeds": ["samara", "samara", "burr"], "par": 2,
		"build": [
			["rock", 960, 0, 130, 250],
			["glass", 1140, 0, 22, 100], ["reed", 1290, 0, 24, 100], ["snuff", 1215, 0], ["reed", 1215, 100, 190, 24],
			["reed", 1160, 124, 22, 80], ["reed", 1270, 124, 22, 80], ["snuff", 1215, 124], ["reed", 1215, 204, 150, 20],
			["snuff", 1420, 0],
		],
	},
	{
		"name": "Short Fuse", "seeds": ["burr", "samara", "burr"], "par": 2,
		"build": [
			["reed", 1000, 0, 24, 100], ["reed", 1150, 0, 24, 100], ["cracker", 1075, 0], ["reed", 1075, 100, 200, 24],
			["snuff", 1030, 124], ["snuff", 1120, 124],
			["clay", 1290, 0, 40, 120], ["clay", 1420, 0, 40, 120], ["cracker", 1355, 0], ["clay", 1355, 120, 190, 26],
			["snuff", 1355, 146],
		],
	},
	{
		"name": "Full Pantry", "seeds": ["kernel", "kernel", "burr"], "par": 2,
		"build": [
			["reed", 980, 0, 24, 120], ["reed", 1110, 0, 24, 120], ["reed", 1240, 0, 24, 120],
			["snuff", 1045, 0], ["snuff", 1175, 0],
			["reed", 1045, 120, 128, 22], ["reed", 1175, 120, 128, 22],
			["glass", 1000, 142, 20, 90], ["reed", 1110, 142, 24, 90], ["glass", 1220, 142, 20, 90],
			["snuff", 1055, 142], ["snuff", 1165, 142],
			["reed", 1110, 232, 260, 22],
		],
	},
	{
		"name": "Kiln Yard", "seeds": ["burr", "kernel", "samara", "burr"], "par": 2,
		"build": [
			["clay", 960, 0, 50, 70], ["clay", 960, 70, 50, 70], ["glass", 960, 140, 24, 70],
			["reed", 1120, 0, 24, 110], ["reed", 1240, 0, 24, 110], ["snuff", 1180, 0], ["clay", 1180, 110, 170, 26],
			["wheel", 1140, 136, 56], ["snuff", 1215, 136],
			["clay", 1400, 0, 60, 60], ["clay", 1400, 60, 60, 60], ["snuff", 1400, 120],
		],
	},
	{
		"name": "Skylight", "seeds": ["cobble", "burr", "cobble", "burr"], "par": 2,
		"build": [
			["rock", 1000, 0, 60, 230], ["rock", 1220, 0, 60, 230],
			["snuff", 1075, 0], ["snuff", 1145, 0],
			["glass", 1110, 230, 200, 18],
			["reed", 1370, 0, 24, 140], ["reed", 1490, 0, 24, 140], ["reed", 1430, 140, 160, 22], ["snuff", 1430, 162],
		],
	},
	{
		"name": "The Verdigris Hood", "seeds": ["burr", "cobble", "kernel", "cobble", "burr"], "par": 3,
		"build": [
			["clay", 1010, 0, 40, 110], ["clay", 1230, 0, 40, 110], ["big", 1120, 0], ["reed", 1120, 110, 280, 26],
			["reed", 1040, 136, 24, 90], ["reed", 1200, 136, 24, 90], ["snuff", 1085, 136], ["snuff", 1155, 136], ["reed", 1120, 226, 200, 22],
			["cracker", 1380, 0], ["snuff", 1460, 0],
		],
	},
	{
		"name": "Three Terraces", "seeds": ["samara", "burr", "kernel", "cobble"], "par": 3,
		"build": [
			["rock", 980, 0, 180, 90], ["rock", 1210, 0, 180, 190], ["rock", 1440, 0, 180, 290],
			["reed", 930, 90, 22, 80], ["reed", 1030, 90, 22, 80], ["snuff", 980, 90], ["reed", 980, 170, 140, 20],
			["glass", 1160, 190, 20, 80], ["reed", 1260, 190, 22, 80], ["snuff", 1210, 190], ["reed", 1210, 270, 140, 20],
			["glass", 1390, 290, 20, 80], ["glass", 1490, 290, 20, 80], ["snuff", 1440, 290], ["reed", 1440, 370, 140, 20],
		],
	},
	{
		"name": "Last Light", "seeds": ["cobble", "samara", "kernel", "burr", "cobble"], "par": 3,
		"build": [
			["clay", 930, 0, 44, 130], ["clay", 1090, 0, 44, 130], ["big", 1010, 0], ["clay", 1010, 130, 220, 26],
			["glass", 950, 156, 20, 80], ["glass", 1070, 156, 20, 80], ["snuff", 1010, 156], ["reed", 1010, 236, 170, 22],
			["cracker", 1185, 0],
			["reed", 1290, 0, 26, 150], ["reed", 1470, 0, 26, 150], ["snuff", 1345, 0], ["snuff", 1415, 0], ["reed", 1380, 150, 230, 24],
			["big", 1380, 174],
		],
	},
	{
		"name": "Moon Wells", "seeds": ["burr", "burr", "burr"], "par": 2, "charms": {"sight": 1},
		"tip": "Whatever falls into one moon well leaves by the other",
		"build": [
			["rock", 900, 0, 70, 430], ["rock", 1190, 330, 500, 40],
			["wells", 800, 260, 180, 1540, 200, 180],
			["reed", 1060, 0, 24, 110], ["reed", 1200, 0, 24, 110], ["snuff", 1130, 0], ["reed", 1130, 110, 190, 24], ["snuff", 1130, 134],
			["clay", 1350, 0, 44, 100], ["snuff", 1350, 100],
		],
	},
	{
		"name": "The Bellows", "seeds": ["burr", "samara", "cobble", "burr"], "par": 3, "charms": {"band": 1},
		"tip": "Gusts bend a seed's path. Lean on them",
		"build": [
			["gust", 760, 420, 180, 840, 90, 2300],
			["rock", 1040, 0, 60, 300],
			["snuff", 1150, 0],
			["rock", 1260, 0, 130, 330], ["glass", 1215, 330, 20, 80], ["glass", 1305, 330, 20, 80], ["snuff", 1260, 330], ["reed", 1260, 410, 130, 20],
			["rock", 1450, 0, 110, 470], ["snuff", 1450, 470],
		],
	},
	{
		"name": "Festival Drums", "seeds": ["burr", "burr", "kernel", "burr"], "par": 3, "charms": {"sight": 1},
		"tip": "Drums bounce a seed and keep its trick ready",
		"build": [
			["rock", 980, 0, 60, 330], ["rock", 1120, 330, 340, 40],
			["drum", 1500, 260, 190, 180],
			["snuff", 1050, 0], ["clay", 1110, 0, 34, 120], ["snuff", 1110, 120], ["big", 1190, 0], ["iron", 1265, 0, 30, 110],
		],
	},
	{
		"name": "Ember Road", "seeds": ["burr", "samara", "burr", "burr"], "par": 3, "charms": {"giant": 1},
		"tip": "Fly through the Ember to set a seed ablaze",
		"build": [
			["mote", "ember", 640, 260], ["mote", "ember", 760, 400],
			["reed", 1020, 0, 40, 150], ["reed", 1064, 0, 40, 150], ["iron", 1330, 0, 34, 150],
			["snuff", 1160, 0], ["big", 1250, 0],
			["iron", 1170, 150, 380, 30], ["snuff", 1100, 180], ["snuff", 1240, 180],
		],
	},
	{
		"name": "Three Voices", "seeds": ["burr", "samara", "burr"], "par": 2, "charms": {"sight": 1, "band": 1},
		"tip": "An Echo turns one seed into three",
		"build": [
			["mote", "echo", 620, 330],
			["rock", 1030, 0, 90, 130], ["snuff", 1030, 130],
			["rock", 1200, 0, 90, 230], ["snuff", 1200, 230],
			["rock", 1370, 0, 90, 330], ["snuff", 1370, 330],
			["glass", 1500, 0, 22, 90], ["snuff", 1545, 0],
		],
	},
	{
		"name": "Pendulum", "seeds": ["burr", "cobble", "kernel", "burr"], "par": 3, "charms": {"sight": 1, "giant": 1},
		"tip": "Drifting stones keep a steady beat. Time your launch",
		"build": [
			["drift", 860, 270, 60, 190, 0, 150, 3.4],
			["rock", 1040, 0, 60, 170], ["rock", 1040, 330, 60, 260], ["rock", 1230, 590, 440, 40],
			["reed", 1160, 0, 24, 150], ["reed", 1330, 0, 24, 150], ["big", 1245, 0], ["reed", 1245, 150, 220, 26], ["snuff", 1200, 176], ["snuff", 1290, 176],
		],
	},
	{
		"name": "Round the Back", "seeds": ["cobble", "burr", "burr", "samara", "burr"], "par": 3, "charms": {"sight": 2},
		"tip": "Two pairs of wells. Match the colours",
		"build": [
			["rock", 1100, 0, 50, 380], ["rock", 1260, 0, 50, 380], ["snuff", 1150, 0], ["snuff", 1210, 0], ["glass", 1180, 380, 170, 18],
			["wells", 820, 430, 180, 1180, 560, 270],
			["wells", 940, 130, 180, 1560, 130, 180],
			["iron", 1340, 0, 30, 130], ["iron", 1395, 130, 170, 26], ["reed", 1450, 0, 24, 130], ["snuff", 1395, 0], ["snuff", 1395, 156],
		],
	},
	{
		"name": "Iron Cellar", "seeds": ["burr", "cobble", "kernel", "burr"], "par": 3, "charms": {"giant": 1, "band": 1},
		"tip": "Iron never breaks, but it can be moved",
		"build": [
			["iron", 1000, 0, 30, 140], ["iron", 1120, 0, 30, 140], ["snuff", 1060, 0], ["reed", 1060, 140, 170, 24], ["iron", 1060, 164, 130, 26], ["snuff", 1060, 190],
			["iron", 1250, 0, 30, 170], ["iron", 1450, 0, 30, 170], ["big", 1350, 0],
			["reed", 1350, 170, 240, 26], ["iron", 1350, 196, 120, 26], ["snuff", 1350, 222], ["big", 1545, 0],
		],
	},
	{
		"name": "Clockwork Green", "seeds": ["burr", "samara", "kernel", "burr", "cobble"], "par": 3, "charms": {"sight": 1, "band": 1},
		"tip": "Nothing here holds still",
		"build": [
			["drift", 800, 330, 180, 40, 150, 0, 3.0],
			["drum", 820, 17, 200, 90],
			["drift", 1130, 200, 50, 160, 0, 120, 2.6],
			["rock", 1010, 0, 100, 120], ["snuff", 1010, 120],
			["wells", 1330, 560, 180, 1555, 330, 200],
			["rock", 1330, 0, 220, 200], ["glass", 1250, 200, 20, 90], ["big", 1330, 200], ["reed", 1410, 200, 22, 90], ["reed", 1330, 290, 210, 22], ["snuff", 1330, 312],
			["snuff", 1500, 0],
		],
	},
	{
		"name": "The Longest Night", "seeds": ["burr", "samara", "kernel", "cobble", "burr", "cobble"], "par": 4,
		"charms": {"sight": 1, "band": 1, "giant": 1},
		"tip": "Everything you have learned",
		"build": [
			["mote", "ember", 560, 420], ["mote", "echo", 700, 250],
			["drift", 900, 260, 50, 170, 0, 140, 3.2],
			["clay", 1010, 0, 40, 140], ["clay", 1170, 0, 40, 140], ["big", 1090, 0], ["iron", 1090, 140, 220, 28],
			["reed", 1030, 168, 24, 90], ["reed", 1150, 168, 24, 90], ["snuff", 1090, 168], ["reed", 1090, 258, 170, 22], ["snuff", 1090, 280],
			["wells", 830, 520, 180, 1565, 240, 180],
			["rock", 1270, 0, 50, 420],
			["reed", 1350, 0, 24, 130], ["reed", 1470, 0, 24, 130], ["snuff", 1410, 0], ["reed", 1410, 130, 170, 24], ["big", 1410, 154],
		],
	},
]


static func chapter_of(night: int) -> int:
	return 1 if night >= int(CHAPTERS[1].first) else 0


static func starts_chapter(night: int) -> bool:
	return CHAPTERS.any(func(c: Dictionary) -> bool: return c.first == night)


static func ends_chapter(night: int) -> bool:
	return CHAPTERS.any(func(c: Dictionary) -> bool: return c.first + c.count - 1 == night)



static func lanterns_for(night: int, seeds_used: int) -> int:
	return clampi(3 - (seeds_used - int(NIGHTS[night].par)), 1, 3)
