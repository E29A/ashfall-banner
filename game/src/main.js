// Ashfall Banner main: state, turn flow, input, abilities, enemy phase, audio, shot states.
import { COLS, ROWS, TERRAIN, HERO_CLASSES, ENEMY_TYPES, MAPS, ABILITIES, UPGRADES } from './data.js';
import { reachableTiles, pathTo, attackTiles, canAttack, forecast, tilesInRadius, unitAt, terrainAt, dist, objectiveStatus } from './board.js';
import { planEnemy, planSlam } from './ai.js';
import { draw, BOARD, W, H } from './render.js';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
canvas.width=W;canvas.height=H;
let seed=1234567; const rng=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const state={screen:'campaign',mapIdx:0,grid:[],units:[],turn:1,phase:'player',selectedId:null,
  hover:null,cursor:{x:0,y:0},mode:'move',abilityIdx:0,moveTiles:[],attackTiles:[],abilityTiles:[],
  path:[],forecast:null,log:[],floaters:[],particles:[],slamTiles:[],banner:'',buttons:[],
  campaign:{unlocked:0,stars:[0,0,0,0,0],upgrades:[]},campaignSel:0,starsEarned:0,
  upgradeChosen:null,muted:false,busy:false,reach:null,summoned:{}};
try{const saved=JSON.parse(localStorage.getItem('ashfall-banner')||'null');
  if(saved)state.campaign=saved;}catch(e){/* offline file play: saving is optional */}
function save(){try{localStorage.setItem('ashfall-banner',JSON.stringify(state.campaign));}catch(e){}}
let audio=null;
function beep(freq=440,dur=0.09,type='square',gain=0.04){ if(state.muted)return;
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();
    const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;
    g.gain.setValueAtTime(gain,audio.currentTime);g.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+dur);
    o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+dur);}catch(e){} }
const log=s=>{state.log.push(s);if(state.log.length>30)state.log.shift();};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function makeHero(cls,x,y,id){const up=id=>state.campaign.upgrades.filter(u=>u===id).length;
  const hp=cls.hp+up('hp')*4;
  return {id,side:'hero',cls:cls.id,name:cls.name,hero:cls.hero,icon:cls.icon,color:cls.color,dark:cls.dark,
    role:cls.role,x,y,hp,maxHp:hp,move:cls.move+up('move'),dmg:cls.dmg+up('dmg'),def:cls.def,
    rmin:cls.rmin,rmax:cls.rmax,abilities:cls.abilities,cds:{},acted:false,moved:false,ox:0,oy:0};}
function makeEnemy(type,x,y,id){const e=ENEMY_TYPES[type];
  return {id,side:'enemy',type,name:e.name,hero:e.name.split(' ').pop(),icon:e.icon,color:e.color,dark:e.dark,
    desc:e.desc,pref:e.pref,intent:e.intent,boss:!!e.boss,x,y,hp:e.hp,maxHp:e.hp,move:e.move,dmg:e.dmg,
    def:e.def,rmin:e.rmin,rmax:e.rmax,acted:false,moved:false,ox:0,oy:0};}
