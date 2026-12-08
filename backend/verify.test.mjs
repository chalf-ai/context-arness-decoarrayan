import {verify} from './verify.mjs'
import {themeId} from './shop.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
const base={shop:{primaryDomain:{host:'www.decoarrayan.cl'}},currentAppInstallation:{accessScopes:['read_themes','read_products'].map(handle=>({handle}))},theme:{id:themeId,role:'UNPUBLISHED'},products:{nodes:[]}}
test('acepta catálogo vacío para comprobar acceso',()=>verify(base))
for(const key of Object.keys(base)) test('rechaza respuesta sin '+key,()=>assert.throws(()=>verify({...base,[key]:null})))
