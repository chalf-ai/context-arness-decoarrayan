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
;(()=>{
 document.querySelector('[data-back-top]')?.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}))
 document.querySelectorAll('.card-preview').forEach(el=>{
  const toggle=open=>{el.classList.toggle('is-open',open);el.dataset.previewState=open?'open':'closed';el.querySelector('.card-preview-caption').textContent=open?'Como cama':'Como sofá'}
  el.addEventListener('mouseenter',()=>toggle(true))
  el.addEventListener('mouseleave',()=>toggle(false))
  if(el.closest('.v24-gallery')){
   const b=document.createElement('button');b.type='button';b.textContent='Ver sofá abierto / cerrado';b.onclick=()=>toggle(el.dataset.previewState!=='open');el.after(b)
  }
 })
 const form=document.querySelector('.v24-buy')
 if(!form)return
 const select=form.querySelector('select[name=id]'),out=form.querySelector('output'),button=form.querySelector('[type=submit]')
 const gallery=document.querySelector('.v24-gallery'), original=gallery.innerHTML
 const note=document.createElement('p');note.className='da-note';note.setAttribute('aria-live','polite');gallery.after(note)
 const sync=()=>{
  const values=Array.from(form.querySelectorAll('fieldset'),f=>f.querySelector(':checked')?.value)
  const v=Array.from(select.options).find(o=>o.dataset.options===JSON.stringify(values))
  select.value=v?.value||''
  button.disabled=!v||v.disabled
  button.textContent=button.disabled?'No disponible':'Agregar al carrito'
  out.textContent=v?.dataset.price||'Sin combinación'
  const url=new URL(location.href)
  if(v)url.searchParams.set('variant',v.value);else url.searchParams.delete('variant')
  history.replaceState(null,'',url)
  note.textContent=!v?.dataset.image&&gallery.dataset.original&&values[0]!==gallery.dataset.original?'Elegiste '+values[0]+'. La foto muestra '+gallery.dataset.original+'.':''
  if(v?.dataset.image){
   const img=new Image();img.src=v.dataset.image;img.alt=values.join(' · ');gallery.replaceChildren(img)
  }else if(gallery.firstElementChild?.tagName==='IMG')gallery.innerHTML=original
 }
 if(form.querySelector('fieldset')){select.hidden=true;form.addEventListener('change',sync);sync()}
})()
