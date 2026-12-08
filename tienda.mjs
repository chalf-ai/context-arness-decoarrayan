import {catalogo,carrito} from './v24.mjs'
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,'-')
export function linea(product,handle,color,cm){
 const model=catalogo.find(p=>p.handle===handle)
 if(!model||product.handle!==handle||product.variants.pageInfo?.hasNextPage!==false)return null
 const rows=product.variants.nodes.flatMap(v=>{
  const opts=new Map()
  for(const {name,value} of v.selectedOptions){
   let k=slug(name)
   if(k==='medida')k='ancho'
   if(!['color','ancho'].includes(k)||opts.has(k))return []
   opts.set(k,value)
  }
  const width=opts.get('ancho')?.trim().match(/^(\d+)\s*(?:cm)?$/i)
  if(!opts.get('color')||(opts.has('ancho')&&!width)||!/^gid:\/\/shopify\/ProductVariant\/[1-9]\d*$/.test(v.id))return []
  return [{handle,id:v.id,availableForSale:v.availableForSale===true,color:slug(opts.get('color')),cm:width?Number(width[1]):model.ancho}]
 })
 return carrito(handle,slug(color),cm,rows)
}
export function pedido(product,handle,color,cm){
 const line=linea(product,handle,color,cm)
 if(!line)throw Error('Selección sin variante única disponible')
 return {query:'mutation Crear($input: CartInput!) { cartCreate(input: $input) { cart { id checkoutUrl } userErrors { field message } } }',variables:{input:{lines:[line]}}}
}
