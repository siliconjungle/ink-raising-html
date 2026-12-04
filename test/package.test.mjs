import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as api from '../index.mjs';
test('public package source and dependency boundary',()=>{const unit=api.raise("<!doctype html><html><body><div>Hello</div></body></html>",{filename:'public-example.html'});assert.equal(unit.dialect,"html");assert.equal(unit.source,"<!doctype html><html><body><div>Hello</div></body></html>");});
test('ordinary executable HTML document source',()=>{const unit=api.raise('<template><b>A</b></template>',{fragment:true});const emitted=api.emitDocumentInk(unit);assert.ok(emitted.source.includes('document.ink'));assert.ok(emitted.source.includes('template_content:Some('));});
test('ordinary owned DOM tree initialization',()=>{const emitted=api.emitDocumentInk(api.raise('<template><b>A</b></template>',{fragment:true}));assert.ok(emitted.exports.some(item=>item.source==='html_tree'));assert.ok(emitted.source.includes('dom-tree.ink'));});
