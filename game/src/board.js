// Board maths: BFS movement with terrain costs, attack ranges, combat forecast.
import { COLS, ROWS, TERRAIN, MAPS } from './data.js';
export const key = (x,y)=>x+','+y;
export const inBoard = (x,y)=>x>=0&&y>=0&&x<COLS&&y<ROWS;
export const dist = (a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function terrainAt(state,x,y){ return state.grid[y][x]; }
export function unitAt(state,x,y){ return state.units.find(u=>u.hp>0&&u.x===x&&u.y===y); }
// Dijkstra over terrain costs; occupied tiles block, allies may be passed but not stopped on.
export function reachableTiles(state,unit){
  const best=new Map(), prev=new Map(), start=key(unit.x,unit.y);
  best.set(start,0);
  const open=[{x:unit.x,y:unit.y,c:0}];
  while(open.length){
    open.sort((a,b)=>a.c-b.c); const cur=open.shift();
    if(cur.c>best.get(key(cur.x,cur.y))) continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=cur.x+dx,y=cur.y+dy; if(!inBoard(x,y)) continue;
      const t=TERRAIN[terrainAt(state,x,y)]; if(t.cost>=99) continue;
      const occ=unitAt(state,x,y);
      if(occ&&occ.side!==unit.side) continue;
      const c=cur.c+t.cost;
      if(c<=unit.move+(unit.slow? -2:0) && c<(best.get(key(x,y))??99)){
        best.set(key(x,y),c); prev.set(key(x,y),key(cur.x,cur.y)); open.push({x,y,c});
      }
    }
  }
  const out=new Map();
  for(const [k,c] of best){ const [x,y]=k.split(',').map(Number);
    if(unitAt(state,x,y)&&!(x===unit.x&&y===unit.y)) continue;
    out.set(k,{x,y,cost:c}); }
  return {tiles:out,prev};
}
export function pathTo(reach,unit,x,y){
  const path=[]; let k=key(x,y);
  if(!reach.tiles.has(k)) return path;
  while(k){ const [px,py]=k.split(',').map(Number); path.unshift({x:px,y:py});
    if(px===unit.x&&py===unit.y) break; k=reach.prev.get(k); }
  return path;
}
export function attackTiles(state,unit,fromX=unit.x,fromY=unit.y){
  const bonus=terrainAt(state,fromX,fromY)==='H'&&unit.rmax>1?1:0;
  const out=[];
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    const d=Math.abs(x-fromX)+Math.abs(y-fromY);
    if(d>=unit.rmin&&d<=unit.rmax+bonus) out.push({x,y});
  }
  return out;
}
export function canAttack(state,unit,target,fromX=unit.x,fromY=unit.y){
  const bonus=terrainAt(state,fromX,fromY)==='H'&&unit.rmax>1?1:0;
  const d=Math.abs(target.x-fromX)+Math.abs(target.y-fromY);
  return d>=unit.rmin&&d<=unit.rmax+bonus;
}
// Forecast exactly as resolution rolls it: damage, hit chance, crit, counter.
export function forecast(state,atk,def,opts={}){
  const aTerr=terrainAt(state,atk.x,atk.y), dTerr=terrainAt(state,def.x,def.y);
  let dmg=(opts.power??atk.dmg)+(atk.buffDmg||0);
  if(aTerr==='H') dmg+=2;
  let defv=opts.ignoreDef?0:def.def+(dTerr==='H'?1:0)+(dTerr==='S'?2:0);
  dmg=Math.max(1,dmg-defv);
  let hit=92;
  if(dTerr==='a') hit-=15;               // ash evade
  if(def.type==='wraith') hit-=15;       // veil
  if(atk.blind) hit-=45;
  if(dTerr==='B') hit+=8;                // no evade on planks
  hit=Math.max(25,Math.min(100,hit));
  const crit=12;
  let counter=null;
  if(!opts.noCounter&&def.hp>dmg&&def.dmg>0&&canAttack(state,def,atk)){
    let cd=Math.max(1,def.dmg-atk.def-(aTerr==='S'?2:0));
    counter={dmg:cd,hit:Math.max(25,92-(aTerr==='a'?15:0))};
  }
  return {dmg,hit,crit,kill:dmg>=def.hp,counter,
    why:dTerr==='a'?'Ash evade −15%':def.type==='wraith'?'Veil −15%':aTerr==='H'?'High ground +2':'Clear shot'};
}
export function tilesInRadius(cx,cy,r){
  const out=[]; for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)
    if(Math.abs(x-cx)+Math.abs(y-cy)<=r) out.push({x,y}); return out;
}

// Win / lose check for every objective kind. Pure and smoke-testable.
export function objectiveStatus(state){
  const heroes=state.units.filter(u=>u.side==='hero'&&u.hp>0);
  const lantern=state.units.find(u=>u.side==='lantern');
  const enemies=state.units.filter(u=>u.side==='enemy'&&u.hp>0);
  const map=MAPS[state.mapIdx];
  if(!heroes.length||(lantern&&lantern.hp<=0)) return 'defeat';
  if(map.kind==='escort'&&lantern&&lantern.x===map.gate[0]&&lantern.y===map.gate[1]) return 'victory';
  if(map.kind==='boss'&&!enemies.some(u=>u.boss)) return 'victory';
  if((map.kind==='defeat'||map.kind==='defend')&&!enemies.length) return 'victory';
  return null;
}
