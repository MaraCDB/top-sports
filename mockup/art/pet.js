/* Disegni: cuccioli, accessori, cibi e icone. Tutto su canvas, nessuna immagine esterna.
   Unità del cucciolo: origine tra i piedi, y verso l'alto negativa, altezza circa 275. */
(() => {
const INK='#23264d',TAU=Math.PI*2,cache={};
const P=d=>cache[d]??=new Path2D(d);
const circ=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();};
const ell=(g,x,y,a,b,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,TAU);};
function shape(g,d,c,w=7){const p=typeof d==='string'?P(d):d;g.fillStyle=c;g.fill(p);if(w){g.strokeStyle=INK;g.lineWidth=w;g.stroke(p);}}
function rope(g,d,c,w){const p=P(d);g.strokeStyle=INK;g.lineWidth=w+13;g.stroke(p);g.strokeStyle=c;g.lineWidth=w;g.stroke(p);}
/* colori: a corpo, b pancia, c ombra/orecchie, d dettaglio */
const KINDS={
 gatto:{name:'Gattino',art:'un gattino',names:['Micio','Birba','Polpetta'],voice:[620,880,.38],pal:[['#ff9d4d','#fff0d8','#e2702a','#ffb9b0'],['#8d93a8','#f3f1f5','#646a82','#ffb9c4'],['#4a4358','#f6e7d6','#2e283b','#ff9fb4']]},
 cane:{name:'Cagnolino',art:'un cagnolino',names:['Biscotto','Rocky','Nuvola'],voice:[330,210,.13],pal:[['#f4d7a4','#fff7e6','#9c5a2e','#ff8f8f'],['#ffffff','#fff4e2','#4a3a3a','#ff8f8f'],['#b8703c','#ffe6c4','#70401f','#ff8f8f']]},
 tartaruga:{name:'Tartaruga',art:'una tartaruga',names:['Turbo','Saetta','Lenticchia'],voice:[260,390,.3],pal:[['#9bd45f','#fff3c4','#2f9e6b','#ffc629'],['#7fd0c0','#fdf6dc','#8a5a3c','#e2ab6c'],['#c9d86a','#fffbe0','#6a48b8','#c39bff']]},
 coniglio:{name:'Coniglietto',art:'un coniglietto',names:['Fiocco','Batuffolo','Zucchero'],voice:[980,1250,.12],pal:[['#fff4ec','#ffffff','#e3c7bd','#ffa3b5'],['#c99a72','#fbe9d3','#a07149','#ffa3b5'],['#b9b3ec','#f6f3ff','#8f86cf','#ffa3c8']]},
 criceto:{name:'Criceto',art:'un criceto',names:['Nocciolina','Pallino','Semino'],voice:[1200,1560,.1],pal:[['#f2b266','#fffaf0','#c97a35','#ffa9b4'],['#c9c3cf','#ffffff','#8c8598','#ffb3c4'],['#a8704a','#ffeed6','#6f4428','#ffa9a0']]},
 pappagallo:{name:'Pappagallino',art:'un pappagallino',names:['Coco','Kiwi','Mango'],voice:[900,1500,.26],pal:[['#62c44c','#ffe45e','#2c8f45','#ff9a2e'],['#4fb0ea','#ffffff','#2468b0','#ffb02e'],['#ffd23d','#fff8d6','#ef8a2a','#ff6f4d']]}
};
const BODY='M-60-10C-88-60-64-142 0-142C64-142 88-60 60-10C40 6-40 6-60-10Z',
 HEAD='M-100 8C-104-60-58-90 0-90C58-90 104-60 100 8C96 60 52 80 0 80C-52 80-96 60-100 8Z';

