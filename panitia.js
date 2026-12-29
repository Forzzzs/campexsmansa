(function () {
'use strict';
const page = document.getElementById('panitia');
const grid = document.getElementById('committee');
const modal = document.getElementById('crewDialog');
const sound = page.querySelector('.sound');
const lead = modal.querySelector('.lead');
const row = modal.querySelector('.row');
const stage = modal.querySelector('.stage');
const shade = modal.querySelector('.shade');
const foot = modal.querySelector('.crew-note');
const title = modal.querySelector('h2');
const close = modal.querySelector('.close');
const note = modal.querySelector('#sampleNote');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#'+id+'"/></svg>';
const layers = '<span class="layer"></span>'.repeat(3);
const cover = '<span class="crew-face" aria-hidden="true"></span>';

page.querySelectorAll('.wave').forEach(el=>{
 el.innerHTML=[3,4,7,5,12,9,20,10,8,18,38,25,11,26,58,76,43,20,34,51,24,14,27,16,9,18,11,5,8,4].map((h,i)=>'<rect x="'+(i*6)+'" y="'+(40-h/2)+'" width="3.5" height="'+h+'" rx="1.75" fill="currentColor" opacity="'+(.1+Math.sin(i/30*Math.PI*.75)**3*.67)+'"/>').join('');
});

function theme(el, d) {
  el.dataset.divisi = d.code;
  el.style.setProperty('--art', 'url("'+d.art+'")');
  el.style.setProperty('--color', d.color);
}

window.EXPO.COMMITTEE.divisions.forEach(d => {
  const btn = document.createElement('button');
  btn.className = 'deck';
  btn.setAttribute('aria-haspopup','dialog');
  if (d.desc) btn.setAttribute('aria-description', d.desc);
  btn.setAttribute('aria-label', d.name+', '+d.count+' orang');
  theme(btn, d);
  btn.innerHTML = layers + cover + '<span class="stats">'+icon('users')+d.count+' orang</span>';
  const head = typeof d.head === 'string' ? d.head : d.head?.name;
  if (head) setName(btn.querySelector('.crew-face'), head);
  grid.append(btn);
  btn.onclick = () => openDeck(d, btn);
});

let audio;
const playing = new Set();
function stopSound(){
  playing.forEach(src => src.stop());
  playing.clear();
}
sound.onclick=()=>{
 const on=sound.getAttribute('aria-pressed')==='false';
 if(on){
  try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume()}
  catch{sound.querySelector('span').textContent='Suara tak tersedia';return}
 }
 sound.setAttribute('aria-pressed',on);sound.querySelector('span').textContent=on?'Suara aktif':'Suara mati';
 if(on)flick(0,1); else stopSound();
};
function flick(ms,tone=0){
 if(!audio||sound.getAttribute('aria-pressed')==='false')return;
 const at=audio.currentTime+ms/1000,len=.13,buf=audio.createBuffer(1,Math.floor(audio.sampleRate*len),audio.sampleRate);
 const samples=buf.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 let src=audio.createBufferSource(),band=audio.createBiquadFilter(),g=audio.createGain();
 src.buffer=buf;band.type='bandpass';band.frequency.setValueAtTime(850+tone*230,at);band.frequency.exponentialRampToValueAtTime(5300,at+.08);
 g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.24,at+.018);g.gain.exponentialRampToValueAtTime(.001,at+len);
 src.connect(band).connect(g).connect(audio.destination);src.start(at);playing.add(src);src.onended=()=>playing.delete(src);
}
const ease='cubic-bezier(.22,.72,.2,1)';
let source, phase;
function motion(el,frames,duration,delay=0,reverse=false,easing=ease){
 if(reduce.matches||!el.animate)return Promise.resolve();
 const a=el.animate(frames,{duration,delay,easing,fill:reverse?'both':'backwards',direction:reverse?'reverse':'normal'});
 return a.finished.catch(()=>{});
}
function appear(el,duration,delay,reverse=false){
 return motion(el,[{opacity:0},{opacity:1}],duration,delay,reverse);
}
function fromRect(dest,origin){
 const d=dest.getBoundingClientRect(),o=origin.getBoundingClientRect();
 const x=o.x+o.width/2-d.x-d.width/2,y=o.y+o.height/2-d.y-d.height/2;
 return 'translate('+x+'px,'+y+'px) scale('+(o.width/d.width)+','+(o.height/d.height)+')';
}

function setName(face, name) {
  const text = document.createElement('span');
  text.className = 'printed-name';
  text.textContent = name;
  if (name.length > 28) text.style.fontSize = '3.6cqw';
  face.append(text);
}

// Tanpa data pribadi, gunakan contoh yang tercetak di kartu dari ZIP.
function profile(card, raw, d, index) {
  const coordinator = index === 0;
  const person = typeof raw === 'string' ? { name: raw } : raw || {};
  const name = person.name || 'Contoh '+d.printed;
  const label = coordinator ? 'KO, koordinator '+name+', tutup divisi' : 'Anggota '+index+', '+name;
  card.setAttribute('aria-label', label);
  card.innerHTML = (coordinator ? layers : '') +
    '<span class="flip">'+cover+'<span class="profile" aria-hidden="true">'+
      '<span class="portrait">?</span>'+
      (coordinator ? '<span class="role">'+icon('crown')+'KO</span>' : '')+
    '</span></span>';
  if (person.name) {
    setName(card.querySelector('.profile'), person.name);
    setName(card.querySelector('.crew-face'), person.name);
  } else {
    note.hidden = false;
  }
  if (person.photo) {
    const img = new Image();
    img.alt = '';
    const portrait = card.querySelector('.portrait');
    img.onload = () => portrait.replaceChildren(img);
    img.src = person.photo;
  }
}

