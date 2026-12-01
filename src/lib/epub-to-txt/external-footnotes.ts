// src/lib/epub-to-txt/external-footnotes.ts
import { resolveRelativePath } from '$lib/utils';
import type {
	ExternalFootnoteCandidate,
	ExternalFootnotePlan,
	ExternalNoterefMatch
} from '$lib/types/epub-to-txt.type';
import {
	findElements,
	getAttr,
	getPlainDomText,
	hasAnyClass,
	hasClass,
	type DomElementNode,
	type DomNode
} from './html-dom';

export interface LoadedEpubDocument {
	path: string;
	docRoot: DomElementNode;
}

/**
 * Extensible pattern tables for external EPUB note detection.
 * Add new real-world EPUB conventions here as additional samples are discovered.
 */
const NOTES_FILENAME_RE =
	/^(?:notes?|endnotes?|footnotes?|rearnotes?|chuthich|chu[-_]?thich)(?:[-_\s]*\d+)*$/i;

const NOTES_TITLE_RE = /^(?:chú\s*thích|ghi\s*chú|chú\s*giải|notes?|endnotes?|footnotes?)[:.\s]*$/i;

const TOC_TITLE_RE = /^(?:mục\s*lục|table\s*of\s*contents|contents|toc)[:.\s]*$/i;

const FOOTNOTE_ID_PATTERNS: RegExp[] = [
	/^(?:fn|footnote|endnote|rearnote|note|ftn|_ftn|_edn|chuthich|chu[-_]?thich|ct)(?:[-_]\d+)*[-_]?(\d+)$/i,
	/^n[-_]?(\d+)$/i
];

const NOTEREF_ID_PATTERNS: RegExp[] = [
	/^(?:fnref|fn[-_]?ref|noteref|note[-_]?ref|_ftnref|_ednref|back|b)(?:[-_]\d+)*[-_]?(\d+)$/i
];

const FOOTNOTE_ITEM_CLASSES = [
	'footnote',
	'footnote-item',
	'footnotebody',
	'endnote',
	'rearnote',
	'note-item',
	'footnote-text'
];

const FOOTNOTE_SECTION_CLASSES = ['footnotes', 'endnotes', 'rearnotes', 'footnote-list'];

const BACKLINK_CLASSES = [
	'notenum',
	'footnote-backref',
	'footnote-backlink',
	'backref',
	'backlink',
	'reversefootnote'
];

const SINGLE_NOTE_BLOCK_TAGS = new Set(['aside', 'p', 'li', 'dd']);

export function isNotesFilename(filePath: string): boolean {
	const fileName = filePath.split('/').pop() || '';
	const baseName = fileName.replace(/\.(xhtml|html|htm)$/i, '');
	return NOTES_FILENAME_RE.test(baseName);
}

function isNotesDocument(docPath: string, docRoot: DomElementNode): boolean {
	if (isNotesFilename(docPath)) {
		return true;
	}
	const titleEl = findElements(docRoot, (el) => el.tag === 'title')[0];
	if (titleEl && NOTES_TITLE_RE.test(getPlainDomText(titleEl).trim())) {
		return true;
	}
	const headings = findElements(docRoot, (el) => el.tag === 'h1' || el.tag === 'h2');
	return (
		headings.length > 0 &&
		headings.length <= 2 &&
		NOTES_TITLE_RE.test(getPlainDomText(headings[0]).trim())
	);
}

function parseInternalDocHref(
	baseDocPath: string,
	rawHref: string | undefined
): { targetDoc: string; fragment: string } | null {
	if (!rawHref) return null;
	const trimmed = rawHref.trim();
	if (!trimmed || /^(?:https?:|mailto:|javascript:|data:|tel:)/i.test(trimmed)) {
		return null;
	}

	const hashIdx = trimmed.indexOf('#');
	const rawDocPart = hashIdx !== -1 ? trimmed.slice(0, hashIdx) : trimmed;
	let fragment = hashIdx !== -1 ? trimmed.slice(hashIdx + 1).trim() : '';

	try {
		fragment = decodeURIComponent(fragment);
	} catch {
		// Keep raw fragment if malformed percent-encoding
	}

	const targetDoc = rawDocPart.split('?')[0].trim()
		? resolveRelativePath(baseDocPath || 'index.xhtml', rawDocPart)
		: baseDocPath;

	return { targetDoc, fragment };
}

