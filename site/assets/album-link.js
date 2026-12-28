
if(new URLSearchParams(location.search).has('universe')){
 const root=document.getElementById('app')
 function attach(){
  const heading=root.querySelector('.mu-album .mu-total')
  if(!heading||heading.parentNode.querySelector('.museum-footprints'))return
  const link=document.createElement('a')
  link.href='/museum/#footprints'
  link.className='museum-footprints'
  link.textContent='✦　我的观赛足迹　↗'
  link.style.cssText='display:flex;justify-content:center;margin:12px 0 16px;padding:12px;border:1px solid #ffda9155;border-radius:9px;color:#ffda91;background:#091833b5;font-size:15px;text-decoration:none;'
  heading.after(link)
 }
 new MutationObserver(attach).observe(root,{childList:true,subtree:true})
 attach()
}
