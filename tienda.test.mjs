import test from 'node:test'
import assert from 'node:assert/strict'
import {linea,pedido} from './tienda.mjs'
import {catalogo} from './v24.mjs'
const v={id:'gid://shopify/ProductVariant/123',availableForSale:true,selectedOptions:[{name:'Color',value:'Gris Perla'},{name:'Medida',value:'180 cm'}]}
const prod=(nodes,more=false)=>({handle:'radal',variants:{nodes,pageInfo:{hasNextPage:more}}})
const check=p=>linea(p,'radal','gris-perla',180)
test('pedido sin precio local',()=>assert.deepEqual(pedido(prod([v]),'radal','Gris Perla',180).variables.input.lines,[{merchandiseId:v.id,quantity:1}]))
for(const [k,p] of Object.entries({agotado:prod([{...v,availableForSale:false}]),duplicado:prod([v,v]),incompleto:prod([v],true),ausente:prod([]),otro:{...prod([v]),handle:'ulmo'},sinAncho:prod([{...v,selectedOptions:v.selectedOptions.slice(0,1)}]),opcionExtra:prod([{...v,selectedOptions:[...v.selectedOptions,{name:'Tela',value:'Lino'}]}]),idInvalido:prod([{...v,id:'123'}])}))test(k,()=>assert.equal(check(p),null))
for(const m of catalogo.filter(x=>x.ancho))test(m.handle,()=>{
 for(const color of m.colores){
 const p={...prod([{...v,selectedOptions:[{name:'Color',value:color}]}]),handle:m.handle}
 assert.ok(linea(p,m.handle,color,m.ancho))
 assert.equal(linea(p,m.handle,color,m.ancho+1),null)
 }})
