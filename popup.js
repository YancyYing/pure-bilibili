const section=document.querySelector('section')
const theme=document.querySelector('select')
const media=matchMedia('(prefers-color-scheme: dark)')
section.innerHTML=Object.entries(links).map(([key,[name,,path]])=>
  `<label><span>${icon(path)}${name}</span><input type="checkbox" role="switch" id="${key}"></label>`).join('')
for(const button of document.querySelectorAll('button')){
  button.onclick=()=>chrome.storage.local.set({mode:button.id})
}
section.onchange=({target})=>chrome.storage.local.set({[target.id]:target.checked})
theme.onchange=()=>chrome.storage.local.set({theme:theme.value})
function applyTheme(){
  document.documentElement.classList.toggle('dark',theme.value==='dark'||theme.value==='auto'&&media.matches)
}
media.onchange=applyTheme
watch(s=>{
  theme.value=s.theme
  applyTheme()
  document.querySelector('div').hidden=s.mode!=='clean'
  document.querySelector('p').textContent={
    original:'保留 B 站原有首页，外观仅作用于扩展面板。',
    clean:'点击首页入口，在搜索框下方查看内容。',
    focus:'隐藏所有常用入口，只保留居中搜索。'
  }[s.mode]
  for(const b of document.querySelectorAll('button'))b.setAttribute('aria-pressed',String(s.mode===b.id))
  for(const input of section.querySelectorAll('input'))input.checked=s[input.id]
})
