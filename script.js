
// Tobinu POS Full - script.js
const fmt = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n||0);
const uid = ()=>Math.random().toString(36).slice(2,9);
const LS = { get(k,d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d }catch{ return d } }, set(k,v){ localStorage.setItem(k, JSON.stringify(v)) } };

const defaultProducts = [
  {id:uid(), name:"Americano", price:15000, cat:"Coffee", desc:"Hot/Ice", img:"assets/menu/americano.jpg", available:true},
  {id:uid(), name:"Cappuccino", price:22000, cat:"Coffee", desc:"Hot/Ice", img:"assets/menu/latte.jpg", available:true},
  {id:uid(), name:"Latte", price:24000, cat:"Coffee", desc:"Hot/Ice", img:"assets/menu/latte.jpg", available:true},
  {id:uid(), name:"Es Kopi Susu", price:18000, cat:"Coffee", desc:"Signature", img:"assets/menu/latte.jpg", available:true},
  {id:uid(), name:"Matcha Latte", price:23000, cat:"Tea & Latte", desc:"Popular", img:"assets/menu/matcha.jpg", available:true},
  {id:uid(), name:"French Fries", price:16000, cat:"Snack", desc:"Crispy", img:"assets/menu/fries.jpg", available:true},
  {id:uid(), name:"Pokat jelly", price:25000, cat:"Smoothies", desc:"Signature bowl", img:"assets/menu/pokat.jpg", available:true},
];

let state = {
  products: LS.get('tb_products', defaultProducts),
  cart: LS.get('tb_cart', []),
  mode: LS.get('tb_mode','customer') // customer or kasir
};

function $(q){ return document.querySelector(q); }
const productsEl = $('#products'), cartEl = $('#cart'), searchEl = $('#search'), catSel = $('#sel-category');

// Branding
function applyBrand(){
  const logo = LS.get('tb_logo', 'assets/logo.png');
  $('#logoImg').src = logo;
  const bg = LS.get('tb_bg_image', null);
  const bgc = LS.get('tb_bg_color','');
  if(bg) document.body.style.background = `#0f1115 url('${bg}') center/cover fixed no-repeat`;
  else if(bgc) document.body.style.background = bgc;
  else document.body.style.background = `#0f1115 url('assets/bg.jpg') center/cover fixed no-repeat`;
  const lp = $('#logoPreview'); if(lp) lp.src = logo;
  const bp = $('#bgPreview'); if(bp) bp.style.backgroundImage = `url('${bg || 'assets/bg.jpg'}')`;
}

// categories
function loadCategories(){
  const cats = ['all', ...new Set(state.products.map(p=>p.cat||'Others'))];
  catSel.innerHTML = cats.map(c=>`<option value="${c}">${c==='all'?'Semua':c}</option>`).join('');
  renderProducts();
}

// products render with quick-add and click to open modal
function renderProducts(){
  const q = searchEl.value.trim().toLowerCase();
  const cat = catSel.value || 'all';
  let list = state.products.filter(p=>p.available !== false);
  if(cat!=='all') list = list.filter(p=>p.cat===cat);
  if(q) list = list.filter(p=> p.name.toLowerCase().includes(q) || (p.desc||'').toLowerCase().includes(q));
  productsEl.innerHTML = list.map(p=>`
    <div class="prod" data-id="${p.id}">
      <div class="thumb">${p.img?`<img src="${p.img}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;border-radius:6px">`:`<div style="padding:20px">No Image</div>`}</div>
      <div class="name">${p.name}</div>
      <div class="meta">${p.cat} • ${fmt(p.price)}</div>
      <div style="display:flex;gap:6px;margin-top:8px">
        <button class="btn quick" data-id="${p.id}">+</button>
        <button class="btn edit" data-id="${p.id}">Edit</button>
      </div>
    </div>`).join('');
  // attach events
  productsEl.querySelectorAll('.prod').forEach(el=> el.addEventListener('click', (e)=>{
    const id = el.dataset.id;
    openItemModal(state.products.find(p=>p.id===id));
  }));
  productsEl.querySelectorAll('.prod .quick').forEach(b=> b.addEventListener('click', (e)=>{
    e.stopPropagation();
    const id = b.dataset.id; const prod = state.products.find(p=>p.id===id);
    addToCart({...prod, qty:1});
  }));
  productsEl.querySelectorAll('.prod .edit').forEach(b=> b.addEventListener('click', (e)=>{
    e.stopPropagation();
    const id = b.dataset.id; openEditProduct(id);
  }));
}

