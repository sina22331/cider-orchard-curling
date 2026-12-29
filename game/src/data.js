// Cider Orchard Curling — data tables: 24 rival skips, 12 orchard sheets,
// 36 strategy cards, 18 upgrades & feats, 24 trials, 6 shot calls, weather.
// Every number on the cover is counted from these tables and used in play.

export const SHOT_CALLS = [
  { id: "draw",   name: "Draw",   key: "1", power: 1.00, blurb: "Glide to the button and settle in the house." },
  { id: "guard",  name: "Guard",  key: "2", power: 0.82, blurb: "Park short of the house to shield your counters." },
  { id: "takeout",name: "Takeout",key: "3", power: 1.38, blurb: "Heavy weight. Blast their stone clean out." },
  { id: "freeze", name: "Freeze", key: "4", power: 1.06, blurb: "Kiss their stone and stop touching it." },
  { id: "raise",  name: "Raise",  key: "5", power: 1.22, blurb: "Tap your own guard forward into the rings." },
  { id: "peel",   name: "Peel",   key: "6", power: 1.52, blurb: "Maximum weight: remove guard and shooter." },
];

// 24 named rival skips. draw / takeout / sweep are 40..98 skill ratings that
// drive aim error, weight error and how hard their sweepers work.
const SKIP_ROWS = [
  ["Mabel Thorn", "Apple", 62, 55, 70, "Patient guard-layer"],
  ["Old Bramley", "Apple", 71, 60, 64, "Draws to the lid"],
  ["Pippin Rue", "Pear", 58, 74, 61, "Loves a heavy peel"],
  ["Sorrel Finch", "Pear", 66, 63, 78, "Sweeps like weather"],
  ["Cider Jack", "Apple", 69, 77, 58, "Hit-and-roll merchant"],
  ["Wren Halloway", "Pear", 74, 66, 72, "Freezes on a dime"],
  ["Tomas Quince", "Apple", 60, 82, 55, "All weight, no fear"],
  ["Hazel Marrow", "Pear", 78, 61, 80, "Honey-lane artist"],
  ["Fig Newton-Noor", "Apple", 64, 70, 66, "Raises guards for fun"],
  ["Bram Cox", "Pear", 72, 72, 69, "Balanced orchard pro"],
  ["Lottie Russet", "Apple", 80, 64, 75, "Button hunter"],
  ["Emrys Vale", "Pear", 67, 85, 62, "Takeout surgeon"],
  ["Prue Ashmead", "Apple", 76, 69, 84, "Never wastes a sweep"],
  ["Solomon Pearmain", "Pear", 83, 71, 73, "Reads curl like print"],
  ["Kitty Calville", "Apple", 70, 88, 60, "Peels the front door"],
  ["Amos Dabinett", "Pear", 85, 74, 79, "Championship temperament"],
  ["Rosa Blenheim", "Apple", 79, 81, 71, "Aggressive with hammer"],
  ["Ivor Conference", "Pear", 81, 78, 83, "No weak shot in the bag"],
  ["Maud Egremont", "Apple", 88, 76, 86, "Draws around anything"],
  ["Silas Beurre", "Pear", 84, 90, 74, "Hits the broom every time"],
  ["Vera Pitmaston", "Apple", 90, 82, 88, "Honey lanes bend for her"],
  ["Obadiah Williams", "Pear", 87, 93, 80, "The peel is personal"],
  ["Agatha Sturmer", "Apple", 93, 86, 91, "Orchard legend, still sharp"],
  ["The Cider King", "Pear", 96, 94, 95, "Final boss of the frozen pond"],
];
export const SKIPS = SKIP_ROWS.map((r, i) => ({
  id: i, name: r[0], fruit: r[1], draw: r[2], takeout: r[3], sweep: r[4], style: r[5],
  prize: 12 + i * 6,
}));

