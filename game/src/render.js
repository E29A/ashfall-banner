// Rendering: campaign map, battle board, unit figures, panels, forecast, legend.
import { COLS, ROWS, TERRAIN, TERRAIN_LEGEND, HERO_CLASSES, ENEMY_TYPES, ENEMY_ORDER, MAPS, ABILITIES, UPGRADES } from './data.js';
import { intentFor } from './ai.js';
export const W=1280,H=720,BOARD={x:16,y:116,tile:62};
const hash=(x,y)=>{let n=(x*374761393+y*668265263)^0x5bf03635;n=(n^(n>>13))*1274126177;return ((n^(n>>16))>>>0)/4294967295;};
export function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function panel(c,x,y,w,h,fill='#1d1830'){c.fillStyle=fill;rr(c,x,y,w,h,12);c.fill();c.strokeStyle='#4a3f6e';c.lineWidth=2;c.stroke();}
function text(c,s,x,y,size=15,color='#f5eedd',align='left',weight='bold'){c.fillStyle=color;c.font=`${weight} ${size}px Verdana,system-ui,sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function wrap(c,s,x,y,maxW,size=13,color='#cfc6e8',lh=16){c.font=`${size}px Verdana,sans-serif`;const words=s.split(' ');let line='',yy=y;
  for(const w of words){if(c.measureText(line+' '+w).width>maxW){text(c,line,x,yy,size,color,'left','normal');line=w;yy+=lh;}else line=line?line+' '+w:w;}
  if(line)text(c,line,x,yy,size,color,'left','normal');return yy+lh;}
function button(c,state,x,y,w,h,label,action,opts={}){const dis=opts.disabled;
  c.fillStyle=dis?'#332c4a':(opts.color||'#f2b134');rr(c,x,y,w,h,9);c.fill();
  c.strokeStyle=dis?'#4a3f6e':'#ffe1a0';c.lineWidth=2;c.stroke();
  text(c,label,x+w/2,y+h/2,opts.size||15,dis?'#8d84ad':(opts.fg||'#241a00'),'center');
  if(!dis)state.buttons.push({x,y,w,h,action});}
function hpBar(c,x,y,w,hp,max,color='#51e07a'){c.fillStyle='#14101f';rr(c,x,y,w,9,4);c.fill();
  c.fillStyle=hp/max>0.35?color:'#ff4757';rr(c,x+1,y+1,Math.max(2,(w-2)*Math.max(0,hp/max)),7,3);c.fill();
  c.strokeStyle='#00000088';c.lineWidth=1;rr(c,x,y,w,9,4);c.stroke();}
// ---- unit figures: distinct silhouettes per class / enemy type ----
export function drawFigure(c,u,cx,cy,s,t=0){
  const bob=u.side==='enemy'&&u.type==='wraith'?Math.sin(t/300+u.x)*3:Math.sin(t/500+(u.x+u.y)*1.7)*1.2;
  cy+=bob; const col=u.color,dark=u.dark;
  c.fillStyle='#00000055';c.beginPath();c.ellipse(cx,cy+s*0.42,s*0.34,s*0.1,0,0,7);c.fill();
  c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.ellipse(cx,cy+s*0.42,s*0.36,s*0.12,0,0,7);c.stroke();
  if(u.side==='lantern'){ // giant escort lantern on a wheeled post
    const g=c.createRadialGradient(cx,cy-s*0.1,4,cx,cy-s*0.1,s*0.62);
    g.addColorStop(0,'rgba(255,220,120,0.85)');g.addColorStop(1,'rgba(255,180,0,0)');
    c.fillStyle=g;c.beginPath();c.arc(cx,cy-s*0.1,s*0.62,0,7);c.fill();
    c.strokeStyle='#5a3a14';c.lineWidth=s*0.07;c.beginPath();c.moveTo(cx,cy+s*0.42);c.lineTo(cx,cy-s*0.34);c.stroke();
    c.fillStyle='#2b1c08';c.beginPath();c.arc(cx-s*0.2,cy+s*0.42,s*0.11,0,7);c.arc(cx+s*0.2,cy+s*0.42,s*0.11,0,7);c.fill();
    c.fillStyle='#ffd93d';rr(c,cx-s*0.24,cy-s*0.42,s*0.48,s*0.56,s*0.14);c.fill();
    c.strokeStyle='#8a5a00';c.lineWidth=3;rr(c,cx-s*0.24,cy-s*0.42,s*0.48,s*0.56,s*0.14);c.stroke();
    c.beginPath();c.moveTo(cx-s*0.24,cy-s*0.14);c.lineTo(cx+s*0.24,cy-s*0.14);c.moveTo(cx,cy-s*0.42);c.lineTo(cx,cy+s*0.14);c.stroke();
    c.fillStyle='#fff3c4';c.beginPath();c.arc(cx,cy-s*0.14,s*0.11+Math.sin(t/120)*1.5,0,7);c.fill();
    text(c,'🏮',cx,cy-s*0.56,s*0.3,'#fff','center');return;
  }
  if(u.type==='hound'){ // quadruped
    c.fillStyle=col;c.beginPath();c.ellipse(cx,cy+s*0.08,s*0.38,s*0.22,0,0,7);c.fill();
    c.beginPath();c.arc(cx+s*0.36,cy-s*0.12,s*0.2,0,7);c.fill();
    c.fillStyle=dark;c.beginPath();c.moveTo(cx+s*0.24,cy-s*0.28);c.lineTo(cx+s*0.34,cy-s*0.52);c.lineTo(cx+s*0.44,cy-s*0.26);c.fill();
    c.strokeStyle=col;c.lineWidth=s*0.09;c.beginPath();c.moveTo(cx-s*0.36,cy);c.quadraticCurveTo(cx-s*0.55,cy-s*0.3,cx-s*0.44,cy-s*0.44);c.stroke();
    c.lineWidth=s*0.1;c.beginPath();for(const dx of[-0.24,0.22]){c.moveTo(cx+dx*s,cy+s*0.22);c.lineTo(cx+dx*s,cy+s*0.42);}c.stroke();
    c.fillStyle='#ffe66d';c.beginPath();c.arc(cx+s*0.42,cy-s*0.16,s*0.045,0,7);c.fill();
    c.fillStyle='#fff';c.beginPath();c.moveTo(cx+s*0.5,cy-s*0.02);c.lineTo(cx+s*0.56,cy+s*0.08);c.lineTo(cx+s*0.44,cy+s*0.06);c.fill();return;
  }
  const big=u.boss?1.3:u.type==='brute'?1.18:1; s*=big;
  if(u.type==='wraith'){c.globalAlpha=0.88;c.fillStyle=col;c.beginPath();
    c.moveTo(cx-s*0.3,cy+s*0.42);c.quadraticCurveTo(cx-s*0.42,cy-s*0.3,cx,cy-s*0.46);
    c.quadraticCurveTo(cx+s*0.42,cy-s*0.3,cx+s*0.3,cy+s*0.42);
    for(let i=0;i<4;i++)c.lineTo(cx+s*(0.16-i*0.11),cy+s*0.3);c.closePath();c.fill();c.globalAlpha=1;
    c.fillStyle='#0b2233';c.beginPath();c.ellipse(cx,cy-s*0.18,s*0.17,s*0.21,0,0,7);c.fill();
    c.fillStyle='#bffcff';c.beginPath();c.arc(cx-s*0.07,cy-s*0.2,s*0.04,0,7);c.arc(cx+s*0.07,cy-s*0.2,s*0.04,0,7);c.fill();return;}
  // cloak body
  c.fillStyle=col;c.beginPath();c.moveTo(cx-s*0.3,cy+s*0.42);c.quadraticCurveTo(cx-s*0.34,cy-s*0.05,cx-s*0.16,cy-s*0.18);
  c.lineTo(cx+s*0.16,cy-s*0.18);c.quadraticCurveTo(cx+s*0.34,cy-s*0.05,cx+s*0.3,cy+s*0.42);c.closePath();c.fill();
  c.strokeStyle='#14101f';c.lineWidth=2.5;c.beginPath();c.moveTo(cx-s*0.3,cy+s*0.42);c.quadraticCurveTo(cx-s*0.34,cy-s*0.05,cx-s*0.16,cy-s*0.18);c.lineTo(cx+s*0.16,cy-s*0.18);c.quadraticCurveTo(cx+s*0.34,cy-s*0.05,cx+s*0.3,cy+s*0.42);c.closePath();c.stroke();
  c.fillStyle=dark;c.beginPath();c.moveTo(cx-s*0.3,cy+s*0.42);c.lineTo(cx+s*0.3,cy+s*0.42);c.lineTo(cx+s*0.2,cy+s*0.16);c.lineTo(cx-s*0.2,cy+s*0.16);c.closePath();c.globalAlpha=0.55;c.fill();c.globalAlpha=1;
  c.fillStyle='#f5eedd';c.fillRect(cx-s*0.2,cy+s*0.08,s*0.4,s*0.07);
  c.strokeStyle=col;c.lineWidth=s*0.11;c.lineCap='round';c.beginPath();
  c.moveTo(cx-s*0.2,cy-s*0.02);c.lineTo(cx-s*0.38,cy+s*0.18);c.moveTo(cx+s*0.2,cy-s*0.02);c.lineTo(cx+s*0.38,cy+s*0.14);c.stroke();
  // head
  c.fillStyle=u.side==='enemy'?'#d8c9b8':'#f2c79b';c.beginPath();c.arc(cx,cy-s*0.32,s*0.19,0,7);c.fill();
  c.fillStyle='#201428';c.beginPath();c.arc(cx-s*0.07,cy-s*0.33,s*0.032,0,7);c.arc(cx+s*0.07,cy-s*0.33,s*0.032,0,7);c.fill();
  c.fillStyle=dark;c.beginPath();c.arc(cx,cy-s*0.36,s*0.21,Math.PI*0.95,Math.PI*2.05);c.closePath();c.fill(); // hood / hair
  c.fillStyle='#201428';c.beginPath();c.arc(cx-s*0.07,cy-s*0.3,s*0.032,0,7);c.arc(cx+s*0.07,cy-s*0.3,s*0.032,0,7);c.fill();
  c.strokeStyle='#201428';c.lineWidth=1.6;c.beginPath();c.arc(cx,cy-s*0.24,s*0.06,0.2,Math.PI-0.2);c.stroke();
  const k=u.cls||u.type;
  c.lineWidth=s*0.07;c.strokeStyle='#e8e0cc';
  if(k==='knight'){c.strokeStyle='#6b4a1f';c.beginPath();c.moveTo(cx-s*0.34,cy+s*0.4);c.lineTo(cx-s*0.34,cy-s*0.62);c.stroke();
    c.fillStyle='#ff4757';c.beginPath();c.moveTo(cx-s*0.34,cy-s*0.62);c.lineTo(cx+s*0.05,cy-s*0.5);c.lineTo(cx-s*0.34,cy-s*0.36);c.fill();
    text(c,'⚑',cx-s*0.2,cy-s*0.5,s*0.22,'#fff','center');
    c.fillStyle='#dfe6f2';rr(c,cx+s*0.16,cy-s*0.08,s*0.26,s*0.36,5);c.fill();c.strokeStyle=dark;c.lineWidth=2;c.stroke();}
  if(k==='archer'){c.strokeStyle='#7a4a1f';c.lineWidth=s*0.06;c.beginPath();c.arc(cx+s*0.3,cy-s*0.05,s*0.34,-1.2,1.2);c.stroke();
    c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.moveTo(cx+s*0.3+Math.cos(-1.2)*s*0.34,cy-s*0.05+Math.sin(-1.2)*s*0.34);
    c.lineTo(cx+s*0.3+Math.cos(1.2)*s*0.34,cy-s*0.05+Math.sin(1.2)*s*0.34);c.stroke();
    c.fillStyle=dark;c.beginPath();c.moveTo(cx,cy-s*0.62);c.lineTo(cx+s*0.2,cy-s*0.38);c.lineTo(cx-s*0.2,cy-s*0.38);c.fill();}
  if(k==='keeper'){c.strokeStyle='#6b4a1f';c.lineWidth=s*0.06;c.beginPath();c.moveTo(cx+s*0.34,cy+s*0.4);c.lineTo(cx+s*0.34,cy-s*0.5);c.stroke();
    const g=c.createRadialGradient(cx+s*0.34,cy-s*0.58,2,cx+s*0.34,cy-s*0.58,s*0.3);
    g.addColorStop(0,'rgba(255,230,140,0.95)');g.addColorStop(1,'rgba(255,190,0,0)');c.fillStyle=g;
    c.beginPath();c.arc(cx+s*0.34,cy-s*0.58,s*0.3,0,7);c.fill();
    c.fillStyle='#ffd93d';rr(c,cx+s*0.22,cy-s*0.72,s*0.24,s*0.28,4);c.fill();}
  if(k==='runner'){c.fillStyle='#fff';c.beginPath();c.moveTo(cx-s*0.1,cy-s*0.2);c.quadraticCurveTo(cx-s*0.55,cy-s*0.34,cx-s*0.62,cy-s*0.05);
    c.quadraticCurveTo(cx-s*0.36,cy-s*0.12,cx-s*0.08,cy-s*0.02);c.fill();
    c.strokeStyle='#e8e0cc';c.lineWidth=s*0.06;c.beginPath();c.moveTo(cx+s*0.28,cy+s*0.05);c.lineTo(cx+s*0.5,cy-s*0.14);
    c.moveTo(cx-s*0.28,cy+s*0.05);c.lineTo(cx-s*0.46,cy+s*0.24);c.stroke();}
  if(k==='caller'){c.strokeStyle='#6b4a1f';c.lineWidth=s*0.08;c.beginPath();c.moveTo(cx+s*0.3,cy+s*0.3);c.lineTo(cx+s*0.44,cy-s*0.3);c.stroke();
    c.fillStyle='#8d7fb8';rr(c,cx+s*0.3,cy-s*0.52,s*0.34,s*0.24,4);c.fill();
    c.fillStyle='#5a4a7a';c.beginPath();c.arc(cx-s*0.3,cy+s*0.36,s*0.16,0,7);c.arc(cx+s*0.34,cy+s*0.4,s*0.12,0,7);c.fill();}
  if(k==='medic'){c.fillStyle='#fff';rr(c,cx-s*0.2,cy-s*0.56,s*0.4,s*0.18,5);c.fill();
    text(c,'✚',cx,cy-s*0.47,s*0.2,'#e63946','center');
    c.fillStyle='#fff';rr(c,cx+s*0.18,cy+s*0.08,s*0.26,s*0.26,4);c.fill();text(c,'✚',cx+s*0.31,cy+s*0.21,s*0.2,'#e63946','center');}
  if(k==='imp'){c.fillStyle=dark;c.beginPath();c.moveTo(cx-s*0.16,cy-s*0.44);c.lineTo(cx-s*0.34,cy-s*0.7);c.lineTo(cx-s*0.02,cy-s*0.52);
    c.moveTo(cx+s*0.16,cy-s*0.44);c.lineTo(cx+s*0.34,cy-s*0.7);c.lineTo(cx+s*0.02,cy-s*0.52);c.fill();
    c.strokeStyle=col;c.lineWidth=s*0.06;c.beginPath();c.moveTo(cx-s*0.28,cy+s*0.3);c.quadraticCurveTo(cx-s*0.55,cy+s*0.1,cx-s*0.5,cy-s*0.15);c.stroke();}
  if(k==='cultist'){c.fillStyle=dark;c.beginPath();c.moveTo(cx,cy-s*0.68);c.lineTo(cx+s*0.26,cy-s*0.3);c.lineTo(cx-s*0.26,cy-s*0.3);c.fill();
    c.fillStyle='#f5eedd';c.beginPath();c.ellipse(cx,cy-s*0.32,s*0.13,s*0.17,0,0,7);c.fill();
    c.fillStyle='#241432';c.beginPath();c.arc(cx-s*0.05,cy-s*0.34,s*0.03,0,7);c.arc(cx+s*0.05,cy-s*0.34,s*0.03,0,7);c.fill();}
  if(k==='brute'){c.fillStyle='#9a7b5a';rr(c,cx-s*0.42,cy-s*0.24,s*0.84,s*0.3,8);c.fill();
    c.fillStyle='#c9b8a3';c.beginPath();c.arc(cx-s*0.42,cy+s*0.2,s*0.17,0,7);c.arc(cx+s*0.42,cy+s*0.2,s*0.17,0,7);c.fill();}
  if(k==='spitter'){c.fillStyle='#ff8fab';c.beginPath();c.arc(cx-s*0.2,cy-s*0.24,s*0.13,0,7);c.arc(cx+s*0.2,cy-s*0.24,s*0.13,0,7);c.fill();
    c.fillStyle='#ffb703';c.beginPath();c.arc(cx+s*0.36,cy-s*0.42,s*0.11,0,7);c.fill();}
  if(k==='king'){c.fillStyle='#7a4fb0';c.beginPath();c.moveTo(cx-s*0.42,cy+s*0.46);c.quadraticCurveTo(cx-s*0.55,cy-s*0.2,cx-s*0.2,cy-s*0.3);
    c.lineTo(cx+s*0.2,cy-s*0.3);c.quadraticCurveTo(cx+s*0.55,cy-s*0.2,cx+s*0.42,cy+s*0.46);c.fill();
    c.fillStyle='#ffd60a';c.beginPath();const y0=cy-s*0.52;
    c.moveTo(cx-s*0.24,y0);for(let i=0;i<4;i++){c.lineTo(cx-s*0.24+(i*2+1)*s*0.06,y0-s*0.22);c.lineTo(cx-s*0.24+(i*2+2)*s*0.06,y0);}
    c.closePath();c.fill();
    c.fillStyle='#0b0b18';c.beginPath();c.ellipse(cx,cy-s*0.32,s*0.15,s*0.19,0,0,7);c.fill();
    c.fillStyle='#ffe66d';c.beginPath();c.arc(cx-s*0.06,cy-s*0.34,s*0.035,0,7);c.arc(cx+s*0.06,cy-s*0.34,s*0.035,0,7);c.fill();
    c.strokeStyle='#ffd60a';c.lineWidth=s*0.06;c.beginPath();c.moveTo(cx+s*0.44,cy+s*0.42);c.lineTo(cx+s*0.44,cy-s*0.4);c.stroke();
    text(c,'♛',cx,cy+s*0.12,s*0.42,'#ffd60a','center');}
}
// ---- terrain + board ----
function drawTile(c,state,x,y,t){
  const px=BOARD.x+x*BOARD.tile,py=BOARD.y+y*BOARD.tile,s=BOARD.tile,ch=state.grid[y][x],ter=TERRAIN[ch];
  c.fillStyle=hash(x,y)>0.5?ter.color:ter.color2;c.fillRect(px,py,s,s);
  if(ch==='L'){const g=c.createRadialGradient(px+s/2,py+s/2,4,px+s/2,py+s/2,s*0.7);
    g.addColorStop(0,'#ffd60a');g.addColorStop(0.5,'#ff7a1a');g.addColorStop(1,'#c22e00');
    c.fillStyle=g;c.fillRect(px+2,py+2,s-4,s-4);
    c.fillStyle='#fff3b0';for(let i=0;i<3;i++){const hx=px+10+hash(x*3+i,y)*42,hy=py+10+hash(x,y*3+i)*42;
      c.beginPath();c.arc(hx,hy,2.5+Math.sin(t/240+i+x)*1.2,0,7);c.fill();}}
  if(ch==='B'){c.fillStyle='#e8490f';c.fillRect(px,py,s,s);c.fillStyle='#b07f47';
    for(let i=0;i<4;i++)c.fillRect(px+3,py+4+i*15,s-6,11);
    c.strokeStyle='#6b4a1f';c.lineWidth=2;for(let i=0;i<4;i++){c.strokeRect(px+3,py+4+i*15,s-6,11);}}
  if(ch==='a'){c.fillStyle='#cfc6b4';for(let i=0;i<7;i++){c.beginPath();
    c.arc(px+8+hash(x+i,y)*46,py+8+hash(x,y+i)*46,2.2,0,7);c.fill();}}
  if(ch==='H'){c.fillStyle='#8573ad';rr(c,px+5,py+5,s-10,s-10,8);c.fill();
    c.strokeStyle='#c9b8ff';c.lineWidth=2;rr(c,px+5,py+5,s-10,s-10,8);c.stroke();
    text(c,'▲▲',px+s/2,py+13,13,'#e6dcff','center');}
  if(ch==='S'){c.strokeStyle='#7ffbe8';c.lineWidth=2.5;c.beginPath();c.arc(px+s/2,py+s/2,s*0.34,0,7);c.stroke();
    c.beginPath();c.arc(px+s/2,py+s/2,s*0.2,t/900,t/900+4.5);c.stroke();
    text(c,'✚',px+s/2,py+s/2,20,'#c8fff4','center');}
  if(ch==='C'){const warn=state.turn%3===0;
    c.strokeStyle=warn?'#ff3344':'#ff7a1a';c.lineWidth=warn?3.5:2.5;c.beginPath();
    c.moveTo(px+8,py+s/2);c.lineTo(px+s*0.35,py+s*0.36);c.lineTo(px+s*0.55,py+s*0.6);c.lineTo(px+s-8,py+s*0.4);
    c.moveTo(px+s*0.35,py+s*0.36);c.lineTo(px+s*0.42,py+8);c.moveTo(px+s*0.55,py+s*0.6);c.lineTo(px+s*0.62,py+s-8);c.stroke();
    if(warn)text(c,'⚠',px+s-13,py+13,17,'#ff5566','center');}
  if(ch==='.'){c.fillStyle='#ffffff18';for(let i=0;i<4;i++){c.beginPath();
    c.arc(px+9+hash(x+i*7,y)*44,py+9+hash(x,y+i*7)*44,3,0,7);c.fill();}
    if(hash(x*9,y*9)>0.62){c.fillStyle='#574b78';c.beginPath();
      c.moveTo(px+12,py+s-10);c.lineTo(px+22,py+s-24);c.lineTo(px+34,py+s-10);c.closePath();c.fill();}
    if(hash(x*5,y*11)>0.7){c.strokeStyle='#ff7a1a88';c.lineWidth=2;c.beginPath();
      c.moveTo(px+8,py+14);c.lineTo(px+22,py+22);c.lineTo(px+30,py+16);c.stroke();}}
  const map=MAPS[state.mapIdx];
  if(map.gate&&map.gate[0]===x&&map.gate[1]===y){
    const g=c.createRadialGradient(px+s/2,py+s/2,3,px+s/2,py+s/2,s*0.55);
    g.addColorStop(0,'rgba(180,255,220,0.95)');g.addColorStop(1,'rgba(0,200,150,0)');
    c.fillStyle=g;c.fillRect(px,py,s,s);text(c,'⛩ GATE',px+s/2,py+12,13,'#063','center');
    c.strokeStyle='#5ffbc0';c.lineWidth=3;rr(c,px+4,py+4,s-8,s-8,8);c.stroke();}
  c.strokeStyle='#14101f88';c.lineWidth=1;c.strokeRect(px+0.5,py+0.5,s-1,s-1);
}
function tileOverlay(c,x,y,fill,stroke){const px=BOARD.x+x*BOARD.tile,py=BOARD.y+y*BOARD.tile;
  c.fillStyle=fill;c.fillRect(px+2,py+2,BOARD.tile-4,BOARD.tile-4);
  c.strokeStyle=stroke;c.lineWidth=2.5;rr(c,px+3,py+3,BOARD.tile-6,BOARD.tile-6,7);c.stroke();}
function drawBoard(c,state,t){
  c.fillStyle='#241d3d';rr(c,BOARD.x-6,BOARD.y-6,COLS*BOARD.tile+12,ROWS*BOARD.tile+12,14);c.fill();
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)drawTile(c,state,x,y,t);
  for(const tl of state.attackTiles)tileOverlay(c,tl.x,tl.y,'rgba(255,60,60,0.27)','#ff6b6b');
  for(const tl of state.moveTiles)tileOverlay(c,tl.x,tl.y,'rgba(40,140,255,0.45)','#8fd0ff');
  for(const tl of state.abilityTiles)tileOverlay(c,tl.x,tl.y,'rgba(190,90,255,0.36)','#d8a6ff');
  for(const tl of state.slamTiles){tileOverlay(c,tl.x,tl.y,'rgba(255,30,50,0.42)','#ff2233');
    text(c,'⚠',BOARD.x+tl.x*BOARD.tile+31,BOARD.y+tl.y*BOARD.tile+16,19,'#fff','center');}
  // path arrows
  if(state.path.length>1){c.strokeStyle='#ffe66d';c.lineWidth=5;c.lineCap='round';c.beginPath();
    state.path.forEach((p,i)=>{const px=BOARD.x+p.x*BOARD.tile+31,py=BOARD.y+p.y*BOARD.tile+31;
      i?c.lineTo(px,py):c.moveTo(px,py);});c.stroke();
    const a=state.path[state.path.length-2],b=state.path[state.path.length-1];
    const ang=Math.atan2(b.y-a.y,b.x-a.x),hx=BOARD.x+b.x*BOARD.tile+31,hy=BOARD.y+b.y*BOARD.tile+31;
    c.fillStyle='#ffe66d';c.beginPath();c.moveTo(hx+Math.cos(ang)*16,hy+Math.sin(ang)*16);
    c.lineTo(hx+Math.cos(ang+2.5)*13,hy+Math.sin(ang+2.5)*13);
    c.lineTo(hx+Math.cos(ang-2.5)*13,hy+Math.sin(ang-2.5)*13);c.fill();
    for(const p of state.path){c.fillStyle='#fff';c.beginPath();
      c.arc(BOARD.x+p.x*BOARD.tile+31,BOARD.y+p.y*BOARD.tile+31,4,0,7);c.fill();}}
  // units sorted by row
  const units=state.units.filter(u=>u.hp>0).slice().sort((a,b)=>a.y-b.y);
  for(const u of units){
    const px=BOARD.x+u.x*BOARD.tile+31+(u.ox||0),py=BOARD.y+u.y*BOARD.tile+33+(u.oy||0);
    if(u.id===state.selectedId){c.strokeStyle='#ffe66d';c.lineWidth=4;
      c.beginPath();c.ellipse(px,py+26,28+Math.sin(t/180)*2,10,0,0,7);c.stroke();}
    if(state.forecast&&state.forecast.defId===u.id){c.strokeStyle='#ff3344';c.lineWidth=4;
      rr(c,px-29,py-42,58,76,10);c.stroke();text(c,'🎯',px+24,py-40,17,'#fff','center');}
    c.save();if(u.acted&&u.side!=='enemy')c.globalAlpha=0.55;
    drawFigure(c,u,px,py,u.boss?62:56,t);c.restore();
    // name + hp
    const label=u.side==='lantern'?'LANTERN':u.hero;
    c.fillStyle='#14101fcc';rr(c,px-27,py+27,54,13,5);c.fill();
    text(c,label,px,py+34,10.5,u.side==='enemy'?'#ffb3ba':'#c8ffd8','center');
    hpBar(c,px-26,py-48,52,u.hp,u.maxHp,u.side==='enemy'?'#ff6b6b':'#51e07a');
    if(u.acted&&u.side!=='enemy')text(c,'✓',px+24,py-24,18,'#51e07a','center');
    if(u.stun)text(c,'💫',px-24,py-28,16,'#fff','center');
    if(u.side==='enemy'&&!u.boss){const intent=intentFor(state,u);
      c.fillStyle='#3a0d16dd';const w=Math.max(52,intent.length*7.4);
      rr(c,px-w/2,py-70,w,17,8);c.fill();c.strokeStyle='#ff6b6b';c.lineWidth=1.5;c.stroke();
      text(c,intent,px,py-61,11,'#ffd7db','center');}
  }
  // cursor
  const cur=state.hover||state.cursor;
  if(cur){c.strokeStyle='#ffffff';c.lineWidth=3;
    rr(c,BOARD.x+cur.x*BOARD.tile+2,BOARD.y+cur.y*BOARD.tile+2,BOARD.tile-4,BOARD.tile-4,8);c.stroke();}
  for(const p of state.particles){c.globalAlpha=Math.max(0,p.life);c.fillStyle=p.color;
    c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill();c.globalAlpha=1;}
  for(const f of state.floaters){c.globalAlpha=Math.min(1,f.life);
    text(c,f.text,f.x,f.y,21,f.color,'center');c.globalAlpha=1;}
  const boss=state.units.find(u=>u.boss&&u.hp>0);
  if(boss){c.fillStyle='#2a0d16dd';rr(c,BOARD.x+150,BOARD.y+8,COLS*BOARD.tile-300,34,10);c.fill();
    c.strokeStyle='#ffd60a';c.lineWidth=2;c.stroke();
    text(c,'♛ HOLLOW KING',BOARD.x+COLS*BOARD.tile/2,BOARD.y+19,14,'#ffd60a','center');
    hpBar(c,BOARD.x+190,BOARD.y+29,COLS*BOARD.tile-380,boss.hp,boss.maxHp,'#ff3344');
    text(c,`${boss.hp}/${boss.maxHp}`,BOARD.x+COLS*BOARD.tile/2,BOARD.y+34,11,'#fff','center');}
  if(state.banner){c.fillStyle='#7a0d1acc';rr(c,BOARD.x+90,BOARD.y+ROWS*BOARD.tile-52,COLS*BOARD.tile-180,42,12);c.fill();
    c.strokeStyle='#ffd60a';c.lineWidth=2.5;c.stroke();
    text(c,state.banner,BOARD.x+COLS*BOARD.tile/2,BOARD.y+ROWS*BOARD.tile-31,19,'#ffe66d','center');}
}
function drawTopBar(c,state){
  c.fillStyle='#17122a';c.fillRect(0,0,W,52);
  text(c,'🔥 ASHFALL BANNER',16,26,24,'#ffd93d');
  const map=MAPS[state.mapIdx];
  text(c,map.name,300,18,16,'#fff');
  text(c,map.objective,300,38,13,'#cfc6e8','left','normal');
  const lantern=state.units.find(u=>u.side==='lantern');
  if(lantern){text(c,`🏮 Lantern ${lantern.hp}/${lantern.maxHp}`,838,26,16,'#ffe66d');}
  text(c,`TURN ${state.turn}`,990,26,18,'#fff');
  c.fillStyle=state.phase==='player'?'#1f7a4d':'#8a1f2d';rr(c,1062,10,104,32,9);c.fill();
  text(c,state.phase==='player'?'YOUR MOVE':'ENEMY',1114,26,14,'#fff','center');
  button(c,state,1176,9,88,34,state.muted?'🔇 Mute':'🔊 Sound','mute',{color:'#4a3f6e',fg:'#fff',size:13});
}
function drawTurnStrip(c,state,t){
  panel(c,10,56,1260,54,'#201a38');
  text(c,'TURN',20,74,13,'#ffd93d');text(c,'ORDER',20,92,13,'#ffd93d');
  const order=state.units.filter(u=>u.hp>0).slice().sort((a,b)=>
    (a.side==='enemy')-(b.side==='enemy')||a.id-b.id);
  const w=Math.min(94,(1260-78)/Math.max(1,order.length));
  order.forEach((u,i)=>{const x=76+i*w;
    const active=(state.phase==='player')===(u.side!=='enemy');
    c.fillStyle=u.id===state.selectedId?'#5a4a14':active?'#332a55':'#241d3d';
    rr(c,x,61,w-5,44,8);c.fill();
    c.strokeStyle=u.side==='enemy'?'#ff6b6b':'#51e07a';c.lineWidth=u.id===state.selectedId?3:1.5;c.stroke();
    drawFigure(c,u,x+17,84,32,t);
    text(c,u.side==='lantern'?'Lantern':u.hero,x+34,76,12,'#fff');
    hpBar(c,x+34,90,w-42,u.hp,u.maxHp,u.side==='enemy'?'#ff6b6b':'#51e07a');});
}
function drawSidePanel(c,state,t){
  const x=772,w=492;let y=116;
  const sel=state.units.find(u=>u.id===state.selectedId)||state.units.find(u=>u.side==='hero'&&u.hp>0);
  panel(c,x,y,w,112);
  if(sel){drawFigure(c,sel,x+52,y+56,84,t);
    text(c,sel.side==='lantern'?'The Giant Lantern':`${sel.hero} · ${sel.name}`,x+104,y+24,19,'#fff');
    text(c,sel.role||sel.desc||'',x+104,y+45,12.5,'#bdb2dd','left','normal');
    hpBar(c,x+104,y+56,210,sel.hp,sel.maxHp);
    text(c,`HP ${sel.hp}/${sel.maxHp}`,x+322,y+61,14,'#fff');
    text(c,`MOV ${sel.move}   DMG ${sel.dmg}   DEF ${sel.def}   RNG ${sel.rmin}–${sel.rmax}`,x+104,y+82,15,'#ffe66d');
    text(c,state.mode==='ability'?'Pick a purple tile / target…':state.mode==='attack'?'Pick a red target…':
      sel.acted?'Already acted — pick another hero (Tab)':'Blue = move · Red = attack · click tile',x+104,y+100,12.5,'#9fe8b0','left','normal');}
  y+=120;
  // ability + action buttons
  if(sel&&sel.abilities){sel.abilities.forEach((aid,i)=>{const ab=ABILITIES[aid],cd=sel.cds?.[aid]||0;
      button(c,state,x+i*196,y,188,52,`${ab.icon} ${ab.name}${cd?` (${cd})`:''}`,'ability:'+i,
        {disabled:cd>0||sel.acted||state.phase!=='player',color:i?'#38b6ff':'#b388ff',size:14});
      wrap(c,ab.desc,x+i*196+4,y+62,182,10.5,'#bdb2dd',13);});
    button(c,state,x+400,y,92,52,'⏭ Wait','wait',{disabled:sel.acted||state.phase!=='player',color:'#8d8578',size:14});
  } else if(sel){text(c,'Move the Lantern to the gate. Heroes must guard it!',x+8,y+20,15,'#ffe66d');
    button(c,state,x+400,y,92,52,'⏭ Wait','wait',{disabled:sel.acted||state.phase!=='player',color:'#8d8578',size:14});}
  y+=82;
  // forecast / objective
  panel(c,x,y,w,96,'#2a1430');
  if(state.forecast){const f=state.forecast;
    text(c,'⚔ COMBAT FORECAST',x+14,y+18,16,'#ffb3ba');
    text(c,`${f.atkName} → ${f.defName}`,x+14,y+42,17,'#fff');
    text(c,`DMG ${f.dmg}${f.kill?'  ☠ KILL!':''}    HIT ${f.hit}%    CRIT ${f.crit}%`,x+14,y+66,17,f.kill?'#ff5566':'#ffe66d');
    text(c,f.counter?`Counter: ${f.counter.dmg} dmg · ${f.counter.hit}% hit`:'No counterattack',x+268,y+66,13,'#cfc6e8');
    text(c,f.why+' — click target to strike, Esc to cancel',x+14,y+86,12,'#9fe8b0','left','normal');
  }else{text(c,'🎯 OBJECTIVE',x+14,y+18,16,'#ffd93d');
    wrap(c,MAPS[state.mapIdx].objective+'  Blue tiles move, red tiles attack. Hover an enemy for the damage forecast.',x+14,y+40,w-28,13.5,'#f5eedd',18);}
  y+=104;
  // roster
  panel(c,x,y,w,62);
  text(c,'ROSTER — 6 HEROES',x+12,y+12,11,'#ffd93d');
  state.units.filter(u=>u.side==='hero').forEach((u,i)=>{const rx=x+12+i*79;
    c.save();if(u.hp<=0)c.globalAlpha=0.3;drawFigure(c,u,rx+20,y+40,38,t);c.restore();
    text(c,u.hero,rx+40,y+32,11.5,'#fff');hpBar(c,rx+40,y+42,34,Math.max(0,u.hp),u.maxHp);});
  y+=70;
  // terrain legend: all 6 rules
  panel(c,x,y,w,92);
  text(c,'TERRAIN RULES (6)',x+12,y+15,13,'#ffd93d');
  TERRAIN_LEGEND.forEach((ch,i)=>{const lx=x+12+(i%3)*162,ly=y+30+Math.floor(i/3)*32,ter=TERRAIN[ch];
    c.fillStyle=ter.color;rr(c,lx,ly,26,26,5);c.fill();c.strokeStyle='#fff8';c.stroke();
    text(c,ter.name.replace('Basalt ','').replace(' Eruption',''),lx+32,ly+8,11.5,'#fff');
    text(c,ch==='L'?'impassable·burn':ch==='a'?'cost2·evade15%':ch==='H'?'+2dmg·+1rng':
      ch==='B'?'cross lava':ch==='S'?'heal4·+2def':'erupts turn 3',lx+32,ly+21,10,'#bdb2dd','left','normal');});
  y+=100;
  panel(c,x,y,w,58,'#17122a');
  state.log.slice(-3).forEach((line,i)=>text(c,line,x+12,y+13+i*17,12.5,'#cfc6e8','left','normal'));
  button(c,state,x+356,y+9,124,40,'END TURN ▶','endturn',{disabled:state.phase!=='player',size:14});
}
// ---- campaign screen: 5-map route, 6-class roster with 12 abilities, codex, upgrades ----
function drawCampaign(c,state,t){
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2a1430');g.addColorStop(0.55,'#4a1f2e');g.addColorStop(1,'#17122a');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){c.fillStyle=i%3?'#ffb70388':'#ff6b3588';c.beginPath();
    c.arc(hash(i,3)*W,(hash(i,7)*H+t/40*(1+i%3))%H,1.6+(i%3),0,7);c.fill();}
  text(c,'🔥 ASHFALL BANNER',640,34,40,'#ffd93d','center');
  text(c,'Escort the Giant Lantern across a volcanic island. Positioning, terrain and combos win battles.',640,66,15,'#f5eedd','center','normal');
  const chips=['5 MAPS','6 HERO CLASSES','7 ENEMY TYPES','12 ABILITIES','6 TERRAIN RULES','♛ BOSS FINALE'];
  let cx=640-chips.reduce((a,s)=>a+s.length*9.5+26,0)/2;
  for(const chip of chips){const w=chip.length*9.5+22;c.fillStyle='#f2b134';rr(c,cx,82,w,28,14);c.fill();
    text(c,chip,cx+w/2,97,14,'#241a00','center');cx+=w+8;}
  // island route (left)
  panel(c,16,122,520,428,'#1d2a3a');
  text(c,'CAMPAIGN ROUTE — 5 MAPS',36,142,17,'#ffd93d');
  const sea=c.createLinearGradient(16,122,16,550);sea.addColorStop(0,'#14405e');sea.addColorStop(1,'#0d2c44');
  c.fillStyle=sea;rr(c,24,156,504,330,14);c.fill();
  c.strokeStyle='#5fc8e855';c.lineWidth=2;for(let i=0;i<9;i++){c.beginPath();
    c.arc(60+hash(i,2)*440,180+hash(i,5)*280,16+hash(i,8)*22,0.3,2.4);c.stroke();}
  const blob=(cx,cy,rx,ry,col)=>{c.fillStyle=col;c.beginPath();
    for(let i=0;i<=14;i++){const a=i/14*Math.PI*2,r=1+Math.sin(a*3+1.3)*0.09+Math.cos(a*5)*0.05;
      const px=cx+Math.cos(a)*rx*r,py=cy+Math.sin(a)*ry*r;i?c.lineTo(px,py):c.moveTo(px,py);}
    c.closePath();c.fill();};
  blob(276,340,232,172,'#c9a86a');blob(276,340,214,156,'#3d5a45');blob(276,348,178,128,'#5a4632');
  c.fillStyle='#2e7a4d';for(let i=0;i<46;i++){const a=hash(i,11)*6.28,r=0.55+hash(i,13)*0.42;
    c.beginPath();c.arc(276+Math.cos(a)*205*r,340+Math.sin(a)*148*r,4+hash(i,17)*5,0,7);c.fill();}
  c.fillStyle='#8a4a2e';c.beginPath();c.moveTo(196,462);c.lineTo(276,296);c.lineTo(356,462);c.closePath();c.fill();
  c.fillStyle='#6e3520';c.beginPath();c.moveTo(276,296);c.lineTo(356,462);c.lineTo(276,462);c.closePath();c.fill();
  c.fillStyle='#ffd60a';c.beginPath();c.ellipse(276,304,40,14,0,0,7);c.fill();
  c.strokeStyle='#ff7a1a';c.lineWidth=7;c.lineCap='round';c.beginPath();
  c.moveTo(276,312);c.quadraticCurveTo(300,380,268,448);c.stroke();
  c.fillStyle='#ffffffcc';c.beginPath();c.ellipse(276,272,34,13,0,0,7);c.ellipse(300,258,24,10,0,0,7);c.fill();
  const nodes=[[110,452],[205,388],[300,432],[385,328],[300,226]];
  c.strokeStyle='#ffe66d';c.lineWidth=4;c.setLineDash([9,8]);c.beginPath();
  nodes.forEach((n,i)=>i?c.lineTo(n[0],n[1]):c.moveTo(n[0],n[1]));c.stroke();c.setLineDash([]);
  nodes.forEach((n,i)=>{const unlocked=i<=state.campaign.unlocked,stars=state.campaign.stars[i]||0;
    const sel=state.campaignSel===i;
    c.fillStyle=!unlocked?'#4a4458':i===4?'#7a0d1a':'#f2b134';
    c.beginPath();c.arc(n[0],n[1],sel?31:26,0,7);c.fill();
    c.strokeStyle=sel?'#fff':'#ffe1a0';c.lineWidth=sel?4:2.5;c.stroke();
    text(c,i===4?'♛':String(i+1),n[0],n[1]-4,22,'#fff','center');
    text(c,unlocked?'★'.repeat(stars)+'☆'.repeat(3-stars):'🔒',n[0],n[1]+17,12,'#fff','center');
    text(c,MAPS[i].name.split('· ')[1],n[0],n[1]+(i===0?-44:44),12.5,'#fff','center');
    if(unlocked)state.buttons.push({x:n[0]-34,y:n[1]-34,w:68,h:68,action:'map:'+i});});
  const selMap=MAPS[state.campaignSel];
  text(c,selMap.name,36,512,16,'#fff');
  wrap(c,selMap.objective,36,532,330,12.5,'#cfc6e8',16);
  button(c,state,376,500,144,44,'▶ START BATTLE','start',{size:16});
  // roster (right)
  panel(c,552,122,712,428);
  text(c,'YOUR BANNER — 6 HERO CLASSES · 12 ABILITIES',572,142,17,'#ffd93d');
  HERO_CLASSES.forEach((h,i)=>{const y=158+i*64;
    c.fillStyle=i%2?'#241d3d':'#2c2450';rr(c,566,y,684,58,10);c.fill();
    const fake={...h,cls:h.id,side:'hero',x:i,y:0,hero:h.hero,name:h.name};
    drawFigure(c,fake,600,y+30,52,t);
    text(c,`${h.hero} · ${h.name}`,636,y+16,16,h.color);
    text(c,`${h.role}`,636,y+36,12,'#cfc6e8','left','normal');
    text(c,`HP ${h.hp} · MOV ${h.move} · DMG ${h.dmg} · RNG ${h.rmin}–${h.rmax}`,636,y+51,11,'#9fe8b0','left','normal');
    h.abilities.forEach((aid,j)=>{const ab=ABILITIES[aid];
      c.fillStyle='#3a2f63';rr(c,958+j*146,y+8,140,42,8);c.fill();
      text(c,`${ab.icon} ${ab.name}`,1028+j*146,y+22,12,'#ffe66d','center');
      text(c,`cooldown ${ab.cd}`,1028+j*146,y+39,10.5,'#bdb2dd','center','normal');});});
  // bottom: enemy codex + terrain + upgrades
  panel(c,16,562,760,142,'#2a1430');
  text(c,'ENEMY CODEX — 7 TYPES',36,582,15,'#ffb3ba');
  ENEMY_ORDER.forEach((id,i)=>{const e=ENEMY_TYPES[id],x=52+i*104;
    drawFigure(c,{...e,type:id,side:'enemy',x:i,y:1,boss:e.boss},x,632,54,t);
    text(c,e.name,x,672,11,'#fff','center');
    text(c,`HP ${e.hp}`,x,688,10.5,'#ffb3ba','center','normal');});
  panel(c,792,562,472,142);
  text(c,'TERRAIN (6) + UPGRADES',812,582,15,'#ffd93d');
  TERRAIN_LEGEND.forEach((ch,i)=>{const lx=812+(i%3)*152,ly=598+Math.floor(i/3)*34,ter=TERRAIN[ch];
    c.fillStyle=ter.color;rr(c,lx,ly,24,24,5);c.fill();
    text(c,ter.name.replace('Basalt ','').replace(' Eruption',''),lx+30,ly+12,11.5,'#fff');});
  const owned=state.campaign.upgrades.map(id=>UPGRADES.find(u=>u.id===id)?.name).filter(Boolean);
  text(c,owned.length?'Upgrades: '+owned.join(' · '):'Win a map to choose an upgrade: Banner Cloth / Ember Edge / Ash Boots',
    812,682,12.5,'#9fe8b0','left','normal');
  button(c,state,1136,16,128,36,state.muted?'🔇 Muted':'🔊 Sound','mute',{color:'#4a3f6e',fg:'#fff',size:13});
}
function drawEndOverlay(c,state,t){
  c.fillStyle='#100b20cc';c.fillRect(0,0,W,H);
  panel(c,340,150,600,420,'#241d3d');
  const win=state.screen==='victory';
  text(c,win?'🏆 VICTORY!':'💀 DEFEAT',640,205,46,win?'#ffd93d':'#ff6b6b','center');
  text(c,win?MAPS[state.mapIdx].name+' cleared — the Lantern burns on.':'The banner falls in the ash… regroup and retry.',
    640,248,16,'#f5eedd','center','normal');
  if(win){text(c,'★'.repeat(state.starsEarned)+'☆'.repeat(3-state.starsEarned),640,292,44,'#ffd60a','center');
    text(c,`Turns ${state.turn} (par ${MAPS[state.mapIdx].par}) · Heroes standing ${state.units.filter(u=>u.side==='hero'&&u.hp>0).length}/6`,
      640,330,15,'#cfc6e8','center','normal');
    if(state.mapIdx<4){text(c,'Choose 1 upgrade for the road ahead:',640,366,16,'#9fe8b0','center');
      UPGRADES.forEach((u,i)=>{button(c,state,386+i*176,386,164,64,`${u.icon} ${u.name}`,'upgrade:'+u.id,
        {color:state.upgradeChosen===u.id?'#51e07a':'#f2b134',size:14});
        wrap(c,u.desc,394+i*176,462,150,11.5,'#cfc6e8',14);});
      button(c,state,520,500,240,48,'NEXT MAP ▶','nextmap',{disabled:!state.upgradeChosen,size:17});
    }else{text(c,'♛ The Hollow King is defeated. The island is lit again!',640,380,18,'#ffe66d','center');
      button(c,state,520,440,240,48,'CAMPAIGN MAP','campaign',{size:17});}
  }else{button(c,state,440,360,180,50,'↻ RETRY MAP','retry',{size:17});
    button(c,state,660,360,180,50,'CAMPAIGN','campaign',{color:'#38b6ff',size:17});}
}
export function draw(c,state,t){
  state.buttons=[];
  c.fillStyle='#17122a';c.fillRect(0,0,W,H);
  if(state.screen==='campaign'){drawCampaign(c,state,t);return;}
  drawTopBar(c,state);drawTurnStrip(c,state,t);drawBoard(c,state,t);drawSidePanel(c,state,t);
  if(state.screen==='victory'||state.screen==='defeat')drawEndOverlay(c,state,t);
}
