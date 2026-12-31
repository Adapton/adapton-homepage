const editor = document.querySelector('#code')
const result = document.querySelector('output')
let worker, timer
function stop() {
  clearTimeout(timer)
  worker?.terminate()
  worker = null
}
function run() {
  stop()
  result.textContent = 'Running Hazel…'
  const finish = message => {
    stop()
    result.textContent = message
  }
  try {
    worker = new Worker('/spa/worker.js')
    worker.onmessage = event => finish(event.data)
    worker.onerror = () => finish('Hazel could not start. Reload the page to try again.')
    timer = setTimeout(() => finish('Time limit reached. Try a shorter rule.'), 10000)
    worker.postMessage(editor.value)
  } catch {
    finish('Browser workers are unavailable. Try another browser.')
  }
}
editor.oninput = () => {
  stop()
  result.textContent = 'Checking changes…'
  timer = setTimeout(run, 450)
}
document.querySelector('#run').onclick = run
document.querySelector('#reset').onclick = () => {
  editor.value = editor.defaultValue
  run()
}
run()
