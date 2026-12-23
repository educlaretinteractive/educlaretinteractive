class_name Levels
extends RefCounted
## Every night in the game, as plain data.
##
## "build" entries are listed bottom to top. x is the centre, bottom is height above the ground:
##   ["reed" | "clay" | "glass", x, bottom, width, height]   a block
##   ["wheel", x, bottom, diameter]                          a round clay wheel
##   ["snuff" | "big" | "cracker", x, bottom]                a Snuff, a big Snuff, firecrackers
##   ["rock", x, bottom, width, height]                      solid stone that never moves
##
## "par" is the number of seeds that earns three lanterns. One more earns two, any more earns one.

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
]


static func lanterns_for(night: int, seeds_used: int) -> int:
	return clampi(3 - (seeds_used - int(NIGHTS[night].par)), 1, 3)
