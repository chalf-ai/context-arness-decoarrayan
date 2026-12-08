import {test} from 'node:test'
import assert from 'node:assert/strict'
import {catalogo} from '../v24.mjs'
import {validar,archivos,themeId} from './shop.mjs'
function sample(){
 const d={shop:{primaryDomain:{host:'www.decoarrayan.cl'}},theme:{id:themeId,name:'deco-v24-dev',role:'UNPUBLISHED'}}
 let i=0
 for(const m of catalogo)d[m.handle]={handle:m.handle,status:'ACTIVE',onlineStoreUrl:'https://example.org/'+m.handle,variants:{pageInfo:{hasNextPage:false},nodes:m.colores.map(color=>({id:'gid://shopify/ProductVariant/'+(++i),price:'1',selectedOptions:[{name:'Color',value:color},{name:'Ancho',value:(m.ancho??180)+' cm'}]}))}}
 return d
}
test('catálogo completo',()=>validar(sample()))
for(const [name,change] of Object.entries({
 publicado:d=>d.theme.role='MAIN',destino:d=>d.shop.primaryDomain.host='otro',id:d=>d.theme.id='otro',
 faltante:d=>delete d.radal,duplicado:d=>d.radal.variants.nodes.push(d.radal.variants.nodes[0]),
 color:d=>d.radal.variants.nodes.pop(),precio:d=>d.radal.variants.nodes[0].price='0',
 ancho:d=>d.radal.variants.nodes[0].selectedOptions.pop(),paginado:d=>d.radal.variants.pageInfo.hasNextPage=true,
 borrador:d=>d.ulmo.status='DRAFT'
}))test(name,()=>{const d=sample();change(d);assert.throws(()=>validar(d))})
test('tema dinámico y sin sobrescribir preferencias',async()=>{
 const files=await archivos()
 assert(!files.some(f=>f.filename.includes('settings_data')))
 const html=files.find(f=>f.filename==='sections/sofas.liquid').body.value
 assert(html.includes('all_products[modelo]'))
 for(const m of catalogo)assert(html.includes(m.handle))
})
