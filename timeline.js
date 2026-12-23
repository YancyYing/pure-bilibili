// Bilibili timestamps are Unix seconds. A day number is the Beijing calendar date.
const bj = (() => {
  const offset = 8*3600
  const day = seconds => Math.floor((Number(seconds)+offset)/86400)
  const start = n => n*86400-offset
  const today = () => day(Date.now()/1000)
  const pad = n => String(n).padStart(2,'0')
  function date(n, year=false) {
    const d = new Date(n*86400000)
    const includeYear = year || d.getUTCFullYear() !== new Date(today()*86400000).getUTCFullYear()
    return (includeYear ? d.getUTCFullYear()+'/' : '')+(d.getUTCMonth()+1)+'/'+d.getUTCDate()
  }
  function time(seconds, full=false) {
    if (!(seconds > 0)) return ''
    const d = new Date((Number(seconds)+offset)*1000)
    return date(day(seconds),full)+' '+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())
  }
  return {day,start,today,date,time}
})()

const allCategories = ['视频','图文','文字','转发','直播','专栏','番剧','音乐','合集','课程','小游戏','分享','未分类']

function createTimeline(panel, row, reserveSpace, onLogin) {
  const tabs = panel.querySelector('.types')
  const list = panel.querySelector('.items')
  const edit = panel.querySelector('.edit-types')
  const editor = panel.querySelector('.type-editor')
  const choices = editor.querySelector('.choices')
  const chosen = editor.querySelector('.chosen')
  const available = editor.querySelector('.available')
  const footer = panel.querySelector('.feed-footer')
  const feedStatus = footer.querySelector('[role=status]')
  const action = footer.querySelector('button')
  const tools = panel.querySelector('.timeline-tools')
  const help = panel.querySelector('.heat-help')
  const ranking = panel.querySelector('.ranking')
  let sort = 'latest', opened
  for (const b of ranking.children) b.onclick=()=>{
    if (sort===b.dataset.sort) return
    sort=b.dataset.sort
    reserveSpace()
    list.replaceChildren()
    render()
    chrome.storage.local.set({sort})
  }
  const range = panel.querySelector('.range')
  const groups = new Map()
  const seen = new Set()
  const offsets = new Set()
  let categories = [], current, request, next, oldest, today, floor, state, drag
  const pageInterval = 180, indicatorDelay = 280
  let indicatorTimer
  const symbols = {
    busy:'M21 12a9 9 0 1 1-9-9',
    stopped:'M8 6v12m8-12v12',
    error:'M12 8v4m0 4h.01 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0'
  }
  function showState(mode, message, detail='', label='') {
    state = mode
    // Keep the spinner and live region intact when only the time coverage changes.
    if (mode === 'busy' && !footer.hidden && footer.dataset.state === mode) {
      const words = feedStatus.lastElementChild
      if (words.textContent !== message) words.textContent = message
      return
    }
    footer.hidden = false
    footer.dataset.state = mode
    feedStatus.replaceChildren()
    if (symbols[mode]) {
      const mark = document.createElement('span')
      mark.className = 'status-mark'
      mark.innerHTML = icon(symbols[mode],18)
      feedStatus.append(mark)
    }
    feedStatus.hidden = !message
    const words = document.createElement('span')
    words.textContent = message
    if (detail) {
      const sub = document.createElement('span')
      sub.className = 'detail'
      sub.textContent = detail
      words.append(sub)
    }
    feedStatus.append(words)
    action.hidden = !label
    action.textContent = label
  }
  function showProgress() {
    const count = list.childElementCount
    const complete = state === 'ready' || state === 'end'
    const sameDay = today === bj.today()
    const from = sameDay && floor===today-1 ? '昨天' : bj.date(floor)
    const dates = from+'至'+(sameDay ? '今天' : bj.date(today))
    const summary = complete ? ' · '+count+' 条' : count ? ' · 已显示 '+count+' 条' : ''
    if (range.textContent !== dates+summary) range.textContent = dates+summary
    if (state !== 'busy') {
      clearTimeout(indicatorTimer)
      list.removeAttribute('aria-busy')
    }
    const target = bj.date(floor)+' 00:00'
    if (state === 'busy') {
      if (indicatorTimer) return
      // Measure the requested calendar window, including work done before a pause.
      const start = floor === today-1 ? opened : bj.start(floor+1)
      const covered = oldest ? Math.min(1, (start-oldest)/(start-bj.start(floor))) : 0
      footer.style.setProperty('--coverage',String(covered))
      showState('busy', count ? '正在加载更早的动态…' : '正在查找'+current+'动态…','','暂停')
    } else if (state === 'stopped') {
      showState('stopped','已暂停',oldest ? '已查到 '+bj.time(oldest) : '目标 '+target,'继续加载')
    } else if (state === 'error') {
      showState('error','加载中断',oldest ? '已查到 '+bj.time(oldest)+'，可继续加载' : '请稍后重试','重试')
    } else if (next || (oldest && oldest < bj.start(floor))) {
      const added = floor < today-1 && groups.get(current)?.filter(item=>bj.day(item.time)===floor).length
      const hint = !list.childElementCount ? '这段时间暂无'+current : floor===today-1 ? ''
        : bj.date(floor)+(added ? ' 新增 '+added+' 条'+current : ' 暂无'+current)
      showState('ready',hint,'','加入 '+bj.date(floor-1)+' 全天')
    } else {
      showState('end',list.querySelector('.item') ? '没有更早的'+current+'了' : '暂无'+current)
    }
  }

  // Reuse existing rows while pages arrive so keyboard focus and open quotes survive.
  function render() {
    const canRank = ['视频','转发','番剧','合集'].includes(current)
    const heat = current==='视频' && sort==='heat'
    const ranked = canRank && sort==='popular'
    help.hidden = !heat
    ranking.hidden = !canRank
    for (const b of ranking.children) {
      b.hidden = b.dataset.sort==='heat' && current!=='视频'
      b.setAttribute('aria-pressed',String(b.dataset.sort===(heat || ranked ? sort : 'latest')))
    }
    // Use one window for every sort, including any extra days the reader adds.
    const start = bj.start(floor)
    const items = (groups.get(current) || []).filter(item=>!(item.time>0) || item.time>=start)
    // A scan only adds rows. Changing the sort or category clears the list first.
    if (list.childElementCount !== items.length) {
      const score = item => item.plays == null || !item.time ? -1 : item.plays / ((opened-item.time)/3600+2)
      items.sort((a,b)=> (heat && score(b)-score(a)) ||
        (ranked && (b.plays??-1)-(a.plays??-1)) || (b.time||0)-(a.time||0))
      const old = new Map([...list.children].map(el=>[el.dataset.post,el]))
      items.forEach((item,i)=>{
        const node = old.get(String(item.id)) || row(item,ranked || heat)
        if (!node.dataset.post) node.dataset.post = item.id
        if (list.children[i] !== node) list.insertBefore(node,list.children[i]||null)
      })
    }
    showProgress()
  }

  async function scan() {
    request?.abort()
    request = new AbortController()
    const {signal} = request
    state = 'busy'
    range.title = '北京时间 '+bj.date(floor)+' 00:00 至 '+bj.time(opened)
    list.setAttribute('aria-busy','true')
    footer.hidden = true
    indicatorTimer = setTimeout(()=>{
      indicatorTimer = null
      if (!signal.aborted && state === 'busy') showProgress()
    },indicatorDelay)
    render()
    try {
      // Keep older rows from a mixed page for the next day requested.
      while (next && (!oldest || oldest >= bj.start(floor))) {
        const started = performance.now()
        const page = await feeds.page('dynamic',next,signal)
        if (signal.aborted) return
        if (page.next && offsets.has(page.next.offset)) throw feeds.unavailable
        if (page.next) offsets.add(page.next.offset)
        next = page.next
        let changed = false
        for (const item of page.items) {
          if (item.time > opened) continue
          if (item.time > 0 && (!oldest || item.time < oldest)) oldest = item.time
          if (seen.has(item.id) || !feeds.safeURL(item.href)) continue
          seen.add(item.id)
          if (!groups.has(item.kind)) groups.set(item.kind,[])
          groups.get(item.kind).push(item)
          if (item.kind === current) changed = true
        }
        if (changed) render()
        else showProgress()
        if (next && (!oldest || oldest >= bj.start(floor))) {
          // Pace request starts. Network and rendering time already count towards the interval.
          const wait = pageInterval - (performance.now()-started)
          if (wait > 0) await new Promise(resolve=>setTimeout(resolve,wait))
          if (signal.aborted) return
        }
      }
      state = 'ready'
      showProgress()
    } catch (error) {
      if (signal.aborted) return
      if (error === feeds.login) { close(); onLogin(); return }
      state = 'error'
      showProgress()
    }
  }

  action.onclick = ()=>{
    reserveSpace()
    if (state === 'busy') {
      request.abort()
      state = 'stopped'
      showProgress()
    } else {
      if (state === 'ready') floor--
      scan()
    }
  }

  function drawTabs() {
    tabs.replaceChildren()
    for (const name of categories) {
      const button = document.createElement('button')
      button.textContent = name
      button.setAttribute('aria-pressed',String(name === current))
      button.onclick = ()=>{
        if (current === name) return
        reserveSpace()
        current = name
        list.replaceChildren()
        for (const b of tabs.children) b.setAttribute('aria-pressed',String(b===button))
        render()
      }
      tabs.append(button)
    }
  }

  function save(names) {
    sync(names)
    chrome.storage.local.set({categories:names})
  }
  // One pointer capture spans both grids, even when the placeholder changes parent.
  function startDrag(e) {
    if (!e.isPrimary || e.button!==0 || drag) return
    const line=e.currentTarget.parentElement
    const origin=line.parentElement
    if (origin===chosen && categories.length===1) return
    e.preventDefault()
    chosen.focus({preventScroll:true})
    const rect=line.getBoundingClientRect()
    const grid=getComputedStyle(chosen)
    const gap=parseFloat(grid.columnGap)
    const box=chosen.getBoundingClientRect()
    drag={line,origin,next:line.nextSibling,rect,id:e.pointerId,x:e.clientX,y:e.clientY,
      columns:grid.gridTemplateColumns.split(' ').length,gap,box,
      divider:editor.querySelector('.candidates').getBoundingClientRect().top}
    choices.setPointerCapture(e.pointerId)
  }
  function previewDrop(x,y) {
    const {line,origin,box,rect,columns,gap,divider}=drag
    const target=y<divider ? chosen : available
    const others=[...target.children].filter(el=>el!==line)
    let next
    if (target===chosen) {
      const col=Math.min(columns-1,Math.max(0,Math.floor((x-box.left+gap/2)/(rect.width+gap))))
      const row=Math.max(0,Math.floor((y-box.top+gap/2)/(rect.height+gap)))
      let index=row*columns+col
      // Leave room to append when the last selected row is full.
      if (origin===available && index===others.length-1 && col===columns-1 && x>box.right-rect.width/2) index++
      next=others[index]||null
    } else {
      const order=allCategories.indexOf(line.dataset.name)
      next=others.find(el=>allCategories.indexOf(el.dataset.name)>order)||null
    }
    if (line.parentElement===target && line.nextSibling===next) return
    const siblings=[...choices.querySelectorAll('.choice:not(.slot)')]
    const before=siblings.map(el=>el.getBoundingClientRect())
    target.insertBefore(line,next)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    siblings.forEach((el,i)=>{
      for (const animation of el.getAnimations()) animation.cancel()
      const r=el.getBoundingClientRect()
      const dx=before[i].left-r.left, dy=before[i].top-r.top
      if (dx||dy) el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:155,easing:'ease-out'})
    })
  }
  choices.onpointermove=e=>{
    if (!drag || e.pointerId!==drag.id) return
    const {line,rect}=drag
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y
    if (!drag.ghost) {
      if (Math.hypot(dx,dy)<5) return
      const ghost=drag.ghost=line.cloneNode(true)
      ghost.classList.add('floating')
      ghost.inert=true
      ghost.style.left=rect.left+'px'
      ghost.style.top=rect.top+'px'
      ghost.style.width=rect.width+'px'
      editor.append(ghost)
      for (const grid of [chosen,available]) grid.style.minHeight=grid.offsetHeight+'px'
      choices.classList.add('moving')
      line.classList.add('slot')
    }
    drag.ghost.style.transform='translate('+dx+'px,'+dy+'px)'
    previewDrop(e.clientX,e.clientY)
  }
  function finishDrag(commit=false) {
    if (!drag) return
    const {line,id,ghost,origin,next}=drag
    drag=null
    if (choices.hasPointerCapture(id)) choices.releasePointerCapture(id)
    if (!ghost) {
      if (commit && origin===available) save([...categories,line.dataset.name])
      return
    }
    ghost.remove()
    choices.classList.remove('moving')
    chosen.style.minHeight=available.style.minHeight=''
    line.classList.remove('slot')
    if (commit) save([...chosen.children].map(el=>el.dataset.name))
    else origin.insertBefore(line,next)
  }
  choices.onpointerup=e=>{
    if (drag?.id!==e.pointerId) return
    const box=choices.getBoundingClientRect()
    finishDrag(e.clientX>=box.left-12 && e.clientX<=box.right+12 && e.clientY>=box.top-12 && e.clientY<=box.bottom+12)
  }
  choices.onpointercancel=choices.onlostpointercapture=e=>{if (drag?.id===e.pointerId) finishDrag()}
  function drawChoices() {
    finishDrag()
    chosen.replaceChildren()
    available.replaceChildren()
    const names = [...categories,...allCategories.filter(name=>!categories.includes(name))]
    for (const name of names) {
      const index = categories.indexOf(name)
      const line = document.createElement('div')
      line.className = 'choice'
      line.dataset.name=name
      if (index>=0) {
        const grip=document.createElement('span')
        grip.className='grip'
        grip.textContent=name
        grip.onpointerdown=startDrag
        line.append(grip)
        if (categories.length>1) {
          const remove=document.createElement('button')
          remove.className='unpick'
          remove.title='移除'+name
          remove.setAttribute('aria-label',remove.title)
          remove.innerHTML=icon('M6 6l12 12M18 6 6 18',14)
          remove.onclick=()=>save(categories.filter(n=>n!==name))
          line.append(remove)
        }
        chosen.append(line)
      } else {
        const add=document.createElement('button')
        add.className='add'
        add.onpointerdown=startDrag
        add.innerHTML=icon('M4 12h16M12 4v16',13)
        add.append(name)
        add.setAttribute('aria-label','添加'+name)
        add.onclick=()=>save([...categories,name])
        line.append(add)
        available.append(line)
      }
    }
  }
  function toggleEditor(show) {
    if (!show) finishDrag()
    editor.hidden = !show
    edit.setAttribute('aria-expanded',String(show))
    if (show) drawChoices()
  }
  edit.onclick=()=>toggleEditor(editor.hidden)
  editor.querySelector('.done').onclick=()=>toggleEditor(false)
  editor.querySelector('.restore').onclick=()=>save(defaults.categories)
  function sync(names, preference=sort) {
    const changed = sort !== preference
    sort = preference
    const valid = [...new Set((Array.isArray(names)? names : []).filter(name=>allCategories.includes(name)))]
    if (!valid.length) valid.push(...defaults.categories)
    if (!changed && categories.join()===valid.join()) return
    categories = valid
    if (tabs.hidden) return
    if (changed) list.replaceChildren()
    if (!categories.includes(current)) {
      current = categories[0]
      list.replaceChildren()
    }
    drawTabs()
    if (!editor.hidden) drawChoices()
    render()
  }
  function open() {
    opened = Math.floor(Date.now()/1000)
    today = bj.day(opened)
    floor = today-1
    oldest = 0
    next = {}
    current = categories[0]
    tools.hidden = tabs.hidden = edit.hidden = false
    drawTabs()
    scan()
  }
  function close() {
    request?.abort()
    clearTimeout(indicatorTimer)
    list.removeAttribute('aria-busy')
    help.hidden = tools.hidden = tabs.hidden = edit.hidden = footer.hidden = true
    toggleEditor(false)
    groups.clear()
    seen.clear()
    offsets.clear()
    list.replaceChildren()
  }
  return {open,close,sync,escape(){if(editor.hidden)return false;if(drag)finishDrag();else toggleEditor(false);return true}}
}