let nextId=1;
export function newBattle(mapIdx){
  const map=MAPS[mapIdx];state.mapIdx=mapIdx;state.screen='battle';state.turn=1;state.phase='player';
  state.grid=map.rows.map(r=>r.split(''));state.units=[];state.slamTiles=[];state.banner='';
  state.floaters=[];state.particles=[];state.forecast=null;state.mode='move';state.busy=false;state.summoned={};
  map.heroes.forEach((p,i)=>state.units.push(makeHero(HERO_CLASSES[i],p[0],p[1],nextId++)));
  state.units.push({id:nextId++,side:'lantern',name:'Giant Lantern',hero:'Lantern',icon:'🏮',
    color:'#ffd93d',dark:'#8a5a00',role:'Escort objective — if it falls, you lose.',
    x:map.lantern[0],y:map.lantern[1],hp:26,maxHp:26,move:3,dmg:0,def:1,rmin:0,rmax:0,
    acted:false,moved:false,ox:0,oy:0});
  map.enemies.forEach(e=>state.units.push(makeEnemy(e[0],e[1],e[2],nextId++)));
  state.log=[map.name+' — '+map.objective,'Blue tiles move · red tiles attack · hover for forecast.'];
  selectUnit(state.units[0]);log('Your move, banner-bearer.');
}
function selected(){return state.units.find(u=>u.id===state.selectedId);}
function selectUnit(u){ if(!u)return; state.selectedId=u.id;state.cursor={x:u.x,y:u.y};refreshOverlays(); }
function refreshOverlays(){
  const u=selected();state.moveTiles=[];state.attackTiles=[];state.abilityTiles=[];state.path=[];state.forecast=null;
  if(!u||state.phase!=='player'||u.side==='enemy'||u.acted)return;
  if(state.mode==='ability'&&u.abilities){const ab=ABILITIES[u.abilities[state.abilityIdx]];
    if(ab.target==='self')state.abilityTiles=[{x:u.x,y:u.y}];
    else state.abilityTiles=tilesInRadius(u.x,u.y,ab.range).filter(t=>!(t.x===u.x&&t.y===u.y));
    return;}
  if(!u.moved){state.reach=reachableTiles(state,u);state.moveTiles=[...state.reach.tiles.values()];}
  if(u.dmg>0)state.attackTiles=attackTiles(state,u);
  updateHover();
}
function updateHover(){
  const u=selected(),hov=state.hover;state.path=[];
  if(!u||!hov||state.phase!=='player')return;
  if(state.mode==='move'&&!u.moved&&state.reach)state.path=pathTo(state.reach,u,hov.x,hov.y);
  const target=unitAt(state,hov.x,hov.y);
  state.forecast=null;
  if(target&&target.side==='enemy'&&u.dmg>0&&canAttack(state,u,target)){
    const f=forecast(state,u,target);
    state.forecast={...f,atkName:u.hero,defName:target.name,defId:target.id};}
}
function burst(x,y,color,n=14){for(let i=0;i<n;i++)state.particles.push({
  x:BOARD.x+x*62+31,y:BOARD.y+y*62+31,vx:(rng()-0.5)*3.4,vy:(rng()-0.7)*3.4,
  r:2+rng()*3,color,life:1});}
function floater(x,y,text,color='#ffe66d'){state.floaters.push({
  x:BOARD.x+x*62+31,y:BOARD.y+y*62+8,text,color,life:1.6});}
