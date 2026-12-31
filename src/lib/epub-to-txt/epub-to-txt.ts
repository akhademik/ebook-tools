// src/lib/epub-to-txt/epub-to-txt.ts
import JSZip from 'jszip';
import { findOpfPath, extractBookMetadata } from '$lib/epub-editor/epub-book-ops';
import { resolveRelativePath } from '$lib/epub-editor/epub-editor';
import type { ExternalFootnoteCandidate, ExternalFootnotePlan } from '$lib/types/epub-to-txt.type';
import {
	Logger,
	matchIllustrationTagLine,
	toAsciiSlug,
	loadSafeEpubZip,
	validateZipArchiveSafety,
	createZipExtractionBudget,
	readSafeZipEntryText
} from '$lib/utils';
import {
	parseHtmlToDom,
	decodeHtmlEntities,
	getPlainDomText,
	hasClass,
	hasAnyClass,
	getAttr,
	findElements,
	type DomElementNode,
	type DomNode
} from './html-dom';
import {
	analyzeExternalFootnotes,
	collectLinkedReadableDocPaths,
	isEmptyOrNotesHeaderOnlyDom,
	isNotesFilename,
	isPureTocNavDocument,
	type LoadedEpubDocument
} from './external-footnotes';

export { decodeHtmlEntities };

export interface EpubToTxtResult {
	text: string;
	title: string;
	author: string;
	chapterCount: number;
	wordCount: number;
	charCount: number;
	fileName: string;
	txtBlob: Blob;
}

/**
 * Standardize text formatting:
 * 1. Between 2 words, no more than 1 space (collapse multiple spaces/tabs/NBSPs into a single space).
 * 2. Between lines, no more than 1 empty line (collapse 2+ empty lines into at most 1 empty line).
 * 3. Trim leading/trailing spaces per line and for the entire document.
 */
