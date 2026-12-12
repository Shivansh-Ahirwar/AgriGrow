// AgriGrow website — hash router + views (vanilla JS)
const app = document.getElementById('app');
let reloadSplashPlayed = false;

const STATUS_LABEL = { pending_payment:'Awaiting payment verification', paid:'Payment received', scheduled:'Preparing', out_for_delivery:'Shipped', delivered:'Delivered', cancelled:'Cancelled' };
const FARMER_CATEGORY_OPTIONS = [['Vegetables','vegetables'],['Fruit','fruit'],['Herbs','herbs'],['Grains','grains']];
function farmerCategoryOf(product){
  const value=String(product||'').toLowerCase();
  if(/(rice|wheat|grain|millet|pulse|dal)/.test(value)) return 'grains';
  if(/(mango|apple|banana|orange|grape|fruit|berry|pear|peach)/.test(value)) return 'fruit';
  if(/(mint|basil|coriander|parsley|dill|thyme|herb)/.test(value)) return 'herbs';
  return 'vegetables';
}

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtDate = s => new Date(s).toLocaleDateString();
const fmtDT = s => new Date(s).toLocaleString();
function go(hash){ window.location.hash = hash; }
function parseRoute(){
  const raw = (location.hash || '#/').slice(1);
  const [path, query=''] = raw.split('?');
  const params = Object.fromEntries(new URLSearchParams(query));
  return { path, params };
}

// ---------- inline SVG icon set (lucide-style) ----------
const I = {
  sprout:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>`,
  home:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  scan:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="3" y1="12" x2="21" y2="12"/></svg>`,
  package:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`,
  search:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  logout:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  tractor:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h9l1 7H4z"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="4"/><path d="M13 11h4l3 4"/></svg>`,
  cart:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>`,
  check:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  shield:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  qr:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM21 14v3M14 21h3M21 21v.01"/></svg>`,
  leaf:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6"/></svg>`,
  trash:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  plus:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  camera:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`,
  arrow:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
  arrowLeft:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
  pin:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 7-8 13-8 13s-8-6-8-13a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  user:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>`,
  calendar:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  wallet:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>`,
  zap:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  x:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
};
const icon = (name, cls='') => `<span class="ic ${cls}">${I[name]||''}</span>`;

// ---------- shell with top header + nav tabs ----------
function withShell(html, activeTab){
  const u = Store.getUser();
  const home = u?.role === 'farmer' ? '#/farmer' : '#/consumer';
  const tabs = u ? [
    {key:'home', label:'Home', icon:'home', href:home},
    ...(u.role==='consumer'?[{key:'cart',label:`Cart (${Store.getCart().reduce((n,i)=>n+(+i.qtyKg||0),0)})`,icon:'cart',href:'#/cart'}]:[]),
    {key:'trace', label:'Trace', icon:'scan', href:'#/trace'},
    {key:'orders', label:'Orders', icon:'package', href:'#/orders'},
    {key:'profile', label:'Profile', icon:'user', href:'#/profile'},
  ] : [];
  return `
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="${u?home:'#/'}">
          <span class="logo"><img src="assets/agrigrow-favicon.png" alt="" /></span>
          <span>AgriGrow</span>
        </a>
        ${u ? `<nav class="nav-tabs">
          ${tabs.map(t => `<a class="tab ${t.key===activeTab?'active':''}" href="${t.href}">${t.key==='profile'?`<span class="nav-profile-avatar" aria-hidden="true">${u.profilePicture?`<img src="${esc(u.profilePicture)}" alt=""/>`:esc(u.name.trim()[0]||'A')}</span>`:icon(t.icon)}<span>${t.label}</span></a>`).join('')}
        </nav>` : ''}
        <div class="nav-spacer"></div>
        ${u ? `
          <div class="nav-user">
            <div class="profile-menu">
              <button class="avatar" id="profileMenuButton" type="button" aria-label="Open profile menu" aria-haspopup="dialog" aria-expanded="false" onclick="toggleProfilePopover(event)">${u.profilePicture?`<img src="${esc(u.profilePicture)}" alt=""/>`:esc(u.name.trim()[0]||'A')}</button>
              <section class="profile-popover" id="profilePopover" role="dialog" aria-label="Profile" hidden onclick="event.stopPropagation()">
                <div class="profile-popover-photo">${u.profilePicture?`<img src="${esc(u.profilePicture)}" alt="Profile picture"/>`:esc(u.name.trim()[0]||'A')}</div>
                <div class="profile-popover-name">${esc(u.name)}</div>
                <div class="profile-popover-role">${u.role==='farmer'?'Farmer':'Consumer'}</div>
                <div class="profile-popover-email">${esc(u.email)}</div>
                <a class="profile-edit-link" href="#/profile">Edit profile</a>
              </section>
            </div>
            <button class="btn ghost logout-button" type="button" aria-label="Sign out" title="Sign out" onclick="signOut()">${icon('logout')}<span>Sign out</span></button>
          </div>
        ` : `<a class="btn sign-in-cta" href="#/login">Login</a>`}
      </div>
    </header>
    <main class="shell">${html}</main>
  `;
}
function signOut(){ Store.logout(); render(); }
function showAppToast(message){
  document.querySelector('.app-toast')?.remove();
  const toast=document.createElement('div');
  toast.className='app-toast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');
  toast.innerHTML=`${icon('check')}<span>${esc(message)}</span>`;
  document.body.appendChild(toast);
  setTimeout(()=>toast.remove(),2800);
}
function makeUpiPaymentLink(vpa,payee,amount,reference){
  const params=new URLSearchParams({pa:vpa,pn:payee||'AgriGrow Farmer',am:(+amount).toFixed(2),cu:'INR',tn:reference});
  return `upi://pay?${params.toString()}`;
}
function toggleProfilePopover(event){
  event.stopPropagation();
  const popover=document.getElementById('profilePopover');
  const button=document.getElementById('profileMenuButton');
  if(!popover||!button) return;
  popover.hidden=!popover.hidden;
  button.setAttribute('aria-expanded',String(!popover.hidden));
}
function closeProfilePopover(){
  const popover=document.getElementById('profilePopover');
  const button=document.getElementById('profileMenuButton');
  if(popover) popover.hidden=true;
  if(button) button.setAttribute('aria-expanded','false');
}

// ---------- views ----------
function viewLanding(){
  return `
    <main class="field-home">
      <header class="field-header">
        <a class="field-brand" href="#/" aria-label="AgriGrow home"><img class="field-brand-mark" src="assets/agrigrow-favicon.png" alt="" />AgriGrow</a>
        <nav class="field-nav" aria-label="Main navigation"><a class="current" href="#/">Home</a><a href="#/consumer">Explore Produce</a><a href="#/trace">Traceability</a></nav>
        <div class="field-head-actions"><a class="field-login" href="#/login">Login</a><a class="field-signup" href="#/login">Create account</a></div>
      </header>
      <section class="field-hero eco-hero">
        <div class="eco-hero-art" aria-hidden="true">
          <img class="eco-deco eco-leaves" src="assets/hero-leafy-greens.png" alt="" />
          <img class="eco-deco eco-corn-mascot" src="assets/hero-corn-mascot.png" alt="" />
          <img class="eco-deco eco-carrots" src="assets/hero-carrot-new.png" alt="" />
          <img class="eco-deco eco-garlic" src="assets/hero-garlic.png" alt="" />
          <img class="eco-deco eco-fruit-platter" src="assets/hero-fruit-platter.jpeg" alt="" />
          <img class="eco-deco eco-cauliflower" src="assets/hero-cauliflower.png" alt="" />
          <img class="eco-deco eco-broccoli" src="assets/hero-broccoli-mascot.png" alt="" />
        </div>
        <div class="eco-hero-content"><h1>Fresh Food.<br/>Fairer Farming.</h1><p class="eco-hero-subtitle">Good for Farmers. Fresh for You.</p><p class="eco-hero-description">Fresh produce from local farms, grown with care and ready for your table.</p><a class="eco-hero-button" href="#/consumer">Explore Produce</a><div class="eco-hero-dots" aria-hidden="true"><span class="active"></span><span></span><span></span></div></div>
      </section>
      <section class="eco-promise-strip" aria-label="AgriGrow benefits"><div class="eco-promise eco-promise-leaf">${I.leaf}<span>LOCAL FARMS</span></div><div class="eco-promise eco-promise-sun">${I.sprout}<span>FRESH PRODUCE</span></div><div class="eco-promise eco-promise-price">${I.wallet}<span>FAIR PRICES</span></div><div class="eco-promise eco-promise-track">${I.package}<span>ORDER TRACKING</span></div><div class="eco-promise eco-promise-pay">${I.qr}<span>QR PAYMENTS</span></div></section>
      <section class="field-values"><div class="field-section-heading"><span class="field-eyebrow">A BETTER WAY TO BUY FRESH</span><h2>Good for your table.<br class="mobile-only"/> Good for farmers.</h2></div><div class="field-value-grid"><article><span class="value-icon">${I.leaf}</span><h3>Farm fresh</h3><p>Get the freshest produce direct from local farmers.</p></article><article><span class="value-icon">${I.wallet}</span><h3>Fair prices</h3><p>Support farmers with clear, fair prices.</p></article><article><span class="value-icon">${I.shield}</span><h3>Know your food</h3><p>Follow your order from the farm to your table.</p></article><article><span class="value-icon">${I.sprout}</span><h3>Grown sustainably</h3><p>Choose local harvests and support greener farming.</p></article></div></section>
      <section class="field-categories" id="produce-categories"><div class="field-section-heading"><span class="field-eyebrow">A GOOD PLACE TO START</span><h2>Fresh picks for every table</h2><p>Explore the harvest, grown by farmers near you.</p></div><div class="field-category-grid">
        <a class="field-category-card vegetable-category-card" href="#/consumer"><img src="assets/fresh-vegetables.jpeg" alt="A basket of fresh vegetables including tomatoes, greens, carrots, and cucumbers"/><span class="category-label">Fresh Vegetables</span></a>
        <a class="field-category-card fruit-category-card" href="#/consumer"><img src="assets/seasonal-fruit.jpeg" alt="A colorful assortment of fruit and vegetables"/><span class="category-label">Seasonal Fruits</span></a>
        <a class="field-category-card" href="#/consumer"><img src="assets/farm-staples-grains.webp" alt="Bowls of rice, wheat, and other farm grains"/><span class="category-label">Farm Staples</span></a>
        <a class="field-category-card" href="#/consumer"><img src="assets/seasonal-crops-field.jpeg" alt="A green crop field beneath a bright blue sky"/><span class="category-label">Seasonal Crops</span></a>
      </div></section>
      <section class="field-final-cta"><div class="field-cta-copy"><span class="field-eyebrow">FRESHER FOOD STARTS HERE</span><h2>Good things grow<br/>when we grow together.</h2><p>A fresh start for farmers and food lovers.</p></div><div class="field-cta-action"><span class="field-cta-mark"><img src="assets/agrigrow-favicon.png" alt=""/></span><a class="field-button" href="#/login">Join AgriGrow</a></div></section>
    </main>`;
}

