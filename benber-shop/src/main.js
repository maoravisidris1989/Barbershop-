import { createClient } from '@supabase/supabase-js';
import './style.css';

const cfg = window.BENBER_CONFIG || {};
const supabase = cfg.supabaseUrl && cfg.supabaseAnonKey
  ? createClient(cfg.supabaseUrl, cfg.supabaseAnonKey)
  : null;

const app = document.querySelector('#app');

const services = [
  {id:'hair_beard',name:'תספורת גבר כולל זקן',price:100,minutes:45},
  {id:'beard',name:'סידור זקן בלבד + מסגרת',price:50,minutes:20},
  {id:'child',name:'תספורת ילד עד גיל 12',price:80,minutes:40},
  {id:'wax',name:'שעווה',price:10,minutes:10,perArea:true}
];

const areas = ['אף','אוזניים','עצמות לחיים','גבות'];

let user = null;
let profile = null;
let selected = new Set();
let selectedAreas = new Set();
let dates = [];
let chosenDate = '';
let chosenTime = '';
let slots = [];
let currentView = 'home';

const money = n => `${n} ₪`;

const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
}[c]));

function customerFirstName(){
  return profile?.first_name ||
    profile?.full_name?.trim().split(/\s+/)[0] ||
    user?.user_metadata?.first_name ||
    user?.user_metadata?.given_name ||
    user?.user_metadata?.name?.split(' ')[0] ||
    user?.user_metadata?.full_name?.split(' ')[0] || '';
}

function customerLastName(){
  return profile?.last_name ||
    profile?.full_name?.trim().split(/\s+/).slice(1).join(' ') ||
    user?.user_metadata?.last_name ||
    user?.user_metadata?.family_name ||
    user?.user_metadata?.full_name?.trim().split(/\s+/).slice(1).join(' ') || '';
}

function customerPhone(){
  return profile?.phone ||
    user?.user_metadata?.phone ||
    user?.phone || '';
}

function customerFullName(){
  return [customerFirstName(),customerLastName()].filter(Boolean).join(' ') ||
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email || '';
}

function shell(content){
  app.innerHTML = `
    <header class="top">
      <a class="brand" href="#" data-view="home"><small>בס״ד</small><span>BENBER <i>SHOP</i></span></a>
      <nav>
        <button data-view="prices">מחירון</button>
        <button data-view="hours">שעות פעילות</button>
        ${user
          ? '<button data-view="my">האזור שלי</button>'
          : '<button data-view="login">התחברות</button>'}
      </nav>
    </header>
    <main>${content}</main>
    <footer>BENBER SHOP · ארלוזורוב 54, רמת גן</footer>
  `;
  bindNav();
}

function bindNav(){
  document.querySelectorAll('[data-view]').forEach(b=>{
    b.addEventListener('click',e=>{
      e.preventDefault();
      show(b.dataset.view);
    });
  });
}

function home(){
  shell(`
    <section class="hero">
      <div class="eyebrow">BARBER SHOP · RAMAT GAN</div>
      <h1>הסטייל שלך.<br><span>הזמן שלך.</span></h1>
      <p>ברוכים הבאים ל־BENBER SHOP</p>
      <div class="actions">
        <button class="gold" data-view="book">קביעת תור</button>
        ${user ? '' : '<button class="outline" data-view="register">פתיחת חשבון</button>'}
      </div>
    </section>
    <div class="location-link">
      <a href="https://waze.com/ul?q=%D7%90%D7%A8%D7%9C%D7%95%D7%96%D7%95%D7%A8%D7%95%D7%91%2054%20%D7%A8%D7%9E%D7%AA%20%D7%92%D7%9F&navigate=yes" target="_blank" rel="noopener noreferrer">נווט אלינו ב-Waze</a>
    </div>
    <section class="urgent">
      <h2>צריך לדבר איתנו?</h2>
      <p>אפשר לשלוח הודעה דחופה גם בלי חשבון.</p>
      <button class="outline" data-view="urgent">שליחת הודעה</button>
    </section>
  `);
}