/**
 * Collects readable HTML/XHTML paths linked from loaded documents that are not yet loaded
 * (e.g. an external `Notes.xhtml` present in the EPUB archive/manifest but missing from `<spine>`).
 */
export function collectLinkedReadableDocPaths(
	docs: LoadedEpubDocument[],
	alreadyLoadedPaths: Set<string>
): string[] {
	const discovered: string[] = [];
	const seen = new Set(alreadyLoadedPaths);

	for (const doc of docs) {
		for (const anchor of findElements(doc.docRoot, (el) => el.tag === 'a')) {
			const parsed = parseInternalDocHref(doc.path, getAttr(anchor, 'href'));
			if (!parsed) continue;
			const lower = parsed.targetDoc.toLowerCase();
			if (
				/\.(xhtml|html|htm)$/i.test(lower) &&
				lower !== 'nav.xhtml' &&
				!lower.endsWith('/nav.xhtml') &&
				!seen.has(parsed.targetDoc)
			) {
				seen.add(parsed.targetDoc);
				discovered.push(parsed.targetDoc);
			}
		}
	}

	return discovered;
}

function matchPatternTrailingNum(value: string, patterns: RegExp[]): number | null {
	for (const re of patterns) {
		const m = re.exec(value);
		if (m && m[1]) {
			const num = parseInt(m[1], 10);
			return Number.isFinite(num) ? num : null;
		}
	}
	return null;
}

