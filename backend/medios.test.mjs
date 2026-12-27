import test from 'node:test'
import assert from 'node:assert/strict'
import {inspect} from './medios.mjs'
import {catalogo} from '../v24.mjs'
function fixture(m){
  const items=m.colores.flatMap(color=>(m.ancho?[m.ancho]:[160,170,180,190,200]).map(w=>({
    id:color+'-'+w, media:{nodes:[]},
    selectedOptions:[{name:'Color',value:color.replaceAll('-',' ')},{name:'Ancho',value:w+' cm'}]
  })))
  return {handle:m.handle,title:m.handle,tags:['deco-v24'],status:'ACTIVE',
    variants:{pageInfo:{hasNextPage:false},nodes:items},media:{nodes:[]}}
}
test('Las medidas de un color comparten foto. Una segunda ejecución no añade nada',()=>{
  for(const m of catalogo){
    const p=fixture(m),plan=inspect(m,p)
    assert.equal(plan.missing.length,m.colores.length)
    p.media.nodes=plan.missing.map((x,i)=>({...x,id:m.colores[i],status:'READY'})).reverse()
    const next=inspect(m,p)
    assert.equal(next.links.length,p.variants.nodes.length)
    for(const link of next.links){
      assert.ok(link.variantId.startsWith(link.mediaIds[0]+'-'))
      p.variants.nodes.find(v=>v.id===link.variantId).media.nodes.push({id:link.mediaIds[0]})
    }
    assert.ok(inspect(m,p).done)
  }
})
test('No asociar si había material ajeno, otra foto, variantes incompletas o cambios',()=>{
  const m=catalogo[0]
  for(const change of [
    p=>p.media.nodes.push({alt:'otro'}),
    p=>p.variants.nodes[0].media.nodes.push({id:'otro'}),
    p=>p.variants.nodes.pop(),p=>p.handle='otro',p=>p.tags=[],p=>p.variants.pageInfo.hasNextPage=true
  ]){
    const p=fixture(m)
    change(p)
    assert.throws(()=>inspect(m,p),/control/)
  }
})
