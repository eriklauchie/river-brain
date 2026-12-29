// A copy of ../data/project.json, used when that file cannot be loaded.
window.riverProject={
  "note": "Hand-checked status of the Lower Reach. This file drives the diagram, the season lists and the map. Edit it when the City posts a change, then update 'checked'. The weekly robot does not write here.",
  "checked": "2026-12-22",
  "now": "winter",
  "stages": [
    {
      "id": "before",
      "label": "Before",
      "when": "To June 2026",
      "text": "Four low-head dams hold the river in flat pools between Bridge Street and Fulton Street. The drop of the old rapids is spent at four straight ledges, each with a dangerous roller below it.",
      "conf": "stable"
    },
    {
      "id": "season1",
      "label": "Summer 2026",
      "when": "July 1 to late fall",
      "text": "Crews enter the river on July 1. They build causeways, block off half the channel, take out Dam 2 and then Dam 1, and set rock where the ledges were.",
      "conf": "official"
    },
    {
      "id": "winter",
      "label": "Winter",
      "when": "2026 to 2027",
      "text": "All equipment is out of the river. Two dams are gone and water is breaking white over the new rock. Dams 3 and 4 still stand on either side of Bridge Street.",
      "conf": "official"
    },
    {
      "id": "season2",
      "label": "Summer 2027",
      "when": "Planned",
      "text": "Crews plan to return in July 2027, if flows and weather allow, to remove Dams 3 and 4, regrade the bed and place more habitat boulders.",
      "conf": "planned"
    },
    {
      "id": "done",
      "label": "Finished",
      "when": "Expected by end of 2027",
      "text": "The drop is spread along a rocky slope, with riffles, more than 125 habitat boulders and three J-hooks. Sixth Street Dam still stands upstream. How rough the water looks will change with the flow.",
      "conf": "planned"
    }
  ],
  "features": {
    "sixth": {
      "name": "Sixth Street Dam",
      "tag": "Stays",
      "text": "Not part of this project. It blocks invasive sea lamprey from the upper river, so it stays until a separate federal study decides what replaces it, if anything.",
      "src": [
        "city",
        "grww"
      ]
    },
    "d4": {
      "name": "Dam 4, just above Bridge Street",
      "tag": "Still standing",
      "text": "One of the two dams planned for removal in summer 2027. The bed upstream is to be regraded afterwards.",
      "src": [
        "city",
        "wzzm"
      ]
    },
    "d3": {
      "name": "Dam 3, just below Bridge Street",
      "tag": "Still standing",
      "text": "One of the two dams planned for removal in summer 2027.",
      "src": [
        "city",
        "wzzm"
      ]
    },
    "d2": {
      "name": "Dam 2, above Gillett Bridge",
      "tag": "Removed 2026",
      "text": "The first to go. The west half was out by early August and the rest by late October. Crews also dug out a hand-rolled steel pipe thought to date from the 1920s or earlier; what was left of it went to the Public Museum.",
      "src": [
        "grn",
        "city"
      ]
    },
    "d1": {
      "name": "Dam 1, above Pearl Street",
      "tag": "Removed 2026",
      "text": "Planned for the second year, started early in September. On October 28 Grand River Network said only part of the west end was dug out. The City's later winter update counts two dams removed, and WZZM's November report puts the two that remain at Bridge Street.",
      "src": [
        "city",
        "grn",
        "wzzm"
      ]
    },
    "arches": {
      "name": "Boulder drop structures",
      "tag": "Built 2026",
      "text": "Rows of large rock set from bank to bank between Dams 2 and 1. They hold the riverbed the way the dam did, but fish can climb them, and water breaks white over them.",
      "src": [
        "grn",
        "fox"
      ],
      "note": "Drawn as three rows because the City's project manager described three rows of boulders. Exact spots are schematic."
    },
    "boulders": {
      "name": "Habitat boulders",
      "tag": "Some placed, more to come",
      "text": "Single large rocks, all from Michigan, that give fish slack water to rest in. The first are between Dams 2 and 1 and south of the Blue Bridge. The design calls for more than 125 in all.",
      "src": [
        "grn",
        "grww"
      ],
      "note": "Boulder positions are schematic."
    },
    "jhooks": {
      "name": "J-hooks",
      "tag": "Built 2026",
      "text": "Three curved lines of rock at the river's edge between Pearl Street and Fulton Street. They slow the water near the bank so people can reach it more safely. The first went in by the Public Museum.",
      "src": [
        "grn"
      ],
      "note": "Only the museum J-hook has a published location. The other two are placed schematically."
    },
    "coffer": {
      "name": "Causeways and coffer dam",
      "tag": "Removed for winter",
      "text": "Temporary. Rock roads let trucks drive the riverbed, and rings of sandbags kept the west half of Dam 2 dry enough to dig. Curtains downstream caught the sediment.",
      "src": [
        "grn",
        "city"
      ],
      "note": "Drawn schematically."
    },
    "park": {
      "name": "Ah-Nab-Awen Park",
      "tag": "North end closed",
      "text": "The staging yard. The north end of the park and the west bank river trail beside it stay closed through winter and the 2027 season. A rebuild of the stretch from Bridge Street to Gillett Bridge is meant to follow, from fall 2027 to fall 2028, depending on the river work and funding.",
      "src": [
        "city",
        "park"
      ]
    },
    "riffle": {
      "name": "Regraded bed and riffles",
      "tag": "Planned",
      "text": "With all four dams out, the bed is graded into a continuous rocky slope. Shallow fast water over rock is where suckers, redhorse and smallmouth feed and spawn.",
      "src": [
        "grww"
      ]
    }
  },
  "did": [
    {
      "f": "park",
      "when": "May 18",
      "what": "Closed the park and set up",
      "text": "Ah-Nab-Awen Park became the staging yard. Ground was broken on Gillett Bridge on June 1.",
      "src": "city",
      "photo": "park-staging",
      "alt": "Excavators and boulder piles in Ah-Nab-Awen Park behind a fence"
    },
    {
      "f": "coffer",
      "when": "July 1",
      "what": "Entered the river",
      "text": "The first day the state permit allowed. Causeways, sandbag coffer dams and sediment curtains went in. Crews moved about 80 mussels and 1,600 fish out of the way this year.",
      "src": "grn",
      "photo": "river-entry",
      "alt": "A truck tips boulders into the river beside Gillett Bridge"
    },
    {
      "f": "d2",
      "when": "July to October",
      "what": "Took out Dam 2",
      "text": "Half of it was gone by early August. While digging, crews found a piece of limestone they believe was part of the original rapids.",
      "src": "fox",
      "photo": "dam-2",
      "alt": "An excavator and pumps on sandbag walls across the river"
    },
    {
      "f": "arches",
      "when": "Summer",
      "what": "Built the first rapids",
      "text": "Boulder structures now run bank to bank near Gillett Bridge, and in November a worker saw salmon spawning at the new rock.",
      "src": "mlive",
      "photo": "first-rapids",
      "alt": "An excavator arm over new rows of rock in the river"
    },
    {
      "f": "jhooks",
      "when": "Late summer",
      "what": "Set all three J-hooks",
      "text": "The first is at the Public Museum's new riverfront.",
      "src": "grn",
      "photo": "j-hooks",
      "alt": "The Public Museum riverfront, with boulders in the water"
    },
    {
      "f": "d1",
      "when": "From September",
      "what": "Took out Dam 1 early",
      "text": "It was scheduled for the second year. The City counts it out by the end of the season.",
      "src": "city",
      "photo": "dam-1",
      "alt": "Pumps push water over a sandbag wall in the river"
    }
  ],
  "next": [
    {
      "f": "park",
      "when": "Now to fall 2027",
      "what": "Park and west bank trail stay closed",
      "text": "The City says the north end of Ah-Nab-Awen Park and the trail beside it stay closed through the second season.",
      "src": "city",
      "photo": "park-closed",
      "alt": "Sandbags stacked behind a fence at the edge of the park"
    },
    {
      "f": "d4",
      "when": "Summer 2027",
      "what": "Remove Dams 3 and 4",
      "text": "They sit just above and just below Bridge Street. Crews plan to return in July, if conditions allow.",
      "src": "wzzm",
      "photo": "dams-3-4",
      "alt": "A kayaker below a low dam across the river"
    },
    {
      "f": "boulders",
      "when": "Summer 2027",
      "what": "Place the rest of the boulders",
      "text": "More large habitat rock goes in as the last dams come out.",
      "src": "wzzm",
      "photo": "boulders",
      "alt": "A truck tips a load of boulders at the edge of the river"
    },
    {
      "f": "riffle",
      "when": "By end of 2027",
      "what": "Finish the Lower Reach",
      "text": "Weather and river levels permitting. Grand Rapids WhiteWater says fall 2027.",
      "src": "city2",
      "photo": "lower-reach",
      "alt": "The river through downtown from above, in fall",
      "wide": 1303
    },
    {
      "f": "park",
      "when": "Fall 2027 to fall 2028",
      "what": "Rebuild Ah-Nab-Awen Park",
      "text": "Accessible paths and river access from Bridge Street to Gillett Bridge. Timing depends on the river work and funding.",
      "src": "park",
      "photo": "park-rebuild",
      "alt": "Gillett Bridge at Ah-Nab-Awen Park"
    },
    {
      "f": "sixth",
      "when": "July 2027",
      "what": "Draft study on Sixth Street Dam",
      "text": "A separate federal project. Nothing has been chosen, and there is no construction date.",
      "src": "grww",
      "photo": "sixth-street",
      "alt": "Boats below Sixth Street Dam, from above",
      "wide": 1098
    }
  ],
  "figures": [
    {
      "n": "2 of 4",
      "t": "low-head dams removed",
      "src": "city"
    },
    {
      "n": "23,000",
      "t": "tons of rock placed, roughly",
      "src": "mlive"
    },
    {
      "n": "75%",
      "t": "of the job done, per the City's project manager in November",
      "src": "mlive"
    },
    {
      "n": "$14.6M",
      "t": "construction contract, Taplin",
      "src": "grww"
    }
  ],
  "upper": {
    "text": "Sixth Street Dam is not part of the work above. It is old, and it is also what keeps sea lamprey out of the upper river. The Great Lakes Fishery Commission and the Army Corps are comparing seven options in a federal study. None has been chosen.",
    "dates": [
      {
        "when": "Spring 2026",
        "what": "Study resumed. Public meeting April 22, comments closed May 22."
      },
      {
        "when": "July 2027",
        "what": "Draft study expected."
      },
      {
        "when": "After that",
        "what": "A decision, a design and permits. No construction date exists."
      }
    ],
    "src": "grww"
  },
  "sources": {
    "city": {
      "name": "City of Grand Rapids",
      "url": "https://engage.grandrapidsmi.gov/lowerreach",
      "date": "Lower Reach project page, winter 2026 to 2027 update"
    },
    "city2": {
      "name": "City of Grand Rapids news, July 1, 2026",
      "url": "https://www.grandrapidsmi.gov/city-news/posts/grand-river-restoration-enters-the-river-july-1-marks-start-of-dam-removal-and-the-return-of-the-rapids/",
      "date": "July 1, 2026"
    },
    "grn": {
      "name": "Grand River Network",
      "url": "https://grandriver.network/2026/10/grand-river-restoration-progress/",
      "date": "October 28, 2026"
    },
    "wzzm": {
      "name": "WZZM 13",
      "url": "https://www.yahoo.com/news/articles/restore-rapids-project-begins-bring-214108209.html",
      "date": "November 12, 2026"
    },
    "mlive": {
      "name": "MLive",
      "url": "https://www.mlive.com/news/grand-rapids/2026/11/water-rushes-where-dams-once-stood-as-grand-river-restoration-reaches-75-completion.html",
      "date": "November 2026"
    },
    "fox": {
      "name": "FOX 17",
      "url": "https://www.fox17online.com/news/local-news/grand-rapids/grand-rapids-dam-removal-reveals-evidence-of-original-rapids-as-restoration-project-continues",
      "date": "Summer 2026"
    },
    "grww": {
      "name": "Grand Rapids WhiteWater",
      "url": "https://grandrapidswhitewater.org/the-project/",
      "date": "Read December 22, 2026"
    },
    "park": {
      "name": "Grand River Network, Ah-Nab-Awen Park",
      "url": "https://grandriver.network/projects/ah-nab-awen-park/",
      "date": "Read December 22, 2026"
    }
  },
  "headline": "Two dams are out. Two more come out in summer 2027."
};
