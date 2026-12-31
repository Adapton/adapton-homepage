(() => {
  const canvas = document.querySelector('#pond')
  const c = canvas.getContext('2d')
  if (!c) return
  const button = document.querySelector('#fish')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const {sin, cos, PI} = Math
  let time = 0, last = 0, frame, running = false
  function size() {
    const d = Math.min(devicePixelRatio, 2)
    canvas.width = innerWidth * d
    canvas.height = innerHeight * d
    c.scale(d, d)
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
  function fish(offset, duration, lane, direction, scale) {
    const u = (offset+time/duration)%1
    const t = u*PI*2
    const span = innerWidth+260
    const amplitude = Math.min(80,innerHeight*.1)
    const y = lane*innerHeight+amplitude*sin(t*1.6+offset)
    const x = (direction===1?u:1-u)*span-130
    c.save()
    c.translate(x,y)
    c.scale(direction,1)
    c.rotate(Math.atan(amplitude*10.05*cos(t*1.6+offset)/span)+.035*sin(time*5))
    const s = scale*Math.min(1,innerWidth/620)
    c.scale(s,s)
    c.globalAlpha = .92
    swim(time*5+offset*10,direction<0)
    c.restore()
  }
  function draw(now) {
    frame=requestAnimationFrame(draw)
    if (now-last<30) return
    time+=Math.min(60,now-last)/1000
    last=now
    c.clearRect(0,0,innerWidth,innerHeight)
    fish(.23,24,.61,1,1)
    fish(.32,31,.26,-1,.79)
  }
  function setMotion(on) {
    running=on
    canvas.dataset.staff = on ? "2" : "0"
    cancelAnimationFrame(frame)
    c.clearRect(0,0,innerWidth,innerHeight)
    button.textContent=on?'Pause fish':'Resume fish'
    if(on) frame=requestAnimationFrame(draw)
  }
  button.hidden=false
  button.onclick=()=>setMotion(!running)
  reduced.addEventListener('change',()=>setMotion(!reduced.matches))
  setMotion(!reduced.matches)
})()