export function cleanTextFormatting(rawText: string): string {
	if (!rawText) return '';

	// Normalize newline characters to \n
	const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

	// Split by newline
	const rawLines = normalized.split('\n');
	const processedLines: string[] = [];

	let prevLineEmpty = false;

	for (const line of rawLines) {
		// Replace multiple horizontal spaces (space, tab, nbsp, ideographic space) with single space
		const cleanedLine = line
			.replace(/[\t \u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+/g, ' ')
			.trim();

		if (cleanedLine === '') {
			// If this line is empty, only push if previous line was NOT empty (maximum 1 empty row)
			if (!prevLineEmpty && processedLines.length > 0) {
				processedLines.push('');
				prevLineEmpty = true;
			}
		} else {
			processedLines.push(cleanedLine);
			prevLineEmpty = false;
		}
	}

	// Remove trailing empty line if any
	while (processedLines.length > 0 && processedLines[processedLines.length - 1] === '') {
		processedLines.pop();
	}

	return processedLines.join('\n');
}

interface InlineStyleState {
	bold: boolean;
	italic: boolean;
	underline: boolean;
	preserveNewlines: boolean;
}

interface TocTargetBucket {
	fragments: Set<string>;
	bareTitles: Map<string, number>;
}

interface TocHeadingIndex {
	hasTocEntries: boolean;
	byPath: Map<string, TocTargetBucket>;
}

interface InlineRenderContext {
	docPath: string;
	footnotes: FootnoteRegistry;
	tocIndex?: TocHeadingIndex;
	externalPlan?: ExternalFootnotePlan;
}

interface ExtractedFootnoteAside {
	sourcePath: string;
	key: string;
	asideId: string;
	rawNum: number | null;
	text: string;
}

interface UnmatchedNoteref {
	sourcePath: string;
	key: string;
	fragmentId: string;
	rawNum: number | null;
	assignedNum: number;
}

function resolveNoterefTargetKey(
	sourcePath: string,
	href: string,
	rawNum: number | null
): { key: string; fragmentId: string } {
	const hashIdx = href.indexOf('#');
	if (hashIdx !== -1) {
		const fragmentId = href.slice(hashIdx + 1).trim();
		const docPart = href.slice(0, hashIdx).trim();
		let cleanDocPart = docPart;
		try {
			cleanDocPart = decodeURIComponent(docPart);
		} catch {
			// Keep raw href path segment
		}
		const targetPath = cleanDocPart
			? resolveRelativePath(sourcePath || 'index.xhtml', cleanDocPart)
			: sourcePath;
		if (fragmentId) {
			return { key: `${targetPath}#${fragmentId}`, fragmentId };
		}
	}
	return {
		key: `inline:${sourcePath}#${rawNum ?? ''}`,
		fragmentId: ''
	};
}

class FootnoteRegistry {
	private refKeyToNum = new Map<string, number>();
	private usedNumbers = new Set<number>();
	private maxAssignedNum = 0;
	private refsByKey = new Map<string, UnmatchedNoteref>();
	private extractedAsides: ExtractedFootnoteAside[] = [];

	allocateNumber(preferredNum: number | null): number {
		let assigned: number;
		if (preferredNum !== null && preferredNum > 0 && !this.usedNumbers.has(preferredNum)) {
			assigned = preferredNum;
		} else {
			assigned = this.maxAssignedNum + 1;
			while (this.usedNumbers.has(assigned)) {
				assigned++;
			}
		}
		this.usedNumbers.add(assigned);
		if (assigned > this.maxAssignedNum) {
			this.maxAssignedNum = assigned;
		}
		return assigned;
	}

	resolveNoteref(
		sourcePath: string,
		href: string,
		rawNum: number | null,
		overrideKey?: string
	): string | null {
		if (!href && rawNum === null && !overrideKey) return null;
		const resolved = resolveNoterefTargetKey(sourcePath, href, rawNum);
		const key = overrideKey || resolved.key;
		const fragmentId =
			overrideKey && overrideKey.includes('#')
				? overrideKey.slice(overrideKey.indexOf('#') + 1)
				: resolved.fragmentId;
		const existing = this.refKeyToNum.get(key);
		if (existing !== undefined) {
			return String(existing);
		}
		const assigned = this.allocateNumber(rawNum);
		this.refKeyToNum.set(key, assigned);
		this.refsByKey.set(key, {
			sourcePath,
			key,
			fragmentId,
			rawNum,
			assignedNum: assigned
		});
		return String(assigned);
	}

	addExtractedAside(aside: ExtractedFootnoteAside): void {
		this.extractedAsides.push(aside);
	}

	finalizeFootnotes(): Map<number, string> {
		const result = new Map<number, string>();
		const remainingAsides: ExtractedFootnoteAside[] = [];
		const unmatchedRefs = new Map(this.refsByKey);

		// Pass 1: Exact resolved docPath#id match
		for (const aside of this.extractedAsides) {
			const assignedNum = aside.key ? this.refKeyToNum.get(aside.key) : undefined;
			if (assignedNum !== undefined) {
				result.set(assignedNum, aside.text);
				unmatchedRefs.delete(aside.key);
			} else {
				remainingAsides.push(aside);
			}
		}

		// Pass 2: Cross-file fragmentId match (when href omitted filename) or same-chapter rawNum fallback
		const stillUnmatchedAsides: ExtractedFootnoteAside[] = [];
		for (const aside of remainingAsides) {
			let matchedKey: string | null = null;
			if (aside.asideId) {
				const matchingRefs = [...unmatchedRefs.values()].filter(
					(r) => r.fragmentId === aside.asideId
				);
				const sameIdAsidesCount = remainingAsides.filter((a) => a.asideId === aside.asideId).length;
				if (matchingRefs.length === 1 && sameIdAsidesCount === 1) {
					matchedKey = matchingRefs[0].key;
				}
			}
			if (!matchedKey && aside.rawNum !== null) {
				const sameDocRef = [...unmatchedRefs.values()].find(
					(r) => r.sourcePath === aside.sourcePath && r.rawNum === aside.rawNum
				);
				if (sameDocRef) {
					matchedKey = sameDocRef.key;
				}
			}

			if (matchedKey) {
				const ref = unmatchedRefs.get(matchedKey);
				if (ref) {
					result.set(ref.assignedNum, aside.text);
					unmatchedRefs.delete(matchedKey);
				}
			} else {
				stillUnmatchedAsides.push(aside);
			}
		}

		// Pass 3: Preserve any unreferenced footnote <aside> elements at the end
		for (const aside of stillUnmatchedAsides) {
			const assignedNum = this.allocateNumber(aside.rawNum);
			result.set(assignedNum, aside.text);
		}

		return result;
	}
}

const DEFAULT_INLINE_STYLE: InlineStyleState = {
	bold: false,
	italic: false,
	underline: false,
	preserveNewlines: false
};

function getElementInlineFlags(el: DomElementNode): {
	isBold: boolean;
	isItalic: boolean;
	isUnderline: boolean;
} {
	const style = getAttr(el, 'style') || '';
	const isBold =
		el.tag === 'b' ||
		el.tag === 'strong' ||
		(el.tag === 'span' &&
			(/font-weight\s*:\s*(?:bold|[6-9]00)/i.test(style) || hasAnyClass(el, ['bold', 'fw-bold'])));

	const isItalic =
		el.tag === 'i' ||
		el.tag === 'em' ||
		(el.tag === 'span' &&
			(/font-style\s*:\s*italic/i.test(style) || hasAnyClass(el, ['italic', 'fst-italic'])));

	const isUnderline =
		el.tag === 'u' ||
		el.tag === 'ins' ||
		(el.tag === 'span' &&
			(/text-decoration(?:-line)?\s*:\s*underline/i.test(style) || hasClass(el, 'underline')));

	return { isBold, isItalic, isUnderline };
}

function wrapInlineMarker(rendered: string, marker: '*' | '/' | '_'): string {
	if (!rendered) return '';
	if (rendered.includes('\n')) {
		return rendered
			.split('\n')
			.map((part) => wrapInlineMarker(part, marker))
			.join('\n');
	}
	if (!rendered.trim()) {
		// Preserve whitespace instead of deleting spaces inside e.g. `<b> </b>`
		return ' ';
	}
	const leadMatch = /^(\s*)/.exec(rendered);
	const trailMatch = /(\s*)$/.exec(rendered);
	const lead = leadMatch ? leadMatch[1] : '';
	const trail = trailMatch ? trailMatch[1] : '';
	const core = rendered.slice(lead.length, rendered.length - trail.length);
	return `${lead}${marker}${core}${marker}${trail}`;
}

function extractIllustrationTagFromElement(el: DomElementNode): string | null {
	const imgEl = el.tag === 'img' ? el : findElements(el, (c) => c.tag === 'img')[0];
	if (imgEl) {
		const src = getAttr(imgEl, 'src');
		const alt = getAttr(imgEl, 'alt');

		if (src) {
			const cleanSrc = src.split('?')[0].split('#')[0];
			const fileName = cleanSrc.split('/').pop() || '';
			const baseName = fileName.replace(/\.(jpg|jpeg|png|webp|gif|svg)$/i, '');
			if (baseName && !['cover'].includes(baseName.toLowerCase())) {
				return `[${baseName}]`;
			}
		}

		if (alt) {
			const cleanAlt = decodeHtmlEntities(alt)
				.trim()
				.replace(/^\[+|\]+$/g, '')
				.trim();
			if (cleanAlt) {
				return `[${cleanAlt}]`;
			}
		}
		return null;
	}

	// Support <svg><image xlink:href="..."/></svg>
	const svgImg = el.tag === 'image' ? el : findElements(el, (c) => c.tag === 'image')[0];
	if (svgImg) {
		const href = getAttr(svgImg, 'xlink:href') || getAttr(svgImg, 'href');
		if (href) {
			const cleanSrc = href.split('?')[0].split('#')[0];
			const fileName = cleanSrc.split('/').pop() || '';
			const baseName = fileName.replace(/\.(jpg|jpeg|png|webp|gif|svg)$/i, '');
			if (baseName && !['cover'].includes(baseName.toLowerCase())) {
				return `[${baseName}]`;
			}
		}
	}

	return null;
}

interface ParsedNoteref {
	rawNum: number | null;
	href: string;
}

function parseNoterefElement(el: DomElementNode): ParsedNoteref | null {
	if (el.tag === 'sup' && hasClass(el, 'noteref')) {
		const innerAnchor = findElements(el, (c) => c.tag === 'a' && Boolean(getAttr(c, 'href')))[0];
		if (innerAnchor) {
			return parseNoterefElement(innerAnchor);
		}
		const plain = getPlainDomText(el).trim();
		const m = /^[[(]?(\d+)[\])]?$/.exec(plain);
		return m ? { rawNum: parseInt(m[1], 10), href: '' } : null;
	}

	if (el.tag !== 'a') return null;

	const href = getAttr(el, 'href') || '';
	const id = getAttr(el, 'id') || '';
	const epubType = (getAttr(el, 'epub:type') || '').toLowerCase().split(/\s+/);
	const role = (getAttr(el, 'role') || '').toLowerCase();

	const hrefMatch = /#(?:fn|footnote|endnote|note)(?:[-_]\d+)*[-_]?(\d+)$/i.exec(href);
	const idMatch = /^fnref(?:[-_]\d+)*[-_]?(\d+)$/i.exec(id);
	const isNoterefAttr =
		hasClass(el, 'noteref') ||
		epubType.includes('noteref') ||
		role === 'doc-noteref' ||
		Boolean(hrefMatch) ||
		Boolean(idMatch);

	if (!isNoterefAttr) return null;

	const plain = getPlainDomText(el).trim();
	const numInText = /^[[(]?(\d+)[\])]?$/.exec(plain);
	if (numInText) {
		return { rawNum: parseInt(numInText[1], 10), href };
	}
	if (hrefMatch) {
		return { rawNum: parseInt(hrefMatch[1], 10), href };
	}
	if (idMatch) {
		return { rawNum: parseInt(idMatch[1], 10), href };
	}
	if (href.includes('#')) {
		return { rawNum: null, href };
	}
	return null;
}

function resolveNoterefDisplayNumber(el: DomElementNode, ctx?: InlineRenderContext): string | null {
	const extMatch = ctx?.externalPlan?.noterefByNode.get(el);
	if (extMatch && ctx) {
		return ctx.footnotes.resolveNoteref(
			ctx.docPath,
			extMatch.href,
			extMatch.rawNum,
			extMatch.targetKey
		);
	}

	const parsed = parseNoterefElement(el);
	if (!parsed) return null;

	if (ctx) {
		return ctx.footnotes.resolveNoteref(ctx.docPath, parsed.href, parsed.rawNum);
	}
	return parsed.rawNum !== null ? String(parsed.rawNum) : null;
}

function renderInlineDomNodes(
	nodes: DomNode[],
	state: InlineStyleState,
	ctx?: InlineRenderContext
): string {
	let out = '';

	for (const node of nodes) {
		if (node.type === 'text') {
			const decoded = decodeHtmlEntities(node.text);
			if (state.preserveNewlines) {
				out += decoded.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
			} else {
				// Collapse HTML source whitespace runs (including source line breaks) to a single space
				// without deleting spacing between inline elements.
				out += decoded.replace(/[\t \r\n\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+/g, ' ');
			}
			continue;
		}

		if (node.tag === 'script' || node.tag === 'style' || node.tag === 'noscript') {
			continue;
		}

		if (node.tag === 'br') {
			out += '\n';
			continue;
		}

		if (node.tag === 'img') {
			const tag = extractIllustrationTagFromElement(node);
			if (tag) {
				out += tag;
			}
			continue;
		}

		if (node.tag === 'svg') {
			const imgTag = extractIllustrationTagFromElement(node);
			if (imgTag) {
				out += imgTag;
			} else {
				const svgTextNodes = findElements(node, (c) => c.tag === 'text' || c.tag === 'tspan');
				if (svgTextNodes.length > 0) {
					out += svgTextNodes
						.map((t) => getPlainDomText(t).trim())
						.filter(Boolean)
						.join(' ');
				}
			}
			continue;
		}

		const noterefNum = resolveNoterefDisplayNumber(node, ctx);
		if (noterefNum !== null) {
			out += `{${noterefNum}}`;
			continue;
		}

		const { isBold, isItalic, isUnderline } = getElementInlineFlags(node);
		const nextState: InlineStyleState = {
			bold: state.bold || isBold,
			italic: state.italic || isItalic,
			underline: state.underline || isUnderline,
			preserveNewlines: state.preserveNewlines || node.tag === 'pre'
		};

		let inner = renderInlineDomNodes(node.children, nextState, ctx);

		if (isUnderline && !state.underline) {
			inner = wrapInlineMarker(inner, '_');
		}
		if (isItalic && !state.italic) {
			inner = wrapInlineMarker(inner, '/');
		}
		if (isBold && !state.bold) {
			inner = wrapInlineMarker(inner, '*');
		}

		out += inner;
	}

	return out;
}

/**
 * Converts inline HTML elements to txt-parser convention syntax using DOM traversal:
 * - `<b>` / `<strong>` -> `*bold*`
 * - `<i>` / `<em>` -> `/italic/`
 * - `<u>` / `<ins>` -> `_underline_`
 * - Footnote reference links -> `{n}`
 * - `<br>` -> `\n`
 * Preserves whitespace between inline elements and nested tag contents.
 */
export function convertInlineHtmlToTxt(html: string): string {
	if (!html) return '';
	const root = parseHtmlToDom(html);
	return renderInlineDomNodes(root.children, DEFAULT_INLINE_STYLE);
}

/**
 * Normalizes extracted inline lines, preserving intentional `\n` from `<br>`.
 * When `collapseSpaces` is false (preformatted `<pre>`), keeps leading indentation
 * and internal horizontal whitespace intact while trimming only outer empty lines.
 */
function normalizeInlineLines(text: string, collapseSpaces = true): string {
	if (!text) return '';
	const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
	if (collapseSpaces) {
		const cleaned = lines.map((line) =>
			line.replace(/[\t \u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+/g, ' ').trim()
		);
		return cleaned.join('\n').trim();
	}
	const cleaned = lines.map((line) => line.replace(/\s+$/g, ''));
	while (cleaned.length > 0 && cleaned[0] === '') {
		cleaned.shift();
	}
	while (cleaned.length > 0 && cleaned[cleaned.length - 1] === '') {
		cleaned.pop();
	}
	return cleaned.join('\n');
}

function renderInlineFromElement(
	el: DomElementNode,
	preserveNewlines = false,
	ctx?: InlineRenderContext
): string {
	const raw = renderInlineDomNodes(
		el.children,
		{
			...DEFAULT_INLINE_STYLE,
			preserveNewlines
		},
		ctx
	);
	return normalizeInlineLines(raw, !preserveNewlines);
}

/**
 * Checks if attributes indicate left alignment.
 */
function isLeftAligned(attrs: string): boolean {
	return (
		/\bleft\b/i.test(attrs) ||
		/text-align\s*:\s*left/i.test(attrs) ||
		/align=["']left["']/i.test(attrs)
	);
}

/**
 * Checks if attributes indicate right alignment.
 */
function isRightAligned(attrs: string): boolean {
	return (
		/\bright\b/i.test(attrs) ||
		/text-align\s*:\s*right/i.test(attrs) ||
		/align=["']right["']/i.test(attrs)
	);
}

/**
 * Checks if attributes indicate center alignment.
 */
function isCenterAligned(attrs: string): boolean {
	return (
		/\bcenter\b/i.test(attrs) ||
		/text-align\s*:\s*center/i.test(attrs) ||
		/align=["']center["']/i.test(attrs)
	);
}

/**
 * Checks if attributes indicate exclusion from TOC (no-toc).
 */
function isNoToc(attrs: string): boolean {
	return /\bno-toc\b/i.test(attrs) || /\bnotoc\b/i.test(attrs) || /\bhidden-toc\b/i.test(attrs);
}

/**
 * Checks if a DOM element is a decorative SVG line breaker (`line-breaker-1`..`line-breaker-N`).
 */
function isLineBreakerElement(el: DomElementNode): boolean {
	const cls = el.attrs['class'];
	if (!cls) return false;
	return cls
		.toLowerCase()
		.split(/\s+/)
		.some((token) => /^line-breaker-\d+$/.test(token) || token === 'line-breaker');
}

/**
 * Break patterns in general EPUBs.
 */
const BIG_BREAK_PATTERN =
	/^(?:•\s*•\s*•|\*\s*\*\s*\*|\*{3,}|-{3,}|—{2,}|–{2,}|◆\s*◆\s*◆|✦\s*✦\s*✦|★\s*★\s*★|✻\s*✻\s*✻|~\s*\*\s*~|\+\s*\+\s*\+)$/u;
const SMALL_BREAK_PATTERN = /^(?:\*|•|✦|◆|★|✻|§|~|o)$/u;

const BREAK_CLASSES = [
	'separator',
	'divider',
	'asterism',
	'scene-break',
	'scene_break',
	'break',
	'ornament',
	'stars'
];

const BLOCK_LEVEL_TAGS = new Set([
	'address',
	'article',
	'aside',
	'blockquote',
	'dd',
	'details',
	'dialog',
	'div',
	'dl',
	'dt',
	'fieldset',
	'figcaption',
	'figure',
	'footer',
	'form',
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'header',
	'hgroup',
	'hr',
	'li',
	'main',
	'nav',
	'ol',
	'p',
	'pre',
	'section',
	'table',
	'tbody',
	'td',
	'tfoot',
	'th',
	'thead',
	'tr',
	'ul'
]);

function normalizeTocTitle(raw: string): string {
	return raw.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
}

function isNoterefNode(el: DomElementNode): boolean {
	if (el.tag === 'a') {
		const epubType = (getAttr(el, 'epub:type') || '').toLowerCase();
		return hasClass(el, 'noteref') || epubType.split(/\s+/).includes('noteref');
	}
	return el.tag === 'sup' && hasClass(el, 'noteref');
}

function extractHeadingPlainTitle(el: DomElementNode): string {
	let out = '';
	const walk = (nodes: DomNode[]) => {
		for (const n of nodes) {
			if (n.type === 'text') {
				out += decodeHtmlEntities(n.text);
			} else if (n.tag === 'br') {
				out += ' ';
			} else if (!isNoterefNode(n)) {
				walk(n.children);
			}
		}
	};
	walk(el.children);
	return normalizeTocTitle(out);
}

function collectElementIds(el: DomElementNode): string[] {
	const ids: string[] = [];
	const rootId = (getAttr(el, 'id') || '').trim();
	if (rootId) ids.push(rootId);
	for (const desc of findElements(el, (node) => Boolean(getAttr(node, 'id')))) {
		const id = (getAttr(desc, 'id') || '').trim();
		if (id) ids.push(id);
	}
	return ids;
}

/**
 * Checks if attributes indicate exclusion from TOC (no-toc),
 * or whether a TOC-equipped tool-generated EPUB omits this heading from its navigation entries.
 */
function isHeadingExcludedFromToc(
	attrs: string,
	el: DomElementNode,
	ctx?: InlineRenderContext
): boolean {
	if (isNoToc(attrs)) return true;
	const tocIndex = ctx?.tocIndex;
	if (!tocIndex?.hasTocEntries || !ctx?.docPath) {
		return false;
	}
	const bucket = tocIndex.byPath.get(ctx.docPath);
	if (!bucket) {
		return true;
	}
	for (const id of collectElementIds(el)) {
		if (bucket.fragments.has(id)) {
			return false;
		}
	}
	const plainTitle = extractHeadingPlainTitle(el);
	if (plainTitle) {
		const count = bucket.bareTitles.get(plainTitle) ?? 0;
		if (count > 0) {
			bucket.bareTitles.set(plainTitle, count - 1);
			return false;
		}
	}
	return true;
}

function convertHeadingElementToTxt(
	attrs: string,
	el: DomElementNode,
	level: 1 | 2,
	ctx?: InlineRenderContext,
	forceNoToc = false
): string {
	const notoc = forceNoToc || isHeadingExcludedFromToc(attrs, el, ctx);
	const isLeft = isLeftAligned(attrs);
	const isRight = isRightAligned(attrs);

	const prefix =
		level === 1
			? notoc
				? isLeft
					? '@@!t'
					: isRight
						? '@@!p'
						: '@@!'
				: isLeft
					? '@@t'
					: isRight
						? '@@p'
						: '@@'
			: notoc
				? isLeft
					? '@!t'
					: isRight
						? '@!p'
						: '@!'
				: isLeft
					? '@t'
					: isRight
						? '@p'
						: '@';

	// Keep multi-line heading (<br>) on the heading line with a single space
	const title = renderInlineFromElement(el, false, ctx).replace(/\n+/g, ' ').trim();
	return title ? `${prefix} ${title}` : '';
}

interface ExtractedBoxResult {
	boxText: string;
	trailingNodes: DomNode[];
}

function convertHeadingBoxDom(el: DomElementNode, ctx?: InlineRenderContext): ExtractedBoxResult {
	const topTable = findElements(el, (n) => n.tag === 'table' && hasClass(n, 'hb-top'))[0];
	if (topTable) {
		const lines: string[] = [];
		const trailingNodes: DomNode[] = [];
		const boxAlignClass = hasClass(el, 'hb-align-left')
			? 'left'
			: hasClass(el, 'hb-align-right')
				? 'right'
				: 'center';

		const kickerHeading = findElements(topTable, (n) => n.tag === 'h1' || n.tag === 'h2')[0];
		if (kickerHeading) {
			const combinedAttrs = `class="${boxAlignClass}" ${kickerHeading.rawAttrs}`;
			const line = convertHeadingElementToTxt(
				combinedAttrs,
				kickerHeading,
				kickerHeading.tag === 'h1' ? 1 : 2,
				ctx
			);
			if (line) lines.push(line);
		}

		const bodyEl = findElements(
			el,
			(n) => n.tag === 'div' && (hasClass(n, 'hb-body') || hasClass(n, 'heading-box-body'))
		)[0];
		if (bodyEl) {
			for (const child of bodyEl.children) {
				if (child.type !== 'element') continue;
				if (child.tag === 'h1' || child.tag === 'h2') {
					const line = convertHeadingElementToTxt(
						child.rawAttrs,
						child,
						child.tag === 'h1' ? 1 : 2,
						ctx
					);
					if (line) lines.push(line);
				} else if (/^h[3-6]$/.test(child.tag)) {
					const hPrefix = isHeadingExcludedFromToc(child.rawAttrs, child, ctx) ? '@!' : '@';
					const title = renderInlineFromElement(child, false, ctx).replace(/\n+/g, ' ').trim();
					if (title) lines.push(`${hPrefix} ${title}`);
				} else if (
					child.tag === 'div' &&
					hasClass(child, 'orn-manual') &&
					hasAnyClass(child, ['chapter-ornament', 'subchapter-ornament'])
				) {
					lines.push(formatManualOrnamentTag(child));
				} else {
					trailingNodes.push(child);
				}
			}
		}

		return {
			boxText: lines.length > 0 ? `[heading-box]\n${lines.join('\n')}\n[/heading-box]` : '',
			trailingNodes
		};
	}

	const fieldset =
		el.tag === 'fieldset'
			? el
			: findElements(el, (n) => n.tag === 'fieldset' && hasClass(n, 'heading-box'))[0] ||
				findElements(el, (n) => n.tag === 'fieldset')[0];
	if (!fieldset) return { boxText: '', trailingNodes: [] };

	const lines: string[] = [];
	const trailingNodes: DomNode[] = [];

	const legendEl = fieldset.children.find(
		(c): c is DomElementNode => c.type === 'element' && c.tag === 'legend'
	);
	if (legendEl) {
		const legendHeading = findElements(legendEl, (n) => n.tag === 'h1' || n.tag === 'h2')[0];
		if (legendHeading) {
			const combinedAttrs = `${legendEl.rawAttrs} ${legendHeading.rawAttrs}`;
			const line = convertHeadingElementToTxt(
				combinedAttrs,
				legendHeading,
				legendHeading.tag === 'h1' ? 1 : 2,
				ctx
			);
			if (line) lines.push(line);
		} else {
			const cloneChildren = legendEl.children.filter(
				(c) => !(c.type === 'element' && hasClass(c, 'heading-box-dot'))
			);
			const text = normalizeInlineLines(
				renderInlineDomNodes(cloneChildren, DEFAULT_INLINE_STYLE, ctx)
			)
				.replace(/\n+/g, ' ')
				.trim();
			if (text) {
				const alignSuffix = isLeftAligned(legendEl.rawAttrs)
					? 't'
					: isRightAligned(legendEl.rawAttrs)
						? 'p'
						: '';
				lines.push(`@@!${alignSuffix} ${text}`);
			}
		}
	}

	for (const child of fieldset.children) {
		if (child.type !== 'element' || child.tag === 'legend') continue;
		if (child.tag === 'h1' || child.tag === 'h2') {
			const line = convertHeadingElementToTxt(
				child.rawAttrs,
				child,
				child.tag === 'h1' ? 1 : 2,
				ctx
			);
			if (line) lines.push(line);
		} else if (/^h[3-6]$/.test(child.tag)) {
			const hPrefix = isHeadingExcludedFromToc(child.rawAttrs, child, ctx) ? '@!' : '@';
			const title = renderInlineFromElement(child, false, ctx).replace(/\n+/g, ' ').trim();
			if (title) lines.push(`${hPrefix} ${title}`);
		} else {
			trailingNodes.push(child);
		}
	}

	return {
		boxText: lines.length > 0 ? `[heading-box]\n${lines.join('\n')}\n[/heading-box]` : '',
		trailingNodes
	};
}

function convertWrapBoxDom(el: DomElementNode, ctx?: InlineRenderContext): ExtractedBoxResult {
	const innerEl =
		findElements(el, (n) => n.tag === 'div' && hasClass(n, 'wrap-box-inner'))[0] ||
		findElements(el, (n) => n.tag === 'div' && hasClass(n, 'wrap-box'))[0] ||
		el;

	const lines: string[] = [];
	const trailingNodes: DomNode[] = [];
	for (const child of innerEl.children) {
		if (child.type !== 'element') continue;
		if (hasAnyClass(child, ['chapter-ornament', 'subchapter-ornament'])) {
			if (hasClass(child, 'orn-manual')) {
				lines.push(formatManualOrnamentTag(child));
			}
			continue;
		}
		if (isLineBreakerElement(child)) {
			lines.push('___');
			continue;
		}
		if (child.tag === 'h1' || child.tag === 'h2') {
			const line = convertHeadingElementToTxt(
				child.rawAttrs,
				child,
				child.tag === 'h1' ? 1 : 2,
				ctx
			);
			if (line) lines.push(line);
		} else if (/^h[3-6]$/.test(child.tag)) {
			const hPrefix = isHeadingExcludedFromToc(child.rawAttrs, child, ctx) ? '@!' : '@';
			const title = renderInlineFromElement(child, false, ctx).replace(/\n+/g, ' ').trim();
			if (title) lines.push(`${hPrefix} ${title}`);
		} else if (child.tag === 'blockquote') {
			const bq = convertBlockquoteDom(child, ctx);
			if (bq) lines.push(bq);
		} else {
			trailingNodes.push(child);
		}
	}

	return {
		boxText: lines.length > 0 ? `[wrap]\n${lines.join('\n')}\n[/wrap]` : '',
		trailingNodes
	};
}

function isBlockquoteFooterElement(el: DomElementNode): boolean {
	return (
		el.tag === 'footer' ||
		el.tag === 'cite' ||
		(el.tag === 'p' && hasAnyClass(el, ['author', 'source', 'cite']))
	);
}

function getQuoteAuthorPrefix(el: DomElementNode): string {
	const attrs = el.rawAttrs;
	if (isLeftAligned(attrs)) return '>t';
	if (isRightAligned(attrs)) return '>p';
	if (isCenterAligned(attrs)) return '>c';
	return '>';
}

function convertBlockquoteDom(el: DomElementNode, ctx?: InlineRenderContext): string {
	const attrs = el.rawAttrs;
	const prefix = isLeftAligned(attrs) ? '~t' : isRightAligned(attrs) ? '~p' : '~';

	const quoteLines: string[] = [];
	const authors: { prefix: string; text: string }[] = [];

	const collectBlockquoteNodes = (nodes: DomNode[]) => {
		let inlineBuf: DomNode[] = [];
		const flushInline = () => {
			if (inlineBuf.length === 0) return;
			const text = normalizeInlineLines(renderInlineDomNodes(inlineBuf, DEFAULT_INLINE_STYLE, ctx));
			inlineBuf = [];
			if (text) {
				for (const line of text.split('\n')) {
					const t = line.trim();
					if (t) quoteLines.push(`${prefix} ${t}`);
				}
			}
		};

		for (const child of nodes) {
			if (child.type === 'text') {
				inlineBuf.push(child);
				continue;
			}
			if (child.tag === 'script' || child.tag === 'style' || child.tag === 'noscript') {
				continue;
			}

			if (isBlockquoteFooterElement(child)) {
				flushInline();
				const authorText = renderInlineFromElement(child, false, ctx).replace(/\n+/g, ' ').trim();
				if (authorText) {
					authors.push({ prefix: getQuoteAuthorPrefix(child), text: authorText });
				}
				continue;
			}

			if (child.tag === 'p') {
				flushInline();
				const pText = renderInlineFromElement(child, false, ctx);
				if (pText) {
					for (const line of pText.split('\n')) {
						const t = line.trim();
						if (t) quoteLines.push(`${prefix} ${t}`);
					}
				}
				continue;
			}

			if (BLOCK_LEVEL_TAGS.has(child.tag)) {
				flushInline();
				collectBlockquoteNodes(child.children);
			} else {
				inlineBuf.push(child);
			}
		}
		flushInline();
	};

	collectBlockquoteNodes(el.children);

	for (const author of authors) {
		quoteLines.push(`${author.prefix} ${author.text}`);
	}

	return quoteLines.join('\n');
}

function convertPoemDom(el: DomElementNode, ctx?: InlineRenderContext): string {
	const stanzas: string[] = [];
	const shouldEscapeProse = Boolean(ctx?.docPath);

	const pushEscapedLines = (rawText: string, outLines: string[]) => {
		for (const line of rawText.split('\n')) {
			const t = line.trim();
			if (t) {
				outLines.push(shouldEscapeProse ? escapeProseTxtSyntaxLines(t) : t);
			}
		}
	};

	const collectPoemLines = (nodes: DomNode[], outLines: string[]) => {
		let inlineBuf: DomNode[] = [];
		const flushInline = () => {
			if (inlineBuf.length === 0) return;
			const text = normalizeInlineLines(renderInlineDomNodes(inlineBuf, DEFAULT_INLINE_STYLE, ctx));
			inlineBuf = [];
			if (text) {
				pushEscapedLines(text, outLines);
			}
		};

		for (const child of nodes) {
			if (child.type === 'text') {
				inlineBuf.push(child);
				continue;
			}
			if (child.tag === 'script' || child.tag === 'style' || child.tag === 'noscript') {
				continue;
			}
			if (child.tag === 'p') {
				flushInline();
				const forceDropcap = tryRenderForceDropcapFromParagraph(child, ctx, shouldEscapeProse);
				if (forceDropcap) {
					outLines.push(forceDropcap);
					continue;
				}
				const text = renderInlineFromElement(child, false, ctx);
				if (text) {
					pushEscapedLines(text, outLines);
				}
				continue;
			}
			if (child.tag === 'div' && hasAnyClass(child, ['chapter-ornament', 'subchapter-ornament'])) {
				flushInline();
				if (hasClass(child, 'orn-manual')) {
					outLines.push(formatManualOrnamentTag(child));
				}
				continue;
			}
			if (child.tag === 'div' && hasClass(child, 'stanza')) {
				flushInline();
				const stanzaLines: string[] = [];
				collectPoemLines(child.children, stanzaLines);
				if (stanzaLines.length > 0) {
					if (outLines.length > 0) {
						stanzas.push(outLines.splice(0).join('\n'));
					}
					stanzas.push(stanzaLines.join('\n'));
				}
				continue;
			}
			if (BLOCK_LEVEL_TAGS.has(child.tag)) {
				flushInline();
				collectPoemLines(child.children, outLines);
			} else {
				inlineBuf.push(child);
			}
		}
		flushInline();
	};

	const rootLines: string[] = [];
	collectPoemLines(el.children, rootLines);
	if (rootLines.length > 0) {
		stanzas.push(rootLines.join('\n'));
	}

	const body = stanzas.filter(Boolean).join('\n\n');
	return body ? `[poem]\n${body}\n[/poem]` : '';
}

interface OutputSegment {
	kind: 'prose' | 'line' | 'block';
	text: string;
	preserveFormatting?: boolean;
}

function joinSegments(segments: OutputSegment[]): string {
	if (segments.length === 0) return '';
	let out = segments[0].text;

	for (let i = 1; i < segments.length; i++) {
		const prev = segments[i - 1];
		const curr = segments[i];
		if (prev.kind === 'prose' && curr.kind === 'prose') {
			// Adjacent plain <p> paragraphs are separated by a single newline (\n)
			out += '\n' + curr.text;
		} else if (prev.kind === 'line' && curr.kind === 'line') {
			out += '\n' + curr.text;
		} else {
			out += '\n\n' + curr.text;
		}
	}

	return out;
}

/**
 * Normalizes regular text segments with `cleanTextFormatting` while keeping
 * preformatted (`<pre>`) or already-normalized container segments intact.
 */
function normalizeAndJoinSegments(segments: OutputSegment[]): string {
	const normalizedSegments: OutputSegment[] = [];
	for (const seg of segments) {
		if (seg.preserveFormatting) {
			if (seg.text) {
				normalizedSegments.push(seg);
			}
		} else {
			const cleaned = cleanTextFormatting(seg.text);
			if (cleaned) {
				normalizedSegments.push({ kind: seg.kind, text: cleaned });
			}
		}
	}
	return joinSegments(normalizedSegments);
}

function convertLetterDom(el: DomElementNode, ctx?: InlineRenderContext): string {
	const items: OutputSegment[] = [];
	const shouldEscapeProse = Boolean(ctx?.docPath);

	const collectLetterNodes = (nodes: DomNode[]) => {
		let inlineBuf: DomNode[] = [];
		const flushInline = () => {
			if (inlineBuf.length === 0) return;
			const rawText = normalizeInlineLines(
				renderInlineDomNodes(inlineBuf, DEFAULT_INLINE_STYLE, ctx)
			);
			inlineBuf = [];
			const text = shouldEscapeProse ? escapeProseTxtSyntaxLines(rawText) : rawText;
			if (text) {
				items.push({ kind: 'line', text });
			}
		};

		for (const child of nodes) {
			if (child.type === 'text') {
				inlineBuf.push(child);
				continue;
			}
			if (child.tag === 'script' || child.tag === 'style' || child.tag === 'noscript') {
				continue;
			}
			if (child.tag === 'div' && hasAnyClass(child, ['chapter-ornament', 'subchapter-ornament'])) {
				flushInline();
				if (hasClass(child, 'orn-manual')) {
					items.push({
						kind: 'block',
						text: formatManualOrnamentTag(child)
					});
				}
				continue;
			}
			if (child.tag === 'div' && hasClass(child, 'poem')) {
				flushInline();
				const poem = convertPoemDom(child, ctx);
				if (poem) items.push({ kind: 'block', text: poem });
				continue;
			}
			if (
				child.tag === 'blockquote' ||
				(child.tag === 'div' && hasAnyClass(child, ['blockquote', 'quote', 'epigraph']))
			) {
				flushInline();
				const bq = convertBlockquoteDom(child, ctx);
				if (bq) items.push({ kind: 'block', text: bq });
				continue;
			}
			if (child.tag === 'h1' || child.tag === 'h2') {
				flushInline();
				const h = convertHeadingElementToTxt(
					child.rawAttrs,
					child,
					child.tag === 'h1' ? 1 : 2,
					ctx,
					true
				);
				if (h) items.push({ kind: 'block', text: h });
				continue;
			}
			if (/^h[3-6]$/.test(child.tag)) {
				flushInline();
				const title = renderInlineFromElement(child, false, ctx).replace(/\n+/g, ' ').trim();
				if (title) items.push({ kind: 'block', text: `@! ${title}` });
				continue;
			}
			if (child.tag === 'figure') {
				flushInline();
				const fig = renderFigureDom(child, ctx);
				if (fig) items.push({ kind: 'block', text: fig });
				continue;
			}
			if (child.tag === 'p') {
				flushInline();
				if (hasClass(child, 'no-dropcap')) {
					const text = renderInlineFromElement(child, false, ctx);
					if (text) {
						items.push({ kind: 'line', text: `!D ${text}` });
					}
					continue;
				}
				const forceDropcap = tryRenderForceDropcapFromParagraph(child, ctx, shouldEscapeProse);
				if (forceDropcap) {
					items.push({ kind: 'line', text: forceDropcap });
					continue;
				}
				const text = renderInlineFromElement(child, false, ctx);
				if (text) {
					items.push({
						kind: 'line',
						text: shouldEscapeProse ? escapeProseTxtSyntaxLines(text) : text
					});
				}
				continue;
			}
			if (child.tag === 'pre') {
				flushInline();
				const preText = renderInlineFromElement(child, true, ctx);
				if (preText) items.push({ kind: 'block', text: preText, preserveFormatting: true });
				continue;
			}
			if (child.tag === 'li') {
				flushInline();
				const liText = renderNodesToTxt(child.children, ctx);
				if (liText) items.push({ kind: 'line', text: liText });
				continue;
			}
			if (BLOCK_LEVEL_TAGS.has(child.tag)) {
				flushInline();
				collectLetterNodes(child.children);
				continue;
			}
			inlineBuf.push(child);
		}
		flushInline();
	};

	collectLetterNodes(el.children);
	const body = normalizeAndJoinSegments(items);
	return body ? `[letter]\n${body}\n[/letter]` : '';
}

function renderFigureDom(el: DomElementNode, ctx?: InlineRenderContext): string {
	const parts: string[] = [];
	const tag = extractIllustrationTagFromElement(el);
	if (tag) parts.push(tag);

	const captions = findElements(el, (c) => c.tag === 'figcaption');
	for (const cap of captions) {
		const capText = renderNodesToTxt(cap.children, ctx);
		if (capText) parts.push(capText);
	}

	return parts.join('\n');
}

function hasAnyBlockChild(el: DomElementNode): boolean {
	for (const child of el.children) {
		if (child.type === 'element') {
			if (BLOCK_LEVEL_TAGS.has(child.tag) || hasAnyBlockChild(child)) {
				return true;
			}
		}
	}
	return false;
}

function renderTableRowDom(tr: DomElementNode, ctx?: InlineRenderContext): string {
	const cells: string[] = [];
	for (const child of tr.children) {
		if (child.type === 'element' && (child.tag === 'td' || child.tag === 'th')) {
			const cellText = renderNodesToTxt(child.children, ctx).replace(/\n+/g, ' ').trim();
			if (cellText) cells.push(cellText);
		}
	}
	return cells.join(' ');
}

const TXT_SYNTAX_LINE_COLLISION_RE =
	/^(?:@{1,2}(?:!)?(?:t|p)?\s+|[~>](?:t|p|c)?\s+|#{1,3}$|___$|\[orn-@{1,2}(?:t|p)?\]$|\[[^\]\n]{1,2}\]\s+|\[\/?(?:new|new:center|poem|letter|letter-box|heading-box|wrap|info)\]$)/iu;

function formatManualOrnamentTag(node: DomElementNode): string {
	const base = hasClass(node, 'chapter-ornament') ? 'orn-@@' : 'orn-@';
	const suffix = hasClass(node, 'left') ? 't' : hasClass(node, 'right') ? 'p' : '';
	return `[${base}${suffix}]`;
}

function escapeProseTxtSyntaxLines(text: string): string {
	if (!text) return '';
	return text
		.split('\n')
		.map((line) =>
			/^!D\s+/.test(line) ||
			TXT_SYNTAX_LINE_COLLISION_RE.test(line) ||
			matchIllustrationTagLine(line.trim()) !== null
				? `\\${line}`
				: line
		)
		.join('\n');
}

interface DropcapTrackState {
	afterAutoDropcapTrigger: boolean;
	disableAutoDropcap: boolean;
}

const FORCE_DROPCAP_INNER_RE = /^[^\]\n]{1,2}$/u;

/**
 * Extracts a leading `<span class="dropcap">` (1-2 chars) and remaining inline children
 * from a paragraph element, returning `null` if no valid force-dropcap prefix is present.
 */
function extractLeadingDropcapFromParagraph(
	pNode: DomElementNode,
	ctx?: InlineRenderContext
): { dropcapText: string; restChildren: DomNode[] } | null {
	const state: { dropcapText: string | null; aborted: boolean } = {
		dropcapText: null,
		aborted: false
	};

	const stripLeadingDropcap = (nodes: DomNode[]): DomNode[] => {
		const out: DomNode[] = [];
		for (const child of nodes) {
			if (state.dropcapText !== null || state.aborted) {
				out.push(child);
				continue;
			}
			if (child.type === 'text') {
				if (decodeHtmlEntities(child.text).trim() === '') {
					continue;
				}
				state.aborted = true;
				out.push(child);
				continue;
			}
			if (child.tag === 'script' || child.tag === 'style' || child.tag === 'noscript') {
				continue;
			}
			if (child.tag === 'span' && hasClass(child, 'dropcap')) {
				const rawDropcap = getPlainDomText(child).replace(/\s+/g, ' ').trim();
				if (FORCE_DROPCAP_INNER_RE.test(rawDropcap)) {
					state.dropcapText = rawDropcap;
				} else {
					state.aborted = true;
					out.push(child);
				}
				continue;
			}
			if (
				child.tag === 'br' ||
				child.tag === 'img' ||
				child.tag === 'svg' ||
				resolveNoterefDisplayNumber(child, ctx) !== null
			) {
				state.aborted = true;
				out.push(child);
				continue;
			}
			const innerRest = stripLeadingDropcap(child.children);
			if (state.dropcapText !== null) {
				if (innerRest.length > 0) {
					out.push({ ...child, children: innerRest });
				}
			} else {
				out.push(child);
			}
		}
		return out;
	};

	const restChildren = stripLeadingDropcap(pNode.children);
	if (state.dropcapText === null) return null;
	return { dropcapText: state.dropcapText, restChildren };
}

/**
 * Converts a paragraph with a leading `<span class="dropcap">` (1-2 chars) into `[c] text` / `["A] text`
 * when it is not an auto-dropcap, or returns `null` to fall back to regular paragraph rendering.
 */
function tryRenderForceDropcapFromParagraph(
	pNode: DomElementNode,
	ctx: InlineRenderContext | undefined,
	shouldEscapeProse: boolean
): string | null {
	const extracted = extractLeadingDropcapFromParagraph(pNode, ctx);
	if (!extracted) return null;

	const rawRest = renderInlineDomNodes(extracted.restChildren, DEFAULT_INLINE_STYLE, ctx);
	// Avoid fusing words when the source HTML separates the dropcap span and following text with whitespace
	if (!rawRest || /^\s/.test(rawRest)) return null;

	const normalizedRest = normalizeInlineLines(rawRest, true);
	if (!normalizedRest) return null;

	const restLines = normalizedRest.split('\n');
	if (shouldEscapeProse && restLines.length > 1) {
		for (let i = 1; i < restLines.length; i++) {
			restLines[i] = escapeProseTxtSyntaxLines(restLines[i]);
		}
	}
	return `[${extracted.dropcapText}] ${restLines.join('\n')}`;
}

function renderNodesToSegments(
	nodes: DomNode[],
	outSegments: OutputSegment[],
	ctx?: InlineRenderContext,
	allowLineBreaker = true,
	dropcapState: DropcapTrackState = {
		afterAutoDropcapTrigger: false,
		disableAutoDropcap: false
	}
): void {
	let inlineBuffer: DomNode[] = [];
	const shouldEscapeProse = Boolean(ctx?.docPath);

	const flushInlineBuffer = () => {
		if (inlineBuffer.length === 0) return;
		const rawText = normalizeInlineLines(
			renderInlineDomNodes(inlineBuffer, DEFAULT_INLINE_STYLE, ctx)
		);
		inlineBuffer = [];
		const text = shouldEscapeProse ? escapeProseTxtSyntaxLines(rawText) : rawText;
		if (text) {
			outSegments.push({ kind: 'prose', text });
			dropcapState.afterAutoDropcapTrigger = false;
		}
	};

	for (const node of nodes) {
		if (node.type === 'text') {
			inlineBuffer.push(node);
			continue;
		}

		const tag = node.tag;

		// 1. Skip structural non-content elements and ornaments
		if (tag === 'head' || tag === 'style' || tag === 'script' || tag === 'noscript') {
			continue;
		}
		if (tag === 'div' && hasAnyClass(node, ['chapter-ornament', 'subchapter-ornament'])) {
			if (hasClass(node, 'orn-manual')) {
				flushInlineBuffer();
				dropcapState.afterAutoDropcapTrigger = false;
				outSegments.push({
					kind: 'block',
					text: formatManualOrnamentTag(node)
				});
			}
			continue;
		}

		// 2. [new:center] explicit section
		if (tag === 'section' && hasClass(node, 'center-page')) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const inner = renderNodesToTxt(node.children, ctx, true, true);
			if (inner) {
				outSegments.push({
					kind: 'block',
					text: `[new:center]\n${inner}\n[/new]`,
					preserveFormatting: true
				});
			}
			continue;
		}

		// 3. [heading-box] container
		if (
			(tag === 'div' && (hasClass(node, 'heading-box') || hasClass(node, 'heading-box-wrap'))) ||
			(tag === 'fieldset' && hasClass(node, 'heading-box'))
		) {
			flushInlineBuffer();
			const { boxText, trailingNodes } = convertHeadingBoxDom(node, ctx);
			if (boxText) {
				outSegments.push({
					kind: 'block',
					text: boxText,
					preserveFormatting: true
				});
				dropcapState.afterAutoDropcapTrigger = !dropcapState.disableAutoDropcap;
			} else {
				dropcapState.afterAutoDropcapTrigger = false;
			}
			if (trailingNodes.length > 0) {
				renderNodesToSegments(trailingNodes, outSegments, ctx, allowLineBreaker, dropcapState);
			}
			continue;
		}

		// 3a. [wrap] container
		if (tag === 'div' && (hasClass(node, 'wrap-box-outer') || hasClass(node, 'wrap-box'))) {
			flushInlineBuffer();
			const { boxText, trailingNodes } = convertWrapBoxDom(node, ctx);
			if (boxText) {
				outSegments.push({
					kind: 'block',
					text: boxText,
					preserveFormatting: true
				});
				dropcapState.afterAutoDropcapTrigger = !dropcapState.disableAutoDropcap;
			} else {
				dropcapState.afterAutoDropcapTrigger = false;
			}
			if (trailingNodes.length > 0) {
				renderNodesToSegments(trailingNodes, outSegments, ctx, allowLineBreaker, dropcapState);
			}
			continue;
		}

		// 3b. [letter-box] container
		if (tag === 'div' && hasClass(node, 'letter-box')) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const inner = renderNodesToTxt(node.children, ctx, false, true);
			if (inner) {
				outSegments.push({
					kind: 'block',
					text: `[letter-box]\n${inner}\n[/letter-box]`,
					preserveFormatting: true
				});
			}
			continue;
		}

		// 4. [poem] container
		if (tag === 'div' && hasClass(node, 'poem')) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const poem = convertPoemDom(node, ctx);
			if (poem) outSegments.push({ kind: 'block', text: poem });
			continue;
		}

		// 5. [letter] container
		if (tag === 'div' && hasClass(node, 'letter')) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const letter = convertLetterDom(node, ctx);
			if (letter) outSegments.push({ kind: 'block', text: letter, preserveFormatting: true });
			continue;
		}

		// 6. Figures & illustrations
		if (tag === 'figure') {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const fig = renderFigureDom(node, ctx);
			if (fig) outSegments.push({ kind: 'block', text: fig });
			continue;
		}
		if (tag === 'p' && hasAnyClass(node, ['image', 'illust', 'figure'])) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const imgTag = extractIllustrationTagFromElement(node);
			const text = renderInlineFromElement(node, false, ctx);
			const combined = [imgTag, text].filter(Boolean).join('\n');
			if (combined) outSegments.push({ kind: 'block', text: combined });
			continue;
		}
		if (tag === 'img' && hasClass(node, 'illust-img')) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const imgTag = extractIllustrationTagFromElement(node);
			if (imgTag) outSegments.push({ kind: 'block', text: imgTag });
			continue;
		}

		// 7. Blockquotes & citations
		if (
			tag === 'blockquote' ||
			(tag === 'div' && hasAnyClass(node, ['blockquote', 'quote', 'epigraph']))
		) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const bq = convertBlockquoteDom(node, ctx);
			if (bq) outSegments.push({ kind: 'block', text: bq });
			continue;
		}

		// 8. Headings h1..h6
		if (tag === 'h1' || tag === 'h2') {
			flushInlineBuffer();
			const hText = convertHeadingElementToTxt(node.rawAttrs, node, tag === 'h1' ? 1 : 2, ctx);
			if (hText) {
				outSegments.push({ kind: 'block', text: hText });
				dropcapState.afterAutoDropcapTrigger = !dropcapState.disableAutoDropcap;
			} else {
				dropcapState.afterAutoDropcapTrigger = false;
			}
			continue;
		}
		if (/^h[3-6]$/.test(tag)) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const hPrefix = isHeadingExcludedFromToc(node.rawAttrs, node, ctx) ? '@!' : '@';
			const title = renderInlineFromElement(node, false, ctx).replace(/\n+/g, ' ').trim();
			if (title) outSegments.push({ kind: 'block', text: `${hPrefix} ${title}` });
			continue;
		}

		// 9. Scene breaks (<hr>, line-breaker SVGs & break-classed elements)
		if (allowLineBreaker && tag === 'div' && isLineBreakerElement(node)) {
			flushInlineBuffer();
			outSegments.push({ kind: 'block', text: '___' });
			dropcapState.afterAutoDropcapTrigger = !dropcapState.disableAutoDropcap;
			continue;
		}
		if (tag === 'hr') {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			outSegments.push({
				kind: 'block',
				text: hasAnyClass(node, ['scene-break-small', 'small']) ? '##' : '###'
			});
			continue;
		}
		if (tag === 'p' && hasClass(node, 'scene-break-big')) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			outSegments.push({ kind: 'block', text: '###' });
			continue;
		}
		if (tag === 'p' && hasClass(node, 'scene-break-small')) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const plain = getPlainDomText(node).trim();
			outSegments.push({ kind: 'block', text: plain === '*' ? '##' : '#' });
			continue;
		}
		if (
			(tag === 'p' || tag === 'div') &&
			hasAnyClass(node, BREAK_CLASSES) &&
			!hasAnyBlockChild(node)
		) {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const plain = getPlainDomText(node).trim();
			if (BIG_BREAK_PATTERN.test(plain)) {
				outSegments.push({ kind: 'block', text: '###' });
			} else if (SMALL_BREAK_PATTERN.test(plain)) {
				outSegments.push({ kind: 'block', text: '##' });
			} else if (plain === '') {
				outSegments.push({ kind: 'block', text: '#' });
			} else {
				// Has non-break text content inside a div/p marked with a break class — preserve it!
				outSegments.push({ kind: 'block', text: plain });
			}
			continue;
		}

		// 10. Paragraphs
		if (tag === 'p') {
			flushInlineBuffer();
			const isAfterAutoTrigger = dropcapState.afterAutoDropcapTrigger;
			dropcapState.afterAutoDropcapTrigger = false;

			if (hasClass(node, 'no-dropcap')) {
				const text = renderInlineFromElement(node, false, ctx);
				if (text) outSegments.push({ kind: 'block', text: `!D ${text}` });
				continue;
			}

			const plain = getPlainDomText(node).trim();
			if (BIG_BREAK_PATTERN.test(plain)) {
				outSegments.push({ kind: 'block', text: '###' });
				continue;
			}
			if (SMALL_BREAK_PATTERN.test(plain)) {
				outSegments.push({ kind: 'block', text: '##' });
				continue;
			}

			if (!isAfterAutoTrigger || dropcapState.disableAutoDropcap) {
				const forceDropcap = tryRenderForceDropcapFromParagraph(node, ctx, shouldEscapeProse);
				if (forceDropcap) {
					outSegments.push({ kind: 'prose', text: forceDropcap });
					continue;
				}
			}

			const rawText = renderInlineFromElement(node, false, ctx);
			const text = shouldEscapeProse ? escapeProseTxtSyntaxLines(rawText) : rawText;
			if (text) {
				outSegments.push({ kind: 'prose', text });
			}
			continue;
		}

		// 11. Preformatted text
		if (tag === 'pre') {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const preText = renderInlineFromElement(node, true, ctx);
			if (preText) outSegments.push({ kind: 'block', text: preText, preserveFormatting: true });
			continue;
		}

		// 12. List items & Table rows
		if (tag === 'li') {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			if (hasAnyBlockChild(node)) {
				renderNodesToSegments(node.children, outSegments, ctx, allowLineBreaker, dropcapState);
			} else {
				const rawLiText = renderInlineFromElement(node, false, ctx);
				const liText = shouldEscapeProse ? escapeProseTxtSyntaxLines(rawLiText) : rawLiText;
				if (liText) outSegments.push({ kind: 'line', text: liText });
			}
			continue;
		}
		if (tag === 'tr') {
			flushInlineBuffer();
			dropcapState.afterAutoDropcapTrigger = false;
			const rawRowText = renderTableRowDom(node, ctx);
			const rowText = shouldEscapeProse ? escapeProseTxtSyntaxLines(rawRowText) : rawRowText;
			if (rowText) outSegments.push({ kind: 'line', text: rowText });
			continue;
		}

		// 13. Other block containers (div, section, article, ul, ol, table, aside, etc.)
		if (BLOCK_LEVEL_TAGS.has(tag) || tag === 'html' || tag === 'body') {
			flushInlineBuffer();
			renderNodesToSegments(node.children, outSegments, ctx, allowLineBreaker, dropcapState);
			continue;
		}

		// 14. Inline node (if not handled above)
		inlineBuffer.push(node);
	}

	flushInlineBuffer();
}

