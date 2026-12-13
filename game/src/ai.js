// Enemy AI: BFS approach with class preferences, ranged kiting, boss slam + summons.
import { reachableTiles, canAttack, dist, forecast } from './board.js';
export function preferredTarget(state,unit){
  const heroes=state.units.filter(u=>u.hp>0&&u.side==='hero');
  const lantern=state.units.find(u=>u.hp>0&&u.side==='lantern');
  const byClass=id=>heroes.find(u=>u.cls===id);
  switch(unit.pref){
    case 'lantern': return lantern||heroes[0];
    case 'keeper': return byClass('keeper')||lantern||heroes[0];
    case 'medic': return byClass('medic')||byClass('keeper')||heroes[0];
    case 'archer': return byClass('archer')||heroes[0];
    case 'cluster': {
      let best=heroes[0],bestScore=-1;
      for(const h of heroes){ const n=heroes.filter(o=>dist(h,o)<=2).length;
        if(n>bestScore){bestScore=n;best=h;} }
      return best; }
    default: return heroes.slice().sort((a,b)=>dist(unit,a)-dist(unit,b))[0]||lantern;
  }
}
export function intentFor(state,unit){
  if(unit.hp<=0) return '';
  if(unit.boss&&state.slamTiles.length) return '♛ SLAM!';
  const t=preferredTarget(state,unit);
  if(!t) return '';
  if(t.side==='lantern') return '🏮 Lantern';
  return unit.intent+' '+t.hero;
}
// Plan one enemy activation: where to move, who to hit. Pure, so it is smoke-testable.
export function planEnemy(state,unit){
  const target=preferredTarget(state,unit);
  if(!target) return {moveTo:{x:unit.x,y:unit.y},attack:null};
  const reach=reachableTiles(state,unit);
  let best=null;
  for(const tile of reach.tiles.values()){
    const probe={...unit,x:tile.x,y:tile.y};
    const canHit=canAttack(state,probe,target);
    const d=dist(tile,target);
    let score=-d*3-tile.cost*0.2;
    if(canHit) score+=60+forecast(state,probe,target).dmg*2;
    if(unit.rmax>1&&d===1) score-=25;            // ranged units keep distance
    if(unit.rmax>1&&d>=unit.rmin&&d<=unit.rmax) score+=12;
    if(state.grid[tile.y][tile.x]==='C'&&state.turn%3===0) score-=30; // flee eruption
    if(state.grid[tile.y][tile.x]==='H') score+=6;
    if(!best||score>best.score) best={score,moveTo:{x:tile.x,y:tile.y},attack:canHit?target:null};
  }
  // If the preferred target is unreachable, hit anyone in range from the best tile.
  if(best&&!best.attack){
    const probe={...unit,x:best.moveTo.x,y:best.moveTo.y};
    const victims=state.units.filter(u=>u.hp>0&&u.side!=='enemy'&&canAttack(state,probe,u));
    if(victims.length) best.attack=victims.sort((a,b)=>a.hp-b.hp)[0];
  }
  return best||{moveTo:{x:unit.x,y:unit.y},attack:null};
}
// Boss picks the 3x3 telegraph covering the most heroes (lantern counts double).
export function planSlam(state,boss){
  let best=null;
  for(let cy=1;cy<8;cy++)for(let cx=1;cx<11;cx++){
    if(Math.abs(cx-boss.x)+Math.abs(cy-boss.y)>5) continue;
    let score=0; const tiles=[];
    for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++){
      tiles.push({x,y});
      const u=state.units.find(v=>v.hp>0&&v.x===x&&v.y===y);
      if(u&&u.side==='hero')score+=2; if(u&&u.side==='lantern')score+=3;
      if(u&&u.side==='enemy')score-=2;
    }
    if(!best||score>best.score) best={score,tiles,cx,cy};
  }
  return best&&best.score>=2?best:null;
}