// 12 orchard sheets: ice speed (friction), curl strength, pebble grain, tint.
const VENUE_ROWS = [
  ["Home Pond", 1.00, 1.00, 0.5, "#dceef7", "Our own frozen orchard pond"],
  ["Bramley Rows", 0.94, 1.08, 0.6, "#d8ecf4", "Long shadows between the trees"],
  ["Cider Barn Sheet", 1.06, 0.92, 0.4, "#e3f0ee", "Sheltered, quick and true"],
  ["Russet Hollow", 0.90, 1.15, 0.8, "#d4e9f2", "Heavy pebble, big curl"],
  ["Quince Terrace", 1.10, 0.88, 0.3, "#e8f2e9", "Glass-fast morning ice"],
  ["Pearmain Steps", 0.97, 1.04, 0.55, "#dcebf6", "Terraced rows, gentle drift"],
  ["Market Green", 1.03, 0.97, 0.65, "#e6efe2", "Village crowd, cider stalls"],
  ["Frost Fair Rink", 1.12, 1.10, 0.45, "#e2eefb", "Festival ice, bunting overhead"],
  ["Old Millrace", 0.92, 1.20, 0.75, "#d2e6f0", "The stream still thinks underneath"],
  ["Hilltop Orchard", 1.08, 0.95, 0.35, "#eaf3e4", "Wind-polished, sun all day"],
  ["Beehive Corner", 0.99, 1.12, 0.6, "#f0ecd8", "Honey lanes run extra sweet"],
  ["King's Press Yard", 1.05, 1.06, 0.5, "#e4edf8", "Championship sheet by the press"],
];
export const VENUES = VENUE_ROWS.map((r, i) => ({
  id: i, name: r[0], ice: r[1], curl: r[2], pebble: r[3], tint: r[4], blurb: r[5],
}));

// 36 strategy cards: 12 orchard tricks in 3 tiers. Play one before a throw;
// the effect is real physics or scoring, never just a picture.
const CARD_BASES = [
  ["Honey Brush", "sweep", "+sweep power this stone"],
  ["Wide Lane", "lane", "honey lane paints wider"],
  ["Steady Hand", "aim", "aim wobble halved"],
  ["True Weight", "weight", "weight error halved"],
  ["Extra Curl", "curl", "+curl on this stone"],
  ["Soft Landing", "brake", "stone brakes sooner in house"],
  ["Guard Root", "root", "your guard resists takeouts"],
  ["Heavy Fruit", "mass", "shooter carries through hits"],
  ["Bee Line", "steer", "honey lanes steer harder"],
  ["Second Wind", "sweep2", "sweep lasts the whole slide"],
  ["Orchard Luck", "luck", "near misses nudge kindly"],
  ["King's Eye", "guide", "shows the full predicted path"],
];
export const CARDS = [];
for (let tier = 0; tier < 3; tier++) {
  for (let b = 0; b < CARD_BASES.length; b++) {
    const [name, kind, blurb] = CARD_BASES[b];
    CARDS.push({
      id: tier * 12 + b, kind, tier: tier + 1,
      name: tier === 0 ? name : tier === 1 ? name + " +" : name + " ★",
      power: [1, 1.6, 2.4][tier],
      blurb: blurb + (tier ? ` (×${[1, 1.6, 2.4][tier]})` : ""),
    });
  }
}

// 18 upgrades & feats: 9 buyable upgrades (cider coins) + 9 feats to earn.
export const UPGRADES = [
  { id: "brush1", name: "Horsehair Brush", cost: 30, blurb: "+12% sweep power" },
  { id: "brush2", name: "Beeswax Brush", cost: 80, blurb: "+25% sweep, wider lane" },
  { id: "shoes", name: "Felt Sliders", cost: 40, blurb: "Aim wobble −30%" },
  { id: "gloves", name: "Orchard Gloves", cost: 50, blurb: "Weight error −30%" },
  { id: "stones", name: "Polished Granite", cost: 90, blurb: "Your stones curl +10%" },
  { id: "honey", name: "Wildflower Honey", cost: 70, blurb: "Honey lanes cut 6% more friction" },
  { id: "scout", name: "Skip's Notebook", cost: 60, blurb: "Predicted path always shown" },
  { id: "team", name: "Second Sweeper", cost: 120, blurb: "Auto-sweep assist joins in" },
  { id: "barn", name: "Barn Banner", cost: 150, blurb: "+50% coins from wins" },
];
export const FEATS = [
  { id: "firstwin", name: "First Pressing", blurb: "Win any match" },
  { id: "blank", name: "Blank Canvas", blurb: "Blank an end with hammer" },
  { id: "three", name: "Hat-Trick Harvest", blurb: "Score 3+ in one end" },
  { id: "takeout", name: "Orchard Thinning", blurb: "Take out 10 stones total" },
  { id: "button", name: "On the Lid", blurb: "Rest a stone on the button" },
  { id: "honeylane", name: "Honey Rider", blurb: "Ride a honey lane into the house" },
  { id: "comeback", name: "Late Frost Comeback", blurb: "Win after trailing by 3" },
  { id: "ladder12", name: "Half the Orchard", blurb: "Beat 12 career skips" },
  { id: "king", name: "Dethrone the King", blurb: "Beat The Cider King" },
];