function viewLogin(){
  return withShell(`
    <div class="login-wrap">
      <a class="login-brand" href="#/" aria-label="AgriGrow home"><img src="assets/agrigrow-favicon.png" alt="" />AgriGrow<span class="field-brand-leaf">✦</span></a>
      <a class="login-back" href="#/" aria-label="Back to homepage"><svg class="login-back-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Back to home</span></a>
      <section class="login-promo">
        <img src="assets/login-farmer-customer.jpeg" alt="Illustration of a farmer and customer sharing a basket of fresh produce" />
        <fieldset class="role-field login-role-field"><legend class="label">Choose how to continue</legend><div class="role-options">
          <label class="role-option"><input form="loginForm" type="radio" name="role" value="farmer" required /><span class="role-option-card"><span class="role-choice-icon">${I.tractor}</span><span>Continue as Farmer</span></span></label>
          <label class="role-option"><input form="loginForm" type="radio" name="role" value="consumer" required /><span class="role-option-card"><span class="role-choice-icon">${I.cart}</span><span>Continue as Consumer</span></span></label>
        </div></fieldset>
      </section>
      <section class="login-panel">
        <div class="login-panel-heading"><span class="section-eyebrow">WELCOME TO AGRIGROW</span><h2 id="loginTitle">Login</h2><p id="loginDescription">Log in with your email and password.</p></div>
        <form id="loginForm" class="email-login-form">
          <div id="signupNameField" class="hidden"><label class="label" for="loginName">Full name</label><input class="input" id="loginName" name="name" type="text" autocomplete="name" placeholder="Your name" /></div>
          <div><label class="label" for="loginEmail">Email address</label><input class="input" id="loginEmail" name="email" type="email" autocomplete="email" required placeholder="you@example.com" /></div>
          <div><label class="label" for="loginPassword">AgriGrow password</label><input class="input" id="loginPassword" name="password" type="password" autocomplete="current-password" required placeholder="Enter your AgriGrow password" /></div>
          <p id="loginMessage" class="login-message hidden" role="status"></p>
          <button id="loginSubmit" class="btn block lg" type="submit">Login</button>
        </form>
        <p class="login-mode-prompt"><span id="loginModePrompt">New to AgriGrow?</span> <button type="button" id="loginModeToggle">Create account</button></p>
      </section>
    </div>
  `, null);
}
function bindLogin(){
  const form = document.getElementById('loginForm');
  const name = document.getElementById('loginName');
  const password = document.getElementById('loginPassword');
  const nameField = document.getElementById('signupNameField');
  const title = document.getElementById('loginTitle');
  const description = document.getElementById('loginDescription');
  const submit = document.getElementById('loginSubmit');
  const prompt = document.getElementById('loginModePrompt');
  const toggle = document.getElementById('loginModeToggle');
  const message = document.getElementById('loginMessage');
  const card = document.querySelector('.login-wrap');
  let mode = 'login';
  toggle.onclick = ()=>{
    mode = mode === 'login' ? 'signup' : 'login';
    card.classList.toggle('signup-mode', mode === 'signup');
    nameField.classList.toggle('hidden', mode !== 'signup');
    name.required = mode === 'signup';
    password.minLength = mode === 'signup' ? 8 : 0;
    password.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    document.querySelector('label[for="loginPassword"]').textContent = mode === 'signup' ? 'Create AgriGrow password' : 'AgriGrow password';
    password.placeholder = mode === 'signup' ? 'At least 8 characters' : 'Enter your AgriGrow password';
    title.textContent = mode === 'signup' ? 'Create account' : 'Login';
    description.textContent = mode === 'signup' ? 'Create your AgriGrow account and password.' : 'Log in with your AgriGrow email and password.';
    submit.textContent = mode === 'signup' ? 'Create account' : 'Login';
    prompt.textContent = mode === 'signup' ? 'Already have an account?' : 'New to AgriGrow?';
    toggle.textContent = mode === 'signup' ? 'Login' : 'Create account';
    message.classList.add('hidden');
    message.textContent = '';
  };
  form.onsubmit = async e =>{
    e.preventDefault();
    const fd = new FormData(e.target);
    if(!fd.get('role')){
      message.textContent='Choose whether to continue as a farmer or consumer.';
      message.classList.remove('hidden');
      return;
    }
    submit.disabled = true;
    try{
      const u = mode === 'signup'
        ? await Store.createAccount(fd.get('name').trim(), fd.get('email').trim(), fd.get('password'), fd.get('role'))
        : await Store.loginWithEmail(fd.get('email').trim(), fd.get('password'), fd.get('role'));
      if(!u){
        message.textContent = mode === 'signup'
          ? 'An account with this email already exists. Please log in.'
          : 'No matching account found. Create an account first, or check your email, password, and role.';
        message.classList.remove('hidden');
        return;
      }
      go(u.role === 'farmer' ? '#/farmer' : '#/consumer');
    }catch{
      message.textContent = 'Could not save or check this account in this browser. Please try again.';
      message.classList.remove('hidden');
    }finally{
      submit.disabled = false;
    }
  };
}