function pet(g,kind,pal,p){
  const w=typeof p.acc==='string'?{}:p.acc||{},[A,B,C,D]=pal,t=p.t,sl=p.sleep||0,wag=Math.sin(t*(4+6*p.happy))*(.12+.22*p.happy);
  g.save();g.lineCap=g.lineJoin='round';
  const breath=Math.sin(t*(sl?1.5:2.6))*.012;
  g.scale(1+(p.squash||0)-breath,1-(p.squash||0)+breath);
  if(w.mano==='wand'){g.save();g.translate(56,-104);g.rotate(-p.armR);toHand(g,kind,'wand',p.armR,t);wandGlow(g,t);g.restore();}
  /* coda e ali */
  g.save();g.translate(38,-34);g.rotate(wag);if(w.corpo==='dinoSuit')dinoTail(g);else{
  if(kind==='gatto')rope(g,'M0 0C60 10 78-40 58-78C50-94 64-108 76-104',A,17);
  if(kind==='cane')rope(g,'M0-6C36-10 52-34 50-62',C,17);
  if(kind==='coniglio'){g.fillStyle=B;ell(g,30,2,24,23);g.fill();g.strokeStyle=INK;g.lineWidth=7;g.stroke();}
  if(kind==='tartaruga')shape(g,'M4-8Q40-14 58 14Q30 26 0 14Z',A);
  if(kind==='criceto'){ell(g,34,8,17,13,.3);g.fillStyle=D;g.fill();g.strokeStyle=INK;g.lineWidth=7;g.stroke();}
  if(kind==='pappagallo'){shape(g,'M0-14Q48-4 74 44Q40 52 6 24Z',C);shape(g,'M-6-4Q34 8 50 48Q20 52-6 28Z',A);}}
  g.restore();
  if(w.corpo==='dinoSuit')dinoPlates(g,kind);
  /* guscio, dietro al corpo */
  if(kind==='tartaruga'){ell(g,0,-74,104,86);g.fillStyle=D;g.fill();g.strokeStyle=INK;g.lineWidth=7;g.stroke();ell(g,0,-74,86,69);g.fillStyle=C;g.fill();g.lineWidth=5;g.stroke();for(const s of[-1,1])for(const[a,b,c,d]of[[62,-110,97,-104],[70,-74,103,-74],[62,-38,96,-42]]){g.beginPath();g.moveTo(s*a,b);g.lineTo(s*c,d);g.stroke();}}
  if(kind==='tartaruga'&&w.corpo==='redCape'){ell(g,0,-74,104,86);g.fillStyle='#b32342';g.fill();g.lineWidth=7;g.stroke();}
  if(w.corpo==='ali'||w.corpo==='magApe')ali(g,w.corpo,t,p.air);
  if(w.corpo==='mantello')shape(g,`M-50-128C-104-70-${100+wag*40}-30-104 0Q-54-14 0-4Q54-14 104 0C${100-wag*40}-30 104-70 50-128Z`,'#d92c4b');
  /* piedi */
  const st=p.walk?Math.sin(t*13)*9:0,foot=kind==='pappagallo'?D:kind==='tartaruga'?A:B;
  for(const s of[-1,1]){g.fillStyle=foot;ell(g,s*34,-5+Math.min(0,s*st),32,16);g.fill();g.strokeStyle=INK;g.lineWidth=7;g.stroke();}
  /* corpo */
  shape(g,BODY,A);g.save();g.clip(P(BODY));g.fillStyle=C;g.globalAlpha=.28;ell(g,66,-40,44,96,.15);g.fill();g.globalAlpha=1;
  g.fillStyle=B;ell(g,-3,-44,kind==='pappagallo'?56:44,kind==='pappagallo'?82:54);g.fill();
  if(kind==='tartaruga'){g.strokeStyle=C;g.globalAlpha=.45;g.lineWidth=5;for(const y of[-72,-50,-28]){g.beginPath();g.moveTo(-36,y);g.quadraticCurveTo(-3,y+10,32,y);g.stroke();}g.globalAlpha=1;}
  if(ABITI[w.corpo])ABITI[w.corpo](g,t);
  g.restore();g.strokeStyle=INK;g.lineWidth=7;g.stroke(P(BODY));
  OUTER[w.corpo]?.(g);
  /* braccia */
  const arm=(s,a)=>{g.save();g.scale(s,1);g.translate(56,-104);g.rotate(-a);const L=kind==='pappagallo'?'M0 0Q14 26 6 56':'M0 0Q8 24 4 44';rope(g,L,MANICHE[w.corpo]||(kind==='pappagallo'?C:A),kind==='pappagallo'?26:24);if(w.corpo==='pirateShirt')shirtStripes(g,L);
    if(s>0&&HELD[w.mano]){g.save();toHand(g,kind,w.mano,a,t);HELD[w.mano][1](g);circ(g,0,0,15,INK);if(kind==='pappagallo')circ(g,0,0,10,MANICHE[w.corpo]||C);g.restore();}
    if(kind!=='pappagallo'){circ(g,4,46,10,B);}g.restore();};
  const front=Math.max(p.armL,p.armR)>1.2;if(!front){arm(-1,p.armL);arm(1,p.armR);}
  /* testa */
  g.save();g.translate((p.look?.x||0)*7,-186+(p.look?.y||0)*5+(p.nod||0));g.rotate((p.tilt||0)+(sl?.1:0)+(kind==='pappagallo'?.1:0));
  const both=f=>{for(const s of[-1,1]){g.save();g.scale(s,1);f(s);g.restore();}};
  const ear=Math.sin(t*2.3)*.03+(p.happy>.5?Math.sin(t*11)*.05:0);
  if(kind==='gatto')both(()=>{shape(g,'M22-78L80-132Q94-134 95-116L98-22Z',A);shape(g,'M50-82L79-108L84-54Z',D,0);});
  if(kind==='coniglio')both(s=>{g.translate(34,-70);g.rotate(.12+ear*2+(sl||p.sad?.9:0)+(s>0?.1:0));shape(g,'M-22 6C-36-60-26-122 2-122C30-122 38-58 22 6Z',A);shape(g,'M-10-6C-18-58-12-98 2-98C16-98 20-56 10-6Z',D,0);});
  if(kind==='criceto')both(s=>{g.translate(64,-72);g.rotate(ear*1.5);circ(g,0,0,33,INK);circ(g,0,0,26,A);circ(g,1,3,16,D);});
  /* ciuffo pettinato all'indietro: il pappagallino guarda di tre quarti */
  if(kind==='pappagallo'&&w.testa!=='dinoHood'&&w.testa!=='knightHelmet'){shape(g,'M34-70Q84-84 112-122Q62-136 14-86Z',C);shape(g,'M8-78Q46-104 60-142Q12-138-8-84Z',A);shape(g,'M-18-78Q4-108 2-146Q-36-126-36-76Z',C);}
  shape(g,HEAD,A);
  g.save();g.clip(P(HEAD));g.fillStyle=C;g.globalAlpha=.24;ell(g,92,34,54,92,.3);g.fill();g.globalAlpha=.35;g.fillStyle='#fff';ell(g,-46,-62,34,13,-.5);g.fill();g.globalAlpha=1;
  if(kind==='gatto'){g.fillStyle=C;for(const x of[-22,0,22]){g.beginPath();g.moveTo(x-7,-94);g.lineTo(x+7,-94);g.lineTo(x*.8,x?-60:-50);g.fill();}for(const s of[-1,1])for(const y of[4,26]){g.beginPath();g.moveTo(s*104,y-6);g.lineTo(s*104,y+8);g.lineTo(s*74,y+4);g.fill();}}
  if(kind==='cane'){g.fillStyle=C;ell(g,46,-10,36,42,.2);g.fill();}
  if(kind==='tartaruga'){g.fillStyle=C;g.globalAlpha=.4;for(const[x,y,a,b]of[[-20,-68,13,9],[12,-74,15,9],[38,-58,9,7]]){ell(g,x,y,a,b);g.fill();}g.globalAlpha=1;}
  if(kind==='criceto'){g.fillStyle=C;g.beginPath();g.moveTo(-20,-96);g.lineTo(20,-96);g.quadraticCurveTo(12,-50,0,-26);g.quadraticCurveTo(-12,-50,-20,-96);g.fill();g.fillStyle=B;for(const s of[-1,1]){ell(g,s*62,46,48,40,-s*.25);g.fill();}}
  if(kind==='pappagallo'){g.fillStyle=B;ell(g,-66,6,44,58,.12);g.fill();ell(g,14,4,54,56,-.12);g.fill();ell(g,-22,52,66,38);g.fill();g.fillStyle=C;for(const[x,y]of[[44,52],[58,38],[34,64]]){ell(g,x,y,5,7,.5);g.fill();}}
  if(kind!=='pappagallo'){g.fillStyle=B;ell(g,0,42,kind==='tartaruga'?56:44,kind==='tartaruga'?36:32);g.fill();}
  g.fillStyle='#ff6f8b';g.globalAlpha=.42;if(kind==='pappagallo'){ell(g,50,24,15,10);g.fill();}else{ell(g,-68,30,17,11);g.fill();ell(g,68,30,17,11);g.fill();}g.globalAlpha=1;
  g.restore();g.strokeStyle=INK;g.lineWidth=7;g.stroke(P(HEAD));
  if(HOODS[w.testa])HOODS[w.testa](g,kind);
  if(w.occhi==='eyePatch'){g.save();g.clip(P(HEAD));g.strokeStyle=INK;g.lineWidth=9;g.beginPath();g.moveTo(-104,-58);g.quadraticCurveTo(-20,-50,kind==='pappagallo'?22:40,-12);g.lineTo(108,-24);g.stroke();g.restore();}
  if(kind==='cane')both(s=>{g.translate(66,-72);g.rotate(ear*2);shape(g,'M-8-4C40-30 74 18 60 78C52 104 26 98 20 70C16 38 10 22-8-4Z',C);});
  /* occhi */
  const lx=(p.look?.x||0)*7,ly=(p.look?.y||0)*6,closed=sl||p.blink,smile=p.happy>.72&&!p.mouth;
  if(kind==='pappagallo')for(const[x0,k]of[[-72,.72],[22,1.06]]){
    g.save();g.translate(x0+lx*.7,-4+ly);g.scale(k,1);g.strokeStyle=INK;g.lineWidth=8;
    if(closed){g.beginPath();g.arc(0,2,15,.25,Math.PI-.25);g.stroke();}
    else if(smile){g.beginPath();g.arc(0,8,16,Math.PI+.2,-.2);g.stroke();}
    else{g.fillStyle=INK;ell(g,0,0,18,p.sad?18:22);g.fill();circ(g,-6,-8,7.5,'#fff');circ(g,5,8,3.6,'#fff');if(p.sad){g.lineWidth=7;g.beginPath();g.moveTo(x0<0?-14:-18,x0<0?-24:-32);g.lineTo(x0<0?16:14,x0<0?-32:-24);g.stroke();}}
    g.restore();
  }else both(s=>{
    g.strokeStyle=INK;g.lineWidth=8;
    if(closed){g.beginPath();g.arc(40,2,15,.25,Math.PI-.25);g.stroke();}
    else if(smile){g.beginPath();g.arc(40,8,16,Math.PI+.2,-.2);g.stroke();}
    else{const x=40+s*lx,y=0+ly;g.fillStyle=INK;ell(g,x,y,17,p.sad?18:22);g.fill();circ(g,x-s*6,y-8,7.5,'#fff');circ(g,x+s*5,y+8,3.6,'#fff');
      if(p.sad){g.lineWidth=7;g.beginPath();g.moveTo(22,-30);g.lineTo(54,-24);g.stroke();}}
  });
  /* naso e bocca */
  const m=p.mouth||0;
  if(kind==='pappagallo'){
    /* becco a uncino: sotto la parte che si apre, sopra quella curva */
    g.save();g.translate(-26,30);g.rotate(-m*.5);shape(g,`M-22-4Q-20 ${20+m*16}-2 ${22+m*14}Q14 ${18+m*8} 16-4Z`,m>.05?'#b8402a':'#5a4f7a',6);g.restore();
    shape(g,'M-6-14Q12 4 2 30Q-10 36-26 36Q-38 40-42 62Q-46 68-52 62Q-74 32-64 6Q-52-22-24-24Q-12-22-6-14Z',D,6);
    g.fillStyle='#fff';g.globalAlpha=.6;ell(g,-50,8,6,13,.35);g.fill();g.globalAlpha=1;circ(g,-20,-6,3.4,INK);
  }else{
    if(m>.05){g.save();ell(g,0,46,13+m*9,5+m*19);g.fillStyle='#8c1f3d';g.fill();g.save();g.clip();g.fillStyle='#ff7d92';ell(g,0,58+m*10,14,12);g.fill();g.restore();ell(g,0,46,13+m*9,5+m*19);g.strokeStyle=INK;g.lineWidth=6;g.stroke();g.restore();}
    else{g.strokeStyle=INK;g.lineWidth=6;g.beginPath();if(p.sad){g.arc(0,56,12,Math.PI+.4,-.4);}else{g.moveTo(-19,36);g.quadraticCurveTo(-13,50,0,38);g.quadraticCurveTo(13,50,19,36);}g.stroke();
      if(kind==='coniglio'||kind==='criceto'){g.fillStyle='#fff';g.fillRect(-7,43,14,13);g.lineWidth=4;g.strokeRect(-7,43,14,13);}}
    if(kind==='tartaruga'){circ(g,-13,26,4.5,INK);circ(g,13,26,4.5,INK);}
    else shape(g,'M-12 20Q0 12 12 20Q10 32 0 34Q-10 32-12 20Z',kind==='cane'?INK:'#f0637f',kind==='cane'?0:5);
    if(kind==='gatto'||kind==='criceto'){g.strokeStyle=INK;g.lineWidth=4;for(const s of[-1,1])for(const y of[32,44]){g.beginPath();g.moveTo(s*56,y);g.lineTo(s*98,y+(y-38)*1.4);g.stroke();}}
  }
  if(w.testa==='corna'&&kind!=='pappagallo'){circ(g,0,25,16,INK);circ(g,0,25,11.5,'#ef2f3c');circ(g,-4,21,3.5,'#fff');}
  accessory(g,w.occhi,kind,t);accessory(g,w.testa,kind,t);
  g.restore();
  if(w.corpo==='sciarpa'){shape(g,'M20-118L52-116L60-62L30-58Z','#ffc23d');shape(g,'M-62-128Q0-100 62-128Q68-112 58-104Q0-80-58-104Q-68-112-62-128Z','#e8384f');}
  if(w.corpo==='redCape')capeBow(g);
  if(front){arm(-1,p.armL);arm(1,p.armR);}
  g.restore();
}
/* ---------- vestiti: corpo ---------- */
const MANICHE={magApe:'#2c2350',maglione:'#d92c4b',tuta:'#8f7bd8',overalls:'#ef4f3c',redCape:'#d92c4b',dinoSuit:'#5dbb4b',pirateShirt:'#fff',knightArmor:'#aab4c8',wizardRobe:'#3560d6'};
const ABITI={
 canotta(g){g.fillStyle='#ff8a2b';g.fillRect(-90,-130,180,92);g.fillStyle='#fff';g.fillRect(-90,-42,180,6);g.fillStyle='#2f6fd0';g.fillRect(-90,-36,180,40);g.fillStyle='#fff';g.fillRect(-90,-10,180,5);g.fillRect(-3,-30,6,40);g.font='50px "Bagel Fat One",Lexend,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=10;g.strokeStyle='#23264d';g.strokeText('7',-2,-72);g.fillText('7',-2,-72);},
 magApe(g){g.fillStyle='#ffd045';g.fillRect(-90,-150,180,160);g.fillStyle='#2c2350';for(const y of[-112,-74,-36])g.fillRect(-90,y,180,19);},
 ali(g){g.fillStyle='#8f5bd0';g.fillRect(-90,-150,180,160);g.fillStyle='#c39bff';for(const[x,y,r]of[[-30,-84,9],[24,-96,7],[-6,-56,10],[34,-50,8],[-42,-36,7],[8,-20,7]])circ(g,x,y,r,'#c39bff');},
 maglione(g){g.fillStyle='#d92c4b';g.fillRect(-90,-150,180,160);g.fillStyle='#fff';g.fillRect(-90,-14,180,7);g.fillRect(-90,-98,180,5);g.fillRect(-90,-46,180,5);for(let x=-66;x<80;x+=33){g.strokeStyle='#fff';g.lineWidth=4.5;for(let i=0;i<3;i++){const a=i*Math.PI/3;g.beginPath();g.moveTo(x-Math.cos(a)*11,-70-Math.sin(a)*11);g.lineTo(x+Math.cos(a)*11,-70+Math.sin(a)*11);g.stroke();}}},
 tuta(g){g.fillStyle='#8f7bd8';g.fillRect(-90,-150,180,160);g.fillStyle='#7be08a';g.fillRect(-90,-46,180,13);g.fillStyle='#b9a8f2';g.fillRect(-90,-128,180,26);circ(g,0,-74,20,INK);circ(g,0,-74,15,'#7be08a');star(g,0,-73,10,'#ffe45e',3);circ(g,-30,-40,5,'#ef4f3c');circ(g,30,-40,5,'#ffc629');},
 overalls(g){g.fillStyle='#ef4f3c';g.fillRect(-90,-150,180,160);for(const s of[-1,1]){g.beginPath();g.moveTo(s*40,-130);g.lineTo(s*27,-78);g.strokeStyle=INK;g.lineWidth=21;g.stroke();g.strokeStyle='#3f74c9';g.lineWidth=11;g.stroke();}
  shape(g,'M-34-90H34L40-46H90V20H-90V-46H-40Z','#3f74c9',6);shape(g,'M-17-68H17V-50Q0-36-17-50Z','#6a9be6',5);for(const s of[-1,1]){circ(g,s*26,-80,8,INK);circ(g,s*26,-80,5,'#ffc629');}g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(0,-18);g.lineTo(0,12);g.stroke();},
 dinoSuit(g){g.fillStyle='#5dbb4b';g.fillRect(-90,-150,180,160);ell(g,0,-50,42,66);g.fillStyle='#f6efb0';g.fill();g.strokeStyle='#d3c670';g.lineWidth=5;for(const y of[-82,-60,-38,-16]){g.beginPath();g.moveTo(-34,y);g.quadraticCurveTo(0,y+9,34,y);g.stroke();}},
 pirateShirt(g){g.fillStyle='#fff';g.fillRect(-90,-150,180,160);g.fillStyle='#e8384f';for(const y of[-116,-90,-64])g.fillRect(-90,y,180,13);g.fillStyle='#4a5a9e';g.fillRect(-90,-32,180,50);g.fillStyle=INK;g.fillRect(-90,-46,180,20);shape(g,'M-15-49H15V-23H-15Z','#ffc629',5);g.fillStyle=INK;g.fillRect(-6,-40,12,8);g.fillRect(-2.5,-20,5,40);},
 knightArmor(g){g.fillStyle='#c6cfdf';g.fillRect(-90,-150,180,160);g.fillStyle='#e9eef6';g.fillRect(-46,-150,16,112);g.fillStyle='#8d99b3';g.fillRect(-90,-30,180,50);g.strokeStyle=INK;g.lineWidth=5;g.beginPath();for(const x of[-30,0,30]){g.moveTo(x,-30);g.lineTo(x*1.15,12);}g.stroke();g.fillStyle=INK;g.fillRect(-90,-42,180,17);g.fillStyle='#ffc629';g.fillRect(-90,-38,180,9);shape(g,'M0-50C-36-72-28-100-12-99C-4-99 0-93 0-89C0-93 4-99 12-99C28-100 36-72 0-50Z','#e8384f',5);}
};
const OUTER={abete,
 redCape(g){shape(g,'M-44-134C-78-104-92-50-90-14Q-46 6 0 2Q46 6 90-14C92-50 78-104 44-134Z','#d92c4b');g.strokeStyle='#9c1c38';g.lineWidth=5;g.beginPath();g.moveTo(-44,-84);g.quadraticCurveTo(-58,-46,-56,-14);g.moveTo(44,-84);g.quadraticCurveTo(58,-46,56,-14);g.stroke();g.strokeStyle=INK;g.beginPath();g.moveTo(0,-96);g.lineTo(0,0);g.stroke();},
 wizardRobe(g){shape(g,'M-42-134C-66-92-82-40-84-10Q-42 6 0 4Q42 6 84-10C82-40 66-92 42-134Z','#3560d6');g.save();g.clip(P('M-42-134C-66-92-82-40-84-10Q-42 6 0 4Q42 6 84-10C82-40 66-92 42-134Z'));g.strokeStyle='#ffc629';g.lineWidth=9;g.beginPath();g.moveTo(-90,-19);g.quadraticCurveTo(-42,-4,0,-6);g.quadraticCurveTo(42,-4,90,-19);g.stroke();g.restore();g.stroke(P('M-42-134C-66-92-82-40-84-10Q-42 6 0 4Q42 6 84-10C82-40 66-92 42-134Z'));star(g,0,-68,17,'#ffe45e',5);star(g,-42,-42,10,'#ffe45e',4);star(g,38,-34,10,'#ffe45e',4);}
};
const dinoTail=g=>{for(const[x,y,r]of[[30,32,2.75],[62,16,2.2],[80,-14,1.7]]){g.save();g.translate(x,y);g.rotate(r);shape(g,'M-15 6L0-24L15 6Z','#ff9a2e',6);g.restore();}shape(g,'M-20-34C16-30 34-20 44-32C54-46 50-66 64-80C84-60 92-20 70 6C50 32 8 38-20 34Z','#5dbb4b');};
const dinoPlates=(g,kind)=>{const[rx,ry,angles]=kind==='tartaruga'?[98,80,[-2.75,2.45,3,-.4]]:[54,58,[2.68,3.12,3.55]];for(const q of angles){g.save();g.translate(Math.cos(q)*rx,-66+Math.sin(q)*ry);g.rotate(q+Math.PI/2);shape(g,rx<60&&q>3?'M-16 6L0-28L16 6Z':'M-20 6L0-42L20 6Z','#ff9a2e',6);g.restore();}};
const capeBow=g=>{shape(g,'M-4-92L-20-58L-6-62L0-88L6-62L20-58L4-92Z','#ff6f86',5);shape(g,'M0-92C-14-114-40-112-36-92C-40-72-14-70 0-92C14-114 40-112 36-92C40-72 14-70 0-92Z','#ff6f86',6);circ(g,0,-92,9,INK);circ(g,0,-92,5,'#ffc6d0');};
const shirtStripes=(g,d)=>{g.save();g.lineCap='butt';g.setLineDash([9,10]);g.lineDashOffset=-6;g.strokeStyle='#e8384f';g.lineWidth=24;g.stroke(P(d));g.restore();};
const HELD={
 pitchfork:[.5,g=>{rope(g,'M0 56V-52','#c98a4e',8);rope(g,'M-23-86V-70Q-23-52 0-52Q23-52 23-70V-86M0-52V-92','#c3cbdb',7);}],
 basket:[0,g=>{rope(g,'M-30 40C-34-14 34-14 30 40','#b8763a',7);g.save();g.translate(3,30);g.scale(.52,.52);ART.mela(g);g.restore();shape(g,'M-38 34H38L30 68Q0 76-30 68Z','#d99a55',6);g.strokeStyle='#8f5a2a';g.lineWidth=4;g.beginPath();g.moveTo(-31,51);g.quadraticCurveTo(0,57,31,51);g.moveTo(-14,38);g.lineTo(-11,70);g.moveTo(14,38);g.lineTo(11,70);g.stroke();}],
 spyglass:[.8,g=>{shape(g,rr(-9,-2,18,30,4),'#8a5a3c',6);shape(g,rr(-12,-36,24,36,4),'#ffc629',6);shape(g,rr(-16,-72,32,38,5),'#8a5a3c',6);shape(g,rr(-19,-84,38,16,5),'#ffc629',6);}],
 woodenSword:[.62,g=>{shape(g,'M-12-14V-84Q0-108 12-84V-14Z','#e2ab6c',6);g.strokeStyle='#b8763a';g.lineWidth=4;g.beginPath();g.moveTo(0,-26);g.lineTo(0,-72);g.stroke();shape(g,rr(-7,-10,14,34,5),'#2f6fd0',6);shape(g,rr(-29,-24,58,15,7),'#b8763a',6);circ(g,0,27,11,INK);circ(g,0,27,6.5,'#e8384f');}],
 wand:[.5,g=>{rope(g,'M0 24V-46','#6a48b8',6);star(g,0,-68,25,'#ffe45e',6);}]
};
const toHand=(g,kind,item,a,t)=>{const[x,y]=kind==='pappagallo'?[6,52]:[4,46];g.translate(x,y);g.rotate(item==='basket'?a+Math.sin(t*3)*.07:a*.95+HELD[item][0]);};
const wandGlow=(g,t)=>{g.save();g.globalAlpha=.35+.15*Math.sin(t*4);circ(g,0,-68,36,'#ffe45e');g.restore();};
function abete(g){for(const[y,w,h]of[[-6,88,54],[-44,70,46],[-78,52,40]])shape(g,`M${-w} ${y}Q${-w*.5} ${y+11} 0 ${y+9}Q${w*.5} ${y+11} ${w} ${y}L${w*.42} ${y-h}H${-w*.42}Z`,'#2fa355',6);for(const[x,y,c]of[[-44,-12,'#ef4f3c'],[-8,-6,'#ffc629'],[34,-14,'#3f8be8'],[-26,-48,'#ffc629'],[18,-46,'#ef4f3c'],[0,-88,'#ff8fc0']]){circ(g,x,y,9.5,INK);circ(g,x,y,6.5,c);}}
function ali(g,k,t,air){for(const s of[-1,1]){g.save();g.scale(s,1);g.translate(42,-100);g.rotate(-.05-Math.abs(Math.sin(t*(air?14:2.6)))*(air?.5:.16));
  if(k==='magApe'){shape(g,'M0 0C34-56 86-56 92-26C94 4 44 22 0 14Z','#e2f5ff',6);shape(g,'M0 14C34 14 66 26 62 46C52 62 18 48 0 26Z','#e2f5ff',6);}
  else{shape(g,'M0 4C24-72 92-92 112-52C122-18 76 16 0 16Z','#ff8fc0',7);shape(g,'M0 14C52 12 92 30 84 62C70 92 22 74 0 30Z','#ffc629',7);circ(g,74,-34,15,'#8f5bd0');circ(g,74,-34,7,'#fff');circ(g,52,44,10,'#ef4f3c');}g.restore();}}
const PEAKED='M12-138C2-120-20-118-44-109C-92-90-116-52-114 4C-112 58-80 92 0 94C80 92 112 58 114 4C116-52 92-92 54-110C36-117 24-122 12-138Z',HOOD='M0-116C-72-116-116-66-114 4C-112 58-80 92 0 94C80 92 112 58 114 4C116-66 72-116 0-116Z',FACE='M0-60C54-60 84-34 84 10C84 52 48 72 0 72C-48 72-84 52-84 10C-84-34-54-60 0-60Z',SHIFTED='M-22-62C28-62 62-34 62 10C62 52 28 74-22 74C-72 74-102 50-102 8C-102-34-74-62-22-62Z';
const earCovers=(g,kind,c,d)=>{g.save();const out=new Path2D('M-160-200H160V120H-160Z');out.addPath(P(FACE));g.clip(out,'evenodd');for(const s of[-1,1]){g.save();g.scale(s,1);if(kind==='gatto'){shape(g,'M18-84L80-140Q100-144 102-118L106-22Z',c);shape(g,'M54-88L82-114L87-62Z',d,0);}if(kind==='criceto'){circ(g,66,-76,41,INK);circ(g,66,-76,34,c);circ(g,68,-76,19,d);}g.restore();}g.restore();};
const hood=(g,kind,c,d,outline=HOOD)=>{const face=kind==='pappagallo'?SHIFTED:FACE;if(!kind)shape(g,face,d,0);earCovers(g,kind,c,d);const ring=new Path2D(outline);ring.addPath(P(face));g.fillStyle=c;g.fill(ring,'evenodd');g.strokeStyle=INK;g.lineWidth=7;g.stroke(ring);};
const HOODS={
 redHood(g,kind){hood(g,kind,'#d92c4b','#9c1c38',PEAKED);},
 dinoHood(g,kind){for(const[x,r]of[[-34,-.35],[34,.35],[0,0]]){g.save();g.rotate(r);shape(g,'M-22-104L0-150L22-104Z','#ff9a2e');g.restore();}
  hood(g,kind,'#5dbb4b','#3c8f3a');const parrot=kind==='pappagallo';for(const k of[-46,-28,-9,10,29,47]){const x=parrot?k*.9-17:k,y=parrot?-61+(x+22)**2*.0065:-60+x*x*.0075;shape(g,`M${x-9} ${y}L${x} ${y+17}L${x+9} ${y}Z`,'#fff',4);}
  g.save();if(parrot){g.translate(-6,-86);g.rotate(-.07);g.translate(0,86);}for(const s of[-1,1]){circ(g,s*34,-86,12,INK);circ(g,s*34,-86,8,'#fff');circ(g,s*34,-85,4.5,INK);}g.restore();},
 knightHelmet(g,kind){earCovers(g,kind,'#c6cfdf','#8d99b3');g.save();if(kind==='coniglio'){g.translate(-10,-32);g.scale(.66,.7);}shape(g,'M-6-104C-20-140 4-172 44-168C76-164 92-140 84-116C70-134 44-134 26-104Z','#e8384f');g.restore();g.save();if(kind==='pappagallo')g.translate(-8,0);
  shape(g,'M-108 46C-122-62-72-116 0-116C72-116 122-62 108 46L84 58C90 12 84-18 68-36Q0-56-68-36C-84-18-90 12-84 58Z','#c6cfdf');shape(g,'M-74-34C-72-60-50-78 0-78C50-78 72-60 74-34Q0-58-74-34Z','#8d99b3',6);g.strokeStyle=INK;g.lineWidth=5;g.beginPath();for(const x of[-34,-12,12,34]){g.moveTo(x,-66+Math.abs(x)*.12);g.lineTo(x,-58+Math.abs(x)*.12);}g.stroke();for(const s of[-1,1]){circ(g,s*96,22,7,INK);circ(g,s*96,22,4,'#ffc629');}g.restore();}
};
/* ---------- vestiti: testa e occhi ---------- */
const lati=(g,f)=>{for(const s of[-1,1]){g.save();g.scale(s,1);f(s);g.restore();}},cerchietto=(g,c)=>rope(g,'M-84-48C-66-82-34-93 0-93C34-93 66-82 84-48',c,8);
function accessory(g,a,kind,t=0){
  if(!a)return;const dondola=Math.sin(t*5)*.09;
  if(a==='corna'){cerchietto(g,'#d92c4b');lati(g,()=>{rope(g,'M34-92C34-122 46-138 60-160M40-122C54-124 68-130 78-142M44-134C38-146 34-152 26-158','#a8663a',11);});}
  if(a==='alberelli'){cerchietto(g,'#d92c4b');lati(g,s=>{g.translate(42,-90);g.rotate(.22+dondola*s);g.strokeStyle=INK;g.lineWidth=6;g.beginPath();g.moveTo(0,0);g.lineTo(-6,-7);g.lineTo(6,-13);g.lineTo(-6,-19);g.lineTo(0,-26);g.stroke();shape(g,'M-28-24H28L14-46H20L0-82L-20-46H-14Z','#2fa355',6);circ(g,-8,-34,5,'#ef4f3c');circ(g,9,-32,5,'#ffc629');circ(g,0,-54,5,'#3f8be8');star(g,0,-84,12,'#ffd045',4);});}
  if(a==='antApe'){cerchietto(g,'#2c2350');lati(g,s=>{g.translate(34,-92);g.rotate(dondola*s);g.strokeStyle=INK;g.lineWidth=8;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(2,-36,26,-50);g.stroke();circ(g,28,-54,16,INK);circ(g,28,-54,11,'#ffd045');circ(g,24,-58,3.5,'#fff');});}
  if(a==='antFarfalla'){cerchietto(g,'#8f5bd0');lati(g,s=>{g.translate(28,-92);g.rotate(dondola*s);rope(g,'M0 0C4-44 26-66 44-60C58-54 54-36 42-38','#ff8fc0',7);});}
  if(a==='antAlieno'){cerchietto(g,'#8f7bd8');lati(g,s=>{g.translate(36,-92);g.rotate(.16+dondola*s);rope(g,'M0 0C-4-18 6-26 2-40','#7be08a',9);circ(g,2,-58,25,INK);circ(g,2,-58,20,'#fff');circ(g,4,-56,11,'#7be08a');circ(g,4,-56,6,INK);circ(g,0,-62,3,'#fff');});}
  if(a==='fascia'){g.save();g.clip(P(HEAD));g.fillStyle='#ff8a2b';g.fillRect(-110,-70,220,28);g.fillStyle='#fff';g.fillRect(-110,-59,220,6);g.fillStyle=INK;g.fillRect(-110,-73,220,6);g.fillRect(-110,-44,220,6);g.restore();g.strokeStyle=INK;g.lineWidth=7;g.stroke(P(HEAD));}
  if(a==='paglia'){shape(g,'M-60-72C-66-140 66-140 60-72Z','#ffdc8a',7);shape(g,'M-62-82Q0-62 62-82L60-66Q0-48-60-66Z','#ef4f3c',5);ell(g,0,-62,122,19);g.save();g.beginPath();g.rect(-140,-66,280,40);g.clip();ell(g,0,-62,122,19);g.fillStyle='#ffdc8a';g.fill();g.strokeStyle=INK;g.lineWidth=7;g.stroke();g.restore();shape(g,'M-122-62C-116-76-88-80-60-76Q0-58 60-76C88-80 116-76 122-62C90-46-90-46-122-62Z','#ffd06a',7);}
  if(a==='scuri'||a==='cuori'){g.save();if(kind==='pappagallo'){g.translate(-24,-4);g.scale(1.1,1);}g.strokeStyle=INK;g.lineWidth=9;g.beginPath();g.moveTo(-14,-10);g.quadraticCurveTo(0,-18,14,-10);g.moveTo(-72,-8);g.lineTo(-96,-14);g.moveTo(72,-8);g.lineTo(96,-14);g.stroke();
    for(const s of[-1,1]){g.save();g.translate(s*41,0);if(a==='scuri'){shape(g,'M-33-20Q0-28 33-20Q36 12 14 24Q-4 30-20 22Q-38 8-33-20Z','#2c2350',7);g.fillStyle='#fff';g.globalAlpha=.5;g.beginPath();g.moveTo(-20,-14);g.lineTo(-6,-16);g.lineTo(-18,10);g.lineTo(-25,4);g.fill();}else{shape(g,'M0 34C-48 4-38-30-18-30C-8-30 0-22 0-16C0-22 8-30 18-30C38-30 48 4 0 34Z','#ff4f7a',7);g.fillStyle='#fff';g.globalAlpha=.55;ell(g,-16,-12,5,9,.5);g.fill();}g.restore();}g.restore();}
  const top=[0,-86,0];
  if(a==='fiocco'){g.save();g.translate(62,-72);g.rotate(.35);shape(g,'M0 0C-20-34-52-30-46 0C-52 30-20 34 0 0C20-34 52-30 46 0C52 30 20 34 0 0Z','#e8384f');circ(g,0,0,14,INK);circ(g,0,0,9,'#ff8296');g.restore();}
  if(a==='cappellino'){g.save();g.translate(...top.slice(0,2));g.rotate(top[2]);shape(g,'M-40 6L0-82L40 6Q0 20-40 6Z','#12b5b0');g.fillStyle='#ffd45e';for(const[x,y]of[[-14,-8],[14,-4],[0,-34]]){ell(g,x,y,7,7);g.fill();}circ(g,0,-84,17,INK);circ(g,0,-84,12,'#ffd45e');g.restore();}
  if(a==='corona'){g.save();g.translate(...top.slice(0,2));g.rotate(top[2]);shape(g,'M-44 6L-52-50L-24-24L0-62L24-24L52-50L44 6Q0 20-44 6Z','#ffd045');circ(g,0,-10,9,'#e8384f');circ(g,-26,-8,6,'#12b5b0');circ(g,26,-8,6,'#12b5b0');g.restore();}
  if(a==='tocco'){g.save();g.translate(...top.slice(0,2));g.rotate(top[2]-.08);shape(g,'M-44-14V10Q0 26 44 10V-14Z','#2b2350');shape(g,'M0-50L78-24L0 0L-78-24Z','#3d3370');g.strokeStyle='#ffd045';g.lineWidth=6;g.beginPath();g.moveTo(0,-25);g.lineTo(56,-17);g.lineTo(58,10);g.stroke();circ(g,58,16,8,'#ffd045');g.restore();}
  if(a==='pirateHat'){shape(g,'M-124-92Q-98-96-78-122Q-46-162 0-162Q46-162 78-122Q98-96 124-92Q112-56 64-58Q0-70-64-58Q-112-56-124-92Z','#2b2350');g.strokeStyle='#ffc629';g.lineWidth=7;g.beginPath();g.moveTo(-108,-81);g.quadraticCurveTo(-92,-68,-64,-70);g.quadraticCurveTo(0,-82,64,-70);g.quadraticCurveTo(92,-68,108,-81);g.stroke();
    g.save();g.translate(0,-116);g.scale(1.25,1.25);rope(g,'M-30-15L30 17M30-15L-30 17','#fff',6);shape(g,'M-25-3C-25-29 25-29 25-3C25 10 17 11 15 21H-15C-17 11-25 10-25-3Z','#fff',5);ell(g,-9,-2,6.5,8.5);g.fillStyle=INK;g.fill();g.strokeStyle=INK;g.lineWidth=4.5;g.beginPath();g.moveTo(4,0);g.quadraticCurveTo(10,-8,16,0);g.moveTo(-9,12);g.quadraticCurveTo(1,18,10,11);g.stroke();g.restore();}
  if(a==='wizardHat'){shape(g,'M-62-74C-44-108-30-150-8-176C8-194 40-190 56-168C40-172 32-166 34-152C42-124 50-98 62-74Q0-50-62-74Z','#3560d6');star(g,-4,-104,15,'#ffe45e',5);star(g,18,-140,9,'#ffe45e',4);shape(g,'M-118-60C-100-82-80-80-62-80Q0-62 62-80C80-80 100-82 118-60C80-44-80-44-118-60Z','#3560d6');shape(g,'M-62-90Q0-70 62-90L64-76Q0-56-64-76Z','#ffc629',5);}
  if(a==='eyePatch'){g.save();if(kind==='pappagallo'){g.translate(27,0);g.scale(.88,1);}else g.translate(40,0);shape(g,'M-29-18Q0-30 29-18C34 14 18 31 0 31C-18 31-34 14-29-18Z','#4b3f86',7);g.strokeStyle='#8f7bd8';g.lineWidth=6;g.beginPath();g.moveTo(-15,-9);g.quadraticCurveTo(0,-14,15,-9);g.stroke();g.restore();}
  if(a==='occhiali'){g.save();if(kind==='pappagallo'){g.translate(-24,-4);g.scale(1.1,1);}g.strokeStyle=INK;g.lineWidth=16;for(const s of[-1,1]){ell(g,s*41,0,30,29);g.stroke();}g.beginPath();g.moveTo(-12,0);g.lineTo(12,0);g.stroke();g.strokeStyle='#ff4f7a';g.lineWidth=8;for(const s of[-1,1]){ell(g,s*41,0,30,29);g.stroke();g.fillStyle='rgba(120,220,255,.22)';g.fill();}g.beginPath();g.moveTo(-12,0);g.lineTo(12,0);g.stroke();g.restore();}
}
/* macchia di fango, seme per variarne la forma */
function mud(g,x,y,r,a,seed){g.save();g.translate(x,y);g.globalAlpha=a;g.fillStyle='#6b432a';g.beginPath();for(let i=0;i<=40;i++){const q=i/40*TAU,k=r*(1+.17*Math.sin(q*3+seed)+.11*Math.sin(q*5+seed*2));g[i?'lineTo':'moveTo'](Math.cos(q)*k,Math.sin(q)*k);}g.fill();circ(g,-r*.3,-r*.3,r*.22,'#94643f');g.restore();}

/* disegni in un quadrato 100x100 centrato in 0,0 */
const rr=(x,y,w,h,r)=>{const p=new Path2D();p.roundRect(x,y,w,h,r);return p;};
const ART={
 carota(g){shape(g,'M-4-22Q-26-48-14-46Q-4-46 0-28Q4-52 12-48Q18-44 8-24Q26-42 28-32Q26-22 8-18Z','#3fa648',5);shape(g,'M-20-14Q0-30 20-14Q18 20 0 46Q-18 20-20-14Z','#ff8a2b',5);g.strokeStyle='#d9661a';g.lineWidth=4;for(const[a,b,y]of[[-16,-4,0],[4,14,10],[-10,0,22]]){g.beginPath();g.moveTo(a,y);g.lineTo(b,y+1);g.stroke();}},
 mela(g){shape(g,'M0-20C-14-34-42-26-40 6C-38 34-18 44 0 36C18 44 38 34 40 6C42-26 14-34 0-20Z','#e8384f',5);g.fillStyle='#ff8f9c';ell(g,-22,-4,7,13,.3);g.fill();g.strokeStyle=INK;g.lineWidth=6;g.beginPath();g.moveTo(0-1,-20);g.quadraticCurveTo(0,-34,8,-42);g.stroke();shape(g,'M8-32Q20-50 36-38Q24-24 8-32Z','#3fa648',4);},
 pesce(g){shape(g,'M16 0L44-24Q38 0 44 24Z','#2c79ad',5);shape(g,'M-44 2Q-18-34 22-2Q26 0 22 4Q-18 36-44 2Z','#5fb8ea',5);circ(g,-24,-4,5.5,INK);g.strokeStyle='#2c79ad';g.lineWidth=4;for(const x of[-6,6]){g.beginPath();g.arc(x-8,2,11,-.9,.9);g.stroke();}},
 biscotto(g){ell(g,0,0,38,36);g.fillStyle='#d99a55';g.fill();g.strokeStyle=INK;g.lineWidth=5;g.stroke();for(const[x,y]of[[-14,-14],[12,-18],[18,8],[-6,16],[-22,6],[2,-2]])circ(g,x,y,5.5,'#6b3a1f');},
 banana(g){shape(g,'M-38-20Q-26 18 26 16Q40 14 42 4L44 12Q38 36 4 38Q-38 34-46-16Z','#ffd23d',5);shape(g,'M-46-16L-46-30L-36-30L-38-20Z','#8a6a1f',4);},
 fragola(g){shape(g,'M0 44C-34 22-42-6-28-20C-16-30 16-30 28-20C42-6 34 22 0 44Z','#f0344f',5);shape(g,'M0-14Q-20-6-28-20Q-14-34 0-28Q14-34 28-20Q20-6 0-14Z','#3fa648',4);g.fillStyle='#ffe39a';for(const[x,y]of[[-14,2],[12,2],[0,14],[-8,24],[9,24]]){ell(g,x,y,2.6,4);g.fill();}},
 pappa(g){shape(g,'M-30 0Q-26-30-8-20Q0-38 14-22Q30-28 30 0Z','#c9783c',5);shape(g,'M-44 0H44Q40 34 26 34H-26Q-40 34-44 0Z','#e8384f',6);circ(g,0,17,7,'#fff3dc');},
 bagno(g){shape(g,rr(-40,-14,80,46,16),'#ffd045',6);for(const[x,y,r]of[[-22,4,6],[0,14,5],[20,0,7],[-6,-2,4],[22,20,4]])circ(g,x,y,r,'#d99a1f');for(const[x,y,r]of[[-24,-28,12],[4,-34,15],[28,-26,9]]){circ(g,x,y,r+3,INK);circ(g,x,y,r,'#d8f5ff');circ(g,x-r*.3,y-r*.3,r*.25,'#fff');}},
 palla(g){circ(g,0,0,42,INK);circ(g,0,0,37,'#fff');g.save();ell(g,0,0,37,37);g.clip();for(let i=0;i<6;i+=2){g.fillStyle=['#e8384f','','#12b5b0','','#ffc23d'][i];g.beginPath();g.moveTo(-6,-6);g.arc(-6,-6,90,i*TAU/6,(i+1)*TAU/6);g.fill();}circ(g,-6,-6,9,'#fff');g.fillStyle='rgba(35,38,77,.14)';ell(g,22,20,24,34,.7);g.fill();g.restore();},
 /* gioia nelle barre; il cuore è il premio di Top-Pet, perché in Top Pop Ville le stelle indicano l'amicizia */
 sorriso(g){circ(g,0,0,42,INK);circ(g,0,0,36,'#ffc629');for(const s of[-1,1]){ell(g,s*14,-9,5.5,8);g.fillStyle=INK;g.fill();}g.beginPath();g.moveTo(-21,8);g.quadraticCurveTo(0,34,21,8);g.closePath();g.fillStyle=INK;g.fill();},
 zampa(g){shape(g,'M0 38C-22 40-30 26-22 12C-16 2-8-4 0-4C8-4 16 2 22 12C30 26 22 40 0 38Z','#c39bff',5);for(const[x,y]of[[-30,-6],[-12,-24],[12,-24],[30,-6]]){g.beginPath();g.ellipse(x,y,9,12,x/90,0,TAU);g.fillStyle='#c39bff';g.fill();g.lineWidth=5;g.strokeStyle=INK;g.stroke();}},
 palloncino(g){g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.moveTo(0,20);g.quadraticCurveTo(10,32,0,46);g.stroke();shape(g,'M0 20C-40 4-36-44 0-44C36-44 40 4 0 20Z','#ff4f7a',6);shape(g,'M-7 27L0 18L7 27Z','#ff4f7a',4);g.fillStyle='#fff';g.globalAlpha=.6;ell(g,-12,-24,6,10,.4);g.fill();g.globalAlpha=1;},
 nanna(g){shape(g,'M10-42A42 42 0 1 0 42 14A34 34 0 0 1 10-42Z','#ffd45e',6);star(g,30,-22,13,'#fff');},
 vola(g){for(const s of[-1,1]){g.save();g.scale(s,1);shape(g,'M4 18C14-20 34-34 46-32C44-20 46-12 48-2C40-2 36 2 36 12C28 8 20 12 16 24Z','#fff',6);g.restore();}g.save();g.translate(0,8);g.scale(.62,.62);ART.palloncino(g);g.restore();},
 vestiti(g){shape(g,'M-20-34Q0-20 20-34L44-18L34 6L24 0V38H-24V0L-34 6L-44-18Z','#ff6f61',6);star(g,0,10,14,'#ffe08a');},
 foto(g){shape(g,'M-18-22L-12-34H12L18-22Z','#23264d',4);shape(g,rr(-44,-24,88,60,12),'#12b5b0',6);circ(g,0,6,22,INK);circ(g,0,6,17,'#d8f5ff');circ(g,0,6,9,'#2f4f86');circ(g,-5,1,4,'#fff');circ(g,31,-11,5,'#ffd45e');},
 casa(g){shape(g,'M-32-2V36H32V-2Z','#fff3dc',6);shape(g,'M-44 2L0-40L44 2Z','#e8384f',6);shape(g,'M-9 36V12H9V36Z','#12b5b0',5);},
 audio(g){shape(g,'M-36-14H-16L8-34V34L-16 14H-36Z','#fff3dc',6);g.strokeStyle=INK;g.lineWidth=7;for(const r of[16,30]){g.beginPath();g.arc(10,0,r,-.8,.8);g.stroke();}},
 muto(g){shape(g,'M-36-14H-16L8-34V34L-16 14H-36Z','#fff3dc',6);g.strokeStyle='#e8384f';g.lineWidth=9;g.beginPath();g.moveTo(20,-12);g.lineTo(42,12);g.moveTo(42,-12);g.lineTo(20,12);g.stroke();},
 cam(g){shape(g,rr(-42,-26,56,52,12),'#12b5b0',6);shape(g,'M18-8L42-22V22L18 8Z','#12b5b0',6);circ(g,-14,0,11,'#d8f5ff');},
 dado(g){shape(g,rr(-34,-34,68,68,14),'#fff',6);for(const[x,y]of[[-16,-16],[16,-16],[0,0],[-16,16],[16,16]])circ(g,x,y,6.5,'#e8384f');},
 cuore(g){shape(g,'M0 36C-54 0-40-36-18-34C-6-34 0-24 0-18C0-24 6-34 18-34C40-36 54 0 0 36Z','#ff4f7a',6);},
 stella(g){star(g,0,2,42,'#ffd045',6);},
 lucchetto(g){g.strokeStyle=INK;g.lineWidth=9;g.beginPath();g.arc(0,-8,18,Math.PI,0);g.stroke();shape(g,rr(-28,-8,56,42,10),'#ffd045',6);circ(g,0,12,6,INK);},
 niente(g){g.strokeStyle='#e8384f';g.lineWidth=9;ell(g,0,0,30,30);g.stroke();g.beginPath();g.moveTo(-21,-21);g.lineTo(21,21);g.stroke();}
};
function star(g,x,y,r,c,w=4){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.5:r;g[i?'lineTo':'moveTo'](x+Math.cos(a)*k,y+Math.sin(a)*k);}g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=INK;g.lineWidth=w;g.lineJoin='round';g.stroke();}
/* mano che mostra n dita: indice, medio, anulare, mignolo, pollice */
function hand(g,n,c='#ffcf9f'){
  g.save();g.lineCap='round';const F=[[-13,-6,-17,-40],[1,-8,1,-46],[14,-6,18,-39],[25,0,33,-26]],
  L=[...F.map((f,i)=>i<n?f:[f[0],f[1]+2,f[0],f[1]-5]),n>4?[-20,16,-41,-2]:[-18,18,-2,12]];
  const pr=new Path2D();pr.roundRect(-26,-10,58,50,20);
  g.strokeStyle=INK;for(const w of[21,12]){g.lineWidth=w;g.strokeStyle=w>15?INK:c;if(w<15){g.fillStyle=c;g.fill(pr);}else{g.lineWidth=9;g.stroke(pr);g.lineWidth=w;}
    for(const[a,b,x,y]of L){g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();}}
  if(n<5){g.lineWidth=17;g.strokeStyle=INK;g.beginPath();g.moveTo(-16,20);g.lineTo(6,14);g.stroke();g.lineWidth=11;g.strokeStyle=c;g.stroke();}
  g.restore();}
