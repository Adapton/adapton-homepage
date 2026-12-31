const pond = document.querySelector('#pond')
const delivered = document.querySelector('#delivered')
const staff = document.querySelector('#staff')
const linen = document.querySelector('#linen')
const stamp = document.querySelector('#check')
function monitor(output, describe) {
  const worker = new Worker('../worker.js')
  let pending = 0
  worker.onmessage = ({data}) => {
    if (--pending) return
    output.textContent = data.startsWith('Result · ') ? describe(data.slice(9)) : data
  }
  worker.onerror = () => { output.textContent = 'Hazel check unavailable' }
  return rule => {
    pending++
    worker.postMessage(rule)
  }
}
const attendance = monitor(staff, n => {
  stamp.textContent = 'Hazel checked attendance at ' + new Date().toLocaleTimeString()
  return n + ' of 2 on duty · ' + (n === '0' ? 'Circulation paused' : 'Both routes operating')
})
function shift() {
  if (pond.dataset.staff === undefined) {
    staff.textContent = 'Pond unavailable'
    return
  }
  attendance('let paused = ' + (pond.dataset.staff === '0') + ' in if paused then 0 else 2')
}
new MutationObserver(shift).observe(pond, {attributes:true, attributeFilter:['data-staff']})
shift()
const ledger = monitor(linen, n => n + ' outstanding · ' + delivered.value + ' deliveries per hour')
function reconcile() {
  document.querySelector('#count').textContent = delivered.value
  ledger('12 - ' + delivered.value)
}
delivered.oninput = reconcile
reconcile()