// CART logic
function saveState(){ LS.set('tb_products', state.products); LS.set('tb_cart', state.cart); LS.set('tb_mode', state.mode); }
function addToCart(p){
  const ex = state.cart.find(i=>i.id===p.id && !i.opt);
  if(ex) ex.qty += p.qty||1; else state.cart.push({id:p.id,name:p.name,price:p.price,qty:p.qty||1,opt:p.opt||null});
  saveState(); renderCart();
}
function renderCart(){
  cartEl.innerHTML = state.cart.map((it,idx)=>`<div class="cart-item"><div style="flex:1"><strong>${it.name}</strong><div class="muted">${it.opt?it.opt:''}</div></div><div style="text-align:right"><div>${fmt(it.price*it.qty)}</div><div style="display:flex;gap:6px;margin-top:6px"><button class="btn" data-act="dec" data-idx="${idx}">-</button><div style="padding:4px 8px">${it.qty}</div><button class="btn" data-act="inc" data-idx="${idx}">+</button><button class="btn" data-act="rm" data-idx="${idx}">Hapus</button></div></div></div>`).join('') || '<div class="muted" style="padding:12px">Keranjang kosong</div>';
  cartEl.querySelectorAll('[data-act]').forEach(b=> b.addEventListener('click', e=>{
    const idx = Number(b.dataset.idx); const act = b.dataset.act; if(act==='inc') state.cart[idx].qty++; if(act==='dec') state.cart[idx].qty = Math.max(1,state.cart[idx].qty-1); if(act==='rm') state.cart.splice(idx,1); saveState(); renderCart();
  }));
  recalc();
}
function recalc(){
  const subtotal = state.cart.reduce((s,i)=>s + i.qty*i.price,0);
  const tax = Math.round(subtotal*0.10); const svc = Math.round(subtotal*0.05);
  const total = subtotal + tax + svc;
  $('#subtot').textContent = fmt(subtotal); $('#tax').textContent = fmt(tax); $('#svc').textContent = fmt(svc); $('#disc').textContent = fmt(0); $('#total').textContent = fmt(total);
  $('#change').textContent = fmt(Math.max(0, Number($('#payAmt').value||0) - total));
  return {subtotal,tax,svc,total};
}

// item modal (customer view)
function openItemModal(p){
  if(!p) return;
  $('#dlgImg').src = p.img || 'assets/menu/americano.jpg';
  $('#dlgName').textContent = p.name;
  $('#dlgDesc').textContent = p.desc || '';
  $('#dlgPrice').textContent = fmt(p.price);
  // populate options
  const size = $('#optSize'); size.innerHTML = `<option>Regular</option><option>Large</option>`;
  $('#dlg').dataset.id = p.id;
  $('#dlgItem').showModal();
}
document.getElementById('dlgClose').onclick = ()=> $('#dlgItem').close();
document.getElementById('dlgAdd').onclick = ()=>{
  const id = $('#dlgItem').dataset.id; const prod = state.products.find(p=>p.id===id);
  const opt = `${$('#optSize').value} / ${$('#optSugar').value} / ${$('#optTop').value}`;
  addToCart({id:prod.id, name:prod.name, price:prod.price, qty:1, opt});
  $('#dlgItem').close();
};
document.getElementById('dlgQuick').onclick = ()=>{
  const id = $('#dlgItem').dataset.id; const prod = state.products.find(p=>p.id===id);
  addToCart({id:prod.id, name:prod.name, price:prod.price, qty:1});
  $('#dlgItem').close();
};

