import {test} from 'node:test'
import assert from 'node:assert/strict'
import {acceso} from './auth.mjs'
const env={SHOPIFY_SHOP:'prueba.myshopify.com',SHOPIFY_CLIENT_ID:'demo',SHOPIFY_CLIENT_SECRET:'test'}
test('rechaza dominio externo antes de enviar',()=>assert.rejects(acceso({...env,SHOPIFY_SHOP:'prueba.myshopify.com.invalid'}),/dominio/))
test('sin credencial no hay solicitud',()=>assert.rejects(acceso({SHOPIFY_SHOP:env.SHOPIFY_SHOP}),/credenciales/))
test('token directo',async()=>assert.equal((await acceso({...env,SHOPIFY_ADMIN_TOKEN:'abc'})).token,'abc'))
test('app propia',async()=>assert.equal((await acceso(env,async(url,opts)=>{
 assert.equal(url,'https://prueba.myshopify.com/admin/oauth/access_token')
 assert.equal(opts.redirect,'error')
 assert.equal(opts.body.get('grant_type'),'client_credentials')
 return Response.json({access_token:'abc'})
})).token,'abc'))
test('rechazo sin filtrar respuesta',()=>assert.rejects(acceso(env,async()=>new Response('test',{status:401})),/HTTP 401$/))