function viewConsumer(wishlistOnly=false){
  return withShell(`
    <div class="consumer-page consumer-market-layout">
      <aside class="consumer-sidebar" aria-label="Filter produce">
        <label class="consumer-side-search">${I.search}<input id="q" type="search" placeholder="Search" aria-label="Search produce or farmer" /></label>
        <div class="consumer-side-toggles">
          <label class="consumer-toggle-row"><input id="stockOnly" type="checkbox"/><span class="consumer-toggle"></span><span>In stock only</span></label>
          <label class="consumer-toggle-row"><input id="favoritesOnly" type="checkbox"/><span class="consumer-toggle"></span><span>Favourites only</span></label>
        </div>
        <details class="consumer-filter-section" open>
          <summary>Category</summary>
          <div class="consumer-filter-options" id="categoryFilters">
            ${[['Dairy or Eggs','dairy'],['Fruit','fruit'],['Herbs','herbs'],['Meat','meat'],['Seafood','seafood'],['Specialty','specialty'],['Spirits','spirits'],['Vegetables','vegetables'],['Grains','grains']].map(([label,value])=>`<label><input type="checkbox" data-category="${value}"/><span>${label}</span></label>`).join('')}
          </div>
        </details>
        <details class="consumer-filter-section">
          <summary>Product Type</summary>
          <div class="consumer-filter-options" id="typeFilters">
            <label><input type="checkbox" data-type="organic"/><span>Organic</span></label>
            <label><input type="checkbox" data-type="natural"/><span>All Natural</span></label>
          </div>
        </details>
        <details class="consumer-filter-section">
          <summary>Farm</summary>
          <div class="consumer-filter-options" id="farmFilters"></div>
        </details>
      </aside>
      <section class="consumer-catalog" aria-label="Available produce">
        <div class="consumer-results-head"><span id="resultsCount"></span><a href="${wishlistOnly?'#/consumer':'#/wishlist'}" class="muted">${wishlistOnly?'Shop Products':'My Wishlist'}</a></div>
        <div id="grid" class="consumer-grid"></div>
      </section>
    </div>
  `, 'home');
}
function bindConsumer(wishlistOnly=false){
  const grid = document.getElementById('grid');
  const q = document.getElementById('q');
  const stockOnly = document.getElementById('stockOnly');
  const favoritesOnly = document.getElementById('favoritesOnly');
  const categoryFilters = document.getElementById('categoryFilters');
  const typeFilters = document.getElementById('typeFilters');
  const farmFilters = document.getElementById('farmFilters');
  const resultsCount = document.getElementById('resultsCount');
  if(wishlistOnly) favoritesOnly.checked=true;
  const quantities = new Map();
  let favorites;
  try { favorites = new Set(JSON.parse(localStorage.getItem('agriGrowFavorites') || '[]')); }
  catch { favorites = new Set(); }
  function categoryOf(p){
    const v = p.toLowerCase();
    if(/(milk|egg|paneer|cheese|yogurt|curd)/.test(v)) return 'dairy';
    if(/(mango|apple|banana|orange|grape|fruit|berry|pear|peach|plum)/.test(v)) return 'fruit';
    if(/(mint|basil|coriander|parsley|dill|thyme|herb)/.test(v)) return 'herbs';
    if(/(chicken|beef|pork|lamb|meat)/.test(v)) return 'meat';
    if(/(fish|seafood|prawn|shrimp)/.test(v)) return 'seafood';
    if(/(honey|mushroom|spice|specialty)/.test(v)) return 'specialty';
    if(/(wine|spirit|beer)/.test(v)) return 'spirits';
    if(/(rice|wheat|grain|millet|pulse|dal)/.test(v)) return 'grains';
    return 'vegetables';
  }
  function productPhoto(p){
    const v = p.toLowerCase();
    if(v.includes('carrot')) return 'https://images.unsplash.com/photo-1741515043161-e97d05e5cfcc?auto=format&fit=crop&w=700&q=80';
    if(/(spinach|leaf|greens)/.test(v)) return 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=700&q=80';
    if(/(tomato|chili|pepper)/.test(v)) return 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=700&q=80';
    if(/(onion|radish|beet)/.test(v)) return 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=700&q=80';
    if(/(mango|apple|fruit)/.test(v)) return 'https://images.unsplash.com/photo-1757281096599-b9165ba74008?auto=format&fit=crop&w=700&q=80';
    if(/(rice|wheat|grain|millet|pulse|dal)/.test(v)) return 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80';
    return 'https://images.unsplash.com/photo-1657288089316-c0350003ca49?auto=format&fit=crop&w=700&q=80';
  }
  function updateFarmOptions(listings){
    const farms = [...new Set(listings.map(l=>l.farmerName))].sort((a,b)=>a.localeCompare(b));
    const selected = new Set([...farmFilters.querySelectorAll('input:checked')].map(input=>input.value));
    farmFilters.innerHTML = farms.map(name=>`<label><input type="checkbox" value="${esc(name)}" data-farm/><span>${esc(name)}</span></label>`).join('');
    farmFilters.querySelectorAll('input').forEach(input=>input.checked=selected.has(input.value));
  }
  function paint(){
    const term = q.value.trim().toLowerCase();
    const listings = Store.getListings();
    updateFarmOptions(listings);
    const categories = [...categoryFilters.querySelectorAll('input:checked')].map(input=>input.dataset.category);
    const types = [...typeFilters.querySelectorAll('input:checked')].map(input=>input.dataset.type);
    const farms = new Set([...farmFilters.querySelectorAll('input:checked')].map(input=>input.value));
    const items = listings.filter(l=>{
      if(term && !`${l.product} ${l.farmerName} ${l.village}`.toLowerCase().includes(term)) return false;
      if(stockOnly.checked && !(+l.stockKg > 0)) return false;
      if(favoritesOnly.checked && !favorites.has(l.id)) return false;
      if(categories.length && !categories.includes(categoryOf(l.product))) return false;
      if(types.includes('organic') && !l.organic) return false;
      if(types.includes('natural') && l.organic) return false;
      if(farms.size && !farms.has(l.farmerName)) return false;
      return true;
    });
    resultsCount.textContent = `${items.length} produce ${items.length===1?'item':'items'}`;
    if(!items.length){ const message=listings.length?'No produce matches these filters.':'No farmer listings yet. Listings added by farmers will appear here.'; grid.innerHTML = `<div class="consumer-empty">${I.search}<span>${message}</span></div>`; return; }
    grid.innerHTML = items.map(l => {
      const available=Math.max(0,+l.stockKg||0);
      const outOfStock=available===0;
      const qty=outOfStock?0:Math.max(1,Math.min(available,quantities.get(l.id)??1));
      quantities.set(l.id, qty);
      const photo = esc(l.image || productPhoto(l.product));
      const rawProductName = String(l.product ?? '');
      const productName = rawProductName ? rawProductName[0].toUpperCase() + rawProductName.slice(1) : '';
      return `
        <article class="consumer-product-card" data-product-id="${esc(l.id)}">
          <div class="consumer-product-gallery">
            <a class="consumer-product-image" href="#/listing?id=${encodeURIComponent(l.id)}"><img src="${photo}" alt="Fresh ${esc(l.product)} from ${esc(l.farmerName)}" /></a>
          </div>
          <button type="button" class="consumer-favourite ${favorites.has(l.id)?'is-favourite':''}" data-action="favourite" aria-label="${favorites.has(l.id)?'Remove from':'Add to'} favourites" aria-pressed="${favorites.has(l.id)}">♥</button>
          <div class="consumer-product-info">
            <h2><a href="#/listing?id=${encodeURIComponent(l.id)}">${esc(productName)}</a></h2>
            <div class="consumer-product-price"><small>₹</small><strong>${esc(l.pricePerKg)}</strong><span>/ kg</span></div>
            <div class="consumer-farm-line"><strong>${esc(l.farmerName)}</strong><span>|</span><span>${l.organic?'Organic':'Inorganic'}</span></div>
            <div class="consumer-size-line ${outOfStock?'is-out-of-stock':''}">${outOfStock?'Out of stock':`${esc(l.stockKg)} kg available`}</div>
            <div class="consumer-product-actions ${outOfStock?'is-out-of-stock':''}"><div class="consumer-quantity"><button type="button" data-action="decrease" aria-label="Decrease quantity" ${outOfStock?'disabled':''}>−</button><output>${qty}</output><button type="button" data-action="increase" aria-label="Increase quantity" ${outOfStock?'disabled':''}>+</button></div><div class="consumer-product-buttons"><button type="button" class="consumer-add-button" data-action="add" ${outOfStock?'disabled':''}><span>${outOfStock?'Out of stock':'Add to Cart'}</span></button><button type="button" class="consumer-buy-now" data-action="buy" ${outOfStock?'disabled':''}>Buy Now</button></div></div>
          </div>
        </article>`;
    }).join('');
  }
  [q,stockOnly,favoritesOnly].forEach(control=>control.addEventListener(control===q?'input':'change',paint));
  [categoryFilters,typeFilters,farmFilters].forEach(container=>container.addEventListener('change',paint));
  grid.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');
    if(!button) return;
    const card=button.closest('[data-product-id]');
    const id=card.dataset.productId;
    const listing=Store.getListings().find(item=>item.id===id);
    if(!listing) return;
    let qty=quantities.get(id)||0;
    if(button.dataset.action==='favourite'){
      if(favorites.has(id)) favorites.delete(id); else favorites.add(id);
      localStorage.setItem('agriGrowFavorites',JSON.stringify([...favorites]));
      paint();
    }else if(button.dataset.action==='increase'){
      quantities.set(id,Math.min(+listing.stockKg||0,qty+1)); paint();
    }else if(button.dataset.action==='decrease'){
      quantities.set(id,Math.max(1,qty-1)); paint();
    }else if(button.dataset.action==='add'){
      if(!Store.addToCart(id,qty)){ alert('The requested quantity is no longer available.'); paint(); return; }
      const cartTab=document.querySelector('.nav-tabs a[href="#/cart"] span:not(.ic)');
      if(cartTab)cartTab.textContent=`Cart (${Store.getCart().reduce((sum,item)=>sum+(+item.qtyKg||0),0)})`;
      showAppToast(`${listing.product||'Product'} added to cart successfully.`);
      paint();
    }else if(button.dataset.action==='buy'){
      if(Store.getUser()?.role!=='consumer'){go('#/login');return;}
      go(`#/listing?id=${encodeURIComponent(id)}&qty=${qty}`);
    }
  });
  paint();
}

