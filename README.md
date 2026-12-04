# HTML raising

`raise(source, options)` captures HTML with pinned parse5, preserving implied
nodes, document modes, template fragments, namespaces and source locations.
`emitDocumentInk(unit)` compiles that captured document into ordinary Ink records
and executable tree-query functions from the `@ink/web-runtime` document library.
The existing generic Ink lowerings handle the resulting core.

The shared compiler supports `checkInk(unit, {mode: 'document', compiler, output})`
and `compileInk(admitted, {target: 'javascript' | 'rust'})`. The CLI accepts
`--mode document` for `ink-source`, `check-ink` and `build`.

This data layer is a foundation for the requested browser runtime. Runtime HTML
parsing, JavaScript DOM wrappers, ownership, mutation, live collections, events,
scripts, CSS/layout/painting and complete source/standards conformance remain
unfinished. Parser trust, finite execution checks and source-equivalence proofs
are separate obligations.

Install this development library from `git+https://github.com/siliconjungle/ink-raising-html.git`. Internal dependencies use full Git commit pins. An npm registry release and complete web-platform support are not implied.
