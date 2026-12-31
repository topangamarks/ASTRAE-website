const button=document.getElementById('menuButton');const nav=document.getElementById('nav');button.addEventListener('click',()=>{const open=nav.classList.toggle('open');button.setAttribute('aria-expanded',String(open));});document.getElementById('year').textContent=new Date().getFullYear();
// ---- ASTRAE birth chart calculator ----
(function(){
const SIGNS=[["Aries","Fire","bold, direct, and full of spark"],["Taurus","Earth","steady, sensual, and devoted"],["Gemini","Air","curious, quick, and playful"],["Cancer","Water","tender, protective, and intuitive"],["Leo","Fire","warm, expressive, and radiant"],["Virgo","Earth","thoughtful, precise, and caring"],["Libra","Air","graceful, fair, and harmony-seeking"],["Scorpio","Water","deep, magnetic, and transformative"],["Sagittarius","Fire","adventurous, honest, and expansive"],["Capricorn","Earth","ambitious, patient, and wise"],["Aquarius","Air","original, humane, and visionary"],["Pisces","Water","dreamy, compassionate, and artistic"]];
const GLYPH=["♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓"];
const PLANETS=[["Sun","☉","your core identity and vitality"],["Moon","☽","your feelings and inner needs"],["Mercury","☿","how you think and communicate"],["Venus","♀","how you love and what you value"],["Mars","♂","your drive, desire, and courage"],["Jupiter","♃","where you grow and find luck"],["Saturn","♄","your lessons, discipline, and mastery"],["Uranus","♅","where you crave freedom and change"],["Neptune","♆","your dreams, spirituality, and imagination"],["Pluto","♇","your power and deepest transformation"]];
const norm=d=>((d%360)+360)%360;
const signOf=lon=>Math.floor(norm(lon)/30);
const degOf=lon=>(norm(lon)%30).toFixed(1);
function tzOffsetMinutes(tz,date){
  const dtf=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
  const p={};dtf.formatToParts(date).forEach(x=>p[x.type]=x.value);
  const asUTC=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second);
  return (asUTC-date.getTime())/60000;
}
async function geocode(place){
  const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name='+encodeURIComponent(place));
  const j=await r.json();
  if(!j.results||!j.results.length) throw new Error('place');
  const g=j.results[0];
  return {lat:g.latitude,lon:g.longitude,tz:g.timezone,label:[g.name,g.admin1,g.country].filter(Boolean).join(', ')};
}
function ascendant(date,lat,lon){
  const gst=Astronomy.SiderealTime(date); // hours
  const lst=norm((gst+lon/15)*15)*Math.PI/180;
  const eps=23.4393*Math.PI/180, phi=lat*Math.PI/180;
  let asc=Math.atan2(Math.cos(lst),-(Math.sin(lst)*Math.cos(eps)+Math.tan(phi)*Math.sin(eps)));
  return norm(asc*180/Math.PI);
}
function aspects(pts){
  const defs=[[0,'Conjunction','☌',8],[60,'Sextile','⚹',4],[90,'Square','□',6],[120,'Trine','△',6],[180,'Opposition','☍',8]];
  const out=[];
  for(let i=0;i<pts.length;i++)for(let k=i+1;k<pts.length;k++){
    let d=Math.abs(norm(pts[i].lon-pts[k].lon)); if(d>180)d=360-d;
    for(const[a,name,g,orb]of defs){ if(Math.abs(d-a)<=orb){ out.push(`${pts[i].name} ${g} ${name} ${pts[k].name}`); break; } }
  }
  return out;
}
const form=document.getElementById('chartForm');
if(!form) return;
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const out=document.getElementById('chartResults');
  const name=document.getElementById('chartName').value.trim();
  const bd=document.getElementById('chartDate').value;
  const bt=document.getElementById('chartTime').value||'12:00';
  const place=document.getElementById('chartPlace').value.trim();
  out.innerHTML='<p class="chart-note">Reading the sky for you…</p>';
  try{
    const g=await geocode(place);
    const[y,mo,da]=bd.split('-').map(Number); const[hh,mm]=bt.split(':').map(Number);
    let utc=new Date(Date.UTC(y,mo-1,da,hh,mm));
    const off=tzOffsetMinutes(g.tz,utc);
    utc=new Date(utc.getTime()-off*60000);
    const pts=PLANETS.map(([n,glyph,meaning])=>{
      const vec=Astronomy.GeoVector(n,utc,false);
      const lon=norm(Astronomy.Ecliptic(vec).elon);
      return {name:n,glyph,meaning,lon};
    });
    const asc=ascendant(utc,g.lat,g.lon);
    const ascSign=signOf(asc);
    pts.forEach(p=>{p.sign=signOf(p.lon);p.house=((p.sign-ascSign+12)%12)+1;});
    const sun=pts[0],moon=pts[1];
    const counts={Fire:0,Earth:0,Air:0,Water:0};
    pts.forEach(p=>counts[SIGNS[p.sign][1]]++);
    const card=(title,glyph,lon,meaning)=>`<article class="chart-card"><p class="chart-glyph">${glyph}</p><h3>${title} in ${SIGNS[signOf(lon)][0]} ${GLYPH[signOf(lon)]}</h3><p class="chart-deg">${degOf(lon)}° ${SIGNS[signOf(lon)][0]}</p><p>${meaning} — expressed in a ${SIGNS[signOf(lon)][2]} way.</p></article>`;
    let html=`<h3 class="chart-title">${name?name+"'s":"Your"} birth chart</h3><p class="chart-note">Born ${bd} at ${bt} in ${g.label}. Whole-sign houses.</p>`;
    html+='<div class="chart-grid">';
    html+=card('Rising sign (Ascendant)','↑',asc,'How the world first meets you');
    pts.forEach(p=>{html+=`<article class="chart-card"><p class="chart-glyph">${p.glyph}</p><h3>${p.name} in ${SIGNS[p.sign][0]} ${GLYPH[p.sign]}</h3><p class="chart-deg">${degOf(p.lon)}° ${SIGNS[p.sign][0]} · House ${p.house}</p><p>${p.name} is ${p.meaning} — here it moves in a ${SIGNS[p.sign][2]} way.</p></article>`;});
    html+='</div>';
    html+=`<div class="chart-summary"><h3>Your elemental balance</h3><p>🔥 Fire ${counts.Fire} · 🌍 Earth ${counts.Earth} · 💨 Air ${counts.Air} · 💧 Water ${counts.Water}</p>`;
    const asp=aspects(pts);
    if(asp.length) html+=`<h3>Major aspects</h3><p>${asp.join(' · ')}</p>`;
    html+=`<p class="chart-note">Sun in ${SIGNS[sun.sign][0]}, Moon in ${SIGNS[moon.sign][0]}, Rising ${SIGNS[ascSign][0]} — your big three. Premium and VIP members get full interpretations of every placement, house, and aspect.</p></div>`;
    out.innerHTML=html;
    out.scrollIntoView({behavior:'smooth'});
  }catch(err){
    out.innerHTML='<p class="chart-note">I couldn\'t find that birthplace. Try a city and state or country, like "Austin, Texas" or "London, UK".</p>';
  }
});
})();