function viewFarmer(){
  const u = Store.getUser();
  const mine = Store.getListings().filter(l => l.farmerId === u.id);
  const orderCount = Store.getOrders().filter(o => mine.some(l=>l.id===o.listingId)).length;
  const earnings = Store.getOrders().filter(o=>mine.some(l=>l.id===o.listingId)&&!['pending_payment','cancelled'].includes(o.status)).reduce((sum,o)=>sum+(+o.total||0),0);
  return withShell(`
    <div class="farmer-market-layout">
      <aside class="consumer-sidebar farmer-sidebar" aria-label="Manage your produce">
        <label class="consumer-side-search">${I.search}<input id="farmerSearch" type="search" placeholder="Search my produce" aria-label="Search my listings" /></label>
        <button class="farmer-add-button" type="button" onclick="openListingDialog()">${I.plus}<span>Add produce</span></button>
        <label class="consumer-toggle-row farmer-stock-toggle"><input id="farmerStockOnly" type="checkbox"/><span class="consumer-toggle"></span><span>In stock only</span></label>
        <details class="consumer-filter-section" open>
          <summary>Category</summary>
          <div class="consumer-filter-options" id="farmerCategoryFilters">
            ${FARMER_CATEGORY_OPTIONS.map(([label,value])=>`<label><input type="checkbox" data-farmer-category="${value}"/><span>${label}</span></label>`).join('')}
          </div>
        </details>
        <details class="consumer-filter-section">
          <summary>Product Type</summary>
          <div class="consumer-filter-options" id="farmerTypeFilters">
            <label><input type="checkbox" data-farmer-type="organic"/><span>Organic</span></label>
            <label><input type="checkbox" data-farmer-type="inorganic"/><span>Inorganic</span></label>
          </div>
        </details>
        <details class="consumer-filter-section">
          <summary>Farm</summary>
          <div class="farmer-sidebar-summary"><strong>${esc(u.name)}</strong><span>${mine.length} active listing${mine.length===1?'':'s'}</span><span>${orderCount} order${orderCount===1?'':'s'}</span><span>Sales &amp; earnings: ₹${earnings.toFixed(2)}</span></div>
        </details>
      </aside>
      <section class="consumer-catalog farmer-catalog" aria-label="Your produce listings">
        <div class="farmer-catalog-heading"><div><span class="consumer-kicker">YOUR FARM</span><h1>My produce</h1><p>Manage your active listings and stock.</p></div><span id="farmerListingCount" class="farmer-listing-count"></span></div>
        <div id="farmerGrid" class="consumer-grid farmer-grid"></div>
      </section>
    </div>
  `, 'home');
}
function bindFarmer(){
  const grid = document.getElementById('farmerGrid');
  const search = document.getElementById('farmerSearch');
  const stockOnly = document.getElementById('farmerStockOnly');
  const categoryFilters = document.getElementById('farmerCategoryFilters');
  const typeFilters = document.getElementById('farmerTypeFilters');
  const count = document.getElementById('farmerListingCount');
  const user = Store.getUser();
  function paint(){
    const listings=Store.getListings().filter(l=>l.farmerId===user.id);
    const term=search.value.trim().toLowerCase();
    const categories=[...categoryFilters.querySelectorAll('input:checked')].map(input=>input.dataset.farmerCategory);
    const types=[...typeFilters.querySelectorAll('input:checked')].map(input=>input.dataset.farmerType);
    const items=listings.filter(l=>{
      if(term && !`${l.product} ${l.village}`.toLowerCase().includes(term)) return false;
      if(stockOnly.checked && !(+l.stockKg>0)) return false;
      if(categories.length && !categories.includes(l.category || farmerCategoryOf(l.product))) return false;
      if(types.includes('organic') && !l.organic) return false;
      if(types.includes('inorganic') && l.organic) return false;
      return true;
    });
    count.textContent=`${items.length} shown · ${listings.length} total`;
    if(!items.length){
      const message=listings.length?'No listings match these filters.':'You have not listed any produce yet.';
      grid.innerHTML=`<div class="consumer-empty">${I.sprout}<span>${message}</span></div>`;
      return;
    }
    grid.innerHTML=items.map(l=>{
      const productName=String(l.product||'');
      const label=productName?productName[0].toUpperCase()+productName.slice(1):'';
      const image=l.image?`<img src="${esc(l.image)}" alt="${esc(label)}" />`:`<span class="farmer-product-emoji">${esc(l.emoji||'🥬')}</span>`;
      return `<article class="consumer-product-card farmer-product-card">
        <div class="consumer-product-gallery"><a class="consumer-product-image" href="#/listing?id=${encodeURIComponent(l.id)}">${image}</a></div>
        <div class="consumer-product-info">
          <h2><a href="#/listing?id=${encodeURIComponent(l.id)}">${esc(label)}</a></h2>
          <div class="consumer-product-price"><small>₹</small><strong>${esc(l.pricePerKg)}</strong><span>/ kg</span></div>
          <div class="consumer-farm-line"><strong>${esc(l.farmerName||user.name)}</strong><span>|</span><span>${l.organic?'Organic':'Inorganic'}</span></div>
          <div class="consumer-size-line">${+l.stockKg>0?`${esc(l.stockKg)} kg available`:'Out of stock'}</div>
          <div class="farmer-harvested-line">Harvested ${esc(fmtDate(l.harvestedOn))}</div>
          <div class="farmer-card-actions"><a class="farmer-view-button" href="#/listing?id=${encodeURIComponent(l.id)}">View listing</a><button class="farmer-remove-button" type="button" onclick="removeListing('${esc(l.id)}')" aria-label="Delete ${esc(label)} listing" title="Delete listing">${icon('trash')}</button><button class="farmer-view-button" type="button" onclick="openListingDialog('${esc(l.id)}')">Update product</button></div>
        </div>
      </article>`;
    }).join('');
  }
  search.addEventListener('input',paint);
  stockOnly.addEventListener('change',paint);
  categoryFilters.addEventListener('change',paint);
  typeFilters.addEventListener('change',paint);
  paint();
}
function removeListing(id){
  if(!confirm('Remove this listing? This cannot be undone.')) return;
  const user=Store.getUser();
  if(user?.role!=='farmer') return;
  if(!Store.removeListing(id,user.id)){ alert('This listing has order history and cannot be removed. Set its available quantity to 0 instead.'); return; }
  render();
}

