(()=>{
 const grid=document.querySelector('#sofas')
 const key='deco-favoritos-v24'
 let fav=new Set()
 try{fav=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
 const home=document.querySelector('.logo').href.split('#')[0]
 document.querySelector('#cartButton').onclick=()=>location.assign(window.Shopify.routes.root+'cart')
 document.querySelector('#favoritesButton').onclick=()=>location.assign(home+'#favoritos')
 if(!grid)return
 function filter(){
  const tab=location.hash.slice(1)
  let count=0
  for(const card of grid.querySelectorAll('[data-product]')){
   const liked=fav.has(card.dataset.product)
   const btn=card.querySelector('.favorite-button')
   btn.classList.toggle('is-favorite',liked)
   btn.setAttribute('aria-pressed',liked)
   card.hidden=tab==='favoritos'?!liked:tab==='ofertas'?card.dataset.sale!=='true':['dos-cuerpos','tres-cuerpos','sofa-cama'].includes(tab)&&!card.dataset.tags.split(',').includes(tab)
   if(!card.hidden)count++
  }
  document.querySelector('#empty').hidden=!!count
  document.querySelectorAll('.category-tab').forEach(a=>a.classList.toggle('active',a.hash===(tab?location.hash:'#sofas')))
  if(tab)(document.getElementById(tab)||grid).scrollIntoView()
 }
 grid.addEventListener('click',e=>{
  const btn=e.target.closest('.favorite-button')
  if(!btn)return
  const id=btn.closest('[data-product]').dataset.product
  if(fav.has(id))fav.delete(id);else fav.add(id)
  try{localStorage.setItem(key,JSON.stringify([...fav]))}catch{}
  filter()
 })
 window.addEventListener('hashchange',filter)
 filter()
})()