function damage(target,amount,source){
  target.hp-=amount;floater(target.x,target.y,'-'+amount,amount>=8?'#ff5566':'#ffe66d');
  burst(target.x,target.y,target.side==='enemy'?'#ff6b6b':'#ffd93d');
  if(target.hp<=0){target.hp=0;log(`${target.name} falls${source?' to '+source:''}!`);
    burst(target.x,target.y,'#ffffff',26);beep(160,0.25,'sawtooth',0.06);}
}
function checkEnd(){
  const status=objectiveStatus(state);if(!status)return false;
  state.screen=status;state.moveTiles=[];state.attackTiles=[];state.abilityTiles=[];state.forecast=null;
  if(status==='victory'){const map=MAPS[state.mapIdx];
    const alive=state.units.filter(u=>u.side==='hero'&&u.hp>0).length;
    state.starsEarned=1+(state.turn<=map.par?1:0)+(alive>=5?1:0);
    state.campaign.stars[state.mapIdx]=Math.max(state.campaign.stars[state.mapIdx],state.starsEarned);
    state.campaign.unlocked=Math.max(state.campaign.unlocked,Math.min(4,state.mapIdx+1));
    state.upgradeChosen=null;save();beep(784,0.3,'triangle',0.07);setTimeout(()=>beep(1046,0.4,'triangle',0.07),160);
  }else beep(110,0.5,'sawtooth',0.07);
  return true;
}
async function animateMove(u,path){
  for(let i=1;i<path.length;i++){const from=path[i-1],to=path[i];
    for(let s=1;s<=6;s++){u.ox=(to.x-from.x)*62*s/6;u.oy=(to.y-from.y)*62*s/6;await sleep(16);}
    u.x=to.x;u.y=to.y;u.ox=0;u.oy=0;beep(300+i*40,0.04,'square',0.015);}
}
async function doMove(u,x,y){
  const path=pathTo(state.reach,u,x,y);if(path.length<1)return;
  state.busy=true;state.moveTiles=[];state.path=path;await animateMove(u,path);
  u.moved=true;state.busy=false;log(`${u.hero} moves to ${TERRAIN[terrainAt(state,x,y)].name}.`);
  if(checkEnd())return;refreshOverlays();
}
function doAttack(atk,def,opts={}){
  const f=forecast(state,atk,def,opts);
  atk.ox=(def.x-atk.x)*10;atk.oy=(def.y-atk.y)*10;
  setTimeout(()=>{atk.ox=0;atk.oy=0;},180);
  if(rng()*100<f.hit){const crit=rng()*100<f.crit;
    const dmg=f.dmg+(crit?4:0);damage(def,dmg,atk.hero);
    log(`${atk.hero} hits ${def.name} for ${dmg}${crit?' CRIT!':''} (${f.hit}% hit).`);beep(crit?880:520,0.1);
  }else{floater(def.x,def.y,'MISS','#bdb2dd');
    log(`${atk.hero} misses ${def.name} — ${f.why.toLowerCase()} (${f.hit}% hit).`);beep(220,0.12,'square',0.03);}
  if(def.hp>0&&f.counter&&!opts.noCounter){
    if(rng()*100<f.counter.hit){damage(atk,f.counter.dmg,def.name);
      log(`${def.name} counters for ${f.counter.dmg}.`);}
    else log(`${def.name} counters and misses.`);}
  checkEnd();
}
function finishAction(u){u.acted=true;u.buffDmg=0;state.mode='move';
  const next=state.units.find(v=>v.side!=='enemy'&&v.hp>0&&!v.acted);
  if(next)selectUnit(next);else refreshOverlays();
  if(state.units.filter(v=>v.side!=='enemy'&&v.hp>0).every(v=>v.acted))
    log('All heroes acted — press END TURN ▶');}
