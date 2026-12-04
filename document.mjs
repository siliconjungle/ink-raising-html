import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateUnit,WebDiagnostic} from '@ink/web-ir';
import {runtimeFile} from '@ink/web-runtime';

const implementation=createHash('sha256').update(readFileSync(import.meta.filename)).digest('hex');
const units=text=>Array.from({length:text.length},(_,i)=>text.charCodeAt(i));
const list=text=>JSON.stringify(units(text??''));
const optional=text=>text===undefined||text===null?'None':`Some(${list(text)})`;
const kinds=new Map([['#document',9],['#document-fragment',11],['#text',3],['#comment',8],['#documentType',10]]);

// Compile the parsed tree into ordinary Ink data. This is deliberately separate
// from browser execution: scripts/styles are data until their runtimes exist.
export function emitDocumentInk(unit,{moduleName}={}) {
  validateUnit(unit,new Set(['html']));
  const name=moduleName??`Ink.Web.RaisedDocument_${unit.identity}`;
  if(!/^[A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*)*$/.test(name))throw new WebDiagnostic('html-ink-module','Invalid Ink module name');
  const nodes=[];
  function visit(tree,parent=null,depth=0) {
    if(depth>200||nodes.length>=250_000)throw new WebDiagnostic('html-ink-budget','HTML document compilation budget exceeded');
    if(!tree||typeof tree.nodeName!=='string')throw new WebDiagnostic('html-ink-tree','Expected a captured HTML node');
    const kind=kinds.get(tree.nodeName)??(typeof tree.tagName==='string'?1:null);
    if(kind===null)throw new WebDiagnostic('html-ink-tree','Unsupported captured HTML node kind');
    for(const key of ['tagName','namespaceURI','value','data','mode','name','publicId','systemId'])if(tree[key]!==undefined&&typeof tree[key]!=='string')throw new WebDiagnostic('html-ink-tree','Invalid captured HTML text field');
    const id=nodes.length+1,record={id,kind,parent,tree,children:[],content:null};nodes.push(record);
    if(tree.childNodes!==undefined&&!Array.isArray(tree.childNodes))throw new WebDiagnostic('html-ink-tree','Invalid captured HTML child list');
    record.children=(tree.childNodes??[]).map(child=>visit(child,id,depth+1));
    if(tree.content!==undefined) {
      if(kind!==1||tree.tagName!=='template'||tree.namespaceURI!=='http://www.w3.org/1999/xhtml'||tree.content?.nodeName!=='#document-fragment')throw new WebDiagnostic('html-ink-tree','Unexpected captured template content');
      record.content=visit(tree.content,null,depth+1);
    }
    return id;
  }
  if(!['#document','#document-fragment'].includes(unit.tree?.nodeName))throw new WebDiagnostic('html-ink-tree','HTML compilation requires a document or fragment root');
  const root=visit(unit.tree);
  const records=nodes.map(({kind,parent,tree,children,content})=>{
    if(tree.attrs!==undefined&&!Array.isArray(tree.attrs))throw new WebDiagnostic('html-ink-tree','Invalid captured HTML attributes');
    const attributes=(tree.attrs??[]).map(a=>{
      if(!a||typeof a.name!=='string'||typeof a.value!=='string'||[a.namespace,a.prefix].some(x=>x!==undefined&&x!==null&&typeof x!=='string'))throw new WebDiagnostic('html-ink-tree','Invalid captured HTML attribute');
      return `d.Attribute{namespace:${optional(a.namespace)},prefix:${optional(a.prefix)},name:${list(a.name)},value:${list(a.value)}}`;
    });
    return `d.Node{kind:${kind},name:${list(kind===10?tree.name:tree.tagName??tree.nodeName)},namespace:${list(tree.namespaceURI)},data:${list(kind===3?tree.value:kind===8?tree.data:'')},public_id:${list(tree.publicId)},system_id:${list(tree.systemId)},mode:${list(tree.mode)},attributes:[${attributes}],parent:${parent===null?'None':`Some(${parent})`},children:${JSON.stringify(children)},template_content:${content===null?'None':`Some(${content})`}}`;
  });
  const source=`module ${name};\nimport ${JSON.stringify(runtimeFile('document.ink'))} as d;\nimport ${JSON.stringify(runtimeFile('dom-tree.ink'))} as tree;\nfn html_document()->d.Document{return d.Document{root:${root},nodes:[${records}]};}\nfn html_text_content()->Result<Option<List<u32>>,d.Error>{let document=html_document();return d.text_content(document,document.root);}\nfn html_tree()->Result<tree.Mutation,tree.Failure>{return tree.import_document(tree.empty(),html_document(),true);}\n`;
  return {source,exports:[{source:'html_document',pure:'html_document'},{source:'html_text_content',pure:'html_text_content'},{source:'html_tree',pure:'html_tree'}],
    document:{root,nodes:nodes.length,fragment:unit.tree.nodeName==='#document-fragment'},
    frontend:{format:'ink-web-html-document-frontend-v1',unit_identity:unit.identity,source_sha256:unit.source_sha256,implementation_sha256:implementation,parser:unit.parser},
    scope:'Executable parsed HTML data, ordinary queries and initialization of the ownership/mutation tree kernel. Trusted parse5 capture; no source-equivalence proof, JS DOM wrappers, runtime parser, observers/live ranges/custom-element/connection hooks/events/scripts/CSS/layout/paint, target or full platform conformance is granted.'};
}