function renderNodesToTxt(
	nodes: DomNode[],
	ctx?: InlineRenderContext,
	allowLineBreaker = true,
	disableAutoDropcap = false
): string {
	const segments: OutputSegment[] = [];
	renderNodesToSegments(nodes, segments, ctx, allowLineBreaker, {
		afterAutoDropcapTrigger: false,
		disableAutoDropcap
	});
	return normalizeAndJoinSegments(segments);
}

function hasCoverWrapperDom(root: DomElementNode): boolean {
	return findElements(root, (el) => el.tag === 'div' && hasClass(el, 'cover-wrapper')).length > 0;
}

/**
 * Reverse Engine: Converts an XHTML/HTML chapter document into clean TXT
 * by traversing its DOM structure in exact document order.
 */
export function htmlToCleanText(htmlContent: string): string {
	if (!htmlContent) return '';

	const root = parseHtmlToDom(htmlContent);
	if (hasCoverWrapperDom(root)) {
		return '';
	}

	return renderNodesToTxt(root.children);
}

const BACKLINK_ARROW_RE = /[↩↵↑⇧←]/u;
const BACKLINK_ONLY_RE = /^(?:[\s↩↵↑⇧^←[\]()]|\uFE0E|\uFE0F)+$/u;
const ALL_BACKLINK_ARROWS_RE = /[↩↵↑⇧←](?:\uFE0E|\uFE0F)?/gu;
const LEADING_ARROWS_RE = /^(?:[↩↵↑⇧←](?:\uFE0E|\uFE0F)?)+\s*/u;
const TRAILING_ARROWS_RE = /\s*(?:[↩↵↑⇧←](?:\uFE0E|\uFE0F)?)+$/u;