// ---- ASTRAE synastry (compatibility) ----
(function(){
const SIGNS=["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
const PLANETS=["Sun","Moon","Mercury","Venus","Mars","Jupiter","Saturn","Uranus","Neptune","Pluto"];
const norm=d=>((d%360)+360)%360;
function tzOff(tz,date){const dtf=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});const p={};dtf.formatToParts(date).forEach(x=>p[x.type]=x.value);return (Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-date.getTime())/60000;}
async function chart(dateStr,timeStr,place){
  const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name='+encodeURIComponent(place));
  const j=await r.json(); if(!j.results||!j.results.length) throw new Error('place');
  const g=j.results[0]; const[y,mo,da]=dateStr.split('-').map(Number); const[hh,mm]=(timeStr||'12:00').split(':').map(Number);
  let utc=new Date(Date.UTC(y,mo-1,da,hh,mm)); utc=new Date(utc.getTime()-tzOff(g.timezone,utc)*60000);
  const pts={}; PLANETS.forEach(n=>{pts[n]=norm(Astronomy.Ecliptic(Astronomy.GeoVector(n,utc,false)).elon);});
  return pts;
}
const MEAN={Conjunction:'a powerful merging of energies',Sextile:'an easy, friendly spark',Square:'friction that creates growth',Trine:'a natural, flowing harmony',Opposition:'a magnetic push-and-pull'};
const form=document.getElementById('synForm'); if(!form) return;
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const out=document.getElementById('synResults');
  const n1=document.getElementById('synName1').value.trim()||'Person one';
  const n2=document.getElementById('synName2').value.trim()||'Person two';
  out.innerHTML='<p class="chart-note">Comparing your charts…</p>';
  try{
    const a=await chart(document.getElementById('synDate1').value,document.getElementById('synTime1').value,document.getElementById('synPlace1').value);
    const b=await chart(document.getElementById('synDate2').value,document.getElementById('synTime2').value,document.getElementById('synPlace2').value);
    const defs=[[0,'Conjunction',8,2],[60,'Sextile',4,2],[90,'Square',6,-1],[120,'Trine',6,3],[180,'Opposition',8,0]];
    const hits=[]; let score=50;
    for(const p of PLANETS) for(const q of PLANETS){
      let d=Math.abs(norm(a[p]-b[q])); if(d>180)d=360-d;
      for(const[ang,name,orb,pts]of defs){ if(Math.abs(d-ang)<=orb){ hits.push({p,q,name}); score+=pts; break; } }
    }
    score=Math.max(5,Math.min(98,score));
    const key=hits.filter(h=>['Sun','Moon','Venus','Mars'].includes(h.p)&&['Sun','Moon','Venus','Mars'].includes(h.q));
    const show=(key.length?key:hits).slice(0,12);
    let html=`<h3 class="chart-title">${n1} ✦ ${n2}</h3><p class="chart-note">${n1}: Sun in ${SIGNS[Math.floor(a.Sun/30)]}, Moon in ${SIGNS[Math.floor(a.Moon/30)]} · ${n2}: Sun in ${SIGNS[Math.floor(b.Sun/30)]}, Moon in ${SIGNS[Math.floor(b.Moon/30)]}</p>`;
    html+=`<p class="syn-score">${score}%</p><p class="chart-note">overall cosmic compatibility</p>`;
    html+='<div class="chart-grid">'+show.map(h=>`<article class="chart-card"><h3>${n1}'s ${h.p} ${h.name} ${n2}'s ${h.q}</h3><p>${MEAN[h.name]} between ${n1}'s ${h.p} and ${n2}'s ${h.q}.</p></article>`).join('')+'</div>';
    html+=`<p class="chart-note">${hits.length} synastry aspects found between your charts. Premium and VIP members get the full love and relationship interpretation.</p>`;
    out.innerHTML=html; out.scrollIntoView({behavior:'smooth'});
  }catch(err){ out.innerHTML='<p class="chart-note">I couldn\'t find one of those birthplaces. Try city and state or country for both people.</p>'; }
});
})();
