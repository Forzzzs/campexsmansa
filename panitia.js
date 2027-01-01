(function () {
'use strict';
const page = document.getElementById('panitia');
const grid = document.getElementById('committee');
const modal = document.getElementById('crewDialog');
const lead = modal.querySelector('.lead');
const row = modal.querySelector('.row');
const stage = modal.querySelector('.stage');
const shade = modal.querySelector('.shade');
const foot = modal.querySelector('.crew-note');
const title = modal.querySelector('h2');
const close = modal.querySelector('.close');
const detail = document.getElementById('crewCard');
const detailImage = detail.querySelector('img');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#'+id+'"/></svg>';
const layers = '<span class="layer"></span>'.repeat(3);
const cover = '<span class="crew-face" aria-hidden="true"></span>';

// Satu lembar gambar untuk setiap tumpukan. Ukurannya mengikuti server/previews.cjs.
const committee = window.EXPO.COMMITTEE;
function preview(el, sheet, index, count) {
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const x = (index % columns) * 100 / Math.max(1, columns-1);
  const y = Math.floor(index / columns) * 100 / Math.max(1, rows-1);
  el.style.setProperty('--art', 'url("'+sheet+'") '+x+'% '+y+'% / '+columns*100+'% '+rows*100+'%');
}
function theme(el, d) {
  el.dataset.divisi = d.code;
  preview(el, committee.covers, committee.divisions.indexOf(d), committee.divisions.length);
}

committee.divisions.forEach(d => {
  const btn = document.createElement('button');
  btn.className = 'deck';
  btn.setAttribute('aria-haspopup','dialog');
  if (d.desc) btn.setAttribute('aria-description', d.desc);
  const count = 1 + d.members.length;
  btn.setAttribute('aria-label', d.name+', '+count+' orang');
  theme(btn, d);
  btn.innerHTML = layers + cover + '<span class="stats">'+icon('users')+count+' orang</span>';
  grid.append(btn);
  btn.onclick = () => openDeck(d, btn);
});

let audio;
const playing = new Set();
function stopSound(){
  playing.forEach(src => src.stop());
  playing.clear();
}
function enableSound() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    if (!audio || audio.state === 'closed') audio = new Context();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { audio = null; }
}
function flick(ms,tone=0){
 if(!audio || audio.state === 'closed')return;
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

function profile(card, person, role = person.role) {
  const leader = card === lead;
  const label = role ? role+', '+person.name : person.name;
  const badge = role === 'Project Officer' ? icon('crown')+'PO' : role === 'Koordinator' ? 'KO' : role;
  card.setAttribute('aria-label', leader ? label+', tutup divisi' : 'Perbesar kartu '+label);
  card.innerHTML = (leader ? layers : '') +
    '<span class="flip">'+cover+'<span class="profile" aria-hidden="true">'+
      (badge ? '<span class="role">'+badge+'</span>' : '')+
    '</span></span>';
  if (leader) {
    card.querySelector('.profile').style.setProperty('--art', 'url("'+person.art+'") center / cover');
  } else {
    card.setAttribute('aria-haspopup','dialog');
    card.onclick = () => {
      detail.querySelector('button').style.setProperty('--art', card.querySelector('.profile').style.getPropertyValue('--art'));
      if (badge) detailImage.after(card.querySelector('.role').cloneNode(true));
      detailImage.alt = label;
      detailImage.src = person.art;
      detail.showModal();
    };
  }
}
detail.onclick = () => detail.close();
detail.onclose = () => {
  detailImage.removeAttribute('src');
  detail.querySelector('.role')?.remove();
};

function renderMembers(d) {
  const total = d.members.length;
  title.textContent = d.name;
  stage.classList.toggle('many', total > 8);
  stage.classList.toggle('large', total > 16);
  stage.classList.toggle('medium', total >= 5 && total <= 8);
  row.replaceChildren();
  profile(lead, d.head, d.role);
  d.members.forEach((person, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'member';
    profile(card, person);
    preview(card.querySelector('.profile'), d.preview, i, total);
    row.append(card);
  });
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
  enableSound();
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
    appear(close,190,200), appear(shade,320,0), appear(title.parentElement,260,180),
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
    appear(foot,150,0,true), appear(title.parentElement,170,delay-80,true), appear(shade,300,delay,true),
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
  if (detail.open) detail.close();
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
