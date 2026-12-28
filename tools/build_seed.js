// Builds seed.json from Haidar's existing Saida restaurant projects.
const vm=require('vm'),fs=require('fs'),path=require('path');
const R='/home/claude', OUT='/home/claude/saida-delivery';
const LBP=89500;
function load(f){const ctx={window:{},console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(f,'utf8').replace(/^const (\w+) =/mg,'var $1 ='),ctx);return Object.assign({},ctx,ctx.window);}
const r2=x=>x==null?null:Math.round(x*100)/100;
const restaurants=[];
function copyImg(src,slug,id){ if(!src||!fs.existsSync(src)) return null; fs.mkdirSync(`${OUT}/img/${slug}`,{recursive:true}); const name=String(id).replace(/[^a-z0-9_-]/gi,'-')+'.webp'; fs.copyFileSync(src,`${OUT}/img/${slug}/${name}`); return `img/${slug}/${name}`; }
const SKIP=/whisky|vodka|gin|wine|shots|shisha|cigar|hookah|argileh/i;

// Burgero (USD)
{const m=load(R+'/burgero/menu-data.js').MENU, slug='burgero'; const secs=[];
 for(const s of m){ if(SKIP.test(s.title)) continue; for(const g of s.groups){ secs.push({name:s.title+(g.title?' · '+g.title:''),items:g.items.map(i=>({name:i.n,desc:i.d||'',price:r2(i.p),variants:(i.v||[]).map(v=>[v[0],r2(v[1])]),img:i.img?copyImg(`${R}/burgero/assets/menu/${i.id}.webp`,slug,i.id):null}))}); } }
 restaurants.push({slug,name:'Burgero',cuisine:'Burgers',tags:['lunch','dinner','desserts'],lat:33.5675778,lng:35.382146,area:'Saida',phone:'',emoji:'🍔',color:'#C8102E',sections:secs});}

// Boneless House (thousands LBP)
{const m=load(R+'/boneless-house/menu-data.js').MENU, slug='boneless-house'; const secs=[];
 for(const s of m) for(const g of s.groups) secs.push({name:s.title+(g.title?' · '+g.title:''),note:s.inc||'',items:g.items.map(i=>({name:i.n,desc:i.d||'',price:r2(i.p*1000/LBP),lbp:i.p*1000,variants:(i.v||[]).map(v=>[v[0],r2(v[1]*1000/LBP)]),img:i.img?copyImg(`${R}/boneless-house/assets/menu/${i.id}.webp`,slug,i.id):null}))});
 restaurants.push({slug,name:'Boneless House',cuisine:'Chicken · Wraps',tags:['lunch','dinner'],lat:33.5589,lng:35.3779,area:'Saida',phone:'',emoji:'🍗',color:'#E85D04',sections:secs,currency_note:'Prices set in L.L. by the restaurant, shown in $ at 89,500'});}

// Cup & Crust (USD)
{const c=load(R+'/mostafasaadcell-93/cup-crust/menu-data.js').CC, slug='cup-crust'; const secs=[];
 for(const cat of c.cats){ if(SKIP.test(cat.id+cat.name)) continue; const its=c.items.filter(i=>i.cat===cat.id); if(!its.length) continue;
  secs.push({name:cat.name,items:its.map(i=>({name:i.name,desc:i.desc||'',price:r2(i.price),variants:[],img:i.img?copyImg(`${R}/mostafasaadcell-93/cup-crust/${i.img}`,slug,i.id):null}))}); }
 restaurants.push({slug,name:'Cup & Crust',cuisine:'Café · Pizza · Breakfast',tags:['breakfast','lunch','dinner','desserts','coffee'],lat:33.5634,lng:35.3722,area:'Saida',phone:'70 333 380',emoji:'☕',color:'#7A4A2A',sections:secs});}

// Al Dar (USD, AR+EN)
{const a=load(R+'/mostafasaadcell-93/el-dar/menu-data.js').ALDAR, slug='al-dar'; const secs=[];
 const mk=x=>({name:x[1],name_ar:x[0],desc:'',price:r2(x[2]),variants:[],img:null});
 secs.push({name:'Offer for two',items:[{name:a.offer.en,name_ar:a.offer.ar,desc:a.offer.items.map(x=>x[1]).join(', '),price:a.offer.price,variants:[],img:null}]});
 for(const s of a.menu){ if(SKIP.test(s.en)) continue; if(s.items) secs.push({name:s.en,items:s.items.map(mk)}); if(s.groups) for(const g of s.groups) secs.push({name:s.en+' · '+g[1],items:g[2].map(mk)}); }
 restaurants.push({slug,name:'Al Dar Resto Café',cuisine:'Lebanese · Grills · Café',tags:['breakfast','lunch','dinner','coffee'],lat:33.5528,lng:35.3818,area:'Al Shamaa Highway, Saida',phone:'70 006 464',emoji:'🥙',color:'#2E5E4E',sections:secs});}