function openListingDialog(listingId=''){
  const user=Store.getUser();
  if(user?.role!=='farmer') return;
  const existing=listingId?Store.getListings().find(l=>l.id===listingId&&l.farmerId===user.id):null;
  if(listingId&&!existing) return;
  const selectedCategory=existing?.category || (existing?farmerCategoryOf(existing.product):'');
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  back.innerHTML = `
    <div class="modal" onclick="event.stopPropagation()">
      <div style="display:flex;justify-content:space-between;align-items:center"><div class="h2 serif">${existing?'Update product':'Add produce'}</div><button onclick="this.closest('.modal-backdrop').remove()" style="width:32px;height:32px;border-radius:50%;background:var(--muted);display:grid;place-items:center">${I.x}</button></div>
      <form id="listForm" style="margin-top:18px;display:grid;gap:14px">
        <div>
          <label class="label">Photos of your produce</label>
          <div id="photos" style="display:flex;gap:8px;flex-wrap:wrap"></div>
          <input id="galleryPhotoInput" type="file" accept="image/*" multiple style="display:none" />
          <input id="cameraPhotoInput" type="file" accept="image/*" capture="environment" multiple style="display:none" />
        </div>
        <div><label class="label" for="listingCategory">Category</label><div class="farmer-category-select"><select class="input" id="listingCategory" name="category" required><option value="" disabled ${selectedCategory?'':'selected'}>Choose a category</option>${FARMER_CATEGORY_OPTIONS.map(([label,value])=>`<option value="${value}" ${selectedCategory===value?'selected':''}>${label}</option>`).join('')}</select></div></div>
        <div class="row">
          <div><label class="label" for="listingProduct">Product</label><input class="input" id="listingProduct" name="product" required placeholder="Tomato" value="${esc(existing?.product||'')}" /></div>
          <div><label class="label" for="listingType">Produce type</label><div class="farmer-category-select"><select class="input" id="listingType" name="organic" required><option value="" disabled ${existing?'':'selected'}>Choose type</option><option value="organic" ${existing?.organic?'selected':''}>Organic</option><option value="inorganic" ${existing&&!existing.organic?'selected':''}>Inorganic</option></select></div></div>
        </div>
        <div class="row">
          <div><label class="label">Price ₹/kg</label><input class="input" name="price" type="number" min="1" required value="${esc(existing?.pricePerKg??'')}" /></div>
          <div><label class="label">Mandi ₹/kg</label><input class="input" name="mandi" type="number" min="1" required value="${esc(existing?.marketPricePerKg??'')}" /></div>
        </div>
        <div class="row">
          <div><label class="label">Stock (kg)</label><input class="input" name="stock" type="number" min="${existing?'0':'1'}" required value="${esc(existing?.stockKg??'')}" /></div>
          <div><label class="label" for="harvestedDisplay">Harvested on</label><div class="harvest-date-wrap"><input class="input harvest-date-input" id="harvestedDisplay" type="text" readonly required placeholder="Choose a date" value="${existing?.harvestedOn?esc(new Date(`${existing.harvestedOn}T00:00:00`).toLocaleDateString()):''}" /><input id="harvestedValue" type="hidden" name="harvested" value="${esc(existing?.harvestedOn||'')}" /><button class="harvest-date-toggle" type="button" aria-label="Open calendar">${I.calendar}</button><div class="harvest-calendar" id="harvestCalendar" hidden></div></div></div>
        </div>
        ${existing?`<label class="farmer-out-of-stock-toggle"><input id="markOutOfStock" type="checkbox" ${+existing.stockKg<=0?'checked':''}/><span>Set this listing as out of stock</span></label>`:''}
        <button class="btn block lg" type="submit">${existing?'Save changes':'Publish listing'}</button>
      </form>
    </div>`;
  back.onclick = ()=>back.remove();
  document.body.appendChild(back);

  let photos=existing?.image?[existing.image]:[];
  function paintPhotos(){
    const wrap=back.querySelector('#photos');
    wrap.innerHTML=photos.map((photo,index)=>`<div class="photo-thumb"><img src="${photo}" alt="Produce photo"/><div class="x" data-i="${index}" role="button" tabindex="0" aria-label="Remove photo">${I.x}</div></div>`).join('')+
      `<div class="photo-empty" id="addGalleryPhoto" role="button" tabindex="0">${I.camera}<span>Choose from gallery</span></div>`+
      `<div class="photo-empty" id="addCameraPhoto" role="button" tabindex="0">${I.camera}<span>Take a photo</span></div>`;
    wrap.querySelectorAll('[data-i]').forEach(button=>{
      const remove=()=>{photos.splice(+button.dataset.i,1);paintPhotos();};
      button.onclick=remove;
      button.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();remove();}};
    });
    [['#addGalleryPhoto','#galleryPhotoInput'],['#addCameraPhoto','#cameraPhotoInput']].forEach(([buttonSelector,inputSelector])=>{
      const addPhoto=wrap.querySelector(buttonSelector),input=back.querySelector(inputSelector);
      addPhoto.onclick=()=>input.click();
      addPhoto.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();input.click();}};
    });
  }
  const handlePhotoSelection=event=>{
    [...event.target.files].forEach(file=>{
      const reader=new FileReader();
      reader.onload=loadEvent=>{photos.push(loadEvent.target.result);paintPhotos();};
      reader.readAsDataURL(file);
    });
    event.target.value='';
  };
  back.querySelector('#galleryPhotoInput').onchange=handlePhotoSelection;
  back.querySelector('#cameraPhotoInput').onchange=handlePhotoSelection;
  paintPhotos();

  const stockField=back.querySelector('[name="stock"]');
  const outOfStockToggle=back.querySelector('#markOutOfStock');
  if(outOfStockToggle){
    let restoredStock=Math.max(1,+stockField.value||1);
    const syncStock=()=>{
      if(outOfStockToggle.checked){
        if(!stockField.disabled&&+stockField.value>0)restoredStock=+stockField.value;
        stockField.value='0';
        stockField.disabled=true;
      }else{
        stockField.disabled=false;
        if(+stockField.value<=0)stockField.value=String(restoredStock);
      }
    };
    outOfStockToggle.addEventListener('change',syncStock);
    syncStock();
  }

  const dateInput=back.querySelector('#harvestedValue');
  const dateDisplay=back.querySelector('#harvestedDisplay');
  const calendar=back.querySelector('#harvestCalendar');
  const calendarToggle=back.querySelector('.harvest-date-toggle');
  let visibleMonth=dateInput.value?new Date(`${dateInput.value}T00:00:00`):new Date();
  const toDateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const formatDateKey=value=>value?new Date(`${value}T00:00:00`).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'';
  function paintCalendar(){
    const year=visibleMonth.getFullYear();
    const month=visibleMonth.getMonth();
    const firstDay=(new Date(year,month,1).getDay()+6)%7;
    const dayCount=new Date(year,month+1,0).getDate();
    const today=toDateKey(new Date());
    const days=Array.from({length:firstDay},()=>'<span class="harvest-calendar-blank" aria-hidden="true"></span>');
    for(let day=1;day<=dayCount;day++){
      const value=toDateKey(new Date(year,month,day));
      const classes=['harvest-calendar-day',value===dateInput.value?'is-selected':'',value===today?'is-today':''].filter(Boolean).join(' ');
      days.push(`<button class="${classes}" type="button" data-date="${value}" aria-pressed="${value===dateInput.value}">${day}</button>`);
    }
    calendar.innerHTML=`<div class="harvest-calendar-head"><button type="button" class="harvest-calendar-nav" data-month="-1" aria-label="Previous month">‹</button><strong>${visibleMonth.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</strong><button type="button" class="harvest-calendar-nav" data-month="1" aria-label="Next month">›</button></div><div class="harvest-calendar-weekdays">${['M','T','W','T','F','S','S'].map(day=>`<span>${day}</span>`).join('')}</div><div class="harvest-calendar-days">${days.join('')}</div><div class="harvest-calendar-foot"><button type="button" class="harvest-calendar-today">Today</button></div>`;
    calendar.querySelectorAll('[data-month]').forEach(button=>button.onclick=()=>{visibleMonth=new Date(year,month+Number(button.dataset.month),1);paintCalendar();});
    calendar.querySelectorAll('[data-date]').forEach(button=>button.onclick=()=>{
      dateInput.value=button.dataset.date;
      dateDisplay.value=formatDateKey(dateInput.value);
      dateInput.dispatchEvent(new Event('change',{bubbles:true}));
      calendar.hidden=true;
    });
    calendar.querySelector('.harvest-calendar-today').onclick=()=>{
      const todayDate=new Date();
      visibleMonth=new Date(todayDate.getFullYear(),todayDate.getMonth(),1);
      dateInput.value=toDateKey(todayDate);
      dateDisplay.value=formatDateKey(dateInput.value);
      calendar.hidden=true;
    };
  }
  paintCalendar();
  const toggleCalendar=()=>{calendar.hidden=!calendar.hidden; if(!calendar.hidden) paintCalendar();};
  calendarToggle.onclick=toggleCalendar;
  dateDisplay.onclick=toggleCalendar;
  dateDisplay.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleCalendar();}};
  back.addEventListener('click',event=>{if(!event.target.closest('.harvest-date-wrap')) calendar.hidden=true;});

  back.querySelector('#listForm').onsubmit = e=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const u = Store.getUser();
    const changes={
      farmerId: u.id, farmerName: u.name, farmName:u.farmName||'',farmerUpiId:u.upiId||'', village: u.village || 'Unknown',
      product: fd.get('product'),
      category: fd.get('category'),
      pricePerKg: +fd.get('price'), marketPricePerKg: +fd.get('mandi'),
      stockKg: outOfStockToggle?.checked?0:+fd.get('stock'), harvestedOn: fd.get('harvested'),
      organic: fd.get('organic') === 'organic',
      image: photos[0] || undefined
    };
    if(existing) Store.updateListing(existing.id,u.id,changes);
    else Store.addListing(changes);
    back.remove(); render();
  };
}

function viewListing(id, requestedQty=1){
  const l = Store.getListings().find(x => x.id === id);
  if(!l) return withShell(`<div class="empty">Listing not found.</div>`, null);
  const viewer = Store.getUser();
  const isOwner = viewer?.role === 'farmer' && viewer.id === l.farmerId;
  const available=Math.max(0,+l.stockKg||0);
  const initialQty=available?Math.max(1,Math.min(available,+requestedQty||1)):0;
  const productName = String(l.product || '');
  const productTitle = productName ? productName[0].toUpperCase() + productName.slice(1) : '';
  const village = String(l.village || '').trim();
  const origin = village && village.toLowerCase() !== 'unknown' ? ` · ${esc(village)}` : '';
  return withShell(`
    <a href="javascript:history.back()" class="muted" style="display:inline-flex;align-items:center;gap:6px;margin-bottom:18px">${I.arrowLeft}<span>Back</span></a>
    <div class="detail-grid">
      <div class="detail-img">
        ${l.image?`<img src="${l.image}" alt="${esc(l.product)}" />`:esc(l.emoji)}
      </div>
      <div>
        <div class="produce-detail-heading"><div><span class="consumer-kicker">PRODUCE DETAILS</span><h1 class="h1">${esc(productTitle)}</h1></div>${l.organic?'<span class="produce-type-badge is-organic">Organic</span>':''}</div>
        <div class="muted" style="margin-top:4px;font-size:11px">Product ID: ${esc(l.id)}</div>
        <div class="produce-origin">${I.pin}<span>${isOwner?'By you':`By ${esc(l.farmerName)}`}${isOwner?'':origin}</span></div>
        <div class="muted" style="display:flex;align-items:center;gap:6px;margin-top:4px">${I.calendar}Harvested ${fmtDate(l.harvestedOn)}</div>

        ${isOwner ? `
        <div class="card farmer-own-listing-details" style="margin-top:18px">
          <div style="display:flex;align-items:baseline;gap:8px"><div style="font-size:34px;font-weight:800;color:var(--primary)">₹${l.pricePerKg}</div><div class="muted">/kg</div><div class="strike" style="margin-left:auto">Mandi ₹${l.marketPricePerKg}</div></div>
          <div class="farmer-own-listing-meta"><span>Available quantity</span><strong>${esc(l.stockKg)} kg</strong></div>
          <div class="farmer-own-listing-meta"><span>Harvest date</span><strong>${fmtDate(l.harvestedOn)}</strong></div>
          <div class="farmer-own-listing-meta"><span>Produce type</span><strong>${l.organic?'Organic':'Inorganic'}</strong></div>
          <button class="btn" style="margin-top:12px" type="button" onclick="openListingDialog('${esc(l.id)}')">Update product</button>
        </div>
        ` : `<div class="card" style="margin-top:18px">
          <div style="display:flex;align-items:baseline;gap:8px">
            <div style="font-size:34px;font-weight:800;color:var(--primary)">₹${l.pricePerKg}</div>
            <div class="muted">/kg</div>
            <div class="strike" style="margin-left:auto">Mandi ₹${l.marketPricePerKg}</div>
          </div>
          <div style="margin-top:18px;display:flex;justify-content:space-between;align-items:center">
            <span class="muted">Quantity (kg)</span>
            <div class="qty">
              <button id="dec" ${available?'':'disabled'}>−</button>
              <span id="qty" style="font-weight:800;width:28px;text-align:center">${initialQty}</span>
              <button id="inc" ${available?'':'disabled'}>+</button>
            </div>
          </div>
          <div class="row" style="margin-top:14px">
            <div class="card" style="padding:12px;background:var(--muted);box-shadow:none;border:none"><div class="muted">Total</div><div id="total" style="font-weight:800;font-size:20px">₹${initialQty*l.pricePerKg}</div></div>
            <div class="card" style="padding:12px;background:rgba(78,169,104,.1);color:var(--leaf);box-shadow:none;border:none"><div style="opacity:.85;font-size:12px">You save</div><div id="save" style="font-weight:800;font-size:20px">₹${initialQty*(l.marketPricePerKg - l.pricePerKg)}</div></div>
          </div>
        </div>`}

        <div class="card" style="margin-top:12px;display:flex;align-items:center;gap:10px;font-size:13px">${I.shield}<span>Farmer account · ID #${esc(l.farmerId)}</span></div>
        <a class="card" href="#/trace?id=${l.id}" style="margin-top:10px;display:flex;align-items:center;gap:10px;font-size:13px">${I.scan}<span>View QR traceability</span></a>
        ${isOwner ? '' : (available?`<button id="buy" class="btn block lg" style="margin-top:20px">${icon('qr')}<span>Pay by QR · ₹<span id="totalBtn">${initialQty*l.pricePerKg}</span></span></button>`:`<button class="btn block lg" style="margin-top:20px" disabled>Out of stock</button>`)}
      </div>
    </div>
  `, null);
}
function bindListing(id, requestedQty=1){
  const l = Store.getListings().find(x => x.id === id);
  if(!l) return;
  const viewer = Store.getUser();
  if(viewer?.role === 'farmer' && viewer.id === l.farmerId) return;
  if(!(+l.stockKg>0))return;
  let qty = Math.max(1,Math.min(+l.stockKg,+requestedQty||1));
  const upd = ()=>{
    document.getElementById('qty').textContent = qty;
    document.getElementById('total').textContent = '₹' + (qty * l.pricePerKg);
    document.getElementById('totalBtn').textContent = qty * l.pricePerKg;
    document.getElementById('save').textContent = '₹' + (qty * (l.marketPricePerKg - l.pricePerKg));
  };
  document.getElementById('dec').onclick = ()=>{ qty = Math.max(1, qty-1); upd(); };
  document.getElementById('inc').onclick = ()=>{ qty = Math.min(l.stockKg, qty+1); upd(); };
  document.getElementById('buy')?.addEventListener('click',()=>{
    if(!Store.getUser()) return go('#/login');
    go(`#/checkout?id=${l.id}&qty=${qty}`);
  });
}

