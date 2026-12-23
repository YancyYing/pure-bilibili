// Only the open panel owns these lists. Search reuses folder pages without storing the query.
function createLibrary(panel, row, prepare, onLogin) {
  const list = panel.querySelector('.items')
  const folder = panel.querySelector('.folders')
  const find = panel.querySelector('.find')
  const search = find.querySelector('input')
  const searchTools = panel.querySelector('.search-tools')
  const orderButtons = searchTools.querySelectorAll('[data-order]')
  const playlistNote = panel.querySelector('.playlist-note')
  const progress = panel.querySelector('.search-state')
  const full = panel.querySelector('.full')
  const more = panel.querySelector('.more')
  const status = panel.querySelector('.status')
  const tools = panel.querySelector('.watch-tools')
  const filters = tools.querySelector('.filters')
  const duration = tools.querySelector('.duration')
  const heading = panel.querySelector('strong')
  let key, folders, videos, url, filter, request, timer, retry, limit, query, savedLimit
  let composing = false, scanning = false
  let order = 'saved'
  const normalize = text => String(text || '').normalize('NFKC').toLowerCase().replace(/\s/g,'')
  const matches = item => normalize(item.title).includes(query) || normalize(item.author).includes(query)
  const selected = () => folders.find(f=>f.id === folder.value)
  function stop() {
    clearTimeout(timer)
    timer = null
    scanning = false
    request?.abort()
    retry = null
  }
  function close() {
    stop()
    composing = false
    key = null
    folders = []
    videos = []
    url = ''
    progress.textContent = ''
    folder.replaceChildren()
    find.hidden = searchTools.hidden = playlistNote.hidden = tools.hidden = folder.hidden = true
    order = 'saved'
    search.value = query = ''
  }
  function failed(err) {
    if (err===feeds.login) { close(); onLogin(); return }
    scanning = false
    if (query) progress.textContent = '搜索中断 · 已找到 '+filtered().length+' 条'
    status.textContent = err===feeds.denied || err===feeds.limited ? err.message :
      query ? '部分收藏未能加载' : key==='favorite' && folders.length ?
        '收藏加载失败，可点「查看全部」打开原收藏夹' : feeds.unavailable.message
    retry = () => refresh()
    more.textContent = '重试'
    more.hidden = false
  }
  function filtered() {
    if (key==='favorite') {
      if (!query) return selected()?.items || []
      // Sort the merged results before pagination. Leave the folder caches intact.
      const hits = folders.flatMap(f=>f.items.filter(matches))
      if (order==='saved' && folders.some(f=>f.playlist)) return hits
      return hits.sort((a,b)=>
        (order==='plays' && (b.plays??-1)-(a.plays??-1)) || (b.time||0)-(a.time||0))
    }
    const max = Number(duration.value)
    return videos.filter(v=>{
      const state = v.progress===-1 || (v.duration>0 && v.progress>=v.duration) ? 'done' : v.progress>0 ? 'started' : 'new'
      return (filter==='all'||filter===state) && (!max || (v.duration>0 && (max>0 ? v.duration<=max : v.duration>=-max)))
    })
  }
  function render() {
    const items = filtered()
    const rows = items.slice(0,limit)
    const old = new Map([...list.children].map(el=>[el.dataset.ref,el]))
    for (let i=0; i<rows.length; i++) {
      const item = rows[i]
      const ref = [item.sourceId,item.type,item.id,item.href].join('-')
      const el = old.get(ref) || row(item)
      el.dataset.ref = ref
      if (list.children[i] !== el) list.insertBefore(el,list.children[i]||null)
    }
    while (list.childElementCount>rows.length) list.lastChild.remove()
    const playlist = query ? folders.some(f=>f.playlist) : selected()?.playlist
    playlistNote.hidden = !playlist
    let empty = query ? '没有找到相关收藏' : playlist ? '暂无可播放的收藏' : '这个收藏夹还是空的'
    if (key==='later') empty = videos.length ? '没有符合条件的视频' : '暂无稍后再看'
    searchTools.hidden = !query
    if (query) {
      orderButtons[0].textContent=playlist ? '列表顺序' : '最近收藏'
      orderButtons[0].title=playlist ? '按各收藏夹的列表顺序' : '按收藏时间从新到旧'
      for (const b of orderButtons) b.setAttribute('aria-pressed',String(order===b.dataset.order))
      if (retry) return
    }
    status.textContent = items.length || scanning ? '' : empty
    more.hidden = items.length<=limit && (key!=='favorite' || !!query || !selected()?.next)
    more.textContent = '加载更多'
    if (query) {
      const checked = folders.reduce((n,f)=>n+f.seen.size,0)
      progress.textContent = scanning
        ? '正在搜索全部收藏夹 · 已查 '+checked+' 条，找到 '+items.length+' 条'
        : '全部收藏夹 · '+items.length+' 条结果'
    }
  }
  async function readPage(f,signal) {
    const cursor = folders.some(other=>other.playlist) ? {...f.next,playlist:true} : f.next
    const result = await feeds.page('favorite',cursor,signal)
    if (signal.aborted) return
    if (result.playlist) f.playlist=true
    if (result.next && !result.items.length) throw feeds.unavailable
    for (const item of result.items) {
      const id = item.type+':'+item.id
      if (f.seen.has(id) || !feeds.safeURL(item.href)) continue
      f.seen.add(id)
      f.items.push({...item,sourceId:f.id,sourceName:f.title})
    }
    f.next = result.next
  }
  async function refresh() {
    stop()
    request = new AbortController()
    const {signal} = request
    more.hidden = true
    status.textContent = '正在加载…'
    try {
      if (key==='later') {
        const data = await feeds.page(key,null,signal)
        if (signal.aborted) return
        videos = data.items.filter(item=>feeds.safeURL(item.href))
        tools.hidden = false
        render()
        return
      }
      if (!folders.length) {
        const data = await feeds.folders(signal)
        if (signal.aborted) return
        url = full.href = data.url
        full.hidden = false
        if (!data.list.length) { status.textContent='暂无收藏夹'; return }
        folders = data.list.map(f=>{
          const id=String(f.id)
          const option = new Option(f.title+' · '+f.media_count,id)
          folder.add(option)
          return {id,title:f.title,count:f.media_count,option,items:[],seen:new Set(),next:{id,pn:1}}
        })
        folder.value = (folders.find(f=>f.count>0)||folders[0]).id
        folder.hidden = find.hidden = false
        heading.hidden = true
      }
      full.href = query ? url : url+'?fid='+folder.value+'&ftype=create'
      if (query) {
        scanning = true
        render()
        let first = true
        for (const f of folders) {
          if (f.count===0) continue
          while (f.next) {
            if (!first) await new Promise(resolve=>setTimeout(resolve,350))
            if (signal.aborted) return
            first = false
            await readPage(f,signal)
            if (signal.aborted) return
            render()
          }
        }
        scanning = false
      } else {
        const f = selected()
        while (f.next && f.items.length<limit) {
          await readPage(f,signal)
          if (signal.aborted) return
        }
      }
      render()
    } catch(err) {
      if (!signal.aborted) failed(err)
    }
  }
  function open(name) {
    close()
    key = name
    limit = savedLimit = 8
    filter = 'all'
    duration.value = '0'
    updateFilters()
    refresh()
  }

  function updateFilters() {
    for (const b of filters.children) b.setAttribute('aria-pressed',String(filter===b.dataset.filter))
  }
  for (const b of filters.children) b.onclick=()=>{
    prepare()
    filter=b.dataset.filter
    updateFilters()
    limit=8
    render()
  }
  duration.onchange=()=>{prepare();limit=8;render()}
  for (const b of orderButtons) b.onclick=()=>{
    if (!query || order===b.dataset.order) return
    prepare()
    order=b.dataset.order
    render()
  }
  function changeSearch() {
    if (key!=='favorite' || composing || find.hidden) return
    const value = normalize(search.value)
    if (query===value) return
    prepare()
    if (!query) savedLimit = limit
    query=value
    list.replaceChildren()
    limit=query ? 8 : savedLimit
    if (!query) {
      searchTools.hidden=true
      return refresh()
    }
    full.href = url
    // Pages are independent of the search term. Keep an in-flight scan on edits.
    if (!scanning || timer) {
      stop()
      scanning = folders.some(f=>f.count!==0 && f.next)
      if (scanning) timer=setTimeout(refresh,250)
    }
    render()
  }
  function submitSearch() {
    if (composing) return
    changeSearch()
    if (timer || (query && retry)) refresh()
  }
  // Chrome can send the final input with isComposing=true, then only compositionend.
  search.addEventListener('compositionstart',()=>{composing=true})
  search.addEventListener('compositionend',()=>{
    composing=false
    changeSearch()
  })
  search.addEventListener('input',e=>{if (!e.isComposing) changeSearch()})
  search.addEventListener('search',changeSearch)
  search.addEventListener('keydown',e=>{
    if (composing || e.isComposing || e.keyCode===229) {
      e.stopPropagation()
      return
    }
    if (e.key==='Enter') {
      e.preventDefault()
      submitSearch()
    } else if (e.key==='Escape' && search.value) {
      e.preventDefault()
      e.stopPropagation()
      search.value=''
      changeSearch()
    }
  })
  find.querySelector('button').onclick=()=>{
    search.focus({preventScroll:true})
    submitSearch()
  }
  folder.onchange=()=>{
    prepare()
    search.value=query=''
    list.replaceChildren()
    searchTools.hidden=playlistNote.hidden=true
    limit=8
    refresh()
  }
  function showMore() {
    if (retry) return retry()
    limit+=8
    if (key==='favorite' && !query) refresh()
    else render()
  }
  function removed(item) {
    const same = v=>v.id===item.id && v.type===item.type
    if (key==='later') videos=videos.filter(v=>!same(v))
    else {
      const f=folders.find(f=>f.id===item.sourceId)
      if (!f) return
      f.items=f.items.filter(v=>!same(v))
      f.count=Math.max(0,f.count-1)
      f.option.text=f.title+' · '+f.count
      if (f.next?.playlist) {
        const last=f.items.at(-1)
        f.next={id:f.id,playlist:true,after:last && {oid:last.id,otype:last.type}}
      } else if (f.next) f.next={id:f.id,pn:Math.max(1,f.next.pn-1)}
      refresh()
      return
    }
    render()
  }
  return {open,close,showMore,removed,searching:()=>Boolean(query)}
}
