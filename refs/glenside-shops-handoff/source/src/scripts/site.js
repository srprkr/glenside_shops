const tz='America/New_York';
function nowNY(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return {day:p.weekday.toLowerCase().slice(0,3),min:(+p.hour)*60+(+p.minute)};}
const toMin=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const fmt=t=>{const [h,m]=t.split(':').map(Number);return `${h%12||12}${m?':'+String(m).padStart(2,'0'):''}${h>=12?'pm':'am'}`};
const n=nowNY();
document.querySelectorAll('[data-hours]').forEach(el=>{const h=JSON.parse(el.dataset.hours);const t=h[n.day];if(t&&n.min>=toMin(t[0])&&n.min<toMin(t[1])){el.textContent='Open till '+fmt(t[1]);el.className='open'}else{el.textContent='Closed now';el.className='closed'}});
document.querySelectorAll(`tr[data-day="${n.day}"]`).forEach(r=>r.classList.add('today'));
const openList=document.getElementById('open-now');
if(openList){const items=[...document.querySelectorAll('.card')].filter(c=>c.querySelector('[data-hours]').className==='open');openList.innerHTML=items.slice(0,5).map(c=>`<li><a href="#${c.id}">${c.dataset.name}</a> <span>${c.querySelector('[data-hours]').textContent.toLowerCase()}</span></li>`).join('')||'<li>Everything is closed right now. Most shops open at 10.</li>';}
const tabs=[...document.querySelectorAll('[role=tab]')];
function sel(t){tabs.forEach(x=>{const on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;document.getElementById(x.getAttribute('aria-controls')).hidden=!on});}
tabs.forEach(t=>{t.addEventListener('click',()=>sel(t));t.addEventListener('keydown',e=>{let i=tabs.indexOf(t);if(e.key==='ArrowRight')i=(i+1)%tabs.length;else if(e.key==='ArrowLeft')i=(i-1+tabs.length)%tabs.length;else return;sel(tabs[i]);tabs[i].focus();});});
const chips=[...document.querySelectorAll('.chip')];
chips.forEach(c=>c.addEventListener('click',()=>{chips.forEach(x=>x.setAttribute('aria-pressed',x===c));const cat=c.dataset.cat;document.querySelectorAll('.card').forEach(k=>{k.hidden=!(cat==='All'||k.dataset.cat===cat)});}));
document.querySelectorAll('.mood').forEach(m=>m.addEventListener('click',()=>{const c=document.querySelector(`.chip[data-cat="${m.dataset.go}"]`);c&&c.click();document.getElementById('shops').scrollIntoView();}));
if(location.hash==='#slots')document.documentElement.classList.add('show-slots');
