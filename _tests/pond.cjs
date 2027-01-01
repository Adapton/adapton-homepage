// Serve the repo root with python3 -m http.server 8000 --bind 127.0.0.1
// With playwright-core and Chromium installed, run
// CHROME=/path/to/chromium node _tests/pond.cjs [origin]
const assert = require('node:assert/strict')
const {chromium} = require('playwright-core')
const url = (process.argv[2] || 'http://127.0.0.1:8000') + '/spa/'

async function check(browser) {
  const page = await browser.newPage({reducedMotion:'reduce', viewport:{width:360,height:800}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const click = selector => page.click(selector)
  const text = selector => page.locator(selector).allTextContents()
  // Capture the final assignment before any external protocol handler runs.
  await page.route('**/consultation.js', async route => {
    const response = await route.fetch()
    const body = (await response.text()).replace('location.href =', 'window.draft =')
    assert.ok(body.includes('window.draft ='))
    await route.fulfill({response, body})
  })
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    window.loops = new Set()
    window.requestAnimationFrame = fn => {
      if (fn.name !== 'draw') return request(fn)
      const id = request(time => { loops.delete(id); fn(time) })
      loops.add(id)
      return id
    }
    window.cancelAnimationFrame = id => { loops.delete(id); cancel(id) }
  })
  await page.goto(url)
  assert.equal(JSON.parse(await page.textContent('script[type="application/ld+json"]'))['@type'], 'LearningResource')
  await click('#circulation summary')
  await page.waitForSelector('#still')
  const counts = async () => (await text('#routes .node span')).slice(0,3).map(s => Number(s.match(/(\d+) eval/)[1]))
  const preview = () => page.evaluate(() => document.querySelector('#still').toDataURL())
  const arrows = () => page.locator('#routes svg').evaluateAll(list => list.map(svg => svg.getBoundingClientRect().x))
  assert.deepEqual(await counts(), [1,1,1])
  assert.deepEqual(await page.locator('#routes .edge').evaluateAll(list => list.map(e => e.title)),
    ['Pond → Maple','Pond → Pearl','Maple → Maple clock','Pearl → Pearl clock'])
  for (const i of [0,1]) {
    const colorScheme = i ? 'dark' : 'light'
    await page.emulateMedia({colorScheme, reducedMotion:'reduce'})
    await page.waitForSelector('html[data-palette='+colorScheme+']')
    const before = await counts()
    const still = await preview()
    const positions = await arrows()
    await click('[data-tick="'+i+'"]')
    assert.deepEqual(await arrows(), positions)
    assert.deepEqual(await counts(), before)
    assert.equal(await preview(), still)
    assert.deepEqual(await text('#routes .edge span'), i ?
      ['force','force · dirty','get','get · dirty'] : ['force · dirty','force','get · dirty','get'])
    assert.deepEqual(await page.locator('#routes .node.dirty').evaluateAll(list => list.map(n => n.firstChild.data)),
      ['Pond',i ? 'Pearl' : 'Maple'])
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await click('#demand')
    assert.notEqual(await preview(), still)
    before[0]++
    before[i+1]++
    assert.deepEqual(await counts(), before)
    assert.equal(await page.locator('#routes .dirty').count(), 0)
    await click('#demand')
    assert.deepEqual(await counts(), before)
    assert.equal(await page.textContent('#pond-log'), 'Pond reused · Maple reused · Pearl reused')
  }
  await page.setViewportSize({width:1280,height:800})
  for (let i=0; i<3; i++) {
    await click('#shift')
    assert.equal(await page.evaluate(() => loops.size), 1)
    await click('#fish')
    assert.equal(await page.evaluate(() => loops.size), 0)
  }
  const plain = await browser.newPage({javaScriptEnabled:false})
  await plain.goto(url)
  const links = await plain.locator('a.book').evaluateAll(list => list.map(a => a.href))
  assert.deepEqual(links.map(link => new URL(link).searchParams.get('subject')),
    ['Adapton Spa introductory call','Hazel integration pilot call'])
  await plain.close()
  for (const [i,link] of links.entries()) {
    const book = page.locator('a.book').nth(i)
    await book.focus()
    await page.keyboard.press('Enter')
    assert.ok(await page.locator('#intake input').first().evaluate(el => el === document.activeElement))
    await page.fill('[name=Inputs]', 'A&B + 50% #魚')
    await click('#intake button:not([type])')
    const draft = await page.evaluate(() => window.draft)
    assert.equal(draft.split('&body=')[0], link)
    assert.ok(new URL(draft).searchParams.get('body').includes('Inputs — A&B + 50% #魚'))
    await page.keyboard.press('Escape')
    assert.ok(await book.evaluate(el => el === document.activeElement))
  }
  await click('#edit')
  assert.equal(await page.textContent('#total'), '$137')
  await click('#refresh')
  assert.equal(await page.textContent('#total'), '$162')
  await click('#swap')
  assert.match(await page.textContent('#shelves output'), /Reused both prices/)
  await page.goto(url+'status/')
  for (const [step,n] of [0,2,0].entries()) {
    if (step) await click('#fish')
    await page.waitForFunction(n => document.querySelector('#staff').textContent.startsWith(n+' of 2'), n)
  }
  assert.deepEqual(errors, [])
}

chromium.launch({executablePath:process.env.CHROME}).then(async browser => {
  try {
    await check(browser)
    console.log('Pond, consultation, bonsai and attendance checks passed')
  } finally {
    await browser.close()
  }
})
