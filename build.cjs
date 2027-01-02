// Generate the HTML seen on direct visits and by link preview crawlers.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {runInNewContext} = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const source = read('index.html');
const win = {};
runInNewContext(read('data.js'), {window: win});
const {STANDS, COMMITTEE, CONFIG} = win.EXPO;
const stories = JSON.parse(read('stories.json'));
const origin = 'https://www.campexsmansa.id';
const image = origin + '/assets/campex-27.jpg';
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json = value => JSON.stringify(value).replaceAll('<','\\u003c');
const list = items => '<ul>' + items.map(item => '<li>'+esc(item)+'</li>').join('') + '</ul>';
const pages = {};
function add(url,title,description,section='hero',extra='') {
  pages[url] = {title,description,section,extra};
}
add('/',CONFIG.shareTitle, source.match(/<meta name="description" content="([^"]+)"/)[1]);
add('/stand','Stand Lineup – Jurusan Kuliah | Campex 27','Cari jurusan di 12 stand Campex Gresik, dari kedokteran dan soshum hingga teknik. Pilih stand untuk melihat program studi dan lokasinya di denah 3D.','stands');
add('/denah','Denah 3D Stand Campus Expo | Campex 27','Jelajahi denah 3D lapangan SMA Negeri 1 Gresik. Pilih nomor stand di Campex 27 untuk melihat jurusan yang tersedia.','stands');
add('/panitia','Crew – Panitia Campus Expo SMA Negeri 1 Gresik | Campex 27','Kenali tim Campex 27 dan anggota tiap divisi panitia Campus Expo SMAN 1 Gresik. Buka tumpukan kartu untuk melihat timnya.','panitia',list(COMMITTEE.divisions.map(d=>d.name)));
add('/stories','Alumni Stories – Cerita Alumni SMAN 1 Gresik | Campex 27','Baca pengalaman alumni SMA Negeri 1 Gresik memilih jurusan dan masuk perguruan tinggi melalui SNBP, SNBT, SIMAMA dan Golden Ticket.','stories');
add('/dream','Wall of Dream – Kampus Impian | Campex 27','Torehkan harapanmu di Wall of Dream Campus Expo SMA Negeri 1 Gresik. Buat kartu kampus impian dan dukung mimpi temanmu.','dream');
add('/kuis','Quiz – Jurusan Apa yang Cocok Buatmu? | Campex 27','Jawab lima pertanyaan tentang minatmu untuk menemukan tiga bidang kuliah yang bisa kamu jelajahi di stand Campex 27.');
add('/kampus','Campus Showcase – Daftar Kampus | Campex 27','Cari kampus di Campus Showcase Campex 27, lihat logo perguruan tinggi dan putar model 3D jas almamaternya.');
add('/campus-hunt','Campus Hunt – Campus Expo SMA Negeri 1 Gresik | Campex 27','Temukan tautan resmi Campus Hunt untuk peserta Campus Expo SMA Negeri 1 Gresik pada 11 Januari 2027.');
for(const stand of STANDS){
  const n=stand.id.slice(1);
  const names=[...new Set(stand.majors.map(m=>m.replace(/^[SD]\d /,'')))];
  const label='Stand '+n+' – '+stand.name;
  add('/stand-'+n,label+' | Campex 27', 'Lihat lokasi Stand '+n+' di denah 3D Campex 27 dan daftar jurusannya, termasuk '+names.slice(0,3).join(', ')+'.','stands',list(stand.majors));
}
const links = urls => '<ul>'+urls.map(url=>'<li><a href="'+url+'">'+esc(pages[url].title.split(' | ')[0])+'</a></li>').join('')+'</ul>';
const standLinks=links(STANDS.map(b=>'/stand-'+b.id.slice(1)));
pages['/stand'].extra=pages['/denah'].extra=standLinks;