function parseFootnoteLabelElement(
	el: DomElementNode,
	expectedIdNum: number | null
): number | null {
	if (el.tag !== 'span' && el.tag !== 'sup') return null;
	const txt = getPlainDomText(el).trim();
	const m = /^(?:\[(\d+)\]|\((\d+)\)|(\d+)\.?)$/.exec(txt);
	if (!m) return null;
	const val = parseInt(m[1] ?? m[2] ?? m[3], 10);
	if (m[1] || m[2] || el.tag === 'sup' || val === expectedIdNum) {
		return val;
	}
	return null;
}

function isFootnoteBacklinkElement(el: DomElementNode): boolean {
	if (el.tag !== 'a') return false;

	if (
		hasAnyClass(el, [
			'notenum',
			'footnote-backref',
			'footnote-backlink',
			'backref',
			'backlink',
			'reversefootnote'
		])
	) {
		return true;
	}

	const role = (getAttr(el, 'role') || '').toLowerCase();
	const epubType = (getAttr(el, 'epub:type') || '').toLowerCase().split(/\s+/);
	if (role === 'doc-backlink' || epubType.includes('backlink')) {
		return true;
	}

	const plain = getPlainDomText(el).trim();
	const href = getAttr(el, 'href') || '';
	if (BACKLINK_ARROW_RE.test(plain) && BACKLINK_ONLY_RE.test(plain)) {
		return true;
	}
	if (/#(?:fnref|ref|back)/i.test(href) && BACKLINK_ONLY_RE.test(plain)) {
		return true;
	}

	return false;
}