function viewCart(){
  const user=Store.getUser();
  const cart=Store.getCart();
  const items=cart.map(item=>({...item,listing:Store.getListings().find(l=>l.id===item.listingId)})).filter(item=>item.listing);
  if(!items.length) return withShell(`<div class="empty">${icon('cart')}<div style="margin-top:10px;font-weight:700;color:var(--fg)">Your cart is empty</div><a class="btn" style="margin-top:14px;display:inline-flex" href="#/consumer">Continue Shopping${icon('arrow')}</a></div>`, 'cart');
  const total=items.reduce((sum,item)=>sum+(+item.listing.pricePerKg)*(+item.qtyKg),0);
  return withShell(`<div class="page-head"><div><div class="h1 serif">My Cart</div><p class="muted">Review quantities before checkout.</p></div></div>
    <div style="display:grid;gap:12px;max-width:820px">${items.map(item=>`<article class="card" style="display:flex;align-items:center;gap:14px"><a href="#/listing?id=${encodeURIComponent(item.listing.id)}" style="font-weight:800;flex:1">${esc(item.listing.product)}</a><span class="muted">₹${esc(item.listing.pricePerKg)}/kg</span><label class="muted">Qty <input class="input" style="width:76px;display:inline-block" type="number" min="0" max="${esc(item.listing.stockKg)}" value="${esc(item.qtyKg)}" data-cart-qty="${esc(item.listing.id)}" /></label><strong>₹${(+item.listing.pricePerKg*+item.qtyKg).toFixed(2)}</strong><button class="btn ghost" data-cart-remove="${esc(item.listing.id)}">Remove</button></article>`).join('')}
    <div class="card" style="display:flex;align-items:center;justify-content:space-between"><strong>Total</strong><strong>₹${total.toFixed(2)}</strong></div><div style="display:flex;gap:10px"><a class="btn ghost" href="#/consumer">Continue Shopping</a><button id="cartCheckout" class="btn">Proceed to Checkout</button></div></div>`, 'cart');
}
function bindCart(){
  document.querySelectorAll('[data-cart-qty]').forEach(input=>input.onchange=()=>{
    const id=input.dataset.cartQty;
    if(!Store.setCartQty(id,input.value)){ alert('That quantity exceeds the available stock.'); }
    render();
  });
  document.querySelectorAll('[data-cart-remove]').forEach(button=>button.onclick=()=>{ Store.setCartQty(button.dataset.cartRemove,0); render(); });
  document.getElementById('cartCheckout')?.addEventListener('click',()=>go('#/checkout?cart=1'));
}

function viewCheckout(id, qty, cartMode=false){
  const u = Store.getUser();
  if(cartMode){
    const items=Store.getCart().map(item=>({...item,listing:Store.getListings().find(l=>l.id===item.listingId)})).filter(item=>item.listing);
    if(u?.role!=='consumer'||!items.length) return withShell(`<div class="empty">Your cart is empty or unavailable. <a href="#/cart">Review your cart</a></div>`, null);
    const total=items.reduce((sum,item)=>sum+item.qtyKg*item.listing.pricePerKg,0);
    const grouped=new Map();
    items.forEach(item=>{
      const key=item.listing.farmerUpiId||`missing:${item.listing.farmerId}`;
      const group=grouped.get(key)||{vpa:item.listing.farmerUpiId||'',name:item.listing.farmName||item.listing.farmerName,amount:0,items:[]};
      group.amount+=item.qtyKg*item.listing.pricePerKg;group.items.push(item);grouped.set(key,group);
    });
    const paymentGroups=[...grouped.values()];
    return withShell(`<div class="page-head"><div><div class="h1 serif">Checkout</div><p class="muted" style="margin-top:6px">${items.map(item=>`${esc(item.listing.product)} · ${esc(item.qtyKg)} kg`).join(' · ')}</p></div></div><div class="qr-wrap"><div style="font-weight:800;font-size:26px">₹${total.toFixed(2)}</div><p class="muted">Scan each farmer’s QR to pay them directly. Orders stay pending until the farmer confirms receipt.</p><div class="qr-payment-groups">${paymentGroups.map((group,index)=>`<section class="qr-payment-group"><div><strong>${esc(group.name)}</strong><div class="muted">${group.vpa?esc(group.vpa):'UPI ID not added by this farmer'}</div><b>₹${group.amount.toFixed(2)}</b></div>${group.vpa?`<canvas class="payment-qr" data-payment-qr="${esc(makeUpiPaymentLink(group.vpa,group.name,group.amount,`AgriGrow-cart-${index+1}`))}"></canvas>`:''}</section>`).join('')}</div><div class="divider"></div><button id="confirm" class="btn block lg" style="margin-top:18px">${icon('check')}<span>Place order requests</span></button></div>`, null);
  }
  const l = Store.getListings().find(x => x.id === id);
  if(!l || u?.role!=='consumer') return withShell(`<div class="empty">Listing not found.</div>`, null);
  qty = Math.max(1, +qty || 1);
  const total=qty*l.pricePerKg;
  const upiLink=l.farmerUpiId?makeUpiPaymentLink(l.farmerUpiId,l.farmName||l.farmerName,total,`AgriGrow-${l.id}`):'';
  return withShell(`
    <div class="page-head"><div><div class="h1 serif">Checkout</div><p class="muted" style="margin-top:6px">${esc(l.product)} · ${qty} kg · from ${esc(l.farmerName)}</p></div></div>
    <div class="qr-wrap">
      ${upiLink?`<canvas id="paymentQr" class="payment-qr" data-payment-qr="${esc(upiLink)}"></canvas><div class="muted">Paying ${esc(l.farmName||l.farmerName)} · ${esc(l.farmerUpiId)}</div>`:`<div class="muted">This farmer has not added a UPI ID yet. You can still request the order and arrange payment directly.</div>`}
      <div style="font-weight:800;font-size:26px;margin-top:12px">₹${total.toFixed(2)}</div>
      <div class="muted">After paying, place the order request. The farmer will confirm receipt before preparing it.</div>
      <div class="divider"></div>
      <button id="confirm" class="btn block lg" style="margin-top:18px">${icon('check')}<span>${upiLink?'I have paid — place order request':'Place order request'}</span></button>
    </div>
  `, null);
}
function bindCheckout(id, qty, cartMode=false){
  const user=Store.getUser();
  document.querySelectorAll('canvas[data-payment-qr]').forEach(canvas=>{
    if(window.QRCode?.toCanvas){try{QRCode.toCanvas(canvas,canvas.dataset.paymentQr,{width:180,margin:2,color:{dark:'#173d2a',light:'#fbf9f2'}});}catch{}}
  });
  if(cartMode){
    if(user?.role!=='consumer') return;
    const items=Store.getCart();
    document.getElementById('confirm').onclick=()=>{
      try{ Store.placeOrders(user,items); Store.clearCart(); go('#/orders'); }
      catch(error){ alert(error.message); go('#/cart'); }
    };
    return;
  }
  const l = Store.getListings().find(x => x.id === id);
  const u = Store.getUser();
  qty = Math.max(1, +qty || 1);
  document.getElementById('confirm').onclick = ()=>{
    try{ Store.placeOrder(u,l,qty); go('#/orders'); }
    catch(error){ alert(error.message); go(`#/listing?id=${encodeURIComponent(l.id)}`); }
  };
}