// product editor
function openEditProduct(id){
  const p = state.products.find(x=>x.id===id);
  $('#prodTitle').textContent = 'Edit Produk'; $('#pname').value = p.name; $('#pprice').value = p.price; $('#pcat').value = p.cat; $('#pdesc').value = p.desc; $('#dlgProduct').dataset.edit = id; $('#dlgProduct').showModal();
}
document.getElementById('btn-add-product').onclick = ()=>{ $('#prodTitle').textContent='Tambah Produk'; $('#productForm').reset(); delete $('#dlgProduct').dataset.edit; $('#dlgProduct').showModal(); };
document.getElementById('pCancel').onclick = (e)=>{ e.preventDefault(); $('#dlgProduct').close(); };
document.getElementById('pSave').onclick = async (e)=>{
  e.preventDefault();
  const name = $('#pname').value.trim(); const price = Number($('#pprice').value||0); const cat = $('#pcat').value.trim(); const desc = $('#pdesc').value.trim();
  const file = $('#pimg').files[0]; let dataUrl = null;
  if(file){ dataUrl = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(file); }); }
  if(!name||!price) return alert('Nama & harga wajib');
  if($('#dlgProduct').dataset.edit){ const id = $('#dlgProduct').dataset.edit; const p = state.products.find(x=>x.id===id); p.name=name; p.price=price; p.cat=cat; p.desc=desc; if(dataUrl) p.img=dataUrl; }
  else { state.products.push({id:uid(), name, price, cat, desc, img:dataUrl, available:true}); }
  saveState(); loadCategories(); renderProducts(); $('#dlgProduct').close();
};

// settings
document.getElementById('btn-settings').onclick = ()=>{ applyBrand(); $('#dlgSettings').showModal(); };
document.getElementById('sClose').onclick = ()=> $('#dlgSettings').close();
document.getElementById('sSave').onclick = async ()=>{
  const lf = $('#logoFile').files[0], bf = $('#bgFile').files[0]; if(lf){ const ld = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(lf); }); LS.set('tb_logo', ld); } if(bf){ const bd = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(bf); }); LS.set('tb_bg_image', bd); } LS.set('tb_bg_color', $('#bgColor').value.trim()); applyBrand(); $('#dlgSettings').close(); saveState();
};

// switch mode: customer/employee
document.getElementById('btn-mode').onclick = ()=>{
  state.mode = state.mode === 'customer' ? 'kasir' : 'customer'; LS.set('tb_mode', state.mode); updateModeUI();
};
function updateModeUI(){
  $('#btn-mode').textContent = state.mode === 'customer' ? 'Switch: Customer' : 'Switch: Kasir';
  if(state.mode==='customer'){ document.querySelectorAll('.edit').forEach(b=>b.style.display='none'); $('#btn-add-product').style.display='none'; }
  else { document.querySelectorAll('.edit').forEach(b=>b.style.display='inline-block'); $('#btn-add-product').style.display='inline-block'; }
}

// export CSV / receipts
document.getElementById('btn-export').onclick = ()=>{
  const rows=[['time','id','item','qty','price','total']];
  const key = 'tb_sales_'+ new Date().toISOString().slice(0,10);
  const arr = LS.get(key,[]);
  arr.forEach(r=> r.items.forEach(it=> rows.push([r.time, r.id, it.name, it.qty, it.price, it.qty*it.price])));
  const csv = rows.map(r=>r.join(',')).join('\n'); const blob=new Blob([csv],{type:'text/csv'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='sales.csv'; a.click();
};

// checkout
document.getElementById('btn-charge').onclick = ()=>{
  if(state.cart.length===0) return alert('Keranjang kosong');
  const sums = recalc(); const payType = $('#paytype').value; const payAmt = Number($('#payAmt').value||0);
  if(payType==='Cash' && payAmt < sums.total && !confirm('Uang kurang, lanjut?')) return;
  const receipt = { id: uid(), time: new Date().toLocaleString(), items: state.cart.map(i=>({name:i.name,qty:i.qty,price:i.price})), ...sums, payType };
  // save to daily sales
  const key = 'tb_sales_'+ new Date().toISOString().slice(0,10); const arr = LS.get(key,[]); arr.push(receipt); LS.set(key,arr);
  state.cart = []; saveState(); renderCart(); alert('Transaksi sukses'); 
};

// init
applyBrand(); loadCategories(); renderProducts(); renderCart(); updateModeUI();

// PWA service worker register
if('serviceWorker' in navigator){ navigator.serviceWorker.register('service-worker.js').catch(()=>{}); }
