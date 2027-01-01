(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const mapAdmin=location.pathname.replace(/\/$/,'')==='/denah/admin';
  const endpoint='/api/dreams?admin=1'+(mapAdmin?'&denah=1':'');
  if(mapAdmin){
    document.title='Admin Denah 3D · Campex 27';
    $('#login h1').textContent='Admin Denah 3D';
    const link=$('header a[href="/dream"]');
    link.href='/denah';
    link.textContent='Denah 3D';
  }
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
    $('#mapPanel').hidden=$('#dashboard').hidden=$('#logout').hidden=true;
    $('#list').replaceChildren();
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    $('#zoom img').removeAttribute('src');
  }
  async function request(action,data={}) {
    const controller=new AbortController();
    const timer=action ? null : setTimeout(()=>controller.abort(),10000);
    try {
      const res=await fetch(endpoint,action ? {
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})
      }:{cache:'no-store',signal:controller.signal});
      if(res.status===401) {
        lock();
        if(!action)return null;
      }
      const out=await res.json();
      if(!res.ok)throw new Error(out.error);
      if(!action&&mapAdmin&&typeof out.open!=='boolean')throw new Error('Status denah tidak tersedia.');
      if(!action&&!mapAdmin&&!Array.isArray(out.rows))throw new Error('Data kartu belum tersedia.');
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
  function renderMap(open){
    $('#mapStatus').textContent=open?'Denah terbuka':'Denah ditutup';
    $('#mapDetails').textContent=open
      ? 'Pengunjung bisa menjelajahi denah 3D dan memilih stand.'
      : 'Semua tautan menuju denah dan detail stand menampilkan “Coming Soon”.';
    const toggle=$('#mapToggle');
    toggle.disabled=false;
    toggle.textContent=open?'Tutup denah':'Buka denah';
    toggle.className=open?'danger':'primary';
    toggle.onclick=()=>run(toggle,async()=>{
      const seq=++version;
      const result=await request('setDenah',{open:!open});
      if(seq!==version)return;
      if(result.open !== !open)throw new Error('Status denah belum tersimpan.');
      renderMap(result.open);
      notify(result.open?'Denah 3D sudah dibuka.':'Denah 3D sudah ditutup.');
    });
  }
  async function load(){
    const seq=++version;
    const result=await request();
    if(result&&seq===version){
      $('#checking').hidden=true;
      $('#login').hidden=true;
      $('#logout').hidden=false;
      if(mapAdmin){
        $('#mapPanel').hidden=false;
        renderMap(result.open);
        return;
      }
      rows=result.rows;
      $('#dashboard').hidden=false;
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
    if(document.hidden || $('#logout').hidden)return;
    if(mapAdmin && !$('#mapToggle').disabled)load().catch(()=>notify('Gagal memperbarui status denah.'));
    if(!mapAdmin)load().catch(()=>notify('Gagal memperbarui kartu. Tekan Muat ulang.'));
  });
})();
