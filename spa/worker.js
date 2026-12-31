importScripts('hazel-lib.js')
onmessage = ({data}) => {
  try {
    const {errors, value} = Hazel.run(data)
    if (errors.length) postMessage('Check the rule · ' + errors.join(' '))
    else if (['string', 'boolean', 'number'].includes(typeof value))
      postMessage('Result · ' + value)
    else postMessage('Finish the rule with a number, text or a Boolean.')
  } catch {
    postMessage('Could not evaluate this rule. Check the syntax or reset the example.')
  }
}