function isFootnoteAside(el: DomElementNode): { isFootnote: boolean; rawNum: number | null } {
	if (el.tag !== 'aside') return { isFootnote: false, rawNum: null };

	const id = getAttr(el, 'id') || '';
	const epubType = (getAttr(el, 'epub:type') || '').toLowerCase().split(/\s+/);
	const role = (getAttr(el, 'role') || '').toLowerCase();

	const idNumMatch = /^(?:fn|footnote|endnote|note)(?:[-_]\d+)*[-_]?(\d+)$/i.exec(id);
	const hasFootnoteRole =
		epubType.includes('footnote') ||
		epubType.includes('endnote') ||
		epubType.includes('rearnote') ||
		role === 'doc-footnote' ||
		role === 'doc-endnote' ||
		hasAnyClass(el, ['footnote', 'footnote-item', 'footnotebody', 'endnote']) ||
		Boolean(idNumMatch);

	if (!hasFootnoteRole) {
		return { isFootnote: false, rawNum: null };
	}

	// 1. Check <a class="notenum"> if present
	const notenum = findElements(el, (c) => c.tag === 'a' && hasClass(c, 'notenum'))[0];
	if (notenum) {
		const numMatch = /(\d+)/.exec(getPlainDomText(notenum));
		if (numMatch) {
			return { isFootnote: true, rawNum: parseInt(numMatch[1], 10) };
		}
	}

	// 2. Check leading inline label such as <span>[1]</span>, <sup>1</sup>, or text [1] (ignoring backlinks)
	const idRawNum = idNumMatch ? parseInt(idNumMatch[1], 10) : null;
	for (const candidate of findElements(el, (c) => c.tag === 'span' || c.tag === 'sup')) {
		const parsed = parseFootnoteLabelElement(candidate, idRawNum);
		if (parsed !== null) {
			return { isFootnote: true, rawNum: parsed };
		}
	}

	// 3. Fall back to trailing numeric segment in id (e.g. fn-1-1 -> 1, fn12 -> 12)
	if (idRawNum !== null) {
		return { isFootnote: true, rawNum: idRawNum };
	}

	// 4. Last fallback: leading [n] or (n) or n. in plain text after ignoring backlink arrows
	const plainWithoutArrow = getPlainDomText(el).replace(ALL_BACKLINK_ARROWS_RE, '').trim();
	const leadingPlainMatch = /^(?:\[(\d+)\]|\((\d+)\)|(\d+)\.)\s+\S/.exec(plainWithoutArrow);
	if (leadingPlainMatch) {
		const val = parseInt(leadingPlainMatch[1] ?? leadingPlainMatch[2] ?? leadingPlainMatch[3], 10);
		return { isFootnote: true, rawNum: val };
	}

	return { isFootnote: true, rawNum: null };
}

