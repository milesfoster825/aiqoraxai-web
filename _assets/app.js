const $ = s => document.querySelector(s)
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded',$('#links').classList.toggle('show'))
$('#links').onclick = () => {
  $('#links').classList.remove('show')
  $('#menu').setAttribute('aria-expanded','false')
}
if ($('canvas')) start()

function start(){
  // Waypoints are encoded as row * 100 + column. Bits mark reversed mirrors.
  const boards = [
    ['First Light',[500,503,103,108,408,411],8,[101,205,306,402,504,610,210]],
    ['Twin Peaks',[400,402,102,105,505,508,108,111],18,[201,303,206,410,604]],
    ['Solar Drift',[100,104,504,509,209,211],13,[301,202,106,407,310]],
    ['High Tide',[300,303,103,109,509,506,306,311],42,[201,402,205,407,510]],
    ['Crosswind',[500,502,102,107,407,404,204,211],29,[203,305,506,110,508]],
    ['Afterglow',[200,208,508,503,303,310,110,111],51,[101,404,405,109,409]],
    ['Ice Canyon',[100,105,505,502,302,309,509,510,210,211],181,[201,204,207,403,507,110]],
    ['Night Shift',[400,403,103,110,510,507,207,205,305,311],218,[201,601,502,506,408,409]],
    ['Final Orbit',[500,509,109,102,402,407,207,204,304,311],237,[101,301,603,606,208,410]]
  ]
  const canvas=$('canvas'), ctx=canvas.getContext('2d'), studio=$('.studio')
  const x=p=>p%100, y=p=>Math.floor(p/100), X=p=>x(p)*80+40, Y=p=>y(p)*80+40
  const pad=n=>String(n+1).padStart(2,'0')
  let level, route, blocks, mirrors, history, selected, solved, scores={}
  try{scores=JSON.parse(localStorage.getItem('aq-best'))||{}}catch{}
  function cards(){
    const group=Math.floor(level/3)
    $('#count').textContent=boards.filter((_,i)=>scores[i]).length+' / 9 solved'
    $('.tabs').innerHTML=['Easy','Medium','Hard'].map((name,i)=>`<button aria-pressed="${group===i}">${name}</button>`).join('')
    $('#cards').innerHTML=boards.map(([name],i)=>Math.floor(i/3)===group?`<button aria-pressed="${level===i}"><img src="./_assets/${i%3}.svg" alt=""><span><small>Level ${pad(i)}${scores[i]?' · Best '+scores[i]:''}</small>${name}</span><i aria-hidden="true">${scores[i]?'✓':level===i?'▶':'›'}</i></button>`:'').join('')
    document.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>load(i*3))
    document.querySelectorAll('#cards button').forEach((b,i)=>b.onclick=()=>load(group*3+i))
  }
  function load(n){
    level=n
    const [name,path,mask,walls]=boards[n]
    route=path; blocks=walls; history=[]; selected=-1
    mirrors=path.slice(1,-1).map((p,i)=>{
      const correct=Math.sign((p-path[i])*(path[i+2]-p))
      return {p,correct,angle:mask&(1<<i)?-correct:correct}
    })
    $('#level').innerHTML=`<em>Level ${pad(n)}</em>${name}`
    cards(); draw()
    if(location.pathname.endsWith('play.html'))try{window.history.replaceState(null,'','?level='+(n+1))}catch{}
  }
  function trace(){
    let p=route[0], dx=1,dy=0
    const points=[p],seen=new Set()
    while(!seen.has(p+':'+dx+':'+dy)){
      seen.add(p+':'+dx+':'+dy)
      const nx=x(p)+dx,ny=y(p)+dy
      if(nx<0||nx>11||ny<0||ny>6)return {points,end:[X(p)+dx*40,Y(p)+dy*40]}
      p=ny*100+nx
      if(blocks.includes(p)||p===route[0])return {points,end:[X(p)-dx*28,Y(p)-dy*28]}
      if(p===route.at(-1))return {points,hit:true,end:[X(p),Y(p)]}
      const m=mirrors.find(m=>m.p===p)
      if(m){points.push(p);[dx,dy]=[dy*m.angle,dx*m.angle]}
    }
    return {points,end:[X(p),Y(p)]}
  }
  function box(x,y,w,h,r,fill,stroke,width=1){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()
    if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function circle(x,y,r,fill,stroke,width=1){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()
    if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function gradient(h,...colors){
    const g=ctx.createLinearGradient(0,-h,0,h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  function draw(){
    const ratio=Math.max(1,Math.min(3,canvas.clientWidth*devicePixelRatio/960))
    canvas.width=Math.round(960*ratio);canvas.height=Math.round(560*ratio)
    ctx.scale(canvas.width/960,canvas.height/560)
    const sky=ctx.createRadialGradient(440,250,10,440,250,570)
    sky.addColorStop(0,'#142d68');sky.addColorStop(1,'#050e29')
    box(0,0,960,560,0,sky)
    for(let i=1;i<470;i++)circle((i*437)%960,(i*i*31+i*131)%559,i%13===0?1.45:.75,'#8ebcff60')
    for(let i=0;i<=960;i+=80){
      box(i,0,1,560,0,'#4475bd55')
      for(let j=0;j<=560;j+=80){
        if(!i)box(0,j,960,1,0,'#4475bd55')
        circle(i,j,1.9,'#688dc5')
      }
    }
    for(const p of blocks){
      ctx.save();ctx.translate(X(p),Y(p))
      box(-30,-27,60,61,10,'#040c22')
      box(-30,-30,60,60,9,gradient(30,'#506597','#233860'),'#647aaa',1.5)
      box(-24,-24,48,48,6,gradient(24,'#24365f','#3e5484'),'#192e55',2)
      for(const a of [-18,18])for(const b of [-18,18])circle(a,b,2,'#19284a')
      ctx.restore()
    }
    const ray=trace()
    solved=!!ray.hit
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round'
    ctx.beginPath();ray.points.forEach(p=>ctx.lineTo(X(p),Y(p)));ctx.lineTo(...ray.end)
    ctx.shadowColor='#ff143c'
    for(const [w,color,blur] of [[15,'#ff0c3233',26],[7,'#ff1840',14],[4,'#ff4141',6],[2,'#fff9e0',0]]){
      ctx.lineWidth=w;ctx.strokeStyle=color;ctx.shadowBlur=blur;ctx.stroke()
    }
    ctx.restore()
    ctx.save();ctx.translate(X(route[0]),Y(route[0]))
    box(-28,-26,45,52,10,gradient(25,'#ffa69a','#ff3842','#8a0926'),'#ff7b78',2)
    box(8,-18,20,36,5,gradient(18,'#afc4e7','#374666','#10203a'),'#8092b0')
    for(let i=-20;i<=-6;i+=7)box(i,-13,4,26,2,'#710e26')
    ctx.shadowColor='#ff1625';ctx.shadowBlur=19
    box(23,-13,7,26,3,'#fff3e8','#ff3639',3);ctx.restore()
    mirrors.forEach(({p,angle},i)=>{
      ctx.save();ctx.translate(X(p),Y(p))
      if(selected===i)box(-37,-37,74,74,12,'#ffffff14','#fff',3)
      circle(0,0,26,'#132956','#4168a4',2)
      circle(0,0,19,'#061330','#244684',2)
      ctx.rotate(angle*Math.PI/4)
      ctx.shadowColor='#00bdff';ctx.shadowBlur=13
      box(-38,-7,76,15,5,gradient(8,'#ceffff','#49dfff','#0084e1','#164c9f'),'#74efff',2)
      ctx.shadowBlur=0;box(-34,-5,68,4,2,'white')
      for(const u of [-39,31])box(u,-9,8,19,3,gradient(9,'#fff','#9fb7dc','#304782'),'#c0d8ff')
      ctx.restore()
    })
    ctx.save();ctx.translate(X(route.at(-1)),Y(route.at(-1)))
    ctx.shadowColor='#ffac00';ctx.shadowBlur=22
    circle(0,0,29,'#602813','#ffaf16',5)
    circle(0,0,19,'#532011','#ffdc5d',5)
    circle(0,0,9,'#fff7b2','#ffbc24',3);ctx.restore()
    $('#moves').textContent=history.length
    $('#undo').disabled=!history.length
    $('#win').hidden=!solved
    $('#status').textContent=selected<0?'Tap a mirror to rotate it.':`Mirror at column ${x(mirrors[selected].p)+1}, row ${y(mirrors[selected].p)+1} selected.`
    if(solved){
      scores[level]=Math.min(scores[level]||Infinity,history.length)
      try{localStorage.setItem('aq-best',JSON.stringify(scores))}catch{}
      $('#win p').textContent=history.length+' move'+(history.length===1?'':'s')+' · Best '+scores[level]
      $('#next').textContent=level===8?'Back to level 01':'Next level →'
      $('#status').textContent='Target lit!'
      cards()
    }
  }
  function rotate(i){
    if(solved||i<0)return
    history.push(i);mirrors[i].angle*=-1;draw()
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect()
    selected=-1
    rotate(mirrors.findIndex(m=>x(m.p)===Math.floor((e.clientX-r.left)*12/r.width)&&y(m.p)===Math.floor((e.clientY-r.top)*7/r.height)))
  }
  canvas.onkeydown=e=>{
    if(e.key.startsWith('Arrow')){
      e.preventDefault()
      selected=selected<0?0:(selected+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+mirrors.length)%mirrors.length
      draw()
    }else if(['Enter',' '].includes(e.key)){e.preventDefault();rotate(selected<0?0:selected)}
  }
  $('#hint').onclick=()=>{
    if(solved)return
    selected=mirrors.findIndex(m=>m.angle!==m.correct);draw()
    $('#status').textContent='Rotate the outlined mirror.'
  }
  $('#undo').onclick=()=>{if(history.length){mirrors[history.pop()].angle*=-1;selected=-1;draw()}}
  $('#reset').onclick=()=>load(level)
  $('#next').onclick=()=>load((level+1)%9)
  $('#expand').onclick=async()=>{
    if(document.fullscreenElement)return document.exitFullscreen()
    if(studio.classList.contains('full'))return studio.classList.remove('full')
    try{await studio.requestFullscreen()}catch{studio.classList.add('full')}
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')studio.classList.remove('full')})
  const n=Number(new URLSearchParams(location.search).get('level'))-1
  load(boards[n]?n:0)
  new ResizeObserver(draw).observe(canvas)
}