// Fayez Burger (LBP)
{const f=load(R+'/mostafasaadcell-93/fayez-burger/menu-data.js').FAYEZ, slug='fayez-burger'; const secs=[];
 for(const cat of f.cats){ const its=f.items.filter(i=>i.cat===cat.id&&!i.off); if(!its.length) continue;
  secs.push({name:cat.name,items:its.map(i=>({name:i.n,desc:(i.d||'')+(i.unit?` (${i.unit})`:''),price:r2(i.p/LBP),lbp:i.p,variants:(i.sizes||[]).map(v=>[v[0],r2(v[1]/LBP)]),img:i.img?copyImg(`${R}/mostafasaadcell-93/fayez-burger/assets/menu/${i.img}.webp`,slug,i.img):null}))}); }
 restaurants.push({slug,name:'Fayez Burger',cuisine:'Burgers · Subs',tags:['lunch','dinner'],lat:null,lng:null,area:'',phone:'70 868 605',emoji:'🍟',color:'#F2A900',sections:secs,currency_note:'Prices set in L.L. by the restaurant, shown in $ at 89,500',hours:'12 PM – 12 AM, closed Wednesday'});}

// Lavender Lounge (USD) - drinks, cocktails, desserts
{const l=load(R+'/mostafasaadcell-93/lavender/menu-data.js'), slug='lavender-lounge'; const secs=[];
 for(const s of l.LL_MENU){ if(SKIP.test(s.title)) continue; for(const g of s.groups) secs.push({name:s.title+(g.title?' · '+g.title:''),items:g.items.map(i=>({name:i.n,desc:i.note||'',price:r2(i.p),variants:(i.v||[]).map(v=>[v[0],r2(v[1])]),img:null}))}); }
 restaurants.push({slug,name:'Lavender Lounge',cuisine:'Lounge · Cocktails · Desserts',tags:['desserts','coffee','cocktails'],lat:l.LL_INFO.lat,lng:l.LL_INFO.lng,area:'Ain El Delb, Saida',phone:'81 097 858',emoji:'🍸',color:'#7B5EA7',sections:secs});}

// Soubra's (USD)
{const s=load(R+'/mostafasaadcell-93/soubra-s/js/menu-data.js'), slug='soubras'; const secs=[];
 for(const c of s.MENU) secs.push({name:c.n,items:c.items.map(i=>({name:i.n,desc:(i.d||'')+(i.from?' (starting price)':''),price:r2(i.p),variants:[],img:i.img?copyImg(`${R}/mostafasaadcell-93/soubra-s/assets/menu/${i.id}.webp`,slug,i.id):null}))});
 restaurants.push({slug,name:"Soubra's",cuisine:'Burgers · Shawarma · Chicken',tags:['lunch','dinner'],lat:33.5617022,lng:35.3828883,area:'Rafic Hariri St., Saida',phone:'78 700 690',emoji:'🌯',color:'#B5121B',sections:secs});}

// Places without a menu yet: "order anything" (driver buys it), owner adds the menu later
const noMenu=[
 ['Kanaan Sweets','Oriental sweets',['desserts'],'🍯'],['Al Baba Sweets','Oriental sweets',['desserts','breakfast'],'🧁'],
 ['Al Gondoline Sweets','Oriental sweets',['desserts'],'🍰'],['Groupy Reda Ramlawi Sweets','Sweets',['desserts'],'🍬'],
 ['Helwayat El Samra El Momtaza','Sweets',['desserts'],'🍮'],['Chahine Seafood','Seafood',['lunch','dinner'],'🐟'],
 ['Farid Shawarma','Shawarma',['lunch','dinner'],'🌯'],['Farid Sandwich','Sandwiches',['breakfast','lunch'],'🥪'],
 ['Hera The Goddess','Resto bar',['dinner','cocktails'],'🍹'],['Milk Concept Store','Coffee',['breakfast','coffee','desserts'],'🥛'],
 ['Classic Pizza Joint','Pizza',['lunch','dinner'],'🍕'],
];
for(const [name,cuisine,tags,emoji] of noMenu) restaurants.push({slug:name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),name,cuisine,tags,lat:null,lng:null,area:'Saida',phone:'',emoji,color:'#334155',sections:[],no_menu:true});

fs.writeFileSync(OUT+'/tools/seed.json',JSON.stringify(restaurants,null,1));
let n=0,ni=0,np=0; for(const r of restaurants) for(const s of r.sections) for(const i of s.items){n++; if(i.img) ni++; if(i.price==null) np++;}
console.log(restaurants.length,'restaurants',n,'items',ni,'photos',np,'no price');
for(const r of restaurants) console.log(r.name, r.sections.reduce((a,s)=>a+s.items.length,0));