const icons={};
function icon(name){return icons[name]??=(()=>{const c=document.createElement('canvas');c.width=c.height=144;const g=c.getContext('2d');g.translate(72,72);g.scale(1.36,1.36);g.lineCap=g.lineJoin='round';
  if(/^dita\d/.test(name))hand(g,+name[4]);else if(ART[name])ART[name](g);
  else if(HELD[name]){const[x,y,k]={pitchfork:[-6,10,.62],basket:[0,-32,.98],spyglass:[-23,20,.8],woodenSword:[-17,17,.7],wand:[-12,22,.7]}[name];g.translate(x,y);g.scale(k,k);g.rotate(HELD[name][0]);if(name==='wand')wandGlow(g,0);HELD[name][1](g);}
  else if(HOODS[name]){g.translate(0,name==='redHood'?8:12);g.scale(.38,.38);HOODS[name](g);}
  else if(ABITI[name]||OUTER[name]){g.translate(0,name==='abete'?34:44);const k=name==='ali'?.36:name==='dinoSuit'?.42:.52;g.translate(name==='dinoSuit'?-8:0,name==='dinoSuit'?-6:0);g.scale(k,k);if(name==='dinoSuit'){g.save();g.translate(38,-34);dinoTail(g);g.restore();dinoPlates(g);}if(name==='ali'||name==='magApe')ali(g,name,0);if(MANICHE[name])for(const s of[-1,1]){g.save();g.scale(s,1);rope(g,'M54-108Q78-88 82-62',MANICHE[name],24);g.restore();}
    if(name==='pirateShirt')for(const s of[-1,1]){g.save();g.scale(s,1);shirtStripes(g,'M54-108Q78-88 82-62');g.restore();}
    if(OUTER[name]){OUTER[name](g);if(name==='redCape')capeBow(g);}else{g.save();g.clip(P(BODY));ABITI[name](g,0);g.restore();g.strokeStyle=INK;g.lineWidth=8;g.stroke(P(BODY));}}
  else{const o={fiocco:[-62,72,.62],cappellino:[0,120,.62],corona:[0,108,.62],occhiali:[0,0,.62],scuri:[0,0,.52],cuori:[0,0,.52],tocco:[0,106,.62],corna:[0,104,.54],alberelli:[0,112,.5],antApe:[0,98,.58],antFarfalla:[0,104,.58],antAlieno:[0,108,.54],fascia:[0,56,.46],paglia:[0,90,.4],pirateHat:[0,108,.42],wizardHat:[0,118,.42],eyePatch:[-40,-2,.78]}[name]||[0,0,.62];g.scale(o[2],o[2]);
    if(name==='eyePatch'){g.strokeStyle=INK;g.lineWidth=8;g.beginPath();g.moveTo(-60,-32);g.quadraticCurveTo(0,-10,60,-32);g.stroke();}
    if(name==='sciarpa'){shape(g,'M10-10L42-8L50 46L20 50Z','#ffc23d');shape(g,'M-66-34Q0-6 66-34Q72-12 60-4Q0 22-60-4Q-72-12-66-34Z','#e8384f');}else if(name==='mantello')shape(g,'M-30-56C-70 0-66 30-70 56Q-34 40 0 52Q34 40 70 56C66 30 70 0 30-56Z','#d92c4b');
    else{g.translate(o[0],o[1]);if(name==='fascia'){shape(g,'M-96-86Q0-124 96-86L100-34Q0-70-100-34Z','#ff8a2b',9);g.strokeStyle='#fff';g.lineWidth=11;g.beginPath();g.moveTo(-95-0,-60);g.quadraticCurveTo(0,-98,95,-60);g.stroke();}else accessory(g,name,'gatto');}}
  return c.toDataURL();})();}
window.Art={icons,KINDS,pet,mud,ART,icon,star,hand,circ,ell,shape,INK};
})();