function extractMarkerNumber(text: string): number | null {
	const trimmed = text.trim();
	const m = /^(?:\[(\d+)\]|\((\d+)\)|(\d+)\.?)$/.exec(trimmed);
	if (!m) return null;
	const raw = m[1] ?? m[2] ?? m[3];
	const parsed = parseInt(raw, 10);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function isShortNoteMarkerText(text: string): boolean {
	const trimmed = text.trim();
	if (!trimmed) return false;
	if (extractMarkerNumber(trimmed) !== null) return true;
	return /^(?:[*†‡§※]+|\[[a-zA-Z0-9]{1,4}\]|\([a-zA-Z0-9]{1,4}\))$/.test(trimmed);
}

function hasExplicitNoterefAttrs(el: DomElementNode): boolean {
	const epubType = (getAttr(el, 'epub:type') || '').toLowerCase().split(/\s+/);
	const role = (getAttr(el, 'role') || '').toLowerCase();
	const id = (getAttr(el, 'id') || '').trim();
	const href = (getAttr(el, 'href') || '').trim();
	const hashIdx = href.indexOf('#');
	const fragment = hashIdx !== -1 ? href.slice(hashIdx + 1).trim() : '';

	return (
		hasClass(el, 'noteref') ||
		epubType.includes('noteref') ||
		role === 'doc-noteref' ||
		matchPatternTrailingNum(id, NOTEREF_ID_PATTERNS) !== null ||
		matchPatternTrailingNum(fragment, FOOTNOTE_ID_PATTERNS) !== null
	);
}

function hasExplicitFootnoteAttrs(el: DomElementNode): boolean {
	const epubType = (getAttr(el, 'epub:type') || '').toLowerCase().split(/\s+/);
	const role = (getAttr(el, 'role') || '').toLowerCase();
	const id = (getAttr(el, 'id') || '').trim();

	return (
		epubType.includes('footnote') ||
		epubType.includes('endnote') ||
		epubType.includes('rearnote') ||
		role === 'doc-footnote' ||
		role === 'doc-endnote' ||
		hasAnyClass(el, FOOTNOTE_ITEM_CLASSES) ||
		matchPatternTrailingNum(id, FOOTNOTE_ID_PATTERNS) !== null
	);
}

function buildParentAndIdIndex(docRoot: DomElementNode): {
	parentOf: Map<DomElementNode, DomElementNode>;
	byId: Map<string, DomElementNode>;
} {
	const parentOf = new Map<DomElementNode, DomElementNode>();
	const byId = new Map<string, DomElementNode>();

	const walk = (node: DomElementNode) => {
		for (const child of node.children) {
			if (child.type !== 'element') continue;
			parentOf.set(child, node);
			const id = (getAttr(child, 'id') || '').trim();
			if (id && !byId.has(id)) {
				byId.set(id, child);
			}
			walk(child);
		}
	};

	walk(docRoot);
	return { parentOf, byId };
}

function isValidSingleNoteDiv(divEl: DomElementNode): boolean {
	if (findElements(divEl, (c) => /^h[1-6]$/.test(c.tag)).length > 0) {
		return false;
	}
	const blockDescendantsWithNoteId = findElements(
		divEl,
		(c) =>
			(SINGLE_NOTE_BLOCK_TAGS.has(c.tag) || c.tag === 'div') &&
			matchPatternTrailingNum((getAttr(c, 'id') || '').trim(), FOOTNOTE_ID_PATTERNS) !== null
	);
	return blockDescendantsWithNoteId.length <= 1;
}

function resolveTargetFootnoteContainer(
	targetEl: DomElementNode,
	parentOf: Map<DomElementNode, DomElementNode>
): DomElementNode | null {
	if (SINGLE_NOTE_BLOCK_TAGS.has(targetEl.tag)) {
		return targetEl;
	}
	if (targetEl.tag === 'div' && isValidSingleNoteDiv(targetEl)) {
		return targetEl;
	}

	// If id was placed on an inline anchor/span inside a note paragraph (e.g. <p><a id="n1"></a>...</p>)
	let curr: DomElementNode | undefined = parentOf.get(targetEl);
	while (curr) {
		if (SINGLE_NOTE_BLOCK_TAGS.has(curr.tag)) {
			return curr;
		}
		if (curr.tag === 'div') {
			return isValidSingleNoteDiv(curr) ? curr : null;
		}
		if (curr.tag === 'body' || curr.tag === 'html' || curr.tag === 'root') {
			return null;
		}
		curr = parentOf.get(curr);
	}
	return null;
}

function isInsideTocNav(
	el: DomElementNode,
	parentOf: Map<DomElementNode, DomElementNode>
): boolean {
	let curr: DomElementNode | undefined = el;
	while (curr) {
		if (curr.tag === 'nav') {
			const epubType = (getAttr(curr, 'epub:type') || '').toLowerCase().split(/\s+/);
			const role = (getAttr(curr, 'role') || '').toLowerCase();
			if (epubType.includes('toc') || role === 'doc-toc') {
				return true;
			}
		}
		curr = parentOf.get(curr);
	}
	return false;
}

function isInsideFootnotesContainer(
	el: DomElementNode,
	parentOf: Map<DomElementNode, DomElementNode>
): boolean {
	let curr: DomElementNode | undefined = parentOf.get(el);
	while (curr) {
		const epubType = (getAttr(curr, 'epub:type') || '').toLowerCase().split(/\s+/);
		const role = (getAttr(curr, 'role') || '').toLowerCase();
		if (
			epubType.includes('footnotes') ||
			epubType.includes('endnotes') ||
			epubType.includes('rearnotes') ||
			role === 'doc-endnotes' ||
			hasAnyClass(curr, FOOTNOTE_SECTION_CLASSES)
		) {
			return true;
		}
		curr = parentOf.get(curr);
	}
	return false;
}

function collectSourceIdsForAnchor(
	anchor: DomElementNode,
	parentOf: Map<DomElementNode, DomElementNode>
): Set<string> {
	const ids = new Set<string>();
	const selfId = (getAttr(anchor, 'id') || '').trim();
	if (selfId) ids.add(selfId);

	const parent = parentOf.get(anchor);
	if (parent && (parent.tag === 'sup' || parent.tag === 'span' || parent.tag === 'em')) {
		const parentId = (getAttr(parent, 'id') || '').trim();
		if (parentId) ids.add(parentId);
	}

	// Check immediately preceding empty anchor/span sibling (e.g. <a id="b1"></a><a href="Notes.xhtml#n1">[1]</a>)
	if (parent) {
		const siblings = parent.children;
		const idx = siblings.indexOf(anchor);
		if (idx > 0) {
			const prev = siblings[idx - 1];
			if (
				prev.type === 'element' &&
				(prev.tag === 'a' || prev.tag === 'span') &&
				getPlainDomText(prev).trim() === ''
			) {
				const prevId = (getAttr(prev, 'id') || '').trim();
				if (prevId) ids.add(prevId);
			}
		}
	}

	return ids;
}

function isSupStyledAnchor(
	anchor: DomElementNode,
	parentOf: Map<DomElementNode, DomElementNode>
): boolean {
	if (parentOf.get(anchor)?.tag === 'sup') return true;
	return findElements(anchor, (c) => c.tag === 'sup').length > 0;
}

function isLikelyBacklinkAnchor(
	anchor: DomElementNode,
	targetDocPath: string,
	sourcePath: string,
	sourceIds: Set<string>
): boolean {
	const parsed = parseInternalDocHref(targetDocPath, getAttr(anchor, 'href'));
	if (!parsed || parsed.targetDoc !== sourcePath) return false;

	if (parsed.fragment && sourceIds.has(parsed.fragment)) {
		return true;
	}

	const role = (getAttr(anchor, 'role') || '').toLowerCase();
	const epubType = (getAttr(anchor, 'epub:type') || '').toLowerCase().split(/\s+/);
	if (
		hasAnyClass(anchor, BACKLINK_CLASSES) ||
		role === 'doc-backlink' ||
		epubType.includes('backlink')
	) {
		return true;
	}

	const plain = getPlainDomText(anchor).trim();
	if (!parsed.fragment && (isShortNoteMarkerText(plain) || /[↩↵↑⇧←]/u.test(plain))) {
		return true;
	}

	return false;
}

function extractLeadingMarkerNum(el: DomElementNode): number | null {
	const plain = getPlainDomText(el)
		.replace(/[↩↵↑⇧←]/gu, '')
		.trim();
	const m = /^(?:\[(\d+)\]|\((\d+)\)|(\d+)\.)\s+\S/.exec(plain);
	if (!m) return null;
	const num = parseInt(m[1] ?? m[2] ?? m[3], 10);
	return Number.isFinite(num) && num > 0 ? num : null;
}

/**
 * Analyzes external EPUB documents in a two-pass scan to detect footnote references (`noteref`)
 * and footnote definitions (e.g. `<p id="n1">`, `<li id="fn1">`, `<div class="footnote">`)
 * regardless of custom IDs or element tags.
 */
export function analyzeExternalFootnotes(docs: LoadedEpubDocument[]): ExternalFootnotePlan {
	const noterefByNode = new WeakMap<DomElementNode, ExternalNoterefMatch>();
	const footnotesByDoc = new Map<string, ExternalFootnoteCandidate[]>();
	const notesDocPaths = new Set<string>();

	const docIndices = new Map<
		string,
		{
			docRoot: DomElementNode;
			parentOf: Map<DomElementNode, DomElementNode>;
			byId: Map<string, DomElementNode>;
		}
	>();

	for (const doc of docs) {
		const { parentOf, byId } = buildParentAndIdIndex(doc.docRoot);
		docIndices.set(doc.path, { docRoot: doc.docRoot, parentOf, byId });
		if (isNotesDocument(doc.path, doc.docRoot)) {
			notesDocPaths.add(doc.path);
		}
	}

	const candidateByContainer = new Map<DomElementNode, ExternalFootnoteCandidate>();
	const confirmedBacklinkAnchors = new Set<DomElementNode>();

	const ensureCandidate = (
		targetDoc: string,
		targetId: string,
		container: DomElementNode,
		rawNum: number | null
	): ExternalFootnoteCandidate => {
		const existing = candidateByContainer.get(container);
		if (existing) {
			if (existing.rawNum === null && rawNum !== null) {
				existing.rawNum = rawNum;
			}
			return existing;
		}
		const elementId = (getAttr(container, 'id') || '').trim() || targetId;
		const candidate: ExternalFootnoteCandidate = {
			sourcePath: targetDoc,
			key: elementId ? `${targetDoc}#${elementId}` : '',
			elementId,
			rawNum,
			element: container,
			backlinkElements: new Set<DomElementNode>()
		};
		candidateByContainer.set(container, candidate);
		const list = footnotesByDoc.get(targetDoc) ?? [];
		list.push(candidate);
		footnotesByDoc.set(targetDoc, list);
		return candidate;
	};

	// Pass 1: Match noteref -> footnote pairs across all loaded documents
	for (const doc of docs) {
		const sourceIdx = docIndices.get(doc.path);
		if (!sourceIdx) continue;

		for (const anchor of findElements(doc.docRoot, (el) => el.tag === 'a')) {
			if (confirmedBacklinkAnchors.has(anchor)) continue;
			if (isInsideTocNav(anchor, sourceIdx.parentOf)) continue;

			const rawHref = getAttr(anchor, 'href') || '';
			const parsedHref = parseInternalDocHref(doc.path, rawHref);
			if (!parsedHref || !parsedHref.fragment) continue;

			// Never treat a backlink from a dedicated notes doc/section back to a chapter as a noteref
			const sourceIsNotesContext =
				notesDocPaths.has(doc.path) || isInsideFootnotesContainer(anchor, sourceIdx.parentOf);
			if (
				sourceIsNotesContext &&
				parsedHref.targetDoc !== doc.path &&
				!notesDocPaths.has(parsedHref.targetDoc)
			) {
				continue;
			}

			const targetIdx = docIndices.get(parsedHref.targetDoc);
			if (!targetIdx) continue;

			const targetEl = targetIdx.byId.get(parsedHref.fragment);
			if (!targetEl) continue;

			// If the target element is itself a non-empty hyperlink (e.g. a chapter noteref <a id="b1" href="...">),
			// this link is a backlink pointing at a noteref, not a noteref pointing at a footnote.
			if (
				targetEl.tag === 'a' &&
				Boolean(getAttr(targetEl, 'href')) &&
				getPlainDomText(targetEl).trim()
			) {
				continue;
			}

			const container = resolveTargetFootnoteContainer(targetEl, targetIdx.parentOf);
			if (!container) continue;

			const anchorText = getPlainDomText(anchor).trim();
			const markerNum = extractMarkerNumber(anchorText);
			const isSup = isSupStyledAnchor(anchor, sourceIdx.parentOf);
			const explicitNoteref = hasExplicitNoterefAttrs(anchor);
			const sourceIds = collectSourceIdsForAnchor(anchor, sourceIdx.parentOf);

			// Check for backlinks inside target container pointing back to this source doc/anchor
			const backlinks = findElements(container, (c) => c.tag === 'a').filter((backAnchor) =>
				isLikelyBacklinkAnchor(backAnchor, parsedHref.targetDoc, doc.path, sourceIds)
			);

			const isBidirectional =
				backlinks.length > 0 && (isShortNoteMarkerText(anchorText) || isSup || explicitNoteref);
			const targetIsDedicatedNotes =
				notesDocPaths.has(parsedHref.targetDoc) ||
				isInsideFootnotesContainer(container, targetIdx.parentOf);
			const targetHasFootnoteSemantics =
				hasExplicitFootnoteAttrs(container) ||
				matchPatternTrailingNum(parsedHref.fragment, FOOTNOTE_ID_PATTERNS) !== null ||
				(markerNum !== null && extractLeadingMarkerNum(container) === markerNum);

			const isOneWayFootnote =
				(explicitNoteref || markerNum !== null) &&
				(isSup || isShortNoteMarkerText(anchorText)) &&
				(targetIsDedicatedNotes || targetHasFootnoteSemantics);

			if (!isBidirectional && !isOneWayFootnote) continue;

			const rawNum =
				markerNum ??
				matchPatternTrailingNum(parsedHref.fragment, FOOTNOTE_ID_PATTERNS) ??
				extractLeadingMarkerNum(container);

			const candidate = ensureCandidate(
				parsedHref.targetDoc,
				parsedHref.fragment,
				container,
				rawNum
			);
			noterefByNode.set(anchor, {
				targetKey: candidate.key || `${parsedHref.targetDoc}#${parsedHref.fragment}`,
				rawNum,
				href: rawHref
			});
			for (const bl of backlinks) {
				candidate.backlinkElements.add(bl);
				confirmedBacklinkAnchors.add(bl);
			}
		}
	}

	// Pass 2: Capture unreferenced footnote blocks in dedicated notes documents or footnote sections
	// (only elements with explicit footnote signals so normal prose is never misclassified)
	for (const doc of docs) {
		const idx = docIndices.get(doc.path);
		if (!idx) continue;

		const isDedicatedNotes = notesDocPaths.has(doc.path);
		const docAlreadyHasFootnotes = (footnotesByDoc.get(doc.path)?.length ?? 0) > 0;

		for (const el of findElements(
			doc.docRoot,
			(c) => SINGLE_NOTE_BLOCK_TAGS.has(c.tag) && c.tag !== 'aside'
		)) {
			if (candidateByContainer.has(el)) continue;

			const inFootnotesSection = isInsideFootnotesContainer(el, idx.parentOf);
			if (!isDedicatedNotes && !inFootnotesSection) continue;

			const id = (getAttr(el, 'id') || '').trim();
			const idNum = matchPatternTrailingNum(id, FOOTNOTE_ID_PATTERNS);
			const leadingNum = extractLeadingMarkerNum(el);
			const hasRoleOrClass =
				hasAnyClass(el, FOOTNOTE_ITEM_CLASSES) ||
				(getAttr(el, 'role') || '').toLowerCase() === 'doc-footnote' ||
				(getAttr(el, 'role') || '').toLowerCase() === 'doc-endnote';

			const qualifies =
				hasRoleOrClass ||
				idNum !== null ||
				(isDedicatedNotes && docAlreadyHasFootnotes && leadingNum !== null);

			if (qualifies) {
				ensureCandidate(doc.path, id, el, leadingNum ?? idNum);
			}
		}
	}

	return {
		noterefByNode,
		footnotesByDoc,
		notesDocPaths
	};
}

/**
 * Checks whether a document still has meaningful non-footnote content after stripping extracted
 * footnotes. Returns `true` only when skipping it will NOT lose any real text content.
 */
export function isEmptyOrNotesHeaderOnlyDom(
	docRoot: DomElementNode,
	extractedCount: number
): boolean {
	if (extractedCount <= 0) {
		return false;
	}

	const body = findElements(docRoot, (el) => el.tag === 'body')[0] || docRoot;
	const remainingHeadings: string[] = [];
	let hasNonHeadingText = false;

	const inspect = (nodes: DomNode[], inHeading: boolean) => {
		for (const node of nodes) {
			if (node.type === 'text') {
				if (!inHeading && getPlainDomText(node).trim().length > 0) {
					hasNonHeadingText = true;
				}
				continue;
			}
			if (
				node.tag === 'head' ||
				node.tag === 'script' ||
				node.tag === 'style' ||
				node.tag === 'noscript'
			) {
				continue;
			}
			if (node.tag === 'img' || node.tag === 'svg' || node.tag === 'figure') {
				hasNonHeadingText = true;
				continue;
			}
			if (/^h[1-6]$/.test(node.tag)) {
				const hText = getPlainDomText(node).trim();
				if (hText) {
					remainingHeadings.push(hText);
				}
				continue;
			}
			inspect(node.children, inHeading);
		}
	};

	inspect(body.children, false);

	if (hasNonHeadingText) {
		return false;
	}
	if (remainingHeadings.length === 0) {
		return true;
	}
	return remainingHeadings.length === 1 && NOTES_TITLE_RE.test(remainingHeadings[0]);
}

/**
 * Checks whether an XHTML document is solely a TOC `<nav>` page (without surrounding chapter prose).
 */
export function isPureTocNavDocument(docRoot: DomElementNode): boolean {
	const hasTocNav =
		findElements(docRoot, (el) => {
			if (el.tag !== 'nav') return false;
			const epubType = (getAttr(el, 'epub:type') || '').toLowerCase().split(/\s+/);
			const role = (getAttr(el, 'role') || '').toLowerCase();
			return epubType.includes('toc') || role === 'doc-toc';
		}).length > 0;

	if (!hasTocNav) return false;

	const body = findElements(docRoot, (el) => el.tag === 'body')[0] || docRoot;
	const remainingHeadings: string[] = [];
	let hasContentOutsideNav = false;

	const inspect = (nodes: DomNode[]) => {
		for (const node of nodes) {
			if (node.type === 'text') {
				if (getPlainDomText(node).trim().length > 0) {
					hasContentOutsideNav = true;
				}
				continue;
			}
			if (
				node.tag === 'nav' ||
				node.tag === 'head' ||
				node.tag === 'script' ||
				node.tag === 'style' ||
				node.tag === 'noscript'
			) {
				continue;
			}
			if (/^h[1-6]$/.test(node.tag)) {
				const hText = getPlainDomText(node).trim();
				if (hText) remainingHeadings.push(hText);
				continue;
			}
			if (node.tag === 'img' || node.tag === 'svg') {
				hasContentOutsideNav = true;
				continue;
			}
			inspect(node.children);
		}
	};

	inspect(body.children);
	if (hasContentOutsideNav) return false;
	return (
		remainingHeadings.length === 0 ||
		(remainingHeadings.length === 1 && TOC_TITLE_RE.test(remainingHeadings[0]))
	);
}
