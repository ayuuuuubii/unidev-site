const {load,save,escape:html,notify} = Demo
const products = [
  {id:"trench",brand:"Atelier Noura",name:"Trench ceinturé",size:"M",city:"Casablanca",seller:"Salma",condition:"Très bon état",note:"Laine olive, doublure satinée et ceinture d’origine. Un léger pli au revers gauche.",price:2450},
  {id:"knit",brand:"Maison Alix",name:"Maille torsadée",size:"S",city:"Lyon",seller:"Inès",condition:"Excellent état",note:"Cachemire écru à torsades épaisses. Porté deux fois, sans boulochage visible.",price:1580},
  {id:"bag",brand:"Rue Sienne",name:"Sac boucle laiton",size:"Unique",city:"Rabat",seller:"Dina",condition:"Patine visible",note:"Cuir bordeaux et boucle en laiton. Patine souple et petites marques sur le rabat.",price:1890},
  {id:"trousers",brand:"Maison Alix",name:"Pantalon à plis",size:"L",city:"Paris",seller:"Camille",condition:"Très bon état",note:"Laine anthracite, doubles plis et coupe ample. Ourlets d’origine conservés.",price:1250}
]
const key = "unidev-second-row-v1"
const state = load(key,{saved:[],bag:[],orders:[],currency:"MAD"})
const lookup = id => products.find(p=>p.id === id)
const owned = id => state.orders.some(order=>order.items.includes(id))
const main = document.querySelector("main")
let query = "", size = ""
const number = new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2})
const money = dh => number.format(state.currency === "EUR" ? dh/10 : dh) + (state.currency === "EUR" ? " €" : " DH")
const photo = p => `images/${p.id}.webp`
function heart(p) {
  const saved=state.saved.includes(p.id)
  return `<button class="heart" data-fav="${p.id}" aria-pressed="${saved}" aria-label="Favori · ${p.name}">${saved ? "♥" : "♡"}</button>`
}
function cards(items) {
  if (!items.length) return '<p class="empty">Aucune pièce ici pour le moment.</p>'
  return '<div class="grid">' + items.map(p=>`<article class="product"><a href="#piece/${p.id}"><img width="480" height="600" src="${photo(p)}" alt="${p.name} · ${p.brand}"><p class="kicker">${p.brand}</p><h3>${p.name}</h3><p class="meta">Taille ${p.size} · ${p.city}</p><strong>${owned(p.id) ? "Vendue" : money(p.price)}</strong></a>${heart(p)}</article>`).join("")+'</div>'
}
function currencyPicker() {
  return `<label>Devise<select id="currency"><option value="MAD" ${state.currency==="MAD"?"selected":""}>MAD · Dirham</option><option value="EUR" ${state.currency==="EUR"?"selected":""}>EUR · Euro</option></select></label>`
}
function updateCatalog() {
  const term = query.toLocaleLowerCase("fr").trim()
  const items = products.filter(p=>(!size || p.size===size) && [p.name,p.brand,p.city].some(v=>v.toLocaleLowerCase("fr").includes(term)))
  document.querySelector("#results").innerHTML = items.length ? cards(items) : '<p class="empty">Aucun résultat pour cette recherche.</p><button data-clear>Effacer les filtres</button>'
}
function collection() {
  main.innerHTML = `<section class="spread"><div class="story"><p class="kicker">Édition hiver · 2026</p><h1>L’archive<br><em>d’hiver.</em></h1><a class="button primary" href="#piece/trench">Voir le trench ↗</a></div><div class="hero-photo" role="img" aria-label="Trench olive porté dans une cour de Casablanca"></div></section>
  <div class="shelf between"><h2>Pièces de collection</h2>${currencyPicker()}</div>
  <div class="searchbar"><label>Rechercher<input type="search" id="query" placeholder="Pièce, maison, ville…" value="${html(query)}"></label><label>Taille<select id="size"><option value="">Toutes</option>${["S","M","L","Unique"].map(s=>`<option ${s===size?"selected":""}>${s}</option>`).join("")}</select></label></div><section id="results" aria-label="Résultats"></section>
  ${state.currency==="EUR"?'<p class="empty">Conversion de démonstration · 1 € = 10 DH.</p>':""}`
  updateCatalog()
}
function detail(p) {
  const inBag = state.bag.includes(p.id)
  main.innerHTML = `<a class="back" href="#collection">← Collection</a><article class="detail"><img src="${photo(p)}" alt="${p.name} de ${p.brand}"><div class="detail-copy"><p class="kicker">${p.brand}</p><h1>${p.name}</h1><p class="price">${money(p.price)}</p><p>${p.note}</p>
  <dl class="facts"><div><dt>Taille de cette pièce</dt><dd>${p.size}</dd></div><div><dt>Condition</dt><dd>${p.condition}</dd></div><div><dt>Garde-robe de</dt><dd>${p.seller} · ${p.city}</dd></div></dl>
  <div class="actions">${owned(p.id) ? '<strong>Cette pièce a été vendue.</strong>' : inBag ? '<a href="#panier" class="button primary">Voir le panier →</a>' : `<button class="primary" data-add="${p.id}">Ajouter au panier</button>`}<button data-fav="${p.id}" aria-pressed="${state.saved.includes(p.id)}">${state.saved.includes(p.id)?"♥ En favoris":"♡ Sauvegarder"}</button></div><details><summary>Livraison et retours</summary><p>Livraison simulée en 3 à 5 jours, ${money(40)} par commande. Retour possible dans les 14 jours sur présentation de la référence.</p></details></div></article>`
}
const lines = (ids,removable) => ids.map(id=>{
  const p=lookup(id)
  return `<div class="bag-item"><img src="${photo(p)}" alt=""><div><a href="#piece/${p.id}">${p.name}</a><p class="muted">${p.brand} · ${p.size}</p><b>${money(p.price)}</b></div>${removable?`<button data-remove="${p.id}" class="remove" aria-label="Retirer ${p.name}">Retirer</button>`:""}</div>`
}).join("")
function receipt(ids) {
  const subtotal = ids.reduce((sum,id)=>sum+lookup(id).price,0)
  return `<div class="receipt"><div class="total-row"><span>Sous-total</span><span>${money(subtotal)}</span></div><div class="total-row"><span>Livraison</span><span>${money(40)}</span></div><div class="total-row sum"><span>Total</span><span>${money(subtotal+40)}</span></div></div>`
}
function bag(review) {
  const content = !state.bag.length ? '<p class="empty">Votre panier est vide.</p><a class="button" href="#collection">Explorer la collection</a>' : lines(state.bag,!review)+receipt(state.bag)+(review ? `<p>Commande de démonstration avec livraison fictive. Aucun paiement ne sera prélevé.</p><div class="actions"><button class="primary" data-order>Confirmer la commande démo</button><a class="button" href="#panier">Modifier le panier</a></div>` : '<a class="button primary" href="#verification">Vérifier ma commande →</a>')
  main.innerHTML=`<section class="order"><a class="back" href="#collection">← Collection</a><h1>${review?"Vérifier la commande":"Mon panier"}</h1>${content}</section>`
}
function orders() {
  main.innerHTML=`<section class="order"><a class="back" href="#collection">← Collection</a><h1>Mes commandes</h1>${state.orders.length?state.orders.map(o=>`<h2>Commande ${o.ref}</h2><p>Confirmée · Démonstration</p>${lines(o.items,false)}${receipt(o.items)}`).join(""):'<p class="empty">Aucune commande enregistrée.</p>'}</section>`
}
function render() {
  const [route,id]=location.hash.slice(1).split("/")
  Demo.page(({piece:"collection",verification:"panier",commandes:"commandes"})[route]||route||"collection")
  document.querySelector("#bag-count").textContent=state.bag.length
  if(route==="piece" && lookup(id)) detail(lookup(id))
  else if(route==="favoris") main.innerHTML=`<div class="heading"><h1>Mes favoris</h1></div>${cards(products.filter(p=>state.saved.includes(p.id)))}<a class="back" href="#collection">← Collection</a>`
  else if(route==="panier" || route==="verification") bag(route==="verification")
  else if(route==="commandes") orders()
  else collection()
}
main.addEventListener("input",e=>{ if(e.target.id==="query") {query=e.target.value; updateCatalog()} })
main.addEventListener("change",e=>{
  if(e.target.id==="size") {size=e.target.value; updateCatalog()}
  if(e.target.id==="currency") {state.currency=e.target.value; save(key,state); render(); document.querySelector("#currency").focus()}
})
main.addEventListener("click",e=>{
  const b=e.target.closest("button")
  if(!b) return
  const {fav,add,remove}=b.dataset
  if(fav) {
    state.saved=state.saved.includes(fav)?state.saved.filter(v=>v!==fav):[...state.saved,fav]
    notify(state.saved.includes(fav)?"Pièce sauvegardée.":"Pièce retirée des favoris.")
  } else if(add && !owned(add) && !state.bag.includes(add)) {state.bag.push(add); notify("Pièce ajoutée au panier.")}
  else if(remove) {state.bag=state.bag.filter(v=>v!==remove); notify("Pièce retirée du panier.")}
  else if(b.hasAttribute("data-clear")) {query="";size=""}
  else if(b.hasAttribute("data-order") && state.bag.length) {
    state.orders.unshift({ref:"SR-"+String(state.orders.length+1).padStart(4,"0"),items:[...state.bag]})
    state.bag=[]
    save(key,state)
    location.hash="commandes"
    notify("Commande démo confirmée.")
    return
  }
  save(key,state)
  render()
  if(fav) main.querySelector(`[data-fav="${fav}"]`)?.focus({preventScroll:true})
})
window.addEventListener("hashchange",()=>{render();window.scrollTo(0,0)})
render()

