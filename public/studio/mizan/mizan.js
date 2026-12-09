const { load, save, escape: html, notify } = Demo
const storageKey = "unidev-mizan-v1"
const income = 1200000
const categories = { courses: ["Courses", "✳"], logement: ["Logement", "⌂"], transport: ["Transport", "↗"], sorties: ["Sorties", "☕"], autre: ["Autre", "•"] }
const initial = {
  saved: 150000, target: 800000, goal: "Voyage à Essaouira",
  expenses: [
    { name:"Marché du quartier", category:"courses", amount:24500, scope:"Partagée", day:8 },
    { name:"Carte de tram", category:"transport", amount:15000, scope:"Personnelle", day:7 },
    { name:"Déjeuner au port", category:"sorties", amount:18500, scope:"Partagée", day:6 },
    { name:"Loyer de décembre", category:"logement", amount:420000, scope:"Partagée", day:1 }
  ]
}
const account = load(storageKey, initial)
const main = document.querySelector("main")
const dialog = document.querySelector("dialog")
const form = document.querySelector("form")
let mode = "expense"
let filter = "Toutes"
const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits:2 })
const amount = cents => number.format(cents / 100)
const money = cents => amount(cents) + " DH"
const spent = () => account.expenses.reduce((total,e) => total + e.amount, 0)
const available = () => income - spent() - account.saved

