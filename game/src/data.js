// Ashfall Banner data: 6 hero classes, 12 abilities, 7 enemy types, 6 terrain rules, 5 maps.
export const COLS = 12, ROWS = 9;
export const TERRAIN = {
  '.': { name:'Basalt', color:'#463d5e', color2:'#514670', cost:1, desc:'Solid ground. No bonus.' },
  'a': { name:'Ash Field', color:'#8d8578', color2:'#9c9484', cost:2, evade:15, desc:'Move cost 2. +15% evade in ash.' },
  'L': { name:'Lava', color:'#e8490f', color2:'#ff7a1a', cost:99, desc:'Impassable. Burns units ending beside it for 2.' },
  'H': { name:'Basalt High Ground', color:'#6b5a8a', color2:'#7d6aa0', cost:2, desc:'+2 damage, +1 ranged range, +1 defence.' },
  'B': { name:'Bridge', color:'#9a6a3b', color2:'#b07f47', cost:1, desc:'Cross lava. No evade on planks.' },
  'S': { name:'Shrine', color:'#1f7a72', color2:'#2a9a8f', cost:1, desc:'Heal 4 at turn start. +2 defence.' },
  'C': { name:'Cracked Eruption', color:'#5a2e35', color2:'#6e3840', cost:1, desc:'Erupts every 3rd turn: 5 damage on the tile.' },
};
export const TERRAIN_LEGEND = ['L','a','H','B','S','C'];
export const ABILITIES = {
  rally:{name:'Rally Banner',icon:'⚑',cd:3,range:0,target:'self',desc:'Allies within 2 heal 3 and gain +2 damage this turn.'},
  slam:{name:'Shield Slam',icon:'⛨',cd:2,range:1,target:'enemy',power:5,desc:'5 damage, push 1 tile and stun the target.'},
  volley:{name:'Ember Volley',icon:'✦',cd:3,range:3,target:'tile',power:5,desc:'Rain embers: 5 damage in a cross around a tile.'},
  pierce:{name:'Piercing Shot',icon:'➶',cd:2,range:4,target:'enemy',power:9,desc:'9 damage ignoring defence, range 4.'},
  flare:{name:'Lantern Flare',icon:'☀',cd:3,range:0,target:'self',power:3,desc:'Blind enemies within 2: 3 damage and they miss next turn.'},
  mend:{name:'Mend Light',icon:'✚',cd:2,range:2,target:'ally',power:10,desc:'Restore 10 HP to an ally or the Lantern.'},
  smoke:{name:'Smoke Step',icon:'≋',cd:3,range:4,target:'tile',desc:'Vanish through ash to any tile within 4, then act again.'},
  twin:{name:'Twin Fangs',icon:'⚔',cd:2,range:1,target:'enemy',power:5,desc:'Strike twice for 5 damage each.'},
  raise:{name:'Raise Basalt',icon:'▲',cd:3,range:2,target:'tile',desc:'Raise a tile to high ground and shield allies on it.'},
  quake:{name:'Quake',icon:'◉',cd:3,range:0,target:'self',power:6,desc:'6 damage and slow all enemies within 2.'},
  tide:{name:'Healing Tide',icon:'≈',cd:3,range:0,target:'self',power:7,desc:'Heal all allies within 2 for 7 HP.'},
  cleanse:{name:'Cleanse Wave',icon:'♒',cd:2,range:2,target:'tile',power:4,desc:'Push enemies near a tile away and heal allies there 4.'},
};
export const HERO_CLASSES = [
  {id:'knight',name:'Banner Knight',hero:'Bryn',icon:'⚑',color:'#f2b134',dark:'#8a5a00',hp:30,move:4,dmg:8,def:3,rmin:1,rmax:1,abilities:['rally','slam'],role:'Tank • holds the line'},
  {id:'archer',name:'Ember Archer',hero:'Sef',icon:'➶',color:'#ff6b35',dark:'#8a2c00',hp:21,move:4,dmg:7,def:1,rmin:2,rmax:3,abilities:['volley','pierce'],role:'Ranged • high-ground hunter'},
  {id:'keeper',name:'Lantern Keeper',hero:'Ilo',icon:'☀',color:'#ffd93d',dark:'#8a6d00',hp:23,move:4,dmg:6,def:2,rmin:1,rmax:2,abilities:['flare','mend'],role:'Support • guards the Lantern'},
  {id:'runner',name:'Ash Runner',hero:'Pax',icon:'≋',color:'#4ecdc4',dark:'#14665f',hp:21,move:6,dmg:7,def:1,rmin:1,rmax:1,abilities:['smoke','twin'],role:'Scout • strikes and vanishes'},
  {id:'caller',name:'Stone Caller',hero:'Mara',icon:'▲',color:'#b388ff',dark:'#4a2a8a',hp:25,move:3,dmg:8,def:2,rmin:1,rmax:2,abilities:['raise','quake'],role:'Control • reshapes the field'},
  {id:'medic',name:'Tide Medic',hero:'Nia',icon:'✚',color:'#38b6ff',dark:'#0b4a73',hp:22,move:5,dmg:5,def:1,rmin:1,rmax:2,abilities:['tide','cleanse'],role:'Healer • keeps the banner flying'},
];
export const ENEMY_TYPES = {
  imp:{name:'Cinder Imp',icon:'♆',color:'#e63946',dark:'#6e0f1a',hp:14,move:5,dmg:5,def:0,rmin:1,rmax:1,pref:'nearest',intent:'⚔',desc:'Fast, fragile, swarms the nearest hero.'},
  hound:{name:'Ash Hound',icon:'♞',color:'#9d4edd',dark:'#3c096c',hp:16,move:6,dmg:6,def:0,rmin:1,rmax:1,pref:'lantern',intent:'🏮',desc:'Runs straight for the Lantern.'},
  cultist:{name:'Hollow Cultist',icon:'☾',color:'#6a4c93',dark:'#241432',hp:16,move:3,dmg:7,def:1,rmin:2,rmax:3,pref:'keeper',intent:'☾',desc:'Hollow bolts at range; hunts the Keeper.'},
  brute:{name:'Basalt Brute',icon:'⬢',color:'#7f5539',dark:'#3a2410',hp:34,move:3,dmg:10,def:3,rmin:1,rmax:1,pref:'cluster',intent:'⬢',desc:'Slow wall of rock. Slams clustered heroes.'},
  spitter:{name:'Ember Spitter',icon:'✹',color:'#f15bb5',dark:'#6e1048',hp:15,move:4,dmg:6,def:0,rmin:2,rmax:3,pref:'archer',intent:'✹',desc:'Spits burning embers from afar.'},
  wraith:{name:'Veil Wraith',icon:'♟',color:'#90e0ef',dark:'#123a4a',hp:17,move:5,dmg:8,def:1,rmin:1,rmax:1,pref:'medic',intent:'♟',desc:'Drifts through ash; hunts healers. Hard to hit.'},
  king:{name:'Hollow King',icon:'♛',color:'#ffd60a',dark:'#3a2c00',hp:72,move:3,dmg:11,def:3,rmin:1,rmax:3,pref:'cluster',intent:'♛',boss:true,desc:'Boss: telegraphed 3×3 slam, summons imps.'},
};
export const ENEMY_ORDER = ['imp','hound','cultist','brute','spitter','wraith','king'];
// Terrain rows (12x9). Heroes start left, lantern with them, enemies right unless noted.
export const MAPS = [
 {name:'1 · Ashfall Shore',objective:'Defeat every enemy. Keep the Lantern lit.',kind:'defeat',par:6,
  rows:['....aa......','..a....HH...','.a...LL..H..','....aLL.....','..S..LL..C..','....a....a..','.aa....HH...','....C.......','..a....aa...'],
  heroes:[[0,1],[0,3],[1,4],[0,6],[1,7],[0,8]],lantern:[1,5],
  enemies:[['imp',10,1],['imp',11,4],['hound',10,7],['cultist',11,2]]},
 {name:'2 · The Ember Bridge',objective:'Escort the Lantern to the glowing gate (east).',kind:'escort',par:7,gate:[11,4],
  rows:['....LLL.....','..a.LLL..HH.','....LLL.....','..H.LLL..a..','....BBBB....','..a.LLL..C..','....LLL.....','.aa.LLL..HH.','....LLL..a..'],
  heroes:[[0,1],[0,3],[1,4],[0,6],[1,7],[0,8]],lantern:[2,4],
  enemies:[['imp',8,3],['hound',9,6],['spitter',10,1],['imp',10,7],['cultist',11,6]]},
 {name:'3 · Shrine of Tides',objective:'Defend the Lantern at the shrine. Defeat all attackers.',kind:'defend',par:8,
  rows:['..a....aa...','.H...LL...H.','....aLL..a..','..a..SS.....','....SSSS..C.','..a..SS..a..','....a....H..','.C...LL.....','..aa...aa...'],
  heroes:[[3,2],[3,6],[4,3],[2,4],[4,5],[5,6]],lantern:[5,4],
  enemies:[['hound',11,1],['imp',11,4],['wraith',10,7],['cultist',11,8],['spitter',10,0],['hound',0,0]]},
 {name:'4 · Cracked Caldera',objective:'Cross the caldera: Lantern to the gate before it erupts.',kind:'escort',par:8,gate:[11,4],
  rows:['.a..C..C..a.','...LL..HH...','.C.LL....C..','...LL.a.....','..a.BBBB..a.','....LL..C...','.H..LL....H.','...a..C..a..','..C....aa...'],
  heroes:[[0,1],[0,3],[1,4],[0,6],[1,7],[0,8]],lantern:[2,4],
  enemies:[['brute',9,4],['wraith',10,1],['spitter',11,7],['imp',8,7],['cultist',10,3],['hound',9,8]]},
 {name:'5 · Throne of the Hollow King',objective:'Defeat the Hollow King. Dodge his telegraphed slam!',kind:'boss',par:10,
  rows:['..a..HH..a..','.H...SS...H.','....a..a....','..C..LL..C..','....aLL.....','..a..LL..a..','....C..C....','.aa..HH..aa.','..a......a..'],
  heroes:[[0,1],[0,3],[1,4],[0,6],[1,7],[0,8]],lantern:[1,5],
  enemies:[['king',10,4],['cultist',11,1],['wraith',11,7],['brute',9,7],['spitter',11,3]]},
];
export const UPGRADES = [
 {id:'hp',name:'Banner Cloth',icon:'⚑',desc:'+4 max HP for every hero'},
 {id:'dmg',name:'Ember Edge',icon:'⚔',desc:'+1 damage for every hero'},
 {id:'move',name:'Ash Boots',icon:'≋',desc:'+1 move for every hero'},
];