const graph = {'@context':'https://schema.org','@graph':[
  {'@type':'WebSite',name:'Campex 27',alternateName:['Campexsmansa','Campexsmansa 2027','Campex Gresik'],url:origin+'/'},
  {'@type':'EducationEvent',name:CONFIG.shareTitle,
    alternateName:['Campus Expo SMAN 1 Gresik','Campex SMAN 1 Gresik','Campus Expo 2027'],
    description:pages['/'].description, url:origin+'/',image:[image],
    startDate:source.match(/id="eventDate"[^>]*><time datetime="([^"]+)"/)[1],
    endDate:source.match(/<time id="eventEnd" datetime="([^"]+)"/)[1],
    performer:{'@type':'Organization',name:'Alumni SMA Negeri 1 Gresik Angkatan 2026'},
    offers:{
      '@type':'Offer',name:'Masuk gratis untuk siswa SMA Negeri 1 Gresik',
      description:'Siswa SMA Negeri 1 Gresik bisa masuk gratis tanpa tiket.',
      audience:{'@type':'EducationalAudience',educationalRole:'student',name:'Siswa SMA Negeri 1 Gresik'},
      price:0,priceCurrency:'IDR',url:origin+'/'
    },
    eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',
    eventStatus:'https://schema.org/EventScheduled',
    location:{'@type':'Place',name:'SMA Negeri 1 Gresik',address:{'@type':'PostalAddress',
      streetAddress:'Jl. Arif Rahman Hakim No. 1',addressLocality:'Gresik',addressRegion:'Jawa Timur',addressCountry:'ID'}},
    organizer:{'@type':'Organization',name:'Panitia Campex 27',url:origin+'/panitia',logo:origin+'/assets/favicon.png'}
  }
]};
const metadata=Object.fromEntries(Object.entries(pages).map(([url,{title,description}])=>[url,{title,description}]));
function head(url){
  const {title,description}=pages[url];
  const tags = {
    'og:type':'website','og:locale':'id_ID','og:site_name':'Campex 27','og:url':origin+url,
    'og:title':title,'og:description':description,'og:image':image,'og:image:type':'image/jpeg',
    'og:image:width':1200,'og:image:height':630,'og:image:alt':CONFIG.shareTitle,
    'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,
    'twitter:image':image,'twitter:image:alt':CONFIG.shareTitle
  };
  return [
    '<title>'+esc(title)+'</title>',
    '<meta name="description" content="'+esc(description)+'">',
    '<link rel="canonical" href="'+origin+url+'">',
    ...Object.entries(tags).map(([key,value])=>'<meta '+(key.startsWith('og:')?'property':'name')+'="'+key+'" content="'+esc(value)+'">'),
    '<script id="pageMetadata" type="application/json">'+json({origin,pages:metadata,graph})+'</script>',
    url==='/'?'<script id="eventSchema" type="application/ld+json">'+json(graph)+'</script>':''
  ].join('\n');
}
function render(url){
  const {title,description,section,extra}=pages[url];
  const fallback='<noscript><style>.rv{opacity:1!important;transform:none!important}#hero .intro-actions,#storyStatus,.dream-loading,.curtain{display:none!important}</style>'+
    '<section class="wrap"><h2>'+esc(title)+'</h2><p>'+esc(description)+'</p>'+extra+
    '<p>Aktifkan JavaScript untuk menggunakan fitur interaktif.</p>'+links(Object.keys(pages).filter(key=>key!==url&&!key.startsWith('/stand-')))+'</section></noscript>';
  let html=source.replace(/<title>.*?<\/title>\s*<meta name="description"[^>]*>/,()=>head(url))
    .replace(/data-page="([^"]+)"([^>]*)/g,(_,id,attrs)=>'data-page="'+id+'"'+attrs.replace(/ hidden\b/g,'')+(id===section?'':' hidden'))
    .replace(/<noscript>.*?<\/noscript>/,()=>fallback);
  if(url==='/stories'){
    const feed=stories.map((s,i)=>{
      const style='--focus-y:'+Number(s.focusY ?? 23)+'%;--zoom:'+Number(s.zoom ?? 1);
      const photo=s.photo ? '<figure><div class="story-photo"><img decoding="async" '+(i?'loading="lazy"':'loading="eager" fetchpriority="high"')+
        ' alt="Foto '+esc(s.name)+'" src="'+esc(s.photo)+'" style="'+style+'"></div></figure>' : '';
      const pathway=[s.pathway,s.year && 'Angkatan '+s.year].filter(Boolean).join(' · ');
      return '<article class="alumni-story'+(photo?'':' text-only')+'">'+photo+'<div class="story-text"><p class="story-route">'+esc(pathway)+
        '</p><h2 class="story-name">'+esc(s.name)+'</h2><div class="story-school"><div><strong>'+esc(s.university)+'</strong><br>'+esc(s.major)+'</div></div>'+
        s.paragraphs.map(p=>'<p class="story-body">'+esc(p)+'</p>').join('')+'</div></article>';
    }).join('');
    html=html.replace('<div id="storyFeed"></div>',()=>'<div id="storyFeed" data-initial>'+feed+'</div>')
      .replace('Memuat cerita…','');
  }
  return html;
}
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  Object.keys(pages).map(url=>'  <url><loc>'+origin+url+'</loc></url>').join('\n')+'\n</urlset>\n';
const robots='User-agent: *\nAllow: /\n\nSitemap: '+origin+'/sitemap.xml\n';
module.exports={pages,render,robots,sitemap};
if(require.main===module){
  const out=path.join(__dirname,'dist');
  fs.mkdirSync(out,{recursive:true});
  fs.copyFileSync(path.join(__dirname,'favicon.ico'),path.join(out,'favicon.ico'));
  // Denah hanya dikirim oleh API saat akses publik dibuka.
  fs.rmSync(path.join(out,'stand3d.js'),{force:true});
  for(const file of fs.readdirSync(__dirname)){
    if(file==='stand3d.js')continue;
    if(file==='assets'||/\.(css|js)$/.test(file)||/^(dream-admin\.html|stories\.json|google[a-f0-9]+\.html)$/.test(file)){
      fs.cpSync(path.join(__dirname,file),path.join(out,file),{recursive:true});
    }
  }
  const files={'sitemap.xml':sitemap,'robots.txt':robots};
  const urls = Object.keys(pages);
  for (const field of ['title','description']) {
    assert.equal(new Set(urls.map(url=>pages[url][field])).size, urls.length, 'Duplicate '+field);
  }
  assert(!urls.includes('/dream/admin'));
  assert(fs.existsSync(path.join(out,'assets/campex-27.jpg')));
  for(const url of Object.keys(pages)){
    const html=render(url);
    assert(html.includes('rel="canonical" href="'+origin+url+'"'));
    files[(url.slice(1)||'index')+'.html']=html;
  }
  for(const [name,contents] of Object.entries(files))fs.writeFileSync(path.join(out,name),contents);
  console.log(Object.keys(pages).length+' halaman publik Campex 27');
}
