(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  let rows = [], selected = null, limit = 20, toast, version = 0;
  function notify(text) {
    $('#notice').textContent=text;
    clearTimeout(toast);
    toast=setTimeout(()=>$('#notice').textContent='',4200);
  }
  function lock() {
    version++;
    rows=[];
    selected=null;
    $('#checking').hidden=true;
    $('#login').reset();
    $('#login').hidden=false;
    $('#dashboard').hidden=$('#logout').hidden=true;
    $('#list').replaceChildren();
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    $('#zoom img').removeAttribute('src');
  }
  async function request(action,data={}) {
    const controller=new AbortController();
    const timer=action ? null : setTimeout(()=>controller.abort(),10000);
    try {
      const res=await fetch('/api/dreams?admin=1',action ? {
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})
      }:{cache:'no-store',signal:controller.signal});
      if(res.status===401) {
        lock();
        if(!action)return null;
      }
      const out=await res.json();
      if(!res.ok)throw new Error(out.error);
      if(!action&&!Array.isArray(out.rows))throw new Error('Data kartu belum tersedia.');
      return out;
    }catch(e){
      if(controller.signal.aborted)throw new Error('Pemuatan terlalu lama. Coba lagi.');
      throw e;
    }finally{clearTimeout(timer)}
  }
  async function run(btn,task) {
    btn.disabled=true;
    try{await task()}catch(e){notify(e.message || 'Gagal terhubung ke server.')}
    finally{btn.disabled=false}
  }
  const text=(tag,str,cls='')=>{
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=str;
    return node;
  };
  function card(r) {
    const article=text('article','',r.hidden?'muted':'');
    const top=text('div','','row');
    top.append(text('b',r.author),text('span',r.hidden?'Disembunyikan':'Tampil'));
    article.append(top,text('small',[r.id.startsWith('example-')?'Contoh':'',r.school,new Date(r.created_at).toLocaleString('id-ID'),r.likes+' dukungan'].filter(Boolean).join(' · ')),text('p',r.message));
    if(r.photo){
      const photo=text('button','','photo'), image=new Image();
      image.alt='Lihat foto '+r.author;
      image.loading='lazy';
      image.src=r.photo;
      photo.append(image);
      photo.onclick=()=>{$('#zoom img').src=r.full;$('#zoom').showModal()};
      article.append(photo);
    }
    const actions=text('div','','actions');
    const toggle=text('button',r.hidden?'Tampilkan kembali':'Sembunyikan');
    toggle.onclick=()=>run(toggle,async()=>{
      await request(r.hidden?'show':'hide',{id:r.id});
      await load();
      notify(r.hidden?'Kartu ditampilkan kembali.':'Kartu disembunyikan.');
    });
    const del=text('button','Hapus','danger');
    del.onclick=()=>{
      selected=r.id;
      $('#question').textContent='Kartu '+r.author+', foto, dan semua dukungannya akan dihapus. Tindakan ini tidak bisa dibatalkan.';
      $('#confirm').showModal();
    };
    actions.append(toggle,del);
    article.append(actions);
    return article;
  }
  function render(){
    const term=$('#search').value.toLowerCase().trim(), filter=$('#filter').value;
    const view=rows.filter(r=>(filter==='all'||r.hidden===(filter==='hidden')) &&
      [r.author,r.school,r.message].some(v=>v.toLowerCase().includes(term)));
    $('#total').textContent=rows.length?view.length+' dari '+rows.length+' kartu':'Belum ada kartu yang dikirim.';
    $('#list').replaceChildren(...view.slice(0,limit).map(card));
    $('#more').hidden=limit>=view.length;
  }
  async function load(){
    const seq=++version;
    const result=await request();
    if(result&&seq===version){
      $('#checking').hidden=true;
      rows=result.rows;
      $('#login').hidden=true;
      $('#dashboard').hidden=$('#logout').hidden=false;
      render();
    }
  }
  $('#login').onsubmit=e=>{
    e.preventDefault();
    run($('#login button'),async()=>{
      await request('login',{password:$('#password').value});
      $('#login').reset();
      await load();
    });
  };
  $('#logout').onclick=()=>run($('#logout'),async()=>{await request('logout');lock()});
  $('#remove').onclick=()=>run($('#remove'),async()=>{
    $('#confirm').close();
    await request('delete',{id:selected});
    await load();
    notify('Kartu dihapus.');
  });
  $('#cancel').onclick=()=>$('#confirm').close();
  $('#zoom button').onclick=()=>$('#zoom').close();
  $('#zoom').onclose=()=>$('#zoom img').removeAttribute('src');
  $('#search').oninput=$('#filter').onchange=()=>{limit=20;render()};
  $('#more').onclick=()=>{limit+=20;render()};
  $('#refresh').onclick=()=>run($('#refresh'),load);
  window.addEventListener('pagehide',lock);
  async function start(){
    $('#login').hidden=true;
    $('#checking').hidden=false;
    $('#checking span').textContent='Memuat panel admin…';
    $('#retry').hidden=true;
    const seq=version+1;
    try{await load()}catch{
      if(version!==seq)return;
      $('#checking span').textContent='Panel admin belum bisa dimuat.';
      $('#retry').hidden=false;
    }
  }
  $('#retry').onclick=start;
  start();
  window.addEventListener('pageshow',e=>{if(e.persisted)start()});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&!$('#dashboard').hidden)load().catch(()=>notify('Gagal memperbarui kartu. Tekan Muat ulang.'));
  });
})();
