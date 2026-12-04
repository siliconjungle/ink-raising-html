import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as api from '../index.mjs';
test('public package source and dependency boundary',()=>{const unit=api.raise("<!doctype html><html><body><div>Hello</div></body></html>",{filename:'public-example.html'});assert.equal(unit.dialect,"html");assert.equal(unit.source,"<!doctype html><html><body><div>Hello</div></body></html>");});
