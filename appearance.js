// Share the homepage navigation's preference. Auto leaves data-theme unset.
(() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const section = document.currentScript.dataset.section
  root.dataset.section = section
  const read = () => {
    try { return localStorage.getItem('theme') } catch { return null }
  }
  function apply(value) {
    if (value === 'light' || value === 'dark') root.dataset.theme = value
    else root.removeAttribute('data-theme')
  }
  apply(read())
  let selector
  function update() {
    const mode = root.dataset.theme || 'auto'
    root.dataset.palette = mode === 'auto' ? (system.matches ? 'dark' : 'light') : mode
    if (selector) selector.value = mode
    document.querySelectorAll('#cnav .cn-theme [data-mode]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
    })
    document.querySelectorAll('img[data-night]').forEach(updateImage)
  }
  function updateImage(img) {
    if (root.dataset.palette === 'dark') img.srcset = img.dataset.night
    else img.removeAttribute('srcset')
  }
  update()
  new MutationObserver(update).observe(root, {attributeFilter:['data-theme']})
  system.addEventListener('change', update)
  addEventListener('storage', event => {
    if (event.key === 'theme' || event.key === null) apply(read())
  })
  addEventListener('pageshow', event => { if (event.persisted) apply(read()) })
  document.addEventListener('DOMContentLoaded', () => {
    const label = document.createElement('label')
    label.id = 'appearance'
    label.append('Theme ')
    selector = document.createElement('select')
    for (const name of ['Light','Dark','Auto']) selector.add(new Option(name,name.toLowerCase()))
    selector.onchange = () => {
      const mode = selector.value
      apply(mode)
      try {
        if (mode === 'auto') localStorage.removeItem('theme')
        else localStorage.setItem('theme', mode)
      } catch { /* The choice still applies to this page. */ }
    }
    label.append(selector)
    const container = section === 'home' || section === 'overview' ? document.querySelector('main') : document.body
    container.prepend(label)
    update()
  })
})()