function cloneDomCleanFootnote(
	node: DomNode,
	rawNum: number | null,
	extraBacklinks?: Set<DomElementNode>
): DomNode | null {
	let strippedLeadingMarker = false;

	const cloneNode = (n: DomNode, atStartOfBlock: boolean): DomNode | null => {
		if (n.type === 'text') {
			return { ...n };
		}
		if (extraBacklinks?.has(n) || isFootnoteBacklinkElement(n)) {
			return null;
		}
		// Strip a single leading label span/sup such as <span>[1]</span> or <sup>1</sup>
		if (atStartOfBlock && !strippedLeadingMarker && parseFootnoteLabelElement(n, rawNum) !== null) {
			strippedLeadingMarker = true;
			return null;
		}

		const children: DomNode[] = [];
		let childAtStart = atStartOfBlock;
		for (const c of n.children) {
			const cloned = cloneNode(c, childAtStart);
			if (cloned) {
				children.push(cloned);
				if (cloned.type === 'element') {
					if (getPlainDomText(cloned).trim().length > 0) {
						childAtStart = false;
					}
				} else if (cloned.text.trim().length > 0) {
					childAtStart = false;
				}
			}
		}
		return { ...n, children };
	};

	return cloneNode(node, true);
}

function stripFootnoteTextAffixes(text: string, rawNum: number | null): string {
	let cleaned = text.replace(LEADING_ARROWS_RE, '').replace(TRAILING_ARROWS_RE, '').trim();

	// Strip leading [n] or (n) label
	const bracketMatch = /^(?:\[(\d+)\]|\((\d+)\))\s*/.exec(cleaned);
	if (bracketMatch) {
		const n = parseInt(bracketMatch[1] ?? bracketMatch[2], 10);
		if (rawNum === null || n === rawNum) {
			cleaned = cleaned.slice(bracketMatch[0].length).trim();
		}
	} else if (rawNum !== null) {
		const dotMatch = /^(\d+)\.\s+/.exec(cleaned);
		if (dotMatch && parseInt(dotMatch[1], 10) === rawNum) {
			cleaned = cleaned.slice(dotMatch[0].length).trim();
		}
	}

	return cleaned.replace(LEADING_ARROWS_RE, '').trim();
}

/**
 * Extracts footnotes from `<aside>` tags and matched external footnote elements in DOM,
 * removing ONLY those extracted elements from the DOM tree (leaving non-footnote content intact).
 */
