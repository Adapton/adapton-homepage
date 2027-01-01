const intake = document.querySelector('#intake')
const form = intake.querySelector('form')
if (intake.showModal) {
  for (const link of document.querySelectorAll('a.book')) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      form.dataset.address = link.href
      intake.showModal()
    }
  }
  form.onsubmit = event => {
    event.preventDefault()
    const notes = Array.from(new FormData(form), ([key, value]) =>
      key + ' — ' + (value.trim() || 'To discuss')).join('\r\n')
    location.href = form.dataset.address + '&body=' + encodeURIComponent(notes)
  }
  intake.querySelector('[type=button]').onclick = () => intake.close()
}
