(() => {
  const main = document.querySelector('main')
  const nav = document.querySelector('#app-sidebar nav')
  const menu = document.createElement('dialog')
  menu.innerHTML = '<form method="dialog"><button style="padding:12px">Cerrar menú ×</button></form>'
  menu.append(nav.cloneNode(true))
  document.body.append(menu)
  document.querySelector('#mobile-menu-btn').onclick = () => menu.showModal()
  const view = new URLSearchParams(location.search).get('vista')
  const soil = view === 'suelos'
  const app = nav.querySelector('[href$="vista=aplicaciones"]')
  for (const button of document.querySelectorAll('header button')) {
    if (button.textContent.includes('Registrar aplicación')) {
      button.onclick = () => location.assign(app.href + '#registro')
    }
    if (button.textContent.includes('Exportar')) {
      button.textContent = 'Imprimir vista'
      button.onclick = () => window.print()
    }
  }
  if (!soil && view !== 'aplicaciones') {
    const note = document.createElement('p')
    note.textContent = main.textContent.includes('₡')
      ? 'Datos de ejemplo en colones costarricenses · Conversión ilustrativa de ₡500 por dólar.'
      : 'Vista con datos de ejemplo · Consultá tus registros en Aplicaciones o Suelos.'
    note.style.cssText = 'font-size:14px;color:#005d42'
    main.prepend(note)
    return
  }
  const title = soil ? 'Análisis de suelos' : 'Aplicaciones de campo'
  document.title = title + ' — BioFinca Skönwak'
  document.querySelector('h1').textContent = title
  for (const links of [nav, menu.querySelector('nav')]) {
    const selected = links.querySelector('[href$="vista=' + view + '"]')
    const first = links.querySelector('a')
    const active = first.className
    first.className = selected.className
    selected.className = active
    selected.setAttribute('aria-current','page')
  }
  const label = soil ? 'pH' : 'Volumen (L)'
  main.innerHTML = `
    <style>
      .sheet{padding:clamp(16px,3vw,32px);border:1px solid #d6dfd9;border-radius:14px;background:white}
      .sheet h2{font-size:20px;font-weight:600;margin-bottom:12px}
      #registro{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:18px;margin:20px 0}
      #registro label{font-size:14px;font-weight:500}
      #registro input{display:block;width:100%;padding:10px;border:1px solid #99aaa1;border-radius:6px;margin-top:5px}
      #registro button{background:#005d42;color:white;padding:12px;border-radius:6px;align-self:end}
      #history{width:100%;text-align:left;font-size:14px}
      #history :is(td,th){padding:14px;border-bottom:1px solid #dee6e1;overflow-wrap:anywhere}
      #history th{background:#eff5f0}
      @media print{#app-sidebar,header,#entry{display:none!important}}
    </style>
    <section class="sheet" id="entry"><h2>${soil?'Nueva muestra':'Registrar aplicación'}</h2>
      <p>Los registros se guardan solo en este navegador. No se sincronizan con Supabase.</p>
      <form id="registro">
        <label>Fecha<input type="date" name="fecha" required></label>
        <label>Parcela<input name="parcela" required maxlength="60" pattern=".*\\S.*" placeholder="SK-01"></label>
        <label>${soil?'Código de muestra':'Lote de bioinsumo'}<input name="codigo" required maxlength="80" pattern=".*\\S.*"></label>
        <label>${label}<input name="valor" type="number" required step="any" ${soil?'min="0" max="14"':'min="0.001"'}></label>
        <label>Observaciones (opcional)<input name="nota" maxlength="240"></label>
        <button>Guardar registro</button>
      </form><p role="status"></p>
    </section>
    <section class="sheet"><h2>Historial local</h2><div style="overflow:auto">
      <table id="history"><thead><tr><th>Fecha</th><th>Parcela</th><th>${soil?'Muestra':'Lote'}</th><th>${label}</th><th>Observaciones</th></tr></thead><tbody></tbody></table>
      <p id="empty" style="padding:18px 0">Todavía no hay registros.</p>
    </div></section>`
  const form = main.querySelector('form')
  const status = main.querySelector('[role=status]')
  const key = 'skonwak.v1.' + view
  const now = new Date()
  form.elements.fecha.defaultValue = new Date(now - now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  function refresh(record) {
    try {
      const rows = JSON.parse(localStorage.getItem(key) || '[]')
      if (record) rows.unshift(record)
      rows.sort((a,b) => b.fecha.localeCompare(a.fecha))
      const body = main.querySelector('tbody')
      body.replaceChildren()
      for (const item of rows) {
        const row = body.insertRow()
        for (const field of ['fecha','parcela','codigo','valor','nota']) {
          row.insertCell().textContent = item[field] || '—'
        }
      }
      main.querySelector('#empty').hidden = !!rows.length
      if (record) {
        localStorage.setItem(key, JSON.stringify(rows))
        form.reset()
        status.textContent = 'Registro guardado en este navegador.'
      }
    } catch {
      status.textContent = 'No se pudo acceder al almacenamiento local. Verificá los permisos del navegador.'
      main.querySelector('#history').hidden = true
      main.querySelector('#empty').hidden = true
    }
  }
  form.onsubmit = event => {
    event.preventDefault()
    refresh(Object.fromEntries([...new FormData(form)].map(([k,v]) => [k,v.trim()])))
  }
  refresh()
})()
