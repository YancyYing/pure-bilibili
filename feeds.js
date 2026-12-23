// All requests are initiated by a click in the homepage. No persistent feed cache.
const feeds = (() => {
  const login = new Error('请先登录哔哩哔哩')
  const unavailable = new Error('暂时无法加载，请稍后重试')
  const denied = new Error('当前账号无法访问此收藏夹')
  const limited = new Error('B 站暂时限制了请求，请稍后重试')
  const noDetails = new Error('收藏明细暂时不可用')
  async function get(path, params, signal) {
    const url = new URL(path, 'https://api.bilibili.com/x/')
    url.search = new URLSearchParams(params)
    const response = await fetch(url, {
      credentials: 'include', cache: 'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)])
    })
    if (response.status===401) throw login
    if (response.status===403) throw denied
    if (response.status===429) throw limited
    if (path==='v3/fav/resource/list' && (response.status===412 || response.status>=500)) throw noDetails
    if (!response.ok) throw unavailable
    const {code, data} = await response.json()
    if (code === -101) throw login
    if (code === -403) throw denied
    if ([-412,-352,-509].includes(code)) throw limited
    if (code !== 0) throw unavailable
    return data
  }

  const positive = value => /^[1-9]\d*$/.test(value)
  function video(bvid, aid) {
    if (/^BV[a-zA-Z0-9]+$/.test(bvid)) return 'https://www.bilibili.com/video/' + bvid
    if (positive(aid)) return 'https://www.bilibili.com/video/av' + aid
  }
  function safeURL(value, image = false) {
    if (!value) return
    try {
      const url = new URL(value, 'https://www.bilibili.com')
      const allowed = image ? /\.hdslb\.com$/ : /(^|\.)bilibili\.com$/
      if (!allowed.test(url.hostname) || !/^https?:$/.test(url.protocol)) return
      url.protocol = 'https:'
      return url.href
    } catch { return }
  }
  function contentKind(type, major, url) {
    if (type.startsWith('LIVE') || major.live_rcmd || major.live) return '直播'
    if (type.startsWith('PGC') || major.pgc) return '番剧'
    if (type === 'ARTICLE' || major.article) return '专栏'
    if (type === 'UGC_SEASON' || major.ugc_season) return '合集'
    if (type === 'AV' || major.archive) return '视频'
    if (type === 'MUSIC' || major.music) return '音乐'
    if (type.startsWith('COURSES') || major.courses) return '课程'
    if (url && new URL(url).pathname.startsWith('/toy/')) return '小游戏'
    if (type === 'DRAW' || major.draw || major.opus?.pics?.length) return '图文'
    if (type === 'WORD' || major.opus) return '文字'
    if (major.common) return '分享'
    return '未分类'
  }

  function bodyText(desc) {
    return desc?.text?.trim() || desc?.rich_text_nodes?.map(n=>n.text || n.orig_text || '').join('').trim()
  }

  function playCount(value) {
    const match = String(value ?? '').replace(/[,，\s]/g,'').match(/^(\d+(?:\.\d+)?)(万|亿)?\+?(?:次?播放)?$/)
    if (!match) return null
    return Math.round(Number(match[1]) * ({'万':10000,'亿':100000000}[match[2]] || 1))
  }
  function dynamic(item) {
    const author = item.modules?.module_author
    const post = item.modules?.module_dynamic
    const original = item.orig?.modules?.module_dynamic
    const source = item.orig?.modules?.module_author
    const forwarded = Boolean(item.orig || item.type === 'DYNAMIC_TYPE_FORWARD')
    const major = original?.major || post?.major || {}
    const media = major.archive || major.pgc || major.article || major.music || major.common || major.courses || major.ugc_season
    const opus = major.opus
    let live = major.live
    if (major.live_rcmd?.content) {
      try {
        const raw = major.live_rcmd.content
        live = (typeof raw === 'string' ? JSON.parse(raw) : raw).live_play_info
      } catch { /* Malformed preview. The post itself can still be opened. */ }
    }
    const url = safeURL(media?.jump_url || live?.link || live?.jump_url || opus?.jump_url)
    const type = (item.orig?.type || item.type || '').replace(/^DYNAMIC_TYPE_/, '')
    const content = contentKind(type,major,url)
    const kind = forwarded ? '转发' : content
    const count = major.draw?.items?.length || opus?.pics?.length
    const text = bodyText(post?.desc)
    const caption = media?.title || live?.title || opus?.title || bodyText(opus?.summary)
      || bodyText(original?.desc) || (!forwarded && text)
    const fallback = count ? count+' 张图片' : forwarded ? '原动态内容不可见' : author?.pub_action || '打开原动态'
    const direct = !forwarded && (url || (kind === '视频' && video(media?.bvid,media?.aid))
      || (positive(live?.room_id) && 'https://live.bilibili.com/'+live.room_id))
    const name = author?.name || 'UP 主'
    const from = source?.name || media?.author?.name
    const byline = forwarded
      ? name+' 转发了'+(from ? ' '+from+' 的' : '')+(content === '未分类' ? '动态' : content)
      : name
    // Only hide standalone placeholders. A comment may start with the same words.
    const placeholder = forwarded && /^(?:转发动态|分享视频)[。！!]?$/u.test(text || '')
    const note = text && text !== caption && !placeholder ? text : ''
    return {
      id:item.id_str || item.id || direct, kind, content, title:caption || fallback, note,
      cover: media?.cover || media?.covers?.[0] || major.draw?.items?.[0]?.src || opus?.pics?.[0]?.url || live?.cover,
      avatar: source?.face || author?.face,
      plays:playCount(media?.stat?.play),
      author:byline, time:author?.pub_ts, duration:media?.duration_text,
      href: direct || (positive(item.id_str) && 'https://t.bilibili.com/' + item.id_str)
    }
  }
  function history(item) {
    const h = item.history || {}
    let href = safeURL(item.uri)
    if (h.business === 'archive') {
      const base = video(h.bvid, h.oid)
      if (base) {
        const url = new URL(base)
        if (h.page > 1) url.searchParams.set('p', h.page)
        if (item.progress > 0) url.searchParams.set('t', item.progress)
        href = url.href
      }
    }
    if (!href && h.business === 'pgc' && positive(h.epid)) href='https://www.bilibili.com/bangumi/play/ep'+h.epid
    if (!href && h.business === 'live' && positive(h.oid)) href='https://live.bilibili.com/'+h.oid
    if (!href && h.business === 'article' && positive(h.oid)) href='https://www.bilibili.com/read/cv'+h.oid
    return {title:item.title, cover:item.cover || item.covers?.[0], avatar:item.author_face, author:item.author_name, time:item.view_at,
      duration:item.duration, progress:item.progress, href}
  }
  function favorite(item) {
    const href = Number(item.type) === 2 ? video(item.bvid || item.bv_id, item.id) : safeURL(item.link || item.jump_url)
    return {id:item.id, type:item.type, title:item.title, cover:item.cover, avatar:item.upper?.face, author:item.upper?.name,
      duration:item.duration, time:item.fav_time, plays:playCount(item.cnt_info?.play), href}
  }
  // The site's playback list has its own cursor and may omit save timestamps.
  async function favoritePage(cursor,signal) {
    const {id,pn,after} = cursor
    if (!cursor.playlist) {
      try {
        const data = await get('v3/fav/resource/list', {media_id:id, pn, ps:20, platform:'web', order:'mtime'}, signal)
        if (!data || (data.medias!=null && !Array.isArray(data.medias))) throw noDetails
        const records = (data.medias || []).filter(Boolean)
        if (!records.length && data.has_more) throw noDetails
        const last = records.at(-1)
        return {items:records.map(favorite), next:data.has_more && {id,pn:pn+1,after:{oid:last.id,otype:last.type}}}
      } catch (err) {
        if (signal.aborted || !(err===noDetails || err instanceof TypeError || err instanceof SyntaxError || err.name==='TimeoutError')) throw err
      }
    }
    const params = {type:3,biz_id:id,ps:20,direction:false,from:'web',sort_field:1,desc:true}
    if (after) Object.assign(params,after,{with_current:false})
    const data = await get('v2/medialist/resource/list',params,signal)
    if (!Array.isArray(data?.media_list)) throw unavailable
    const records = data.media_list.filter(Boolean)
    const last = records.at(-1)
    if (data.has_more && (!positive(last?.id) || last.id===after?.oid)) throw unavailable
    return {playlist:true,items:records.map(favorite),next:data.has_more &&
      {id,playlist:true,after:{oid:last.id,otype:last.type}}}
  }
  function later(item) {
    return {id:item.aid, title:item.title, cover:item.pic, avatar:item.owner?.face, author:item.owner?.name,
      duration:item.duration, progress:item.progress, time:item.add_at, href:video(item.bvid,item.aid)}
  }
  async function folders(signal) {
    const user = await get('web-interface/nav', {}, signal)
    if (!user?.isLogin || !positive(user.mid)) throw login
    const data = await get('v3/fav/folder/created/list-all', {up_mid:user.mid}, signal)
    return {
      url: 'https://space.bilibili.com/'+user.mid+'/favlist',
      list: (data?.list || []).filter(folder=>positive(folder.id))
    }
  }
  async function page(key, cursor, signal) {
    switch (key) {
      case 'favorite': return favoritePage(cursor,signal)
      case 'dynamic': {
        const data = await get('polymer/web-dynamic/v1/feed/all', {type:'all', features:'itemOpusStyle', ...cursor}, signal)
        if (data.has_more && (!data.offset || data.offset === cursor?.offset)) throw unavailable
        return {items:data.items.map(dynamic),
          next:data.has_more && data.offset && data.offset !== cursor?.offset && {offset:data.offset}}
      }
      case 'history': {
        const data = await get('web-interface/history/cursor', {ps:20,...cursor}, signal)
        const {max, business, view_at} = data.cursor || {}
        return {items:data.list.map(history), next:max && max !== cursor?.max && {max,business,view_at}}
      }
      case 'later': {
        const data = await get('v2/history/toview', {}, signal)
        return {items:(data.list || []).map(later)}
      }
    }
  }
  // Only submit a single resource and (for favorites) one specific folder.
  async function remove(key, item, folderId) {
    const csrf = document.cookie.match(/(?:^|;\s*)bili_jct=([^;]+)/)?.[1]
    if (!csrf) throw login
    if (!positive(item.id)) throw unavailable
    let path, body
    if (key === 'favorite' && positive(folderId) && positive(item.type)) {
      path = 'v3/fav/resource/deal'
      body = {rid:item.id, type:item.type, del_media_ids:folderId, csrf}
    } else if (key === 'later') {
      path = 'v2/history/toview/del'
      body = {aid:item.id, csrf}
    } else {
      throw unavailable
    }
    const response = await fetch('https://api.bilibili.com/x/'+path, {
      method:'POST', credentials:'include', redirect:'error',
      body:new URLSearchParams(body), signal:AbortSignal.timeout(12000)
    })
    if (!response.ok) throw unavailable
    const result = await response.json()
    if (result.code === -101 || result.code === -111) throw login
    if (result.code !== 0) throw unavailable
  }
  return {folders, page, safeURL, login, unavailable, denied, limited, remove}
})()
