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
