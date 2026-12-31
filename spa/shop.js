(() => {
  const find = selector => document.querySelector(selector)
  const pine = 3 * 29
  let quantity = 2
  let reported = 2
  let subtotal = reported * 25
  let sales = pine + subtotal

  function display(message) {
    const dirty = quantity !== reported
    find('#line').textContent = quantity + ' × $25'
    find('#fruit b').textContent = '$' + subtotal
    find('#total').textContent = '$' + sales
    for (const selector of ['#fruit', '#sales-node']) {
      const node = find(selector)
      node.classList.toggle('dirty', dirty)
      node.querySelector('span').textContent = dirty ? 'Dirty' : 'Clean'
    }
    find('#report svg').classList.toggle('dirty', dirty)
    find('#report output').textContent = message
  }
  find('#edit').onclick = () => {
    quantity++
    display(quantity + ' kumquats ordered. Kumquat and sales are dirty. The report still includes ' + reported + '.')
  }
  function calculate() {
    reported = quantity
    subtotal = quantity * 25
    sales = pine + subtotal
  }
  find('#refresh').onclick = () => {
    if (reported === quantity) return display('No changes. Reused the entire $' + sales + ' report.')
    calculate()
    display('Reused pine at $87. Recalculated kumquat once at $' + subtotal + ' and sales once at $' + sales + '.')
  }
  find('#reset').onclick = () => {
    quantity = 2
    calculate()
    display('Both subtotals are current. Morning sales are $137.')
  }

  const shelves = document.querySelectorAll('#shelves figure')
  const prices = new Map()
  let trees
  function arrange() {
    const updates = []
    trees.forEach(({tag, name, base, wrapped, image}, i) => {
      const saved = prices.get(tag)
      if (!saved || saved.base !== base || saved.wrapped !== wrapped) {
        prices.set(tag, {base, wrapped, price: base + (wrapped ? 6 : 0)})
        updates.push(tag)
      }
      const caption = shelves[i].querySelector('figcaption')
      const img = shelves[i].querySelector('img')
      img.dataset.night = 'night/' + image
      if (document.documentElement.dataset.palette === 'dark') img.srcset = img.dataset.night
      img.src = image
      caption.firstChild.textContent = name + ' · ' + tag
      caption.querySelector('span').textContent =
        (wrapped ? 'Wrapped' : 'Unwrapped') + ' · $' + prices.get(tag).price
    })
    find('#wrap').textContent = trees[0].wrapped ? 'Unwrap left tree' : 'Wrap left tree'
    const summary = ['Reused both prices. No calculations.', 'Recalculated ' + updates[0] + ' only.', 'Two prices calculated.']
    find('#shelves output').textContent = trees[0].tag + ' left, ' + trees[1].tag + ' right. ' + summary[updates.length]
  }
  function restore() {
    prices.clear()
    trees = [
      {tag:'P01', name:'Pine', base:29, wrapped:false, image:'pine.webp'},
      {tag:'K02', name:'Kumquat', base:25, wrapped:false, image:'kumquat.webp'}
    ]
    arrange()
  }
  find('#swap').onclick = () => { trees.reverse(); arrange() }
  find('#wrap').onclick = () => { trees[0].wrapped = !trees[0].wrapped; arrange() }
  find('#restore').onclick = restore
  restore()
})()
