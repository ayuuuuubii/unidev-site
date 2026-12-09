const Demo = (() => {
  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback }
    catch { return fallback }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)) }
    catch { notify("Les modifications restent disponibles dans cette session.") }
  }
  function escape(value) {
    const node = document.createElement("span")
    node.textContent = String(value)
    return node.innerHTML.replaceAll('"', "&quot;").replaceAll("'", "&#39;")
  }
  let timer
  function notify(message) {
    const output = document.getElementById("message")
    output.textContent = message
    clearTimeout(timer)
    timer = setTimeout(() => { output.textContent = "" }, 3500)
  }
  function page(key) {
    document.querySelectorAll("nav a").forEach(link => {
      if (link.hash === "#" + key) link.setAttribute("aria-current", "page")
      else link.removeAttribute("aria-current")
    })
  }
  return { load, save, escape, notify, page }
})()

