const links = {
  dynamic:['动态','https://t.bilibili.com/','M4 10a8 8 0 0 1 16 0v6l2 2H2l2-2z M10 21h4 M9 10h6'],
  favorite:['收藏',null,'m12 2 3.1 6.4 7 1-5.1 5 1.2 7L12 18l-6.2 3.4 1.2-7-5.1-5 7-1z'],
  history:['历史记录','https://www.bilibili.com/account/history','M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v6l4 2'],
  later:['稍后再看','https://www.bilibili.com/watchlater/list','M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M10 8l6 4-6 4z']
}
const defaults = {categories:['视频','图文','文字','转发'],sort:'latest',mode:'clean',theme:'auto',...Object.fromEntries(Object.keys(links).map(k=>[k,true]))}
const icon = (path,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
function watch(render){
  let revision=0
  function read(){
    const id=++revision
    chrome.storage.local.get(defaults).then(s=>{if(id===revision)render(s)})
  }
  chrome.storage.local.onChanged.addListener(read)
  read()
}