// Weather / market events, one per end, shown on the calendar strip.
export const WEATHER = [
  { id: "sun", name: "Winter Sun", ice: 1.00, curl: 1.00, blurb: "True ice, honest curl" },
  { id: "frost", name: "Hard Frost", ice: 0.90, curl: 1.08, blurb: "Fast sheet, lively curl" },
  { id: "thaw", name: "Soft Thaw", ice: 1.14, curl: 0.90, blurb: "Heavy ice, stones die early" },
  { id: "wind", name: "Orchard Wind", ice: 1.00, curl: 1.18, blurb: "Curl amplified downwind" },
  { id: "market", name: "Market Day", ice: 1.04, curl: 0.96, blurb: "Crowd noise, double coins" },
  { id: "snow", name: "Light Snow", ice: 1.08, curl: 1.04, blurb: "Dusty pebble, grippy lines" },
];

// 24 trials: preset stone layouts with a target. x/y are sheet units:
// x 0..100 (hack to back), y -50..50 across. team: 0 apple (you), 1 pear.
export const TRIALS = [];
{
  const seeds = [
    ["First Draw", [], 1], ["Guard the Lid", [[88, 0, 0]], 1],
    ["Nudge the Pear", [[86, 2, 1]], 1], ["Around the Guard", [[74, 0, 1], [88, -4, 1]], 1],
    ["Double Trouble", [[87, -6, 1], [87, 6, 1]], 1], ["Freeze Frame", [[85, 0, 1]], 1],
    ["Raise the Roof", [[72, 0, 0], [88, 3, 1]], 1], ["Peel the Door", [[70, 0, 1], [88, 0, 1]], 1],
    ["Corner Pocket", [[84, -10, 1], [90, 8, 0]], 2], ["The Long Guard", [[68, -3, 1], [86, 0, 1]], 1],
    ["Split the House", [[86, -8, 0], [86, 8, 1]], 2], ["Button or Bust", [[89, 1, 1]], 1],
    ["Three Pears", [[84, -7, 1], [88, 0, 1], [84, 7, 1]], 1],
    ["Apple Orchard", [[80, -9, 0], [80, 9, 0], [88, 0, 1]], 2],
    ["The Thicket", [[70, -6, 1], [72, 5, 1], [87, -2, 1]], 1],
    ["Quiet Takeout", [[88, -3, 1], [76, 4, 0]], 2],
    ["Honey Test", [[86, 5, 1]], 1], ["Windy Corner", [[85, -9, 1]], 1],
    ["Guard War", [[71, 0, 0], [73, -7, 1], [88, 2, 1]], 1],
    ["Last Stone", [[87, 0, 1], [83, -8, 0]], 2],
    ["The Press", [[84, -4, 1], [84, 4, 1], [90, 0, 1]], 1],
    ["Orchard Maze", [[68, 6, 1], [74, -5, 1], [85, 6, 1], [88, -4, 0]], 1],
    ["King's Guard", [[70, 0, 1], [86, -5, 1], [86, 5, 1]], 1],
    ["Championship Point", [[88, -2, 1], [84, 7, 1], [80, -10, 0]], 2],
  ];
  seeds.forEach((s, i) => TRIALS.push({ id: i, name: s[0], stones: s[1], target: s[2] }));
}

export const MODES = [
  { id: "championship", name: "Championship", blurb: "8 ends vs a rival skip" },
  { id: "career", name: "Career Ladder", blurb: "24 skips, climb the orchard" },
  { id: "trials", name: "Trials", blurb: "24 preset puzzles, 2 stones" },
  { id: "endless", name: "Endless Bonspiel", blurb: "Ends forever, chase the streak" },
];

export const COUNTS = {
  skips: SKIPS.length, venues: VENUES.length, cards: CARDS.length,
  upgrades: UPGRADES.length, feats: FEATS.length, modes: MODES.length,
  shots: SHOT_CALLS.length, trials: TRIALS.length,
};