function extractAndStripFootnotesFromDom(
	root: DomElementNode,
	sourcePath: string,
	registry: FootnoteRegistry,
	externalPlan?: ExternalFootnotePlan
): { extractedCount: number } {
	let extractedCount = 0;
	const externalByEl = new Map<DomElementNode, ExternalFootnoteCandidate>();
	for (const candidate of externalPlan?.footnotesByDoc.get(sourcePath) ?? []) {
		externalByEl.set(candidate.element, candidate);
	}

	const registerExtracted = (
		element: DomElementNode,
		elementId: string,
		rawNum: number | null,
		keyOverride?: string,
		extraBacklinks?: Set<DomElementNode>
	): boolean => {
		const cleaned = cloneDomCleanFootnote(element, rawNum, extraBacklinks) as DomElementNode;
		const rendered = renderNodesToTxt(cleaned.children).replace(/\n+/g, ' ').trim();
		const text = stripFootnoteTextAffixes(rendered, rawNum);

		if (text || rawNum !== null || elementId) {
			if (text) {
				registry.addExtractedAside({
					sourcePath,
					key: keyOverride || (elementId ? `${sourcePath}#${elementId}` : ''),
					asideId: elementId,
					rawNum,
					text
				});
			}
			extractedCount++;
			return true;
		}
		return false;
	};

	const walk = (parent: DomElementNode) => {
		const remaining: DomNode[] = [];
		for (const child of parent.children) {
			if (child.type === 'element') {
				const extCandidate = externalByEl.get(child);
				if (extCandidate) {
					if (
						registerExtracted(
							child,
							extCandidate.elementId,
							extCandidate.rawNum,
							extCandidate.key,
							extCandidate.backlinkElements
						)
					) {
						continue;
					}
				}
				if (child.tag === 'aside') {
					const fnInfo = isFootnoteAside(child);
					if (fnInfo.isFootnote) {
						const asideId = (getAttr(child, 'id') || '').trim();
						if (registerExtracted(child, asideId, fnInfo.rawNum)) {
							continue;
						}
					}
				}
				walk(child);
			}
			remaining.push(child);
		}
		parent.children = remaining;
	};

	walk(root);
	return { extractedCount };
}

function isTocNavDocument(root: DomElementNode): boolean {
	return (
		findElements(root, (el) => {
			if (el.tag !== 'nav') return false;
			const epubType = (getAttr(el, 'epub:type') || '').toLowerCase().split(/\s+/);
			const role = (getAttr(el, 'role') || '').toLowerCase();
			return epubType.includes('toc') || role === 'doc-toc';
		}).length > 0
	);
}

function getDocumentTitle(root: DomElementNode): string {
	const titleEl = findElements(root, (el) => el.tag === 'title')[0];
	return titleEl ? getPlainDomText(titleEl).trim() : '';
}

function parseOpfManifestAndSpine(opfXml: string): {
	manifest: Map<string, { href: string; mediaType: string; properties: string[] }>;
	spineIdrefs: string[];
} {
	const opfDom = parseHtmlToDom(opfXml);
	const manifest = new Map<string, { href: string; mediaType: string; properties: string[] }>();
	const spineIdrefs: string[] = [];

	const manifestEl = findElements(opfDom, (el) => el.tag === 'manifest')[0];
	const itemEls = findElements(manifestEl || opfDom, (el) => el.tag === 'item');
	for (const item of itemEls) {
		const id = getAttr(item, 'id');
		const rawHref = getAttr(item, 'href');
		if (!id || !rawHref) continue;

		let href = rawHref;
		try {
			href = decodeURIComponent(rawHref);
		} catch {
			// Preserve rawHref if malformed percent-encoding
		}

		const mediaType = (getAttr(item, 'media-type') || '').toLowerCase();
		const properties = (getAttr(item, 'properties') || '')
			.toLowerCase()
			.split(/\s+/)
			.filter(Boolean);

		manifest.set(id, { href, mediaType, properties });
	}

	const spineEl = findElements(opfDom, (el) => el.tag === 'spine')[0];
	const itemrefEls = findElements(spineEl || opfDom, (el) => el.tag === 'itemref');
	for (const ref of itemrefEls) {
		const idref = getAttr(ref, 'idref');
		if (idref) {
			spineIdrefs.push(idref);
		}
	}

	return { manifest, spineIdrefs };
}

function isReadableDocumentItem(href: string, mediaType: string): boolean {
	if (mediaType === 'application/xhtml+xml' || mediaType === 'text/html') {
		return true;
	}
	const cleanHref = href.split('?')[0].split('#')[0].toLowerCase();
	return cleanHref.endsWith('.xhtml') || cleanHref.endsWith('.html') || cleanHref.endsWith('.htm');
}