// ---- abilities: all 12, targeted by tile / ally / enemy / self ----
function useAbility(u,idx,x,y){
  const aid=u.abilities[idx],ab=ABILITIES[aid];
  const target=unitAt(state,x,y);
  const allies=state.units.filter(v=>v.hp>0&&v.side!=='enemy');
  const enemies=state.units.filter(v=>v.hp>0&&v.side==='enemy');
  let done=true;
  switch(aid){
    case 'rally': allies.filter(v=>dist(u,v)<=2).forEach(v=>{v.hp=Math.min(v.maxHp,v.hp+3);v.buffDmg=2;floater(v.x,v.y,'+3 ⚑','#9fe8b0');});
      log('Bryn rallies the banner: heal + damage up!');break;
    case 'slam': if(!target||target.side!=='enemy'){done=false;break;}
      damage(target,Math.max(1,ab.power-target.def),u.hero);target.stun=true;
      {const dx=Math.sign(target.x-u.x),dy=Math.sign(target.y-u.y),nx=target.x+dx,ny=target.y+dy;
       if(nx>=0&&ny>=0&&nx<COLS&&ny<ROWS&&terrainAt(state,nx,ny)!=='L'&&!unitAt(state,nx,ny)){target.x=nx;target.y=ny;}}
      floater(target.x,target.y,'STUNNED','#d8a6ff');log('Shield Slam stuns '+target.name+'.');break;
    case 'volley': [{x,y},{x:x+1,y},{x:x-1,y},{x,y:y+1},{x,y:y-1}].forEach(t=>{
        burst(t.x,t.y,'#ff7a1a',10);const v=unitAt(state,t.x,t.y);
        if(v&&v.side==='enemy')damage(v,Math.max(1,ab.power-v.def),u.hero);});
      log('Ember Volley rains fire in a cross!');break;
    case 'pierce': if(!target||target.side!=='enemy'){done=false;break;}
      doAttack(u,target,{power:ab.power,ignoreDef:true,noCounter:true});break;
    case 'flare': enemies.filter(v=>dist(u,v)<=2).forEach(v=>{v.blind=true;damage(v,ab.power,u.hero);
        floater(v.x,v.y,'BLINDED','#ffe66d');});
      burst(u.x,u.y,'#ffd93d',30);log('Lantern Flare blinds nearby enemies!');break;
    case 'mend': if(!target||target.side==='enemy'){done=false;break;}
      target.hp=Math.min(target.maxHp,target.hp+ab.power);floater(target.x,target.y,'+'+ab.power,'#9fe8b0');
      log(`Mend Light restores ${target.name}.`);break;
    case 'smoke': if(unitAt(state,x,y)||terrainAt(state,x,y)==='L'){done=false;break;}
      burst(u.x,u.y,'#bdb2dd',20);u.x=x;u.y=y;u.moved=false;burst(x,y,'#4ecdc4',20);
      log('Pax vanishes through the ash and can act again!');break;
    case 'twin': if(!target||target.side!=='enemy'){done=false;break;}
      damage(target,Math.max(1,ab.power-target.def),u.hero);
      if(target.hp>0)damage(target,Math.max(1,ab.power-target.def),u.hero);
      log('Twin Fangs strikes twice!');break;
    case 'raise': if(terrainAt(state,x,y)==='L'){done=false;break;}
      state.grid[y][x]='H';burst(x,y,'#b388ff',22);
      allies.filter(v=>v.x===x&&v.y===y).forEach(v=>v.hp=Math.min(v.maxHp,v.hp+4));
      log('Mara raises basalt high ground!');break;
    case 'quake': enemies.filter(v=>dist(u,v)<=2).forEach(v=>{v.slow=true;damage(v,Math.max(1,ab.power-v.def),u.hero);
        floater(v.x,v.y,'SLOWED','#d8a6ff');});
      burst(u.x,u.y,'#8d7fb8',30);log('Quake shakes the caldera!');break;
    case 'tide': allies.filter(v=>dist(u,v)<=2).forEach(v=>{v.hp=Math.min(v.maxHp,v.hp+ab.power);
        floater(v.x,v.y,'+'+ab.power,'#7ffbe8');});
      log('Healing Tide washes over the banner.');break;
    case 'cleanse': enemies.filter(v=>dist({x,y},v)<=1).forEach(v=>{
        const dx=Math.sign(v.x-x)||1,dy=Math.sign(v.y-y),nx=v.x+dx,ny=v.y+dy;
        if(nx>=0&&ny>=0&&nx<COLS&&ny<ROWS&&terrainAt(state,nx,ny)!=='L'&&!unitAt(state,nx,ny)){v.x=nx;v.y=ny;}
        floater(v.x,v.y,'PUSHED','#7ffbe8');});
      allies.filter(v=>dist({x,y},v)<=1).forEach(v=>v.hp=Math.min(v.maxHp,v.hp+ab.power));
      burst(x,y,'#38b6ff',26);log('Cleanse Wave pushes the hollow back!');break;
    default: done=false;
  }
  if(!done){log('That target will not work for '+ab.name+'.');return;}
  u.cds[aid]=ab.cd;beep(660,0.14,'triangle',0.06);
  if(checkEnd())return;
  if(aid==='smoke'){state.mode='move';refreshOverlays();return;}
  finishAction(u);
}
// ---- enemy phase ----
async function enemyPhase(){
  if(state.phase!=='player'||state.busy)return;
  state.phase='enemy';state.moveTiles=[];state.attackTiles=[];state.forecast=null;state.busy=true;
  log('— Enemy turn '+state.turn+' —');beep(196,0.2,'sawtooth',0.05);
  // cracked eruption at the end of every 3rd turn cycle
  if(state.turn%3===0){let hit=false;
    for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(state.grid[y][x]==='C'){
      burst(x,y,'#ff7a1a',16);const v=unitAt(state,x,y);
      if(v){damage(v,5,'the eruption');hit=true;}}
    log(hit?'🌋 Cracked tiles ERUPT!':'🌋 Cracked tiles erupt — nobody caught.');await sleep(500);
    if(checkEnd()){state.busy=false;return;}}
  const boss=state.units.find(u=>u.boss&&u.hp>0);
  if(boss&&state.slamTiles.length){log('♛ The Hollow King SLAMS the telegraphed tiles!');
    for(const t of state.slamTiles){burst(t.x,t.y,'#ff3344',12);
      const v=unitAt(state,t.x,t.y);if(v&&v.side!=='enemy')damage(v,12,'the slam');}
    state.slamTiles=[];beep(90,0.4,'sawtooth',0.09);await sleep(650);
    if(checkEnd()){state.busy=false;return;}}
  for(const u of state.units.filter(v=>v.side==='enemy'&&v.hp>0)){
    if(state.screen!=='battle')break;
    if(u.stun){u.stun=false;floater(u.x,u.y,'STUNNED','#d8a6ff');log(u.name+' is stunned and skips.');await sleep(320);continue;}
    const plan=planEnemy(state,u);
    if(plan.moveTo.x!==u.x||plan.moveTo.y!==u.y){
      const reach=reachableTiles(state,u);
      const path=pathTo(reach,u,plan.moveTo.x,plan.moveTo.y);
      if(path.length>1)await animateMove(u,path);else{u.x=plan.moveTo.x;u.y=plan.moveTo.y;}}
    u.slow=false;
    if(plan.attack&&plan.attack.hp>0&&canAttack(state,u,plan.attack)){
      doAttack(u,plan.attack);await sleep(420);}
    else await sleep(180);
    if(checkEnd()){state.busy=false;return;}
  }
  // boss summons + next slam telegraph
  if(boss&&boss.hp>0){
    for(const frac of [0.66,0.33])if(boss.hp<=boss.maxHp*frac&&!state.summoned[frac]){
      state.summoned[frac]=true;let spawned=0;
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(spawned<2){
        const x=boss.x+dx,y=boss.y+dy;
        if(x>=0&&y>=0&&x<COLS&&y<ROWS&&terrainAt(state,x,y)!=='L'&&!unitAt(state,x,y)){
          state.units.push(makeEnemy('imp',x,y,nextId++));spawned++;burst(x,y,'#e63946',18);}}
      if(spawned)log('♛ The Hollow King summons Cinder Imps!');}
    const slam=planSlam(state,boss);
    if(slam){state.slamTiles=slam.tiles;state.banner='♛ SLAM TELEGRAPHED — move out of the red tiles!';
      log('♛ Slam telegraphed! Move out of the red 3×3.');}
  }
  state.turn++;state.phase='player';state.busy=false;
  for(const u of state.units){if(u.side!=='enemy'){u.acted=false;u.moved=false;
      if(u.abilities)for(const aid of u.abilities)if(u.cds[aid]>0)u.cds[aid]--;
      if(u.hp>0&&terrainAt(state,u.x,u.y)==='S'){u.hp=Math.min(u.maxHp,u.hp+4);
        floater(u.x,u.y,'+4 shrine','#7ffbe8');}
      if(u.hp>0&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>
        u.x+dx>=0&&u.y+dy>=0&&u.x+dx<COLS&&u.y+dy<ROWS&&terrainAt(state,u.x+dx,u.y+dy)==='L')){
        damage(u,2,'lava heat');log(u.hero+' is burned by lava heat (−2).');}}
    if(u.side==='enemy')u.blind=false;}
  if(checkEnd())return;
  log('Turn '+state.turn+' — your move.');
  const first=state.units.find(u=>u.side==='hero'&&u.hp>0);if(first)selectUnit(first);
}
// ---- input: mouse + keyboard ----
function clickTile(x,y){
  if(state.screen!=='battle'||state.phase!=='player'||state.busy)return;
  state.cursor={x,y};const u=selected(),target=unitAt(state,x,y);
  if(state.mode==='ability'&&u&&u.abilities){
    if(state.abilityTiles.some(t=>t.x===x&&t.y===y))useAbility(u,state.abilityIdx,x,y);
    return;}
  if(target&&target.side!=='enemy'&&target.id!==state.selectedId){selectUnit(target);beep(440,0.05);return;}
  if(!u||u.acted)return;
  if(target&&target.side==='enemy'&&u.dmg>0&&canAttack(state,u,target)){
    doAttack(u,target);if(state.screen==='battle')finishAction(u);return;}
  if(!u.moved&&state.moveTiles.some(t=>t.x===x&&t.y===y)){doMove(u,x,y);return;}
  if(target&&target.side==='enemy')log(target.name+': '+target.desc);
}
function doButton(action){
  if(action==='mute'){state.muted=!state.muted;return;}
  if(action.startsWith('map:')){state.campaignSel=+action.slice(4);beep(520,0.06);return;}
  if(action==='start'){newBattle(state.campaignSel);beep(660,0.12,'triangle',0.06);return;}
  if(action==='campaign'){state.screen='campaign';state.banner='';return;}
  if(action==='retry'){newBattle(state.mapIdx);return;}
  if(action==='nextmap'){newBattle(Math.min(4,state.mapIdx+1));return;}
  if(action.startsWith('upgrade:')){const id=action.slice(8);
    if(state.upgradeChosen!==id){if(state.upgradeChosen)
        state.campaign.upgrades=state.campaign.upgrades.filter(u=>u!==state.upgradeChosen);
      state.campaign.upgrades.push(id);state.upgradeChosen=id;save();}
    beep(784,0.12,'triangle',0.06);return;}
  if(action==='endturn'){enemyPhase();return;}
  if(action==='wait'){const u=selected();if(u&&!u.acted){log(u.hero+' waits.');finishAction(u);}return;}
  if(action.startsWith('ability:')){const u=selected();if(!u||u.acted)return;
    state.abilityIdx=+action.slice(8);state.mode='ability';refreshOverlays();
    log('Choose a target for '+ABILITIES[u.abilities[state.abilityIdx]].name+' (Esc cancels).');return;}
}
function canvasPos(e){const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
canvas.addEventListener('mousemove',e=>{const p=canvasPos(e);
  const x=Math.floor((p.x-BOARD.x)/BOARD.tile),y=Math.floor((p.y-BOARD.y)/BOARD.tile);
  if(state.screen==='battle'&&x>=0&&y>=0&&x<COLS&&y<ROWS){
    if(!state.hover||state.hover.x!==x||state.hover.y!==y){state.hover={x,y};updateHover();}}
  else state.hover=null;});
canvas.addEventListener('click',e=>{const p=canvasPos(e);
  const b=state.buttons.find(b=>p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h);
  if(b){doButton(b.action);return;}
  const x=Math.floor((p.x-BOARD.x)/BOARD.tile),y=Math.floor((p.y-BOARD.y)/BOARD.tile);
  if(x>=0&&y>=0&&x<COLS&&y<ROWS)clickTile(x,y);});
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(state.screen==='campaign'){if(k==='enter')doButton('start');return;}
  if(state.screen==='victory'||state.screen==='defeat')return;
  const cur=state.cursor;
  if(k==='arrowleft'||k==='a')cur.x=Math.max(0,cur.x-1);
  else if(k==='arrowright'||k==='d')cur.x=Math.min(COLS-1,cur.x+1);
  else if(k==='arrowup'||k==='w')cur.y=Math.max(0,cur.y-1);
  else if(k==='arrowdown'||k==='s')cur.y=Math.min(ROWS-1,cur.y+1);
  else if(k==='enter'||k===' '){e.preventDefault();clickTile(cur.x,cur.y);return;}
  else if(k==='escape'){state.mode='move';refreshOverlays();return;}
  else if(k==='tab'){e.preventDefault();
    const heroes=state.units.filter(u=>u.side!=='enemy'&&u.hp>0&&!u.acted);
    const i=heroes.findIndex(u=>u.id===state.selectedId);
    if(heroes.length)selectUnit(heroes[(i+1)%heroes.length]);return;}
  else if(k==='e'){enemyPhase();return;}
  else if(k==='1'||k==='2'){doButton('ability:'+(+k-1));return;}
  else if(k==='m'){state.muted=!state.muted;return;}
  else return;
  state.hover={...cur};updateHover();
});
// ---- deterministic shot states (?state=campaign|battle|shrine|boss): real renders, mid-game ----
function place(hero,x,y,hp){const u=state.units.find(v=>v.hero===hero);u.x=x;u.y=y;if(hp)u.hp=hp;return u;}
function shotState(name){
  if(name==='campaign'){state.screen='campaign';state.campaign={unlocked:2,stars:[3,2,0,0,0],upgrades:['dmg']};
    state.campaignSel=2;return;}
  if(name==='battle'){newBattle(0);state.turn=3;
    place('Bryn',4,2,26);place('Sef',5,1,18);place('Ilo',4,4,20);place('Pax',6,6,17);
    place('Mara',3,7,25);place('Nia',4,8,19);place('Lantern',3,5,22);
    state.units=state.units.filter(u=>u.side!=='enemy');
    state.units.push(makeEnemy('imp',8,1,nextId++),makeEnemy('hound',9,5,nextId++),
      makeEnemy('cultist',11,2,nextId++),makeEnemy('spitter',10,7,nextId++),makeEnemy('brute',9,3,nextId++));
    state.units.find(u=>u.type==='brute').hp=27;
    selectUnit(state.units.find(u=>u.hero==='Sef'));
    state.hover={x:8,y:1};updateHover();
    state.path=[{x:5,y:1},{x:6,y:1},{x:7,y:1},{x:7,y:2}];
    state.log=['Turn 3 — Sef lines up a shot from the ash field.','Blue = move · red = attack · yellow = path.','Forecast: damage, hit %, crit and counter.'];
    return;}
  if(name==='shrine'){newBattle(2);state.turn=4;
    place('Bryn',4,3,24);place('Sef',3,2,16);place('Ilo',6,4,19);place('Pax',7,6,15);
    place('Mara',4,6,21);place('Nia',6,6,18);place('Lantern',5,4,18);
    state.units=state.units.filter(u=>u.side!=='enemy');
    state.units.push(makeEnemy('hound',9,3,nextId++),makeEnemy('imp',10,5,nextId++),
      makeEnemy('wraith',7,5,nextId++),makeEnemy('cultist',11,1,nextId++),
      makeEnemy('spitter',11,7,nextId++),makeEnemy('hound',1,1,nextId++));
    selectUnit(state.units.find(u=>u.hero==='Ilo'));
    state.hover={x:7,y:5};updateHover();
    state.banner='DEFEND THE LANTERN AT THE SHRINE!';
    state.log=['Hounds run for the Lantern — block them!','Shrine heals 4 · ash evades · lava burns.','Wraith hunts Nia the medic.'];
    return;}
  if(name==='boss'){newBattle(4);state.turn=6;
    place('Bryn',6,4,22);place('Sef',7,3,15);place('Ilo',5,5,17);place('Pax',7,6,14);
    place('Mara',4,7,20);place('Nia',4,3,16);place('Lantern',3,5,20);
    const king=state.units.find(u=>u.boss);king.x=9;king.y=4;king.hp=48;
    state.slamTiles=[];for(let y=3;y<=5;y++)for(let x=5;x<=7;x++)state.slamTiles.push({x,y});
    selectUnit(state.units.find(u=>u.hero==='Sef'));
    state.hover={x:9,y:4};updateHover();
    state.banner='OBJECTIVE: DEFEAT THE HOLLOW KING — DODGE THE SLAM!';
    state.log=['♛ Slam telegraphed on the red 3×3!','Move Bryn and Pax out before End Turn.','King summons imps at 66% and 33% HP.'];
    return;}
}
const params=new URLSearchParams(location.search);
const shot=params.get('state')||params.get('shot');
if(shot)shotState(shot);
window.__ashfall={state,newBattle,selectUnit,clickTile,enemyPhase,doAttack,checkEnd,shotState,doButton};
function frame(t){
  for(const p of state.particles){p.x+=p.vx;p.y+=p.vy;p.vy+=0.05;p.life-=0.03;}
  state.particles=state.particles.filter(p=>p.life>0);
  for(const f of state.floaters){f.y-=0.7;f.life-=0.016;}
  state.floaters=state.floaters.filter(f=>f.life>0);
  draw(ctx,state,t);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
