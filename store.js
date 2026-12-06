// localStorage-backed store (mock backend) — .
const K = { user:'agrigrow.user', users:'agrigrow.users', listings:'agrigrow.listings', orders:'agrigrow.orders', cart:'agrigrow.cart' };

const SAMPLE_LISTING_IDS = new Set(['l1', 'l2', 'l3', 'l4', 'l5', 'l6']);
const SAMPLE_FARMER_IDS = new Set(['f-demo', 'f-2', 'f-3', 'f-4']);
const FARMER_CATEGORIES = new Set(['vegetables','fruit','herbs','grains']);

function read(k, fb){ try{ const v = localStorage.getItem(k); return v?JSON.parse(v):fb; }catch{return fb;} }
function write(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
function encodeBytes(bytes){ return btoa(String.fromCharCode(...new Uint8Array(bytes))); }
function decodeBytes(value){ return Uint8Array.from(atob(value), c=>c.charCodeAt(0)); }
async function hashPassword(password, saltBytes){
  if(!globalThis.crypto?.subtle) throw new Error('Secure password hashing is unavailable.');
  const salt = saltBytes || crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt, iterations:150000, hash:'SHA-256'}, key, 256);
  return { salt:encodeBytes(salt), hash:encodeBytes(bits) };
}
function userSession(user){
  const {passwordHash, passwordSalt, ...profile} = user;
  return profile;
}