function renderMembers(d) {
  const total = d.count-1;
  title.textContent = d.name;
  stage.classList.toggle('many',total>8);
  stage.classList.toggle('four',total===4);
  stage.classList.toggle('medium',total>=6 && total<=8);
  row.replaceChildren();
  note.hidden = true;
  profile(lead, d.head, d, 0);
  for (let i=1; i<=total; i++) {
    const card = document.createElement('div');
    card.className = 'member';
    card.setAttribute('role','listitem');
    profile(card, d.members[i-1], d, i);
    row.append(card);
  }
}

// Jaga jeda tetap pendek meskipun jumlah anggota satu divisi cukup banyak.
function interval(reverse){
 const steps=Math.max(1,row.children.length-1);
 return Math.min(reverse?40:95,(reverse?315:810)/steps);
}
function flip(el,duration,delay,reverse=false){
 return motion(el.querySelector('.flip'),[{transform:'perspective(950px) rotateY(0)'},{transform:'perspective(950px) rotateY(90deg) scale(1.07)',offset:.5},{transform:'perspective(950px) rotateY(180deg)'}],duration,delay,reverse,'cubic-bezier(.4,0,.22,1)');
}
function deal(reverse=false,initial=0){
 let animations=[];
 const cards=Array.from(row.children),step=interval(reverse);
 const center=lead.getBoundingClientRect();
 const positions=cards.map(card=>{
  const rect=card.getBoundingClientRect();
  const offset=(rect.left+rect.width/2-center.left-center.width/2)/(rect.width+10);
  return {card,from:fromRect(card,lead),a:Math.max(-2.5,Math.min(2.5,offset))};
 });
 if(reverse)positions.reverse();
 positions.forEach(({card,from,a},i)=>{
  const t=initial+i*step;
  const travel=[{transform:from+' rotate('+(a*4)+'deg)',opacity:0},{transform:from+' rotate('+(a*4)+'deg)',opacity:1,offset:.045},{transform:'translateY(-5%) rotate('+(a*5)+'deg)',opacity:1,offset:.62},{transform:'none',opacity:1}];
  animations.push(motion(card,travel,reverse?295:515,t,reverse));
  animations.push(flip(card,reverse?210:295,t+(reverse?0:210),reverse));
  if(!reduce.matches&&(!reverse||step>=45||i%2===0))flick(t+40,i%5);
 });
 return Promise.all(animations);
}

async function openDeck(d, btn) {
  if (phase || modal.open) return;
  phase = 'opening';
  source = btn;
  theme(modal, d);
  renderMembers(d);
  modal.showModal();
  modal.scrollTop = 0;
  const start = fromRect(lead, source);
  source.style.opacity = 0;
  const last = 340 + (row.children.length-1)*interval(false) + 510;
  const moves = [
    appear(close,190,200), appear(shade,320,0), appear(title,260,180),
    appear(foot,240,last+100), deal(false,340),
    motion(lead,[{transform:start},{transform:'none'}],385), flip(lead,455,last)
  ];
  lead.querySelectorAll('.layer').forEach((el,i)=>{
    moves.push(motion(el,[{transform:getComputedStyle(el).transform,opacity:1},{transform:'none',opacity:0}],280,340+i*72));
    el.style.opacity=0;
  });
  flick(reduce.matches ? 0 : last+100,3);
  await Promise.all(moves);
  if (phase === 'opening') phase = 'open';
}

async function closeDeck() {
  if (!modal.open || phase === 'closing') return;
  if (phase === 'opening') {
    stopSound();
    modal.getAnimations({subtree:true}).forEach(a=>a.finish());
  }
  phase = 'closing';
  modal.scrollTop = 0;
  const delay = 160 + 295 + (row.children.length-1)*interval(true);
  const moves = [
    appear(close,155,0,true), flip(lead,315,0,true), deal(true,160),
    appear(foot,150,0,true), appear(title,170,delay-80,true), appear(shade,300,delay,true),
    motion(lead,[{transform:fromRect(lead,source)},{transform:'none'}],300,delay,true)
  ];
  lead.querySelectorAll('.layer').forEach((el,i)=>{
    el.style.opacity=1;
    moves.push(motion(el,[{transform:'none',opacity:0},{transform:getComputedStyle(el).transform,opacity:1}],245,delay-210+i*32));
  });
  await Promise.all(moves);
  if (phase === 'closing') modal.close();
}

modal.onclose = () => {
  stopSound();
  modal.getAnimations({subtree:true}).forEach(a=>a.cancel());
  source.style.opacity = '';
  if (!page.hidden) source.focus({preventScroll:true});
  phase = null;
};
lead.onclick = closeDeck;
close.onclick = closeDeck;
modal.oncancel = e => { e.preventDefault(); closeDeck(); };
})();