function viewOrders(){
  const u = Store.getUser();
  const all = Store.getOrders();
  let orders;
  if(u.role === 'farmer'){
    const myIds = new Set(Store.getListings().filter(l => l.farmerId === u.id).map(l => l.id));
    orders = all.filter(o => myIds.has(o.listingId));
  } else {
    orders = all.filter(o => o.consumerId === u.id);
  }
  if(!orders.length){
    return withShell(`<div class="empty">${I.package}<div style="margin-top:10px;font-weight:700;color:var(--fg)">No orders yet</div><div class="muted">Place your first farm-direct order.</div><a class="btn" style="margin-top:14px;display:inline-flex" href="#/consumer">Open marketplace${icon('arrow')}</a></div>`, 'orders');
  }
  return withShell(`
    <div class="page-head">
      <div>
      <div class="h1 serif">${u.role==='farmer'?'Manage Orders':'My Orders'}</div>
        ${u.role==='farmer'?`<p class="muted" style="margin-top:6px;display:flex;align-items:center;gap:6px">${I.shield}<span>Confirm received payments, then update each order as it is prepared and shipped.</span></p>`:''}
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px">
      ${orders.map(o => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
            <div style="font-weight:800">${esc(o.product)} · ${o.qtyKg} kg</div>
            <span class="status-pill status-${o.status}">${STATUS_LABEL[o.status]}</span>
          </div>
          <div class="muted" style="margin-top:4px">₹${o.total} · ${fmtDT(o.placedAt)}${u.role==='farmer'?` · ${esc(o.consumerName||'Consumer')}`:''}</div>
          ${u.role==='farmer'&&(o.consumerPhone||o.deliveryAddress)?`<div class="muted order-contact-details">${o.consumerPhone?`Phone: ${esc(o.consumerPhone)}`:''}${o.consumerPhone&&o.deliveryAddress?' · ':''}${o.deliveryAddress?`Deliver to: ${esc(o.deliveryAddress)}`:''}</div>`:''}
          <div style="margin-top:12px;display:flex;gap:8px">
            <a class="btn ghost" style="flex:1;padding:10px;font-size:13px" href="#/trace?id=${o.id}">${icon('scan')}<span>Track</span></a>
            ${u.role==='farmer' && o.status==='pending_payment' ? `<button class="btn" style="flex:1;padding:10px;font-size:13px" onclick="confirmPayment('${esc(o.id)}')">${icon('check')}<span>Confirm payment</span></button>` : ''}
            ${u.role==='farmer' && ['paid','scheduled','out_for_delivery'].includes(o.status) ? `<button class="btn" style="flex:1;padding:10px;font-size:13px" onclick="advance('${esc(o.id)}')">${icon('zap')}<span>${o.status==='paid'?'Prepare order':o.status==='scheduled'?'Mark as shipped':'Mark delivered'}</span></button>` : ''}
            ${u.role==='consumer' && o.status==='pending_payment' ? `<button class="btn ghost" style="padding:10px;font-size:13px" onclick="cancelOrder('${esc(o.id)}')">Cancel request</button>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `, 'orders');
}
function confirmPayment(id){ const user=Store.getUser(); if(user?.role!=='farmer') return; Store.confirmPayment(id,user.id); render(); }
function advance(id){ const user=Store.getUser(); if(user?.role!=='farmer') return; Store.advanceOrder(id,user.id); render(); }
function cancelOrder(id){ const user=Store.getUser(); if(user?.role!=='consumer') return; Store.cancelOrder(id,user.id); render(); }

function viewTrace(prefilledId){
  const id = prefilledId || '';
  const order = id ? Store.getOrders().find(o => o.id === id) : null;
  const listing = !order && id ? Store.getListings().find(l => l.id === id) : null;
  let body = '';
  if(order){
    const viewer=Store.getUser();
    const linkedListing=Store.getListings().find(l=>l.id===order.listingId);
    if(!viewer || (viewer.role==='consumer'&&viewer.id!==order.consumerId) || (viewer.role==='farmer'&&linkedListing?.farmerId!==viewer.id)) return withShell(`<div class="empty">No record found for that order.</div>`, null);
    body = `
      <div class="card">
        <div style="font-weight:800;font-size:16px">${esc(order.product)} · ${order.qtyKg} kg</div>
        <div class="muted">Order #${esc(order.id)} · <span class="status-pill status-${order.status}">${STATUS_LABEL[order.status]}</span></div>
        <div class="divider"></div>
        <div class="timeline">
          ${order.trace.map((t,i)=>`<div class="timeline-item ${i<order.trace.length?'done':''}"><div style="font-weight:700;font-size:14px">${esc(t.stage)}</div><div class="muted">${fmtDT(t.at)}</div></div>`).join('')}
        </div>
      </div>`;
  } else if(listing){
    const productName=String(listing.product||'');
    const productTitle=productName?productName[0].toUpperCase()+productName.slice(1):'';
    const village=String(listing.village||'').trim();
    const origin=village&&village.toLowerCase()!=='unknown'?` · ${esc(village)}`:'';
    const viewer=Store.getUser();
    const isOwner=viewer?.role==='farmer'&&viewer.id===listing.farmerId;
    body = `
      <div class="card trace-produce-card">
        <div class="produce-detail-heading"><div><span class="consumer-kicker">PRODUCE TRACE</span><h2>${esc(productTitle)}</h2></div>${listing.organic?'<span class="produce-type-badge is-organic">Organic</span>':''}</div>
        <div class="produce-origin">${I.pin}<span>${isOwner?'By you':`By ${esc(listing.farmerName)}`}${isOwner?'':origin}</span></div>
        <div class="divider"></div>
        <div class="timeline">
          <div class="timeline-item done"><div style="font-weight:700;font-size:14px">Harvested by ${esc(listing.farmerName)}</div><div class="muted">${fmtDate(listing.harvestedOn)}</div></div>
          <div class="timeline-item done"><div style="font-weight:700;font-size:14px">Listed on AgriGrow</div><div class="muted">${fmtDate(listing.harvestedOn)}</div></div>
          <div class="timeline-item"><div style="font-weight:700;font-size:14px">Awaiting purchase</div><div class="muted">—</div></div>
        </div>
      </div>`;
  } else if(id){
    body = `<div class="empty">No record found for ID <b>${esc(id)}</b>.</div>`;
  }
  return withShell(`
    <div class="page-head"><div><div class="h1 serif">Traceability</div><p class="muted" style="margin-top:6px">Enter an order ID or listing ID to see its full chain — harvest to delivery.</p></div></div>
    <form id="traceForm" class="search" style="margin-bottom:18px">${I.search}<input id="tid" placeholder="o-... or l-..." value="${esc(id)}" /><button class="btn" style="padding:9px 16px">Lookup</button></form>
    ${body}
  `, 'trace');
}
function bindTrace(){
  document.getElementById('traceForm').onsubmit = e=>{
    e.preventDefault();
    go('#/trace?id=' + encodeURIComponent(document.getElementById('tid').value.trim()));
  };
}

function viewProfile(){
  const user=Store.getUser();
  const isFarmer=user.role==='farmer';
  const picture=user.profilePicture?`<img src="${esc(user.profilePicture)}" alt="Profile picture"/>`:esc(user.name.trim()[0]||'A');
  return withShell(`
    <div class="profile-page">
      <header class="profile-page-heading"><div><span class="consumer-kicker">ACCOUNT SETTINGS</span><h1 class="h1 serif">My Profile</h1><p>Manage your account details and ${isFarmer?'farm information':'delivery address'}.</p></div><span class="profile-role-badge">${isFarmer?'Farmer account':'Consumer account'}</span></header>
      <div class="profile-content-grid">
        <section class="card profile-panel profile-account-panel">
          <div class="profile-panel-heading"><div><h2>Personal information</h2><p>Your contact details and account information.</p></div></div>
          <form id="profileForm" class="profile-edit-form">
            <div class="profile-edit-picture-row"><div id="profilePicturePreview" class="profile-edit-avatar">${picture}</div><div class="profile-edit-picture-actions"><div class="label">Profile picture</div><div class="profile-picture-action-buttons"><label class="btn ghost profile-picture-choose" for="profilePictureInput">Choose picture</label><input id="profilePictureInput" type="file" accept="image/*" /><button id="removeProfilePicture" class="btn ghost profile-picture-remove" type="button">Remove</button></div><small class="profile-field-note">Choose a clear headshot or farm photo.</small></div></div>
            <div class="profile-fields-grid">
              <label class="label">Full name<input class="input" name="name" required maxlength="80" autocomplete="name" value="${esc(user.name)}" /></label>
              <label class="label">Email address<input class="input" type="email" value="${esc(user.email)}" disabled /><small class="profile-field-note">Email cannot be changed here.</small></label>
              <label class="label">Phone number<input class="input" name="phone" type="tel" autocomplete="tel" maxlength="24" placeholder="Add a contact number" value="${esc(user.phone||'')}" /></label>
              ${isFarmer?`
                <label class="label">Farm name<input class="input" name="farmName" maxlength="100" autocomplete="organization" placeholder="Your farm name" value="${esc(user.farmName||'')}" /></label>
                <label class="label profile-field-wide">Farm location<input class="input" name="village" maxlength="100" autocomplete="address-level2" placeholder="Village, town, or district" value="${esc(user.village||'')}" /></label>
                <label class="label profile-field-wide">UPI ID for QR payments<input class="input" name="upiId" maxlength="100" autocomplete="off" placeholder="name@bank" value="${esc(user.upiId||'')}" /><small class="profile-field-note">Add your own UPI ID so buyers can pay you by QR.</small></label>
              `:`
                <label class="label profile-field-wide">Default delivery address<input class="input" name="address" maxlength="180" autocomplete="street-address" placeholder="House number, street, and area" value="${esc(user.address||'')}" /></label>
                <label class="label">City<input class="input" name="city" maxlength="80" autocomplete="address-level2" value="${esc(user.city||'')}" /></label>
                <label class="label">State<input class="input" name="state" maxlength="80" autocomplete="address-level1" value="${esc(user.state||'')}" /></label>
                <label class="label">Postal code<input class="input" name="postalCode" maxlength="12" autocomplete="postal-code" value="${esc(user.postalCode||'')}" /></label>
              `}
            </div>
            <p id="profileMessage" class="profile-form-message" role="status"></p>
            <div class="profile-form-actions"><button class="btn" type="submit">Save changes</button></div>
          </form>
        </section>
        <section class="card profile-panel profile-security-panel">
          <div class="profile-panel-heading"><div><h2>Password &amp; security</h2><p>Change the password you use to sign in.</p></div>${icon('shield','profile-panel-icon')}</div>
          <form id="passwordForm" class="profile-password-form">
            <label class="label">Current password<input class="input" name="currentPassword" type="password" autocomplete="current-password" required /></label>
            <label class="label">New password<input class="input" name="newPassword" type="password" autocomplete="new-password" minlength="8" required /><small class="profile-field-note">Use at least 8 characters.</small></label>
            <label class="label">Confirm new password<input class="input" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" required /></label>
            <p id="passwordMessage" class="profile-form-message" role="status"></p>
            <button class="btn ghost profile-password-submit" type="submit">Update password</button>
          </form>
        </section>
        <section class="card profile-panel profile-shortcuts-panel">
          <div class="profile-panel-heading"><div><h2>Quick links</h2><p>Jump back into your AgriGrow activity.</p></div></div>
          <a class="profile-shortcut-link" href="#/orders"><span>${icon('package')}<span>${isFarmer?'Manage orders':'My orders'}</span></span>${icon('arrow')}</a>
          <a class="profile-shortcut-link" href="${isFarmer?'#/farmer':'#/consumer'}"><span>${icon(isFarmer?'sprout':'cart')}<span>${isFarmer?'My products':'Shop products'}</span></span>${icon('arrow')}</a>
        </section>
      </div>
    </div>
  `, 'profile');
}
function bindProfile(){
  const form=document.getElementById('profileForm');
  const user=Store.getUser();
  const preview=document.getElementById('profilePicturePreview');
  const pictureInput=document.getElementById('profilePictureInput');
  const message=document.getElementById('profileMessage');
  let profilePicture=user.profilePicture||'';
  const paintPicture=()=>{preview.innerHTML=profilePicture?`<img src="${esc(profilePicture)}" alt="Profile picture"/>`:esc(user.name.trim()[0]||'A');};
  const resizePicture=file=>new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Could not read that image.'));
    reader.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error('Choose a supported image file.'));
      image.onload=()=>{
        const scale=Math.min(1,512/Math.max(image.naturalWidth,image.naturalHeight));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
        canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
        const context=canvas.getContext('2d');
        context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);
        context.drawImage(image,0,0,canvas.width,canvas.height);
        try{resolve(canvas.toDataURL('image/jpeg',.82));}catch{reject(new Error('Could not process that image.'));}
      };
      image.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
  pictureInput.onchange=async()=>{
    const file=pictureInput.files?.[0];
    if(!file)return;
    try{profilePicture=await resizePicture(file);paintPicture();message.textContent='Profile picture ready to save.';}
    catch(error){message.textContent=error.message;}
  };
  document.getElementById('removeProfilePicture').onclick=()=>{profilePicture='';pictureInput.value='';paintPicture();message.textContent='Profile picture will be removed when you save.';};
  form.onsubmit=event=>{
    event.preventDefault();
    const data=new FormData(form);
    try{
      Store.updateProfile({name:data.get('name'),phone:data.get('phone'),farmName:data.get('farmName'),village:data.get('village'),upiId:data.get('upiId'),address:data.get('address'),city:data.get('city'),state:data.get('state'),postalCode:data.get('postalCode'),profilePicture});
      render();
      document.getElementById('profileMessage').textContent='Your profile details have been saved.';
    }
    catch(error){ document.getElementById('profileMessage').textContent=error.message; }
  };
  const passwordForm=document.getElementById('passwordForm');
  passwordForm.onsubmit=async event=>{
    event.preventDefault();
    const data=new FormData(passwordForm);
    const next=data.get('newPassword');
    if(next!==data.get('confirmPassword')){document.getElementById('passwordMessage').textContent='The new passwords do not match.';return;}
    const button=passwordForm.querySelector('button[type="submit"]');
    const status=document.getElementById('passwordMessage');
    button.disabled=true;
    try{
      await Store.updatePassword(data.get('currentPassword'),next);
      passwordForm.reset();
      status.textContent='Your password has been updated.';
    }catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  };
}

// ---------- router ----------
function render(){
  const { path, params } = parseRoute();
  const u = Store.getUser();
  if(!reloadSplashPlayed){
    reloadSplashPlayed = true;
    app.innerHTML = `<section class="site-splash" role="status" aria-label="AgriGrow is opening"><img src="assets/agrigrow-favicon.png" alt="AgriGrow"/></section>`;
    window.setTimeout(()=>render(), 1350);
    return;
  }
  let html = '', tab = null, after = ()=>{};
  if(path === '/' || path === ''){
    if(u){ go(u.role === 'farmer' ? '#/farmer' : '#/consumer'); return; }
    html = viewLanding();
  } else if(path === '/login'){ html = viewLogin(); after = bindLogin; }
  else if(!u && path !== '/login'){ go('#/login'); return; }
  else if(path === '/farmer'){
    if(u.role !== 'farmer'){ go('#/consumer'); return; }
    html = viewFarmer(); tab = 'home'; after = bindFarmer;
  }
  else if(path === '/consumer'){
    if(u.role!=='consumer'){ go('#/farmer'); return; }
    html = viewConsumer(); tab='home'; after = bindConsumer;
  }
  else if(path === '/wishlist'){
    if(u.role!=='consumer'){ go('#/farmer'); return; }
    html = viewConsumer(true); tab='home'; after = ()=>bindConsumer(true);
  }
  else if(path === '/cart'){
    if(u.role!=='consumer'){ go('#/farmer'); return; }
    html = viewCart(); tab='cart'; after = bindCart;
  }
  else if(path === '/listing'){ html = viewListing(params.id,params.qty); after = ()=>bindListing(params.id,params.qty); }
  else if(path === '/checkout'){
    if(u.role!=='consumer'){ go('#/farmer'); return; }
    const cartMode=params.cart==='1';
    html = viewCheckout(params.id, params.qty, cartMode); after = ()=>bindCheckout(params.id, params.qty, cartMode);
  }
  else if(path === '/orders'){ html = viewOrders(); tab='orders'; }
  else if(path === '/trace'){ html = viewTrace(params.id); tab='trace'; after = bindTrace; }
  else if(path === '/profile'){ html = viewProfile(); tab='profile'; after=bindProfile; }
  else { html = withShell(`<div class="empty">404 — page not found. <a href="#/">Go home</a></div>`, null); }

  app.innerHTML = html;
  window.scrollTo(0,0);
  after();
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', render);
document.addEventListener('click',event=>{if(!event.target.closest('.profile-menu'))closeProfilePopover();});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeProfilePopover();});
window.go = go; window.signOut = signOut; window.openListingDialog = openListingDialog;
window.removeListing = removeListing; window.advance = advance; window.confirmPayment=confirmPayment; window.cancelOrder=cancelOrder;
window.toggleProfilePopover=toggleProfilePopover;