function ledger(entries) {
  if (!entries.length) return '<p class="empty">Aucune dépense pour ce filtre.</p>'
  return '<ul class="ledger">' + entries.map(e => {
    const [label, icon] = categories[e.category]
    return `<li><span class="icon" aria-hidden="true">${icon}</span><div><b>${html(e.name)}</b><small>${e.day} déc. · ${label} · ${e.scope}</small></div><strong>−${money(e.amount)}</strong></li>`
  }).join("") + "</ul>"
}
function goalCard() {
  const full = account.saved >= account.target
  return `<section class="panel goal"><p class="kicker">Objectif d’épargne</p><h3>${html(account.goal)}</h3><strong>${money(account.saved)}</strong> sur ${money(account.target)}
    <progress aria-label="Progression de l’objectif" value="${account.saved}" max="${account.target}"></progress>
    <p>${full ? "Objectif atteint." : "Encore " + money(account.target-account.saved) + " à mettre de côté."}</p>
    <button data-form="deposit">Alimenter l’épargne</button></section>`
}
function render() {
  const route = ["journal","objectifs"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "budget"
  Demo.page(route)
  const title = { budget:"Mon budget", journal:"Journal des dépenses", objectifs:"Mon épargne" }[route]
  main.innerHTML = `<div class="heading between"><div><p class="kicker muted">Foyer · Décembre 2026</p><h1>${title}</h1></div><button class="primary" data-form="${route === "objectifs" ? "goal" : "expense"}">${route === "objectifs" ? "Modifier l’objectif" : "+ Dépense"}</button></div>`
  if (route === "budget") {
    main.insertAdjacentHTML("beforeend", `<section class="hero" aria-label="Disponible ce mois-ci"><div class="hero-copy"><p class="kicker">Disponible avant la paie</p><p class="balance">${amount(available())}<small>DH</small></p><p class="hero-note">Revenus du foyer, après dépenses et épargne.</p></div><canvas class="wave" aria-hidden="true"></canvas></section>
    <div class="metrics">${[["Revenus",income],["Dépenses",spent()],["Épargne",account.saved]].map(([label,n]) => `<div class="metric"><span>${label}</span><strong>${money(n)}</strong></div>`).join("")}</div>
    <div class="columns"><section class="panel"><div class="between panel-head"><h2>Dernières dépenses</h2><a class="subtle" href="#journal">Tout voir →</a></div>${ledger(account.expenses.slice(0,3))}</section>${goalCard()}</div>`)
    drawWave()
  } else if (route === "journal") {
    main.insertAdjacentHTML("beforeend", `<section class="panel"><h2>Total des dépenses · ${money(spent())}</h2><label class="filters">Type de dépense<select id="filter">${["Toutes","Partagée","Personnelle"].map(v=>`<option ${v===filter?"selected":""}>${v}</option>`).join("")}</select></label><div id="rows"></div></section>`)
    const update = () => {
      filter = document.querySelector("#filter").value
      document.querySelector("#rows").innerHTML = ledger(account.expenses.filter(e=>filter==="Toutes" || e.scope===filter))
    }
    document.querySelector("#filter").addEventListener("change",update)
    update()
  } else main.insertAdjacentHTML("beforeend", goalCard())
}
function drawWave() {
  const canvas = main.querySelector("canvas")
  if (!canvas) return
  const w = canvas.clientWidth, h = canvas.clientHeight
  const scale = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext("2d")
  if (!ctx || !w || !h) return
  ctx.scale(scale,scale)
  const colors = ctx.createLinearGradient(0,h,w,h*.2)
  colors.addColorStop(0,"#417f80")
  colors.addColorStop(.35,"#84dcb6")
  colors.addColorStop(.64,"#e8f6a0")
  colors.addColorStop(1,"#a48ae0")
  ctx.strokeStyle = colors
  ctx.lineWidth = 1.4
  const lift = .12 * Math.max(0,Math.min(1,available()/income))
  for(let strand=0; strand<58; strand++) {
    const t = strand/57
    ctx.beginPath()
    for(let x=-2; x<=w+3; x+=3) {
      const u=x/w
      const y=h*(.55 + (.17+lift)*Math.cos(u*6.2+t*2.7) + .13*Math.sin(u*11-t*2.1) + (t-.5)*.6)
      if(x===-2) ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
    }
    ctx.stroke()
  }
}
function amountField(title, cents, value="") {
  return `<label>${title} (DH)<input name="amount" type="number" inputmode="decimal" step=".01" min=".01" max="${cents/100}" value="${value}" required></label>`
}
main.addEventListener("click", event => {
  const trigger = event.target.closest("[data-form]")
  if (!trigger) return
  mode = trigger.dataset.form
  document.querySelector("#dialog-title").textContent = {expense:"Ajouter une dépense",deposit:"Alimenter l’épargne",goal:"Modifier l’objectif"}[mode]
  let fields
  if (mode === "expense") fields = `<label>Libellé<input name="name" maxlength="60" placeholder="Ex. Marché du samedi" required pattern=".*\\S.*"></label>${amountField("Montant",999999999)}<label>Catégorie<select name="category">${Object.entries(categories).map(([v,[s]])=>`<option value="${v}">${s}</option>`).join("")}</select></label><label>Type<select name="scope"><option>Partagée</option><option>Personnelle</option></select></label>`
  else if (mode === "goal") fields = `<label>Nom de l’objectif<input name="name" maxlength="60" value="${html(account.goal)}" required pattern=".*\\S.*"></label>${amountField("Montant cible",999999999,account.target/100)}`
  else {
    if (available() <= 0) return notify("Le budget disponible est épuisé.")
    fields = `<p>Disponible pour ce versement · <strong>${money(available())}</strong></p>${amountField("Versement",available())}`
  }
  document.querySelector("#fields").innerHTML = fields
  dialog.showModal()
})
form.addEventListener("submit", event => {
  event.preventDefault()
  const data = new FormData(form)
  const cents = Math.round(Number(data.get("amount"))*100)
  if (mode === "goal") { account.goal = data.get("name").trim(); account.target = cents }
  else if (mode === "deposit") account.saved += cents
  else account.expenses.unshift({ name:data.get("name").trim(), amount:cents, category:data.get("category"), scope:data.get("scope"), day:8 })
  save(storageKey,account)
  dialog.close()
  render()
  notify({goal:"Objectif modifié.",deposit:"Versement enregistré.",expense:"Dépense enregistrée."}[mode])
})
dialog.querySelector(".close").addEventListener("click",() => dialog.close())
window.addEventListener("resize",drawWave)
window.addEventListener("hashchange",() => { render(); window.scrollTo(0,0) })
render()