const Store = {
  getUser(){ return read(K.user, null); },
  setUser(u){ write(K.user, u); },
  logout(){ localStorage.removeItem(K.user); },
  updateProfile(changes){
    const current=Store.getUser();
    if(!current) return null;
    const name=String(changes.name||'').trim();
    if(!name) throw new Error('Name is required.');
    const fields=current.role==='farmer'?['name','phone','farmName','village','upiId','profilePicture']:['name','phone','address','city','state','postalCode','profilePicture'];
    if(current.role==='farmer'&&String(changes.upiId||'').trim()&&!/^[\w.-]{2,100}@[\w.-]{2,60}$/.test(String(changes.upiId).trim())) throw new Error('Enter a valid UPI ID, such as name@bank.');
    const updated={...current,name};
    fields.forEach(key=>{if(Object.hasOwn(changes,key))updated[key]=String(changes[key]??'').trim();});
    const users=read(K.users,[]).map(user=>user.id===current.id&&user.role===current.role?{...user,...Object.fromEntries(fields.map(key=>[key,updated[key]||'']))}:user);
    write(K.users,users);
    Store.setUser(updated);
    if(current.role==='farmer') Store.saveListings(Store.getListings().map(l=>l.farmerId===current.id?{...l,farmerName:name,village:updated.village||l.village,farmName:updated.farmName||'',farmerUpiId:updated.upiId||''}:l));
    return updated;
  },
  async updatePassword(currentPassword,newPassword){
    const session=Store.getUser();
    if(!session) throw new Error('Sign in to update your password.');
    if(String(newPassword||'').length<8) throw new Error('Use at least 8 characters for the new password.');
    const users=read(K.users,[]);
    const index=users.findIndex(user=>user.id===session.id&&user.role===session.role);
    const user=users[index];
    if(!user?.passwordHash||!user.passwordSalt) throw new Error('Account password data is unavailable in this browser.');
    const current=await hashPassword(String(currentPassword||''),decodeBytes(user.passwordSalt));
    if(current.hash!==user.passwordHash) throw new Error('Current password does not match.');
    const next=await hashPassword(String(newPassword));
    users[index]={...user,passwordSalt:next.salt,passwordHash:next.hash};
    write(K.users,users);
    return true;
  },
  async loginWithEmail(email, password, role){
    const users = read(K.users, []);
    const normalizedEmail = email.trim().toLowerCase();
    const u = users.find(x => x.email?.toLowerCase() === normalizedEmail && x.role === role);
    if(!u || !u.passwordHash || !u.passwordSalt) return null;
    const result = await hashPassword(password, decodeBytes(u.passwordSalt));
    if(result.hash !== u.passwordHash) return null;
    const profile = userSession(u);
    Store.setUser(profile); return profile;
  },
  async createAccount(name, email, password, role){
    const users = read(K.users, []);
    const normalizedEmail = email.trim().toLowerCase();
    const existingIndex = users.findIndex(x => x.email?.toLowerCase() === normalizedEmail && x.role === role);
    const existing = existingIndex >= 0 ? users[existingIndex] : null;
    if(existing?.passwordHash) return null;
    const credentials = await hashPassword(password);
    const u = {
      ...(existing || {}),
      id:existing?.id || `${role[0]}-${Date.now()}`,
      name:name.trim(), email:normalizedEmail, phone:existing?.phone || '', role,
      village:existing?.village || '', passwordSalt:credentials.salt, passwordHash:credentials.hash
    };
    if(existingIndex >= 0) users[existingIndex] = u;
    else users.push(u);
    write(K.users, users);
    const profile = userSession(u);
    Store.setUser(profile);
    return profile;
  },
  getListings(){
    const listings = read(K.listings, []);
    const realListings = listings.filter(l => !SAMPLE_LISTING_IDS.has(l.id) && !SAMPLE_FARMER_IDS.has(l.farmerId));
    if(realListings.length !== listings.length) write(K.listings, realListings);
    const orders = read(K.orders, []);
    const realOrders = orders.filter(o => !SAMPLE_LISTING_IDS.has(o.listingId));
    if(realOrders.length !== orders.length) write(K.orders, realOrders);
    return realListings;
  },
  saveListings(l){ write(K.listings, l); },
  addListing(l){
    const user=Store.getUser();
    if(!user||user.role!=='farmer'||l.farmerId!==user.id) throw new Error('Sign in as the listing owner to publish produce.');
    if(!FARMER_CATEGORIES.has(l.category)) throw new Error('Choose a category for this produce.');
    const all=Store.getListings();
    const next={...l,id:`l-${Date.now()}-${Math.random().toString(36).slice(2,7)}`};
    Store.saveListings([next,...all]);
    return next;
  },
  updateListing(id, farmerId, changes){
    const user=Store.getUser();
    if(user?.role!=='farmer'||user.id!==farmerId) return null;
    const listings=Store.getListings();
    const current=listings.find(l=>l.id===id && l.farmerId===farmerId);
    if(!current) return null;
    if(Object.hasOwn(changes,'category')&&!FARMER_CATEGORIES.has(changes.category)) return null;
    const allowed=['product','emoji','category','farmName','farmerUpiId','pricePerKg','marketPricePerKg','stockKg','harvestedOn','organic','image'];
    const updated={...current};
    allowed.forEach(key=>{ if(Object.hasOwn(changes,key)) updated[key]=changes[key]; });
    Store.saveListings(listings.map(l=>l.id===id?updated:l));
    return updated;
  },
  removeListing(id, farmerId){
    const listing=Store.getListings().find(l=>l.id===id);
    const user=Store.getUser();
    if(!listing || user?.role!=='farmer' || user.id!==farmerId || listing.farmerId!==farmerId) return false;
    if(Store.getOrders().some(order=>order.listingId===id)) return false;
    Store.saveListings(Store.getListings().filter(l=>l.id!==id));
    const cartKeys=[];
    for(let index=0;index<localStorage.length;index++){
      const key=localStorage.key(index);
      if(key?.startsWith(`${K.cart}.`)) cartKeys.push(key);
    }
    cartKeys.forEach(key=>write(key,read(key,[]).filter(item=>item.listingId!==id)));
    Store.saveCart(Store.getCart().filter(item=>item.listingId!==id));
    return true;
  },
  getCart(){ const u=Store.getUser(); return read(u?`${K.cart}.${u.id}`:K.cart, []); },
  saveCart(cart){ const u=Store.getUser(); write(u?`${K.cart}.${u.id}`:K.cart, cart); },
  addToCart(listingId, qtyKg=1){
    if(Store.getUser()?.role!=='consumer') return false;
    const listing=Store.getListings().find(l=>l.id===listingId);
    if(!listing || !(+listing.stockKg>0) || !(+qtyKg>0)) return false;
    const cart=Store.getCart();
    const existing=cart.find(item=>item.listingId===listingId);
    const nextQty=(existing?.qtyKg||0)+(+qtyKg);
    if(nextQty>+listing.stockKg) return false;
    Store.saveCart(existing?cart.map(item=>item.listingId===listingId?{...item,qtyKg:nextQty}:item):[...cart,{listingId,qtyKg:nextQty}]);
    return true;
  },
  setCartQty(listingId, qtyKg){
    if(Store.getUser()?.role!=='consumer') return false;
    const listing=Store.getListings().find(l=>l.id===listingId);
    if(!listing) { Store.saveCart(Store.getCart().filter(i=>i.listingId!==listingId)); return false; }
    const qty=Math.floor(+qtyKg);
    if(qty<=0){ Store.saveCart(Store.getCart().filter(i=>i.listingId!==listingId)); return true; }
    if(qty>+listing.stockKg) return false;
    Store.saveCart(Store.getCart().map(i=>i.listingId===listingId?{...i,qtyKg:qty}:i));
    return true;
  },
  clearCart(){ Store.saveCart([]); },
  getOrders(){
    const orders = read(K.orders, []);
    const realOrders = orders.filter(o => !SAMPLE_LISTING_IDS.has(o.listingId));
    if(realOrders.length !== orders.length) write(K.orders, realOrders);
    return realOrders;
  },
  saveOrders(o){ write(K.orders, o); },
  placeOrders(consumer, items){
    const current=Store.getUser();
    if(!consumer || consumer.role!=='consumer' || current?.role!=='consumer' || consumer.id!==current.id || !Array.isArray(items) || !items.length) throw new Error('A consumer account and cart items are required.');
    const listings=Store.getListings();
    const requested=new Map();
    items.forEach(item=>requested.set(item.listingId,(requested.get(item.listingId)||0)+Math.floor(+item.qtyKg)));
    const validated=[...requested].map(([listingId,qtyKg])=>{
      const listing=listings.find(l=>l.id===listingId);
      if(!listing || !(qtyKg>0) || qtyKg>+listing.stockKg) throw new Error('A produce listing changed or no longer has enough stock. Review your cart.');
      return {listing,qtyKg};
    });
    const orders = Store.getOrders();
    const now = new Date().toISOString();
    const created=validated.map(({listing,qtyKg},index)=>({
      id:`o-${Date.now()}-${index}-${Math.random().toString(36).slice(2,6)}`, consumerId:consumer.id, consumerName:consumer.name,
      consumerPhone:consumer.phone||'', deliveryAddress:[consumer.address,consumer.city,consumer.state,consumer.postalCode].filter(Boolean).join(', '),
      listingId:listing.id, product:listing.product, qtyKg,
      total:Math.round(qtyKg * listing.pricePerKg), status:'pending_payment', placedAt:now,
      trace:[
        {stage:`Harvested by ${listing.farmerName}`,at:listing.harvestedOn},
        {stage:'Listed on AgriGrow',at:listing.harvestedOn},
        {stage:'Order placed; payment awaiting farmer verification',at:now}
      ]
    }));
    Store.saveOrders([...created,...orders]);
    const ordered=new Map(validated.map(({listing,qtyKg})=>[listing.id,qtyKg]));
    Store.saveListings(listings.map(l=>ordered.has(l.id)?{...l,stockKg:Math.max(0,+l.stockKg-ordered.get(l.id))}:l));
    return created;
  },
  placeOrder(consumer, listing, qtyKg){ return Store.placeOrders(consumer,[{listingId:listing.id,qtyKg}])[0]; },
  confirmPayment(id, farmerId){
    const user=Store.getUser();
    if(user?.role!=='farmer'||user.id!==farmerId) return null;
    const orders=Store.getOrders();
    const order=orders.find(o=>o.id===id);
    const listing=order && Store.getListings().find(l=>l.id===order.listingId);
    if(!order || !listing || listing.farmerId!==farmerId || order.status!=='pending_payment') return null;
    const now=new Date().toISOString();
    const updated={...order,status:'paid',trace:[...order.trace,{stage:'Payment received and verified by farmer',at:now}]};
    Store.saveOrders(orders.map(o=>o.id===id?updated:o));
    return updated;
  },
  cancelOrder(id, consumerId){
    const user=Store.getUser();
    if(user?.role!=='consumer'||user.id!==consumerId) return null;
    const orders=Store.getOrders();
    const order=orders.find(o=>o.id===id);
    if(!order||order.consumerId!==consumerId||order.status!=='pending_payment') return null;
    const now=new Date().toISOString();
    const updated={...order,status:'cancelled',trace:[...order.trace,{stage:'Order request cancelled by consumer',at:now}]};
    Store.saveOrders(orders.map(o=>o.id===id?updated:o));
    const listings=Store.getListings().map(l=>l.id===order.listingId?{...l,stockKg:(+l.stockKg||0)+(+order.qtyKg||0)}:l);
    Store.saveListings(listings);
    return updated;
  },
  advanceOrder(id, farmerId){
    const user=Store.getUser();
    if(user?.role!=='farmer'||user.id!==farmerId) return null;
    const order=Store.getOrders().find(o=>o.id===id);
    const listing=order&&Store.getListings().find(l=>l.id===order.listingId);
    if(!order||!listing||listing.farmerId!==farmerId) return null;
    const flow = ['paid','scheduled','out_for_delivery','delivered'];
    const stageMap = { paid:'Payment received', scheduled:'Delivery scheduled', out_for_delivery:'Out for delivery', delivered:'Delivered to consumer' };
    const next = Store.getOrders().map(o => {
      if(o.id !== id || o.status==='pending_payment') return o;
      const idx = flow.indexOf(o.status);
      if(idx < 0 || idx >= flow.length - 1) return o;
      const status = flow[idx + 1];
      return { ...o, status, trace:[...o.trace, { stage: stageMap[status], at: new Date().toISOString() }] };
    });
    Store.saveOrders(next);
    return next.find(o => o.id === id) || null;
  }
};
