import { Engine } from "./adapton.js"

(() => {
  const canvas = document.querySelector('#pond')
  const still = document.querySelector('#still')
  const overlay = canvas.getContext('2d')
  if (!overlay) return
  let c = overlay
  const button = document.querySelector('#fish')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const {sin, cos, PI} = Math
  let last = 0, frame, running = false
  function size() {
    const d = Math.min(devicePixelRatio, 2)
    canvas.width = innerWidth * d
    canvas.height = innerHeight * d
    overlay.scale(d, d)
  }
  size()
  addEventListener('resize', size)
  function oval(x,y,w,h,color,angle=0) {
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,PI*2)
    c.fillStyle = color
    c.fill()
  }
  // Local coordinates run from the nose toward the tail. Delay the
  // lateral wave along the spine, increasing its amplitude toward the tips.
  function swim(phase, pale) {
    const bend = u => 19*u*u*sin(phase - 4*u)
    const fins = c.createLinearGradient(-19,0,-97,0)
    fins.addColorStop(0,'#ff8f18ef')
    fins.addColorStop(.55,'#ffab42c9')
    fins.addColorStop(1,'#ffefbc35')
    for (const side of [-1,1]) {
      const wave = sin(phase-3)
      c.beginPath()
      c.moveTo(-32,0)
      c.bezierCurveTo(-53,bend(.55)+side*9,-68,bend(.7)+side*32,-101,bend(1)+side*23)
      c.bezierCurveTo(-83,bend(.85)+side*19,-74,bend(.74)-side*4,-37,0)
      c.fillStyle = fins
      c.fill()
      c.strokeStyle = '#ffcf8588'
      c.lineWidth = .7
      for(let j=1;j<=7;j++) {
        c.beginPath()
        c.moveTo(-39,bend(.39))
        c.bezierCurveTo(-58,bend(.58)+side*j,-68,bend(.68)+side*j*4,-83-j*2,bend(.95)+side*(10+2*j))
        c.stroke()
      }
      c.save()
      c.translate(3,side*11)
      c.rotate(side*(.25*sin(phase+.4)-.74))
      oval(-13,0,18,5,'#ff9923be')
      for(let j=-2;j<=2;j++) {
        c.beginPath()
        c.moveTo(0,0)
        c.lineTo(-28,j*1.5)
        c.stroke()
      }
      c.restore()
      oval(-25,bend(.25)+side*10,13,4,'#ed7415ae',side*(-.5+.15*wave))
    }
    const skin = c.createLinearGradient(0,-17,0,17)
    ;['#a63508','#fa7806',pale?'#fff2d4':'#ffb425','#f36a03','#aa3207'].forEach((v,i)=>skin.addColorStop(i/4,v))
    c.beginPath()
    c.moveTo(33,0)
    c.bezierCurveTo(32,-17,8,-19,-8,-14)
    c.bezierCurveTo(-24,-10,-30,bend(.32)-3,-46,bend(.46)-4)
    c.lineTo(-46,bend(.46)+4)
    c.bezierCurveTo(-30,bend(.32)+3,-24,10,-8,14)
    c.bezierCurveTo(8,19,32,17,33,0)
    c.closePath()
    c.fillStyle=skin
    c.fill()
    for(let i=0;i<9;i++) {
      for(let j=-2;j<=2;j++) {
        const x=10-i*4
        const y=j*(5-i*.29)+bend(Math.max(0,-x/100))
        c.beginPath()
        c.arc(x+(j%2)*2,y,3.2,2.4,3.9)
        c.strokeStyle='#fff1ae72'
        c.stroke()
      }
    }
    oval(21,0,11,10,'#ff7107')
    oval(20,-3,7,3,'#ffd36c9c',-.2)
    for(const side of [-1,1]) {
      oval(23,side*10,3.4,2.6,'#ffda84')
      oval(24,side*10,2.2,2,'#302519')
      oval(25,side*10-.6,.7,.7,'white')
    }
  }
  // Keep viewport projection and canvas effects outside the cached computations.
  const graph = new Engine()
  const group = graph.standingGroup()
  const evaluations = {Pond:0, Maple:0, Pearl:0}
  const clocks = []
  function route(name, offset, duration, lane, direction, scale) {
    const clock = graph.cell(name + ' clock', 0)
    clocks.push(clock)
    return graph.thunk(name, clock, () => {
      evaluations[name]++
      const time = graph.get(clock)
      const u = (offset + time/duration) % 1
      const wave = u*PI*3.2 + offset
      return {
        x: direction === 1 ? u : 1-u, lane, direction, scale,
        rise: sin(wave), slope: PI*3.2*cos(wave),
        turn: .035*sin(time*5), phase: time*5+offset*10
      }
    })
  }
  const maple = route('Maple', .23, 24, .61, 1, 1)
  const pearl = route('Pearl', .32, 31, .26, -1, .79)
  const pond = graph.thunk('Pond', [maple, pearl], () => {
    evaluations.Pond++
    return [graph.force(maple), graph.force(pearl)]
  })
  let observer, poses
  function paint() {
    if (!running && !still) return
    c = running ? overlay : still.getContext('2d')
    const width = running ? innerWidth : still.width
    const height = running ? innerHeight : still.height
    c.clearRect(0,0,width,height)
    const span = running ? width+260 : width-100
    const amplitude = Math.min(80,height*.1)
    for (const pose of poses) {
      c.save()
      c.translate(pose.x*span+(running ? -130 : 50), pose.lane*height+amplitude*pose.rise)
      c.scale(pose.direction,1)
      c.rotate(Math.atan(amplitude*pose.slope/span)+pose.turn)
      const s = pose.scale*(running ? Math.min(1,width/620) : .55)
      c.scale(s,s)
      c.globalAlpha = .92
      swim(pose.phase,pose.direction<0)
      c.restore()
    }
  }
  addEventListener('resize', paint)
  const panel = document.querySelector('#circulation')
  const shift = document.querySelector('#shift')
  const log = document.querySelector('#pond-log')
  let sampled = 0
  function inspect() {
    if (!panel) return
    // Read the pinned engine's current traces without forcing a thunk or
    // retaining an unbounded history. Layout is fixed for these five sites.
    const nodes = [pond, maple, pearl, ...clocks].map(h => graph.nodes.get(h.name))
    const edges = nodes.flatMap(n => n.trace)
    const dirty = n => n.trace.some(e => e.dirty)
    document.querySelector('#condition').textContent =
      ' · ' + (running ? 'On duty' : 'Resting') + (dirty(nodes[0]) ? ' · Dirty' : ' · Clean')
    if (!panel.open) return
    panel.querySelectorAll('.node').forEach((el,i) => {
      const n = nodes[i]
      el.classList.toggle('dirty', dirty(n))
      const count = evaluations[n.id[0]]
      el.querySelector('span').textContent = n.body ?
        (dirty(n) ? 'Dirty' : 'Clean') + ' · ' + count + (count === 1 ? ' eval' : ' evals') :
        n.key.toFixed(2) + ' s'
    })
    panel.querySelectorAll('.edge').forEach((el,i) => {
      const e = edges[i]
      el.classList.toggle('dirty', e.dirty)
      el.querySelector('span').textContent = e.kind + (e.dirty ? ' · dirty' : '')
      el.title = e.source[0] + ' → ' + e.target[0]
    })
  }
  function advance(clock, seconds) {
    graph.put(clock, graph.peek(clock) + seconds)
  }
  function draw(now) {
    frame=requestAnimationFrame(draw)
    if (now-last<30) return
    for (const clock of clocks) advance(clock, Math.min(60,now-last)/1000)
    last=now
    poses=observer.value()
    paint()
    if (panel?.open && now-sampled>=250) {
      inspect()
      sampled=now
    }
  }
  function setMotion(on) {
    cancelAnimationFrame(frame)
    observer?.release()
    observer = undefined
    running=on
    canvas.hidden=!on
    if (still) still.hidden=on
    canvas.dataset.staff = on ? "2" : "0"
    button.textContent=on?'Pause fish':'Resume fish'
    if (on) {
      observer=group.observe(pond)
      poses=observer.value()
      last=performance.now()
      frame=requestAnimationFrame(draw)
    } else if (!poses) {
      poses=graph.force(pond)
    }
    paint()
    if (panel) {
      shift.textContent=button.textContent
      log.textContent=on?'Both routes operating.':'No standing demand.'
      inspect()
    }
  }
  button.hidden=false
  button.onclick=()=>setMotion(!running)
  if (panel) {
    panel.hidden=false
    panel.ontoggle=inspect
    shift.onclick=button.onclick
    for (const tick of panel.querySelectorAll('[data-tick]')) {
      tick.onclick=()=>{
        if (running) setMotion(false)
        const clock=clocks[tick.dataset.tick]
        advance(clock,1)
        inspect()
        log.textContent=clock.name+' advanced by one second. Request a frame to see the change.'
      }
    }
    document.querySelector('#demand').onclick=()=>{
      if (running) setMotion(false)
      const before={...evaluations}
      poses=graph.force(pond)
      paint()
      inspect()
      log.textContent=Object.keys(before).map(name =>
        name + (evaluations[name]===before[name]?' reused':' evaluated')).join(' · ')
    }
  }
  reduced.addEventListener('change',()=>setMotion(!reduced.matches))
  setMotion(!reduced.matches)
})()
