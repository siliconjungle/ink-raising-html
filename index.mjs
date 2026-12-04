import {parse, parseFragment} from 'parse5';
import {createUnit, WebDiagnostic} from '@ink/web-ir';
export {emitDocumentInk} from './document.mjs';

export function raise(source, {filename = '<source>', fragment = false, scriptingEnabled = true} = {}) {
  if (typeof source !== 'string') throw new WebDiagnostic('html-input', 'HTML source must be a string');
  const diagnostics = [];
  const document = (fragment ? parseFragment : parse)(source, {sourceCodeLocationInfo: true, scriptingEnabled, onParseError: d => diagnostics.push({...d})});
  let remaining = 250_000;
  function node(n, depth = 0) {
    if (--remaining < 0 || depth > 200) throw new WebDiagnostic('html-budget', 'HTML tree budget exceeded');
    const output = Object.fromEntries(['nodeName', 'tagName', 'namespaceURI', 'mode', 'name', 'publicId', 'systemId', 'value', 'data'].filter(k => n[k] !== undefined).map(k => [k, n[k]]));
    if (n.attrs) output.attrs = n.attrs.map(a => ({...a}));
    if (n.childNodes) output.childNodes = n.childNodes.map(c => node(c, depth + 1));
    if (n.content) output.content = node(n.content, depth + 1);
    if (n.sourceCodeLocation) output.sourceCodeLocation = n.sourceCodeLocation;
    return output;
  }
  return createUnit({dialect: 'html', source, filename, tree: node(document), parser: {name: 'parse5', version: '8.1.1', fragment, scriptingEnabled}, diagnostics});
}