function recordTocTarget(
	index: TocHeadingIndex,
	baseDocPath: string,
	rawHref: string | undefined,
	labelText: string
): void {
	if (!rawHref) return;
	const trimmed = rawHref.trim();
	if (!trimmed || /^(?:https?:|mailto:|javascript:|#)/i.test(trimmed)) return;

	const hashIdx = trimmed.indexOf('#');
	let hrefPath = hashIdx !== -1 ? trimmed.slice(0, hashIdx) : trimmed;
	let fragment = hashIdx !== -1 ? trimmed.slice(hashIdx + 1) : '';

	hrefPath = hrefPath.split('?')[0];
	if (!hrefPath) return;
	try {
		hrefPath = decodeURIComponent(hrefPath);
	} catch {
		// keep raw hrefPath
	}
	try {
		fragment = decodeURIComponent(fragment);
	} catch {
		// keep raw fragment
	}

	const resolvedPath = resolveRelativePath(baseDocPath, hrefPath);
	let bucket = index.byPath.get(resolvedPath);
	if (!bucket) {
		bucket = { fragments: new Set<string>(), bareTitles: new Map<string, number>() };
		index.byPath.set(resolvedPath, bucket);
	}

	if (fragment) {
		bucket.fragments.add(fragment);
	} else {
		const normTitle = normalizeTocTitle(labelText);
		if (normTitle) {
			bucket.bareTitles.set(normTitle, (bucket.bareTitles.get(normTitle) ?? 0) + 1);
		}
	}
	index.hasTocEntries = true;
}

async function buildTocHeadingIndex(
	zip: JSZip,
	opfPath: string,
	manifest: Map<string, { href: string; mediaType: string; properties: string[] }>,
	budget: ReturnType<typeof createZipExtractionBudget>
): Promise<TocHeadingIndex> {
	const index: TocHeadingIndex = {
		hasTocEntries: false,
		byPath: new Map<string, TocTargetBucket>()
	};

	const manifestEntries = Array.from(manifest.values());
	const navItem = manifestEntries.find((item) => {
		const clean = item.href.split('?')[0].split('#')[0].toLowerCase();
		return item.properties.includes('nav') || clean === 'nav.xhtml' || clean.endsWith('/nav.xhtml');
	});

	if (navItem) {
		const navPath = resolveRelativePath(opfPath, navItem.href.split('?')[0].split('#')[0]);
		const navXml = await readSafeZipEntryText(zip, navPath, { budget });
		if (navXml !== null) {
			const navDom = parseHtmlToDom(navXml);
			const tocNav =
				findElements(navDom, (el) => {
					if (el.tag !== 'nav') return false;
					const epubType = (getAttr(el, 'epub:type') || '').toLowerCase().split(/\s+/);
					const role = (getAttr(el, 'role') || '').toLowerCase();
					return epubType.includes('toc') || role === 'doc-toc';
				})[0] || findElements(navDom, (el) => el.tag === 'nav')[0];

			if (tocNav) {
				for (const anchor of findElements(tocNav, (el) => el.tag === 'a')) {
					recordTocTarget(index, navPath, getAttr(anchor, 'href'), getPlainDomText(anchor));
				}
			}
		}
	}

	if (!index.hasTocEntries) {
		const ncxItem = manifestEntries.find((item) => {
			const clean = item.href.split('?')[0].split('#')[0].toLowerCase();
			return item.mediaType === 'application/x-dtbncx+xml' || clean.endsWith('.ncx');
		});
		if (ncxItem) {
			const ncxPath = resolveRelativePath(opfPath, ncxItem.href.split('?')[0].split('#')[0]);
			const ncxXml = await readSafeZipEntryText(zip, ncxPath, { budget });
			if (ncxXml !== null) {
				const ncxDom = parseHtmlToDom(ncxXml);
				for (const navPoint of findElements(ncxDom, (el) => el.tag === 'navpoint')) {
					const labelEl = findElements(navPoint, (el) => el.tag === 'text')[0];
					const contentEl = findElements(navPoint, (el) => el.tag === 'content')[0];
					const src = contentEl ? getAttr(contentEl, 'src') : undefined;
					const label = labelEl ? getPlainDomText(labelEl) : '';
					recordTocTarget(index, ncxPath, src, label);
				}
			}
		}
	}

	return index;
}

/**
 * Detects whether the EPUB was generated by this tool using its OPF packer signature:
 * `<meta refines="#packer" property="file-as">akhademik &amp; vc</meta>`.
 */
function isToolGeneratedOpf(opfXml: string): boolean {
	return (
		/<meta\b(?=[^>]*\brefines=["']#packer["'])(?=[^>]*\bproperty=["']file-as["'])[^>]*>\s*akhademik\s*(?:&amp;|&)\s*vc\s*<\/meta>/i.test(
			opfXml
		) ||
		/<dc:contributor\b[^>]*\bid=["']packer["'][^>]*>\s*akhademik\s*(?:&amp;|&)\s*vc\s*<\/dc:contributor>/i.test(
			opfXml
		) ||
		/<meta\b(?=[^>]*\bname=["']generator["'])(?=[^>]*\bcontent=["']akhademik\s*(?:&amp;|&)\s*vc["'])[^>]*\/?>/i.test(
			opfXml
		)
	);
}

function isJacketDocument(
	docRoot: DomElementNode,
	path: string,
	isToolGenerated: boolean
): boolean {
	const hasJacketClass =
		findElements(docRoot, (el) => {
			if (el.tag !== 'div') return false;
			const cls = getAttr(el, 'class') || '';
			return cls.split(/\s+/).some((c) => /^jacket-(?:[1-9]|1[0-7])$/.test(c));
		}).length > 0;
	if (isToolGenerated && hasJacketClass) return true;

	const lowerPath = path.toLowerCase();
	const isJacketFile = lowerPath === 'jacket.xhtml' || lowerPath.endsWith('/jacket.xhtml');
	if (!isJacketFile) return false;

	if (isToolGenerated) return true;
	return (
		findElements(docRoot, (el) => {
			if (el.tag !== 'link') return false;
			const href = (getAttr(el, 'href') || '').toLowerCase();
			return href === 'jacket.css' || href.endsWith('/jacket.css');
		}).length > 0
	);
}

function extractJacketMetadataBlock(docRoot: DomElementNode, opfPublisher = ''): string {
	const getFirstClassText = (classNames: string[]): string => {
		const el = findElements(docRoot, (node) => hasAnyClass(node, classNames))[0];
		return el ? getPlainDomText(el).replace(/\s+/g, ' ').trim() : '';
	};

	const isBracketJacket = findElements(docRoot, (node) => hasClass(node, 'jacket-10')).length > 0;
	const title = getFirstClassText(['title']);
	const rawOriginal = getFirstClassText(['original']);
	const originalTitle = isBracketJacket
		? rawOriginal.replace(/^\[\s*([\s\S]*?)\s*\]$/, '$1').trim()
		: rawOriginal;
	const rawAuthor = getFirstClassText(['author', 'kicker', 'stamp']);
	const author = /^khuyết\s+danh$/i.test(rawAuthor) ? '' : rawAuthor;
	const translator = getFirstClassText(['translator']);

	const metaTexts = findElements(docRoot, (node) => hasClass(node, 'meta'))
		.map((el) => getPlainDomText(el).replace(/\s+/g, ' ').trim())
		.filter(Boolean);
	let publisher = '';
	let distributor = '';
	if (metaTexts.length >= 2) {
		publisher = metaTexts[0];
		distributor = metaTexts[1];
	} else if (metaTexts.length === 1) {
		if (opfPublisher.trim()) {
			publisher = metaTexts[0];
		} else {
			distributor = metaTexts[0];
		}
	}

	const lines: string[] = [];
	if (title) lines.push(`Tên sách: ${title}`);
	if (originalTitle) lines.push(`Tên gốc: ${originalTitle}`);
	if (author) lines.push(`Tác giả: ${author}`);
	if (translator) lines.push(`Dịch giả: ${translator}`);
	if (publisher) lines.push(`Nhà xuất bản: ${publisher}`);
	if (distributor) lines.push(`Nhà phát hành: ${distributor}`);

	return lines.length > 0 ? `[info]\n${lines.join('\n')}\n[/info]` : '';
}

/**
 * Extracts and converts an EPUB file into structured, cleanly formatted plain text (.txt).
 */
export async function extractEpubToTxt(
	epubFileOrZip: File | Blob | JSZip,
	options?: {
		onProgress?: (status: string, percent: number) => void;
	}
): Promise<EpubToTxtResult> {
	options?.onProgress?.('Đang đọc cấu trúc EPUB...', 10);

	let zip: JSZip;
	let originalName = 'sach';

	if (epubFileOrZip instanceof JSZip) {
		validateZipArchiveSafety(epubFileOrZip);
		zip = epubFileOrZip;
	} else {
		if ('name' in epubFileOrZip && typeof epubFileOrZip.name === 'string') {
			originalName = epubFileOrZip.name.replace(/\.epub$/i, '');
		}
		zip = await loadSafeEpubZip(epubFileOrZip as Blob);
	}

	const zipBudget = createZipExtractionBudget();

	options?.onProgress?.('Đang phân tích OPF và mục lục...', 25);

	const opfPath = await findOpfPath(zip, { budget: zipBudget });
	if (!opfPath) {
		throw new Error('Không tìm thấy file content.opf trong EPUB.');
	}

	const opfXml = await readSafeZipEntryText(zip, opfPath, { budget: zipBudget });
	if (opfXml === null) {
		throw new Error(`Không thể mở file OPF tại đường dẫn: ${opfPath}`);
	}
	const metadata = extractBookMetadata(opfXml);

	const bookTitle = metadata.title || originalName;
	const bookAuthor = metadata.author || '';

	const { manifest, spineIdrefs } = parseOpfManifestAndSpine(opfXml);
	const isToolGenerated = isToolGeneratedOpf(opfXml);
	const tocIndex = isToolGenerated
		? await buildTocHeadingIndex(zip, opfPath, manifest, zipBudget)
		: undefined;

	// Ordered document paths in reading order (resolving relative to full opfPath!)
	const chapterPaths: string[] = [];
	const seenChapterPaths = new Set<string>();
	for (const idref of spineIdrefs) {
		const item = manifest.get(idref);
		if (!item || !item.href) continue;

		// Skip generated nav.xhtml TOC file from spine reading list
		const cleanHref = item.href.split('?')[0].split('#')[0].toLowerCase();
		if (
			item.properties.includes('nav') ||
			cleanHref === 'nav.xhtml' ||
			cleanHref.endsWith('/nav.xhtml')
		) {
			continue;
		}
		if (!isReadableDocumentItem(item.href, item.mediaType)) {
			continue;
		}

		const fullPath = resolveRelativePath(opfPath, item.href);
		if (zip.file(fullPath) && !seenChapterPaths.has(fullPath)) {
			seenChapterPaths.add(fullPath);
			chapterPaths.push(fullPath);
		}
	}

	// Fallback if spine empty or yielded no existing HTML files
	if (chapterPaths.length === 0) {
		for (const p of Object.keys(zip.files)) {
			const lower = p.toLowerCase();
			if (
				/\.(xhtml|html|htm)$/i.test(p) &&
				!zip.files[p].dir &&
				lower !== 'nav.xhtml' &&
				!lower.endsWith('/nav.xhtml')
			) {
				chapterPaths.push(p);
			}
		}
		chapterPaths.sort((a, b) =>
			a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
		);
	}

	options?.onProgress?.(`Đang trích xuất nội dung từ ${chapterPaths.length} chương...`, 40);

	let jacketBlock = '';
	const extractedChapters: string[] = [];
	const footnoteRegistry = new FootnoteRegistry();

	const tryLoadDocument = async (path: string): Promise<LoadedEpubDocument | null> => {
		const htmlText = await readSafeZipEntryText(zip, path, { budget: zipBudget });
		if (htmlText === null) return null;

		const docRoot = parseHtmlToDom(htmlText);

		// Skip cover image page
		if (hasCoverWrapperDom(docRoot)) {
			return null;
		}

		// Skip pure nav table of contents page (external EPUBs may embed mini-TOC inside real chapters)
		if (isToolGenerated ? isTocNavDocument(docRoot) : isPureTocNavDocument(docRoot)) {
			return null;
		}

		// Handle jacket page: extract declared jacket info on tool-generated EPUBs, otherwise skip
		if (isJacketDocument(docRoot, path, isToolGenerated)) {
			if (isToolGenerated && !jacketBlock) {
				jacketBlock = extractJacketMetadataBlock(docRoot, metadata.publisher);
			}
			return null;
		}

		return { path, docRoot };
	};

	const processDocument = (
		path: string,
		docRoot: DomElementNode,
		externalPlan?: ExternalFootnotePlan
	): void => {
		// Extract footnotes (tool-standard <aside> + external plan items) and strip ONLY extracted items
		const { extractedCount } = extractAndStripFootnotesFromDom(
			docRoot,
			path,
			footnoteRegistry,
			externalPlan
		);

		// Skip dedicated notes document ONLY if footnotes were extracted and no real prose remains
		const docTitle = getDocumentTitle(docRoot);
		const isToolNotesOnly =
			isToolGenerated &&
			extractedCount > 0 &&
			(path.toLowerCase().endsWith('notes.xhtml') || /chú thích/i.test(docTitle));

		if (isToolNotesOnly || isEmptyOrNotesHeaderOnlyDom(docRoot, extractedCount)) {
			return;
		}

		const cleanText = renderNodesToTxt(docRoot.children, {
			docPath: path,
			footnotes: footnoteRegistry,
			tocIndex,
			externalPlan
		});
		if (cleanText.trim().length > 0) {
			extractedChapters.push(cleanText);
		}
	};

	if (isToolGenerated) {
		const total = chapterPaths.length;
		for (let i = 0; i < total; i++) {
			const loaded = await tryLoadDocument(chapterPaths[i]);
			if (loaded) {
				processDocument(loaded.path, loaded.docRoot);
			}
			const percent = Math.min(90, Math.round(40 + ((i + 1) / total) * 50));
			options?.onProgress?.(`Đang xử lý chương ${i + 1}/${total}...`, percent);
		}
	} else {
		// Branch 2 (External EPUB): apply tool-standard detectors + 2-pass link/structure scan
		const loadedDocs: LoadedEpubDocument[] = [];
		const attemptedPaths = new Set<string>();
		const totalSpine = chapterPaths.length;

		for (let i = 0; i < totalSpine; i++) {
			const path = chapterPaths[i];
			attemptedPaths.add(path);
			const loaded = await tryLoadDocument(path);
			if (loaded) {
				loadedDocs.push(loaded);
			}
			const percent = Math.min(65, Math.round(40 + ((i + 1) / Math.max(1, totalSpine)) * 25));
			options?.onProgress?.(`Đang quét cấu trúc chương ${i + 1}/${totalSpine}...`, percent);
		}

		// Load un-spined linked HTML/XHTML documents (or manifest notes files missing from spine)
		const candidateExtraPaths = new Set<string>(
			collectLinkedReadableDocPaths(loadedDocs, attemptedPaths)
		);
		for (const item of manifest.values()) {
			if (!item.href || !isReadableDocumentItem(item.href, item.mediaType)) continue;
			const fullPath = resolveRelativePath(opfPath, item.href);
			if (!attemptedPaths.has(fullPath) && isNotesFilename(fullPath)) {
				candidateExtraPaths.add(fullPath);
			}
		}

		for (const extraPath of candidateExtraPaths) {
			if (attemptedPaths.has(extraPath) || !zip.file(extraPath)) continue;
			attemptedPaths.add(extraPath);
			const loaded = await tryLoadDocument(extraPath);
			if (loaded) {
				loadedDocs.push(loaded);
			}
		}

		const externalPlan = analyzeExternalFootnotes(loadedDocs);
		const totalLoaded = loadedDocs.length;
		for (let i = 0; i < totalLoaded; i++) {
			const doc = loadedDocs[i];
			processDocument(doc.path, doc.docRoot, externalPlan);
			// Release processed DOM subtree and per-doc footnote list so GC can reclaim RAM on 10k+ chapter EPUBs
			doc.docRoot.children = [];
			externalPlan.footnotesByDoc.delete(doc.path);
			const percent = Math.min(90, Math.round(65 + ((i + 1) / Math.max(1, totalLoaded)) * 25));
			options?.onProgress?.(`Đang trích xuất nội dung ${i + 1}/${totalLoaded}...`, percent);
		}
	}

	const allFootnotes = footnoteRegistry.finalizeFootnotes();

	// If footnotes exist, append the Chú thích: section at the end
	if (allFootnotes.size > 0) {
		const sortedKeys = [...allFootnotes.keys()].sort((a, b) => a - b);
		const noteLines: string[] = ['Chú thích:'];
		for (const k of sortedKeys) {
			noteLines.push(`{${k}} ${allFootnotes.get(k)}`);
		}
		extractedChapters.push(cleanTextFormatting(noteLines.join('\n')));
	}

	// Join jacket metadata block (if extracted) and all chapters with 1 blank line (double newline)
	const cleanedJacket = jacketBlock ? cleanTextFormatting(jacketBlock) : '';
	const allTextBlocks = cleanedJacket ? [cleanedJacket, ...extractedChapters] : extractedChapters;
	const finalText = allTextBlocks.join('\n\n').normalize('NFC');

	const charCount = finalText.length;
	const wordCount = finalText ? finalText.split(/\s+/).filter(Boolean).length : 0;

	const baseFileName = toAsciiSlug(metadata.title || originalName, 'ebook');

	const outFileName = `${baseFileName}.txt`;
	const txtBlob = new Blob([finalText], { type: 'text/plain;charset=utf-8' });

	options?.onProgress?.('Hoàn tất trích xuất!', 100);

	Logger.info(
		'[EpubToTxt]',
		`Extracted ${extractedChapters.length} chapters, ${wordCount} words, ${charCount} chars`
	);

	return {
		text: finalText,
		title: bookTitle,
		author: bookAuthor,
		chapterCount: extractedChapters.length,
		wordCount,
		charCount,
		fileName: outFileName,
		txtBlob
	};
}
