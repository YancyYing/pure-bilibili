;(()=>{
  const root=document.documentElement
  let settings, temporary=false, host, panel, lastPath=location.pathname
  const isHome=()=>['/','/index.html'].includes(location.pathname)
  if(!isHome()) return
  const media=matchMedia('(prefers-color-scheme: dark)')
  // Wait for a recognizable homepage so login challenges and error pages stay usable.
  const observer=new MutationObserver(update)
  function update(){
    if(!settings) return
    if(lastPath!==location.pathname){lastPath=location.pathname; temporary=false}
    if(!isHome() || settings.mode==='original' || temporary){
      root.removeAttribute('data-pure-b')
      panel?.close()
      host?.remove()
      return
    }
    if(!document.querySelector('#app .bili-header, .bili-feed4-layout, #i_cecream .bili-header')){
      if(document.readyState==='loading')observer.observe(root,{childList:true,subtree:true})
      return
    }
    observer.disconnect()
    const dark=settings.theme==='dark'||(settings.theme==='auto'&&media.matches)
    root.setAttribute('data-pure-b',dark?'dark':'light')
    if(!host) host=createHome()
    if(!host.isConnected)document.body.append(host)
    host.toggleAttribute('dark',dark)
    const ui=host.shadowRoot
    for(const a of ui.querySelectorAll('nav button')) a.hidden=settings.mode==='focus'||!settings[a.id]
    panel.sync(settings)
    ui.querySelector('nav').hidden=!ui.querySelector('nav button:not([hidden])')
  }
  watch(updateSettings=>{settings=updateSettings;update()})
  document.addEventListener('DOMContentLoaded',()=>{observer.disconnect();update()})
  media.addEventListener('change',update)
  window.navigation?.addEventListener('currententrychange',update)
  window.addEventListener('pageshow',update)
  function createHome(){
    const node=document.createElement('pure-b-home')
    const ui=node.attachShadow({mode:'open'})
    ui.innerHTML=`<style>
      :host{all:initial;position:fixed;inset:0;z-index:2147483647;overflow:auto;overflow-anchor:none;background:radial-gradient(ellipse at 50% 30%,#e8f6ff,transparent 62%),linear-gradient(#f4faff,#fcfdff);color:#203752;font:15px system-ui,sans-serif;--muted:#536d84;--paper:#fff;--line:#dce9f3;--blue:#008ec6;--hover:#e2f3ff;color-scheme:light}
      :host([dark]){background:radial-gradient(ellipse at 50% 30%,#15344c,transparent 67%),#111c29;color:#e6f2ff;--muted:#abc0d6;--line:#344c64;--paper:#1e3043;--blue:#63d1ff;--hover:#244461;color-scheme:dark}
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      button,input,a{color:inherit;font:inherit;background:none;border:0;text-decoration:none}
      button,a{cursor:pointer;display:inline-flex;align-items:center;gap:8px;border-radius:12px;padding:10px 14px;transition:background .15s,color .15s}
      button:hover,a:hover{color:var(--blue);background:var(--hover)}
      header,section{display:flex;align-items:center}
      header{position:absolute;top:0;width:100%;justify-content:space-between;padding:clamp(14px,3vw,36px);font-size:14px;color:var(--muted)}
      b{display:flex;align-items:center;gap:10px;color:var(--blue);font-size:17px;letter-spacing:1px}
      section{min-height:100%;flex-direction:column;justify-content:center;padding:85px 20px max(120px,23vh)}
      h1{font-size:clamp(28px,4vw,38px);letter-spacing:2px;margin:10px 0 32px;font-weight:650}
      form{display:flex;align-items:center;width:min(620px,100%);border-radius:22px;border:1px solid var(--line);background:var(--paper);padding:8px;box-shadow:0 12px 36px #235a8d12,0 2px 5px #235a8d08}
      form:focus-within{border-color:#59bfed;box-shadow:0 0 0 4px #00aeec15}
      input{flex:1;min-width:0;font-size:17px;padding:0 16px;outline:none}
      input::placeholder{color:var(--muted);opacity:.76}
      form button{background:#009fda;color:white;border-radius:15px;padding:13px 20px}
      form button:hover{background:#008ec6;color:white}
      b svg{width:30px;height:30px}
      .back-top{position:fixed;right:clamp(18px,6vw,112px);bottom:clamp(28px,8vh,92px);z-index:1;justify-content:center;width:40px;height:40px;border-radius:50%;padding:0;background:var(--paper);color:var(--blue);border:1px solid var(--line);box-shadow:0 4px 16px #235a8d1c}
      .back-top{transition:transform .14s,background .14s,box-shadow .14s;touch-action:manipulation}
      .back-top:hover{background:var(--hover);border-color:var(--blue);transform:translateY(-2px)}
      .back-top:active,.back-top.returning{color:var(--paper);background:var(--blue);border-color:var(--blue);box-shadow:0 0 0 5px var(--hover)}
      .back-top:active{transform:scale(.87);transition:none}
      .back-top.returning svg{animation:lift .34s ease-out}
      @keyframes lift{0%{transform:translateY(3px)}55%{transform:translateY(-4px)}100%{transform:translateY(0)}}
      @media(prefers-reduced-motion:reduce){.back-top,.back-top.returning svg{animation:none;transition:none;transform:none}}
      @media(max-width:820px){
        .back-top{right:8px;bottom:14px;width:34px;height:34px}
        #results{padding-bottom:64px}
      }
      .shortcuts{position:relative;width:min(620px,100%)}
      nav{display:flex;justify-content:center;flex-wrap:wrap;gap:5px;margin:22px auto 0;color:var(--muted)}
      nav svg,.more,.login,.full{color:var(--blue)}
      nav [aria-expanded=true]{background:var(--paper);color:var(--blue);box-shadow:0 2px 8px #235a8d10,inset 0 0 0 1px var(--line)}
      #results{position:absolute;top:100%;width:100%;padding:14px 0 44px}
      .sheet{--tint:color-mix(in srgb,var(--hover) 40%,var(--paper));--accent:#0076a6;background:var(--paper);border:1px solid var(--line);border-radius:22px;box-shadow:0 12px 36px #235a8d10;text-align:center;padding:8px;font-size:14px}
      .bar{display:flex;align-items:center;gap:4px;color:var(--muted);padding:3px 2px 8px 6px}
      .bar button,.bar a{padding:8px;gap:4px;font-size:13px;white-space:nowrap}
      .types{display:flex;flex-wrap:wrap;gap:2px}
      .types button{padding:7px 9px;border-radius:9px;font-size:14px}
      .types [aria-pressed=true]{color:var(--accent);background:var(--hover);font-weight:600}
      .note{display:block;margin-top:3px;font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      @media(max-width:590px){.bar:has(.types:not([hidden])){flex-wrap:wrap}.types{width:100%;order:1}.types button{padding:6px}}
      .bar strong{letter-spacing:.5px}
      select{min-width:0;max-width:60%;font:inherit;color:inherit;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:5px;cursor:pointer}
      .full{margin-left:auto}
      .dismiss{margin-left:auto}
      .full:not([hidden])+.dismiss{margin-left:0}
      .status:not(:empty){padding:23px 0;color:var(--muted)}
      .item{display:flex;text-align:left;padding:10px;gap:14px}
      .entry,.actions{display:flex;align-items:center}
      .entry{flex-wrap:wrap}
      .entry .item{flex:1;min-width:0}
      .actions{gap:4px;margin-right:2px}
      .remove{padding:8px;color:var(--muted);border-radius:50%}
      .confirm,.failure,.remove:hover{color:#c33152;background:#fff0f3}
      :host([dark]) :is(.confirm,.failure,.remove:hover){background:#482436;color:#ffacc0}
      .confirm{padding:8px 11px;font-size:13px;font-weight:550;white-space:nowrap}
      .confirm:hover{color:#fff;background:#cb3458}
      .actions :disabled{opacity:.65;cursor:wait}
      .failure{flex-basis:100%;text-align:right;font-size:12px;border-radius:8px;padding:5px 9px}
      @media(max-width:470px){
        .entry:has(.confirm:not([hidden])) .item{min-height:64px}
        .entry:has(.confirm:not([hidden])) .cover{display:none}
        .actions{gap:0;margin:0}
        .confirm{padding:7px}
      }
      @media(max-width:720px){.actions{margin-right:16px}}
      .cover{position:relative;display:flex;align-items:center;justify-content:center;flex:none;width:clamp(88px,18vw,112px);aspect-ratio:16/9;color:var(--blue);background:var(--hover);border-radius:9px;overflow:hidden}
      .cover img{position:absolute;inset:0;margin:auto;width:100%;height:100%;object-fit:cover;opacity:0}
      .cover img.loaded{opacity:1}
      .cover img.avatar{width:auto;height:64%;aspect-ratio:1;border-radius:50%}
      .cover small{position:absolute;bottom:4px;right:4px;background:#071b2bbc;color:white;font-size:11px;border-radius:4px;padding:1px 4px}
      .info{min-width:0}
      .title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;line-height:1.45;font-weight:550}
      .meta{display:flex;align-items:center;gap:6px;margin-top:5px;color:var(--muted);font-size:12px}
      .meta small{flex:none;font-size:11px;line-height:1.35;padding:0 4px;border-radius:4px;background:var(--hover);font-variant-numeric:tabular-nums}
      .byline{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .byline:empty{display:none}
      @media(max-width:550px){nav{display:grid;grid-template-columns:repeat(2,auto)}form button{padding:12px}form span{display:none}.item{padding:7px 3px;gap:9px}.bar{padding-left:3px}}
      :host([dark]) .sheet{--accent:var(--blue)}
      .bar:has(.types:not([hidden])){border-bottom:1px solid var(--line);margin:0 4px 4px;padding-left:2px}
      .item{transition:none}
      .item:hover{background:var(--tint);color:inherit}
      .item:hover .title{color:var(--accent)}
      .repost{padding:13px 12px;gap:15px}
      .repost .info{flex:1}
      .repost .title{font-size:15px;line-height:1.42;font-weight:600}
      .repost .byline{flex:1;display:flex;align-items:center;gap:5px;white-space:normal;line-height:1.5}
      .repost .byline svg{color:var(--accent);flex:none}
      .repost .byline span{overflow-wrap:anywhere}
      .repost time{margin-left:auto;padding-left:6px;white-space:nowrap;font-size:12px;font-variant-numeric:tabular-nums}
      .repost .note{border-left:2px solid color-mix(in srgb,var(--blue) 32%,var(--line));padding-left:8px;margin-top:6px;line-height:1.45}
      .feed-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;padding:12px 14px;margin:6px 5px 5px;border-radius:14px;background:var(--tint);min-height:68px}
      .feed-footer [role=status]{display:flex;gap:11px;align-items:center;font-size:14px;font-weight:550;line-height:1.5}
      .status-mark{display:grid;place-items:center;color:var(--accent);width:34px;height:34px;border-radius:50%;background:var(--hover);flex:none}
      .detail{display:block;color:var(--muted);font-size:12px;margin-top:2px;font-weight:400;font-variant-numeric:tabular-nums}
      .feed-footer button{flex:none;color:var(--accent);font-size:13px;font-weight:550;padding:8px 13px;background:var(--paper);border-radius:10px;box-shadow:inset 0 0 0 1px var(--line);gap:5px}
      .feed-footer button:hover{background:var(--hover)}
      .feed-footer[data-state=busy]{position:relative;min-height:0;margin:4px 5px;padding:7px 6px 1px;background:none}
      .feed-footer[data-state=busy] [role=status]{color:var(--muted);font-size:13px;font-weight:400;gap:8px}
      [data-state=busy] .status-mark{width:16px;height:16px;background:none}
      [data-state=busy] .status-mark svg{width:16px;height:16px;animation:spin .8s linear infinite}
      .feed-footer[data-state=busy] button{box-shadow:none;font-weight:500;padding:7px 10px}
      .feed-footer[data-state=busy]::before,.feed-footer[data-state=busy]::after{content:"";position:absolute;inset:0 6px auto;height:2px;border-radius:2px;background:var(--line)}
      .feed-footer[data-state=busy]::after{background:var(--blue);transform-origin:left;transform:scaleX(var(--coverage))}
      @media(prefers-reduced-motion:no-preference){.feed-footer[data-state=busy]::after{transition:transform .15s ease-out}}
      .feed-footer:is([data-state=end],[data-state=ready]){justify-content:center;background:none;min-height:0;margin:2px 0;padding:6px}
      [data-state=end] [role=status]{font-size:12px;color:var(--muted);font-weight:400}
      [data-state=ready] button{box-shadow:none}
      @keyframes spin{to{transform:rotate(360deg)}}
      @media(prefers-reduced-motion:reduce){[data-state=busy] .status-mark svg{animation:none}}
      @media(max-width:510px){
        .repost{padding:10px 5px;gap:10px}
        .repost .byline{display:grid;grid-template-columns:auto 1fr;gap:3px 4px}
        .repost time{margin:0;padding:0}
        .repost .byline span{text-wrap:balance}
        .repost time{grid-column:2;font-size:11px}
        .repost .cover{align-self:flex-start;margin-top:2px}
        .feed-footer{gap:6px;padding:10px;margin:4px 0}
        .feed-footer button{padding:8px 10px}
        .feed-footer [role=status]{font-size:13px;gap:8px}
        .status-mark{width:26px;height:26px}
      }
      @media(max-width:380px){.status-mark{display:none}}
      .sheet .bar .edit-types{padding:7px}
      .edit-types[aria-expanded=true]{color:var(--accent);background:var(--hover)}
      .bar .types{min-width:0}
      .timeline-tools,.watch-tools,.editor-top,.filters,.ranking,.choice,.find,.search-tools{display:flex;align-items:center}
      .timeline-tools,.watch-tools{justify-content:space-between;gap:6px;flex-wrap:wrap;margin:6px 12px}
      .heat-help{text-align:left;margin:4px 12px;font-size:12px;color:var(--muted)}
      .range,.search-state,.editor-top{color:var(--muted);font-size:12px}
      .range{font-size:13px;font-variant-numeric:tabular-nums}
      .ranking,.filters{border-radius:9px;background:var(--tint);padding:3px;gap:2px}
      .ranking button,.filters button,.type-editor button{font-size:13px;padding:5px 10px;border-radius:7px;color:var(--muted)}
      .ranking button[aria-pressed=true],.filters button[aria-pressed=true]{background:var(--paper);color:var(--accent);font-weight:600;box-shadow:0 1px 4px #1c508b1a}
      .watch-tools select{font-size:13px;padding:6px 7px}
      .type-editor{margin:6px;background:var(--tint);padding:10px 12px;border-radius:12px}
      .editor-top{flex-wrap:wrap;gap:4px;margin-bottom:7px}
      .type-editor h3{font-size:13px;text-align:left;margin:0;color:var(--muted);font-weight:600}
      .editor-top span{margin-left:6px}
      .editor-top .restore{margin-left:auto;font-size:12px}
      .editor-top .done{color:var(--accent);font-weight:600}
      .choice-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));grid-auto-rows:32px;gap:7px;align-content:start;min-height:32px}
      .candidates{border-top:1px solid var(--line);margin-top:12px;padding-top:10px}
      .candidates h3{margin-bottom:8px}
      .choice{border-radius:8px;background:var(--paper);box-shadow:inset 0 0 0 1px var(--line);user-select:none;white-space:nowrap}
      .choice .add,.choice .grip{flex:1;cursor:grab;touch-action:none;font-size:13px;line-height:18px;padding:7px 0;gap:4px;justify-content:center}
      .chosen .choice,.choice.floating{background:var(--hover);box-shadow:none;color:var(--accent)}
      .choice .grip{padding-left:4px}
      .chosen .choice:only-child .grip{cursor:default;padding-left:0}
      .choice .unpick{padding:7px 3px}
      .choice .unpick:hover{background:var(--paper);color:#cc4261}
      .choice.slot{outline:1px dashed var(--blue);outline-offset:-1px;background:transparent}
      .choice.slot>*{visibility:hidden}
      .choice.floating{position:fixed;z-index:2;pointer-events:none;background:var(--paper);box-shadow:0 6px 18px #15344c30,0 0 0 1px var(--blue)}
      .choices.moving,.choices.moving *{cursor:grabbing}
      .available:empty:after{content:'拖到这里移出';grid-column:1/-1;border:1px dashed var(--line);border-radius:8px;font-size:12px;line-height:30px;color:var(--muted)}
      .items>.item[data-post]{padding:10px 12px}
      .feed-footer[data-state=ready] [role=status]{color:var(--muted);font-size:12px;font-weight:400}
      .feed-footer[data-state=ready] button{background:var(--tint)}
      .feed-footer[data-state=ready] button:hover{background:var(--hover)}
      .find{flex:1;min-width:120px;background:var(--tint);color:var(--muted);border-radius:10px;padding-right:9px;margin:0 6px}
      .find button{border-radius:9px}
      .find:focus-within{box-shadow:0 0 0 2px var(--blue)}
      .find input{font-size:13px;padding:8px 0;color:inherit;width:100%}
      .bar .folders{max-width:36%}
      .search-tools{margin:3px 10px;justify-content:space-between;gap:6px;flex-wrap:wrap}
      .search-state{text-align:left}
      .playlist-note{text-align:left;font-size:12px;line-height:1.6;color:var(--muted);margin:4px 10px}
      .search-tools .filters button{font-size:12px;padding:4px 9px}
      .rank.favorite-plays{display:none}
      .search-tools:has([data-order=plays][aria-pressed=true])~.items .favorite-plays{display:block}
      .search-tools:has([data-order=plays][aria-pressed=true])~.items .folder-tag{display:inline;color:inherit}
      .search-tools:has([data-order=plays][aria-pressed=true])~.items .folder-tag.with-author:before{content:' · '}
      .quote{display:block;padding:0;margin:5px 0 0;font-size:13px;text-align:left;color:var(--muted);line-height:1.5;overflow-wrap:anywhere}
      .quote button{display:inline;padding:0 4px;color:var(--accent);font-size:12px}
      .quote button:hover{background:none;text-decoration:underline}
      .quote .mark{color:var(--accent);font-weight:600}
      .byline:has(.folder-tag){white-space:normal;overflow-wrap:anywhere}
      .folder-tag{display:block;color:var(--accent);margin-top:4px}
      .rank{font-size:12px;display:block;margin-top:4px;color:var(--accent)}
      @media(max-width:590px){
        .bar:has(.find:not([hidden])){flex-wrap:wrap}
        .bar .folders{max-width:52%}
        .find{order:2;flex-basis:100%;margin:4px 0}
        .timeline-tools,.watch-tools{margin:5px}
        .editor-top span{order:1;flex-basis:100%;margin:0;text-align:left}
        .search-tools{margin:3px}
        .bar:has(.types:not([hidden])) .types{width:auto;order:0;flex:1 0 100%}
        .filters button{padding:5px 6px}
        .watch-tools select{max-width:100%}
        .feed-footer[data-state=ready]{padding:10px 7px;margin:4px 0}
      }
    </style>
    <header><b>${brand}纯净站</b>
    <button title="仅本次显示，刷新后恢复">原首页 ${icon('M5 12h14m-6-6 6 6-6 6',17)}</button></header>
    <section>
    <h1>今天想看什么？</h1>
    <form role="search"><input aria-label="搜索哔哩哔哩" placeholder="搜索哔哩哔哩" type="search" autocomplete="off" required><button aria-label="搜索">${icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',21)}<span>搜索</span></button></form>
    <div class="shortcuts">
      <nav aria-label="常用入口">${Object.entries(links).map(([id,[name,,path]])=>`<button id="${id}" aria-expanded="false" aria-controls="results">${icon(path)}${name}</button>`).join('')}</nav>
      <div id="results" role="region" aria-label="入口内容" hidden>
        <div class="sheet">
          <div class="bar">
            <div class="types" role="group" aria-label="动态分类" hidden></div>
            <button hidden class="edit-types" title="自定义动态分类" aria-label="自定义动态分类" aria-expanded="false">${icon('M3 7h9m5 0h4M3 17h4m5 0h9 M17 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M12 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',17)}</button>
            <strong></strong><select class="folders" aria-label="切换收藏夹" hidden></select>
            <div class="find" role="search" aria-label="收藏" hidden>
              <button type="button" aria-label="搜索收藏" title="搜索全部收藏夹">${icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',17)}</button>
              <input type="search" placeholder="搜全部收藏 · 标题或 UP 主" aria-label="搜索全部收藏" autocomplete="off">
            </div>
            <a class="full" target="_blank" rel="noopener">查看全部 ${icon('M6 18 18 6M7 6h11v11',15)}</a>
            <button class="dismiss" aria-label="收起">${icon('m6 6 12 12M18 6 6 18',18)}</button>
          </div>
          <div class="type-editor" hidden>
            <div class="editor-top"><h3>已选分类</h3><span>拖动调整顺序或移入移出</span><button class="restore">重置</button><button class="done">完成</button></div>
            <div class="choices">
              <div class="choice-list chosen" role="group" aria-label="已选分类" tabindex="-1"></div>
              <div class="candidates"><h3>候选分类</h3><div class="choice-list available" role="group" aria-label="候选分类"></div></div>
            </div>
          </div>
          <div class="timeline-tools" hidden>
            <span class="range"></span>
            <div class="ranking" role="group" aria-label="动态排序">
              <button data-sort="latest">最新</button><button data-sort="heat" title="综合播放量和发布时间排序">热度</button>
              <button data-sort="popular" title="按视频累计播放量排序">播放量</button>
            </div>
          </div>
          <div class="heat-help" hidden>短时间内播放量高的视频优先。</div>
          <div class="watch-tools" hidden>
            <div class="filters" role="group" aria-label="观看进度">
              <button data-filter="all">全部</button><button data-filter="new">未看</button><button data-filter="started">观看中</button><button data-filter="done">已看完</button>
            </div>
            <select class="duration" aria-label="视频时长"><option value="0">时长不限</option><option value="600">10 分钟以内</option><option value="900">15 分钟以内</option><option value="1800">30 分钟以内</option><option value="-1800">30 分钟以上</option></select>
          </div>
          <div class="playlist-note" hidden>已从播放列表读取，部分内容和收藏时间可能缺失。</div>
          <div class="search-tools" hidden>
            <div class="search-state" role="status"></div>
            <div class="filters" role="group" aria-label="收藏搜索排序">
              <button data-order="saved" title="按收藏时间从新到旧">最近收藏</button>
              <button data-order="plays" title="按累计播放量从高到低">播放量</button>
            </div>
          </div>
          <div class="items"></div>
          <div class="feed-footer" hidden>
            <div role="status" aria-atomic="true"></div>
            <button hidden></button>
          </div>
          <div role="status" class="status"></div>
          <a class="login" href="https://passport.bilibili.com/login" target="_blank" rel="noopener" hidden>去登录 ↗</a>
          <button class="more" hidden></button>
        </div>
      </div>
    </div>
    </section>
    <button class="back-top" aria-label="回到顶部" title="回到顶部" hidden>${icon('M5 4h14 M12 21V8m-6 6 6-6 6 6',20)}</button>`
    panel=createPanel(ui)
    const backTop=ui.querySelector('.back-top')
    let flight
    const updateArrow=()=>{backTop.hidden=!flight && node.scrollTop<Math.min(240,node.clientHeight/3)}
    function cancelReturn(){
      if (!flight) return
      cancelAnimationFrame(flight)
      flight=null
      backTop.classList.remove('returning')
      updateArrow()
    }
    node.addEventListener('scroll',updateArrow,{passive:true})
    for (const name of ['wheel','pointerdown','keydown']) node.addEventListener(name,cancelReturn,{passive:true,capture:true})
    backTop.onclick=e=>{
      if (e.detail===0) ui.querySelector('form input').focus({preventScroll:true})
      const distance=node.scrollTop
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        node.scrollTop=0
        updateArrow()
        return
      }
      const start=performance.now(), duration=Math.min(420,240+distance/24)
      backTop.classList.add('returning')
      function step(now){
        const t=Math.max(0,Math.min(1,(now-start)/duration))
        node.scrollTop=distance*(1-t)**3
        if (t<1) flight=requestAnimationFrame(step)
        else cancelReturn()
      }
      flight=requestAnimationFrame(step)
    }
    ui.querySelector('header button').onclick=()=>{temporary=true;update();window.dispatchEvent(new Event('resize'))}
    ui.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      const q=ui.querySelector('input').value.trim()
      if(q)location.assign('https://search.bilibili.com/all?keyword='+encodeURIComponent(q))
    }
    ui.addEventListener('keydown',e=>e.stopPropagation())
    return node
  }
})()