function prices(){
  shell(`
    <h1>מחירון</h1>
    <div class="price-list">
      ${services.map(s=>`
        <div>
          <span>${s.name}</span>
          <b>${s.perArea?'10 ₪ לכל אזור':money(s.price)}</b>
        </div>
      `).join('')}
    </div>
    <p class="muted">ניתן לבחור כמה שירותים באותה הזמנה.</p>
  `);
}

function hours(){
  shell(`
    <h1>שעות פעילות</h1>
    <div class="price-list">
      ${[['ראשון','סגור'],['שני–חמישי','09:00–18:30'],['שישי','09:30–14:30'],['שבת','סגור']]
        .map(x=>`<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}
    </div>
    <p class="muted">ארלוזורוב 54, רמת גן</p>
  `);
}

function login(){
  shell(`
    <section class="panel narrow">
      <h1>התחברות</h1>
      <p class="muted">מתחברים באמצעות מספר הטלפון והסיסמה שבחרתם בהרשמה. אין צורך ב-SMS או בכתובת אימייל.</p>
      <form id="login">
        <label>מספר טלפון ישראלי
          <input name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="050-1234567">
        </label>
        <label>סיסמה
          <input name="password" type="password" required autocomplete="current-password">
        </label>
        <button class="gold full">התחברות</button>
      </form>
      <p class="muted">עדיין אין לך חשבון? <a href="#" data-view="register">פתיחת חשבון</a></p>
    </section>
  `);
  document.querySelector('#login').onsubmit = loginSubmit;
}

function register(){
  shell(`
    <section class="panel narrow">
      <h1>פתיחת חשבון</h1>
      <p class="muted">כמה פרטים קצרים ונוכל לקבוע לך תורים בקלות גם בפעם הבאה.</p>
      <form id="register">
        <label>שם פרטי<input name="first" required autocomplete="given-name" maxlength="50"></label>
        <label>שם משפחה<input name="last" required autocomplete="family-name" maxlength="60"></label>
        <label>מספר טלפון ישראלי<input name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="050-1234567"></label>
        <label>בחירת סיסמה<input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
        <button class="gold full">יצירת חשבון</button>
      </form>
      <p class="muted">אין צורך בקוד SMS או בכתובת אימייל. מחירון ושעות פעילות זמינים גם ללא הרשמה.</p>
      <p class="muted">כבר יש לך חשבון? <a href="#" data-view="login">להתחברות</a></p>
    </section>
  `);
  document.querySelector('#register').onsubmit = registerSubmit;
}

async function googleLogin(){
  if(!supabase) return configError();
  const {error} = await supabase.auth.signInWithOAuth({
    provider:'google',
    options:{redirectTo:location.origin}
  });
  if(error) alert(error.message);
}

function normalizeIsraeliMobile(value){
  const digits=String(value||'').replace(/[\s().-]/g,'').replace(/\+/g,'');
  let local=digits;
  if(local.startsWith('972')) local='0'+local.slice(3);
  if(!/^05[0-9]{8}$/.test(local)){
    throw new Error('יש להזין מספר נייד ישראלי תקין, לדוגמה 050-1234567.');
  }
  return '+972'+local.slice(1);
}

// Supabase Email Auth is used internally; customers only enter their Israeli mobile number.
function authEmailFromPhone(phone){
  const digits=String(phone||'').replace(/\\D/g,'');
  return `phone-${digits}@login.benbershop.invalid`;
}

async function loginSubmit(e){
  e.preventDefault();
  if(!supabase) return configError();
  const f = new FormData(e.target);
  let phone;
  try{ phone=normalizeIsraeliMobile(f.get('phone')); }
  catch(err){ return alert(err.message); }
  const {error} = await supabase.auth.signInWithPassword({
    email:authEmailFromPhone(phone),
    password:f.get('password')
  });
  if(error) alert('לא הצלחנו להתחבר. בדקו את מספר הטלפון והסיסמה.');
  else await refreshUser();
}

async function registerSubmit(e){
  e.preventDefault();
  if(!supabase) return configError();
  const f = new FormData(e.target);
  let phone;
  try{ phone=normalizeIsraeliMobile(f.get('phone')); }
  catch(err){ return alert(err.message); }

  const first=String(f.get('first')||'').trim();
  const last=String(f.get('last')||'').trim();
  const password=String(f.get('password')||'');
  if(!first||!last) return alert('יש למלא שם פרטי ושם משפחה.');
  if(password.length<8) return alert('הסיסמה חייבת להכיל לפחות 8 תווים.');

  const {data,error} = await supabase.auth.signUp({
    email:authEmailFromPhone(phone),
    password,
    options:{
      data:{
        first_name:first,
        last_name:last,
        full_name:`${first} ${last}`,
        phone
      }
    }
  });

  if(error){
    const msg=String(error.message||'');
    if(/already|registered|exists|unique/i.test(msg))
      return alert('כבר קיים חשבון עם מספר הטלפון הזה. עברו להתחברות.');
    console.error('Supabase signup error:',error);
    return alert('שגיאה בהרשמה: '+msg);
  }

  if(!data.session){
    return alert('החשבון נוצר, אבל Supabase עדיין דורש אישור אימייל. צריך לכבות Confirm email בהגדרות Authentication של Supabase כדי לאפשר כניסה ללא אימות.');
  }
  await refreshUser();
}

function configError(){
  alert('האתר עדיין לא הוגדר לחיבור לשירותים. יש להשלים את הגדרות הפרויקט לפני שימוש בהזמנות אמיתיות.');
}

function selectedServices(){
  return services.filter(s=>selected.has(s.id));
}

function total(){
  return selectedServices().reduce(
    (n,s)=>n+(s.perArea?selectedAreas.size*10:s.price),0
  );
}

function duration(){
  return selectedServices().reduce(
    (n,s)=>n+(s.perArea?selectedAreas.size*10:s.minutes),0
  );
}

function booking(){
  if(!user) return show('login');

  selected.clear();
  selectedAreas.clear();
  chosenDate='';
  chosenTime='';
  slots=[];
  dates=[];

  shell(`
    <section class="panel">
      <div class="step">01 / בחירת שירותים</div>
      <h1>קובעים תור</h1>
      <p class="muted">בחרו שירות אחד או יותר.</p>
      <div class="service-grid">
        ${services.map(s=>`
          <label class="service">
            <input type="checkbox" name="service" value="${s.id}">
            <span>${s.name}</span>
            <b>${s.perArea?'10 ₪ לכל אזור':money(s.price)}</b>
          </label>
        `).join('')}
      </div>
      <div id="waxareas" class="hidden">
        <h3>בחירת אזורי שעווה</h3>
        <div class="checks">
          ${areas.map(a=>`
            <label><input type="checkbox" name="area" value="${a}">${a}</label>
          `).join('')}
        </div>
      </div>
      <div class="summary">
        <span>סה״כ לתשלום</span>
        <b id="total">0 ₪</b>
      </div>
      <button class="gold" id="nextDate">המשך לבחירת תאריך</button>
    </section>
  `);

  document.querySelectorAll('[name=service]').forEach(x=>{
    x.onchange=()=>{
      x.checked?selected.add(x.value):selected.delete(x.value);
      document.querySelector('#waxareas').classList.toggle('hidden',!selected.has('wax'));
      updateTotal();
    };
  });

  document.querySelectorAll('[name=area]').forEach(x=>{
    x.onchange=()=>{
      x.checked?selectedAreas.add(x.value):selectedAreas.delete(x.value);
      updateTotal();
    };
  });

  document.querySelector('#nextDate').onclick=loadDates;
}

function updateTotal(){
  document.querySelector('#total').textContent=money(total());
}

async function api(path,body={}){
  if(!supabase) throw new Error('החיבור למערכת עדיין לא הוגדר.');

  const {data:{session}} = await supabase.auth.getSession();

  const r = await fetch(`/api/${path}`,{
    method:'POST',
    headers:{
      'Content-Type':'application/json',
      ...(session?{Authorization:`Bearer ${session.access_token}`}:{})
    },
    body:JSON.stringify(body)
  });

  const j = await r.json();
  if(!r.ok) throw new Error(j.error||'אירעה שגיאה');
  return j;
}

async function loadDates(){
  if(!selected.size) return alert('יש לבחור לפחות שירות אחד.');
  if(selected.has('wax')&&!selectedAreas.size)
    return alert('יש לבחור לפחות אזור שעווה אחד.');

  try{
    const d = await api('availability',{days:7});
    dates = d.dates||[];
    datePicker();
  }catch(e){
    alert(e.message);
  }
}

function datePicker(){
  const options = dates.map(d=>`
    <button class="date ${chosenDate===d.date?'active':''}" data-date="${d.date}">
      ${new Date(d.date+'T12:00:00').toLocaleDateString('he-IL',{
        weekday:'short',day:'numeric',month:'short'
      })}
    </button>
  `).join('');

  shell(`
    <section class="panel">
      <div class="step">02 / בחירת מועד</div>
      <h1>מתי נוח לך?</h1>
      <div class="dates">${options||'<p>לא נמצאו ימי עבודה זמינים.</p>'}</div>
      <div id="times"></div>
      <button class="gold" id="confirm" disabled>לסיכום ההזמנה</button>
    </section>
  `);

  document.querySelectorAll('[data-date]').forEach(b=>{
    b.onclick=async()=>{
      chosenDate=b.dataset.date;
      chosenTime='';

      document.querySelectorAll('.date').forEach(x=>
        x.classList.toggle('active',x===b)
      );

      document.querySelector('#confirm').disabled=true;

      try{
        const r = await api('availability',{
          date:chosenDate,
          duration:duration()
        });

        slots=r.slots||[];

        document.querySelector('#times').innerHTML=`
          <h3>שעות פנויות</h3>
          <div class="times">
            ${slots.map(t=>`
              <button class="time" data-time="${t}">${t}</button>
            `).join('')||'<p class="muted">אין שעות פנויות ביום זה.</p>'}
          </div>
        `;

        document.querySelectorAll('[data-time]').forEach(x=>{
          x.onclick=()=>{
            chosenTime=x.dataset.time;
            document.querySelectorAll('.time').forEach(y=>
              y.classList.toggle('active',y===x)
            );
            document.querySelector('#confirm').disabled=false;
          };
        });
      }catch(e){
        alert(e.message);
      }
    };
  });

  document.querySelector('#confirm').onclick=summary;
}

function summary(){
  const list = selectedServices().map(s=>
    s.perArea
      ? `${s.name}: ${[...selectedAreas].join(', ')}`
      : s.name
  ).join('<br>');

  shell(`
    <section class="panel narrow">
      <div class="step">03 / אישור</div>
      <h1>כמעט סיימנו</h1>
      <div class="price-list">
        <div><span>שם</span><b>${esc(customerFullName())}</b></div>
        <div><span>טלפון</span><b>${esc(customerPhone())}</b></div>
        <div><span>שירותים</span><b>${list}</b></div>
        <div><span>תאריך</span><b>${new Date(chosenDate+'T12:00:00').toLocaleDateString('he-IL')}</b></div>
        <div><span>שעה</span><b>${chosenTime}</b></div>
        <div><span>סה״כ</span><b>${money(total())}</b></div>
      </div>
      <button class="gold full" id="save">אישור ושמירת התור</button>
      <p class="muted">משך השירות אינו מוצג ללקוחות. המערכת בודקת זמינות מחדש לפני האישור.</p>
    </section>
  `);

  document.querySelector('#save').onclick=saveBooking;
}

async function saveBooking(){
  try{
    if(!customerFirstName()||!customerLastName()||!customerPhone()){
      throw new Error('חסרים פרטים אישיים. יש להשלים שם פרטי, שם משפחה ומספר טלפון לפני קביעת תור.');
    }

    await api('book',{
      date:chosenDate,
      time:chosenTime,
      services:[...selected],
      areas:[...selectedAreas],
      total:total(),
      firstName:customerFirstName(),
      lastName:customerLastName(),
      phone:customerPhone()
    });

    alert('התור נשמר בהצלחה!');
    show('my');
  }catch(e){
    alert(e.message);
  }
}

function urgent(){
  shell(`
    <section class="panel narrow">
      <h1>הודעה דחופה</h1>
      <p class="muted">אפשר לשלוח הודעה גם ללא הרשמה.</p>
      <form id="urgent">
        <label>שם<input name="name" required></label>
        <label>מספר טלפון<input name="phone" inputmode="tel" required></label>
        <label>תוכן ההודעה<textarea name="message" rows="5" required maxlength="1500"></textarea></label>
        <button class="gold full">שליחת הודעה</button>
      </form>
    </section>
  `);

  document.querySelector('#urgent').onsubmit=async e=>{
    e.preventDefault();
    const f=new FormData(e.target);

    try{
      await api('urgent',{
        name:f.get('name'),
        phone:f.get('phone'),
        message:f.get('message')
      });
      alert('ההודעה נשלחה.');
      show('home');
    }catch(err){
      alert(err.message);
    }
  };
}

async function myArea(){
  if(!user) return show('login');

  try{
    const r=await api('my-bookings');

    shell(`
      <section class="panel">
        <h1>התורים שלי</h1>
        <h3>תורים עתידיים</h3>
        ${renderBookings(r.upcoming||[])}
        <h3>היסטוריה</h3>
        ${renderBookings(r.history||[])}
      </section>
    `);

    document.querySelectorAll('[data-cancel]').forEach(b=>{
      b.onclick=async()=>{
        if(!confirm('לבטל את התור?')) return;

        try{
          await api('cancel',{bookingId:b.dataset.cancel});
          myArea();
        }catch(e){
          alert(e.message);
        }
      };
    });
  }catch(e){
    shell(`
      <section class="panel">
        <h1>האזור שלי</h1>
        <p>${esc(e.message)}</p>
      </section>
    `);
  }
}

function renderBookings(rows){
  return rows.length
    ? rows.map(b=>`
        <article class="booking">
          <b>${esc(b.service_names||'תור ב־BENBER SHOP')}</b>
          <span>${esc(new Date(b.start_at).toLocaleString('he-IL'))}</span>
          <span>${money(b.total||0)}</span>
          ${b.can_cancel
            ? `<button class="cancel" data-cancel="${esc(b.id)}">ביטול תור</button>`
            : ''}
        </article>
      `).join('')
    : '<p class="muted">אין תורים להצגה.</p>';
}

async function refreshUser(){
  if(!supabase) return;

  const {data:{user:u},error} = await supabase.auth.getUser();

  if(error){
    console.error('שגיאה בקבלת המשתמש:',error);
    return;
  }

  user=u;
  profile=null;

  if(user){
    const {data,error:profileError} = await supabase
      .from('profiles')
      .select('*')
      .eq('id',user.id)
      .maybeSingle();

    if(profileError){
      console.error('שגיאה בטעינת הפרופיל:',profileError);
    }else{
      profile=data;
    }
  }

  show(user?'book':'home');
}

function show(v){
  currentView=v;
  ({
    home,
    prices,
    hours,
    login,
    register,
    booking,
    book:booking,
    urgent,
    my:myArea
  }[v]||home)();
}

// מציגים את מסך הבית מיד כדי שחיבור איטי ל-Supabase
// לא ישאיר את האתר על מסך שחור.
home();

if(supabase){
  supabase.auth.onAuthStateChange(()=>{
    setTimeout(()=>{
      refreshUser().catch(error=>{
        console.error('שגיאה בטעינת המשתמש:',error);
      });
    },0);
  });

  refreshUser().catch(error=>{
    console.error('שגיאה באתחול ההתחברות:',error);
    // מסך הבית כבר מוצג; ממשיכים לאפשר גלישה ציבורית.
  });
}
