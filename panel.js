function createPanel(ui) {
  const panel = ui.querySelector('#results')
  const nav = ui.querySelector('nav')
  const more = panel.querySelector('.more')
  const full = panel.querySelector('.full')
  const list = panel.querySelector('.items')
  const status = panel.querySelector('.status')
  const heading = panel.querySelector('strong')
  const login = panel.querySelector('.login')
  let active, request, pending, next
  const timeline = createTimeline(panel,row,reserveSpace,onLogin)
  const library = createLibrary(panel,row,()=>{reserveSpace();disarm()},onLogin)

  function reserveSpace() {
    if (!panel.hidden) {
      const visible = ui.host.clientHeight - panel.getBoundingClientRect().top
      panel.style.minHeight = Math.ceil(Math.max(0,visible))+'px'
    }
  }

  function reset() {
    disarm()
    request?.abort()
    timeline.close()
    library.close()
    active?.setAttribute('aria-expanded','false')
    active = null
    pending = []
    next = null
    full.removeAttribute('href')
    more.hidden = login.hidden = true
    more.textContent = '加载更多'
    status.textContent = ''
  }
  function close() {
    reset()
    panel.hidden = true
    panel.style.minHeight = ''
  }
  function onLogin() {
    list.replaceChildren()
    full.hidden = true
    heading.hidden = login.hidden = more.hidden = false
    status.textContent = feeds.login.message
    more.textContent = '重试'
  }
  function open(button, retry = false) {
    if (button===active && !retry) return close()
    const switching = Boolean(active)
    reserveSpace()
    reset()
    active = button
    active.setAttribute('aria-expanded','true')
    panel.hidden = false
    heading.hidden = active.id==='dynamic'
    const [name,url] = links[active.id]
    heading.textContent = name
    full.hidden = !url
    if (url) full.href = url
    if (!switching) {
      const overflow = panel.getBoundingClientRect().top + 175 - innerHeight
      if (overflow > 0) ui.host.scrollTop += overflow
    }
    if (active.id==='dynamic') timeline.open()
    else if (active.id==='history') historyPage()
    else library.open(active.id)
  }

  async function historyPage() {
    reserveSpace()
    more.hidden = true
    status.textContent = '正在加载…'
    more.textContent = '加载更多'
    request = new AbortController()
    const {signal} = request
    try {
      if (!pending.length) {
        const data = await feeds.page('history',next,signal)
        if (signal.aborted) return
        next = data.next
        pending = data.items.filter(item=>feeds.safeURL(item.href))
      }
      list.append(...pending.splice(0,8).map(item=>row(item)))
      more.hidden = !pending.length && !next
      status.textContent = list.childElementCount ? '' : '暂无历史记录'
    } catch (err) {
      if (signal.aborted) return
      if (err===feeds.login) return onLogin()
      status.textContent = feeds.unavailable.message
      more.hidden = false
      more.textContent = '重试'
    }
  }
  function clock(n) {
    if (typeof n === 'string' && n.includes(':')) return n
    if (!Number.isFinite(+n) || n <= 0) return ''
    const pad = v=>String(Math.floor(v)).padStart(2,'0')
    return (n>=3600 ? Math.floor(n/3600)+':' : '') + pad(n/60%60)+':'+pad(n%60)
  }
  const playCountFormat=new Intl.NumberFormat('zh-CN',{notation:'compact',maximumFractionDigits:1,useGrouping:false})
  function fillCover(row,item) {
    const box = row.querySelector('.cover')
    const duration = clock(item.duration)
    let badge
    if (duration) {
      badge = document.createElement('small')
      badge.textContent = duration
      badge.title = '时长 '+duration
      row.querySelector('.meta').append(badge)
    }
    const cover = feeds.safeURL(item.cover,true)
    const avatar = feeds.safeURL(item.avatar,true)
    if (!cover && !avatar) return
    const img = new Image()
    img.loading = 'lazy'
    img.decoding = 'async'
    img.alt = ''
    img.onload = ()=>{
      img.classList.add('loaded')
      box.querySelector('svg')?.remove()
      if (badge && !img.classList.contains('avatar')) box.append(badge)
    }
    function load(url,face) {
      // Only resize plain Bilibili image paths. Leave signed and already resized URLs alone.
      const path = new URL(url).pathname
      const resize = /^\/bfs\/[^@]+\.(?:jpe?g|png|webp|gif)$/i.test(path) && !/[?#]/.test(url)
      img.classList.toggle('avatar',face)
      img.onerror = ()=>{
        if (!box.isConnected) return
        if (resize && img.src !== url) img.src = url
        else if (!face && avatar && avatar !== url) load(avatar,true)
        else img.remove()
      }
      img.src = resize ? url+(face ? '@80w_80h_1c.webp' : '@224w_126h_1c.webp') : url
    }
    box.prepend(img)
    load(cover || avatar,!cover)
  }
  function row(item,ranked=false) {
    const a = document.createElement('a')
    a.className = 'item'
    a.href = feeds.safeURL(item.href)
    a.target = '_blank'
    a.rel = 'noopener'
    const glyph = item.content === '小游戏' ? 'M7 6h10q3 0 4 5l1 6q-1 5-6-1H8q-5 6-6 1l1-6q1-5 4-5 M6 11h4m-2-2v4m7-1h.1m2-2h.1'
      : item.content === '图文' ? 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2 M3 16l5-5 5 5 3-3 5 5 M16 8h.1'
      : item.content && !['视频','番剧','直播'].includes(item.content) ? 'M5 3h14v18H5z M9 8h6m-6 4h6m-6 4h3' : 'M7 4l12 8-12 8z'
    a.innerHTML = `<span class="cover">${icon(glyph)}</span>
      <span class="info"><span class="title"></span><span class="meta"><span class="byline"></span></span></span>`
    a.querySelector('.title').textContent = a.title = item.title || '查看详情'
    const date = item.time && new Date(item.time*1000)
    const prefix = {favorite:'收藏于 ',later:'加入于 ',history:'观看于 '}[active.id] || ''
    const when = item.time > 0 ? prefix+bj.time(item.time) : ''
    if (when) a.querySelector('.byline').title = prefix+bj.time(item.time,true)+'（北京时间）'
    const progress = item.progress === -1 ? '已看完' : item.progress > 0 ? '看到 '+clock(item.progress) : ''
    a.querySelector('.byline').textContent = [item.author, when, progress].filter(Boolean).join(' · ')
    if (item.kind === '转发') {
      a.classList.add('repost')
      const byline = a.querySelector('.byline')
      byline.innerHTML = icon('M3 18v-4a5 5 0 0 1 5-5h12m-6-6 6 6-6 6',15)
      const relationship = document.createElement('span')
      relationship.textContent = item.author
      byline.append(relationship)
      if (when) {
        const time = document.createElement('time')
        time.dateTime = date.toISOString()
        time.textContent = when
        byline.append(time)
      }
    }
    if (item.note) {
      const note = document.createElement('span')
      note.className = 'note'
      if (item.kind==='转发') {
        note.className='quote'
        const text=item.note.replace(/^“([\s\S]*)”$/,'$1')
        const chars=Array.from(text)
        const draw=expanded=>{
          const short=chars.length>44 && !expanded
          note.innerHTML='<span class="mark">“</span><span class="words"></span><span class="mark">”</span>'
          note.querySelector('.words').textContent=short ? chars.slice(0,44).join('')+'…' : text
          if (chars.length>44) {
            const toggle=document.createElement('button')
            toggle.textContent=expanded?'收起':'展开'
            toggle.setAttribute('aria-expanded',String(expanded))
            toggle.onclick=e=>{e.preventDefault();e.stopPropagation();reserveSpace();draw(!expanded)}
            note.append(toggle)
          }
        }
        draw(false)
      } else note.textContent = item.note
      a.querySelector('.info').append(note)
      a.title += '\n'+item.note
    }
    const favoriteHit=active.id==='favorite' && library.searching()
    if (favoriteHit && item.sourceName) {
      const source=document.createElement('span')
      source.className='folder-tag'
      source.textContent=item.sourceName
      const byline=a.querySelector('.byline')
      if (byline.textContent) source.classList.add('with-author')
      byline.append(source)
    }
    if (ranked || favoriteHit) {
      const plays=document.createElement('span')
      plays.className=favoriteHit ? 'rank favorite-plays' : 'rank'
      plays.textContent=item.plays==null ? '播放量未知' : playCountFormat.format(item.plays)+' 次播放'
      if (favoriteHit && item.plays!=null) plays.title=item.plays.toLocaleString('zh-CN')+' 次播放'
      a.querySelector('.info').append(plays)
    }
    if (item.kind) a.title = item.author+' · '+a.title
    fillCover(a,item)
    if ((active.id === 'later' || active.id === 'favorite') && item.id) return removable(a,item,active.id)
    return a
  }

  let armed
  function disarm() {
    if (!armed) return
    armed.confirm.hidden = true
    armed.toggle.setAttribute('aria-expanded','false')
    armed.toggle.title = armed.label
    armed = null
  }
  function removable(a, item, key) {
    const folderId = item.sourceId
    const box = document.createElement('div')
    box.className = 'entry'
    const controls = document.createElement('div')
    controls.className = 'actions'
    const toggle = document.createElement('button')
    const confirm = document.createElement('button')
    const label = key === 'favorite' ? '取消收藏' : '移出列表'
    toggle.className = 'remove'
    toggle.innerHTML = icon('m6 6 12 12M18 6 6 18',17)
    toggle.title = label
    toggle.setAttribute('aria-label', label+' · '+a.title)
    toggle.setAttribute('aria-expanded','false')
    confirm.className = 'confirm'
    confirm.textContent = label
    confirm.title = key === 'favorite' ? '仅从「'+item.sourceName+'」移出' : '从稍后再看中移出'
    confirm.hidden = true
    controls.append(confirm,toggle)
    box.append(a,controls)
    toggle.onclick = event=>{
      if (!event.isTrusted || !box.isConnected) return
      const same = armed?.toggle === toggle
      disarm()
      if (same) return
      armed = {controls,toggle,confirm,label}
      toggle.setAttribute('aria-expanded','true')
      toggle.title = '放弃操作'
      confirm.hidden = false
      confirm.focus({preventScroll:true})
    }
    confirm.onclick = async event=>{
      if (!event.isTrusted || armed?.confirm !== confirm || !box.isConnected) return
      armed = null
      toggle.disabled = confirm.disabled = true
      confirm.textContent = '处理中…'
      box.querySelector('.failure')?.remove()
      try {
        await feeds.remove(key,item,folderId)
      } catch (err) {
        if (!box.isConnected) return
        toggle.disabled = confirm.disabled = false
        toggle.setAttribute('aria-expanded','false')
        toggle.title = confirm.textContent = label
        confirm.hidden = true
        const error = document.createElement('span')
        error.className = 'failure'
        error.setAttribute('role','alert')
        error.textContent = err === feeds.login ? '请重新登录后再试' : '未确认移出，请刷新列表后重试'
        box.append(error)
        return
      }
      // A response from a previous panel must not change the current view.
      if (!box.isConnected) return
      reserveSpace()
      box.remove()
      library.removed(item)
    }
    return box
  }

  for (const name of ['pointerdown','focusin']) ui.addEventListener(name,event=>{
    if (armed && !armed.controls.contains(event.target)) disarm()
  })


  nav.querySelectorAll('button').forEach(b=>b.onclick=()=>open(b))
  more.onclick = ()=>{
    if (!login.hidden) {
      open(active, true)
    } else if (active.id==='history') historyPage()
    else library.showMore()
  }
  function dismiss() {
    active?.focus()
    close()
  }
  panel.querySelector('.dismiss').onclick = dismiss
  ui.addEventListener('keydown',e=>{
    if (e.key === 'Escape' && armed) {
      armed.toggle.focus({preventScroll:true})
      disarm()
      return
    }
    if (e.key === 'Escape' && timeline.escape()) return
    if (e.key === 'Escape' && active && e.target.tagName !== 'SELECT') dismiss()
  })
  return {close, sync(settings){ if (active?.hidden) close();timeline.sync(settings.categories,settings.sort) }}
}
