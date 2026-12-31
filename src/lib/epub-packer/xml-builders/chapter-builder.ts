// src/lib/epub-packer/xml-builders/chapter-builder.ts
import { escapeXml, Logger, sanitizeXmlText } from '$lib/utils';
import { applyLineBreakerSelection } from '../templates/line-breakers';
import { applyWrapBoxSelection } from '../templates/wrap-boxes';
import type { EpubMetadata, EpubChapterItem, OrnamentAlign, OrnamentsConfig } from '$lib/types';

function normalizeOrnamentAlign(align?: OrnamentAlign): OrnamentAlign {
	return align === 'left' || align === 'right' ? align : 'center';
}

function hasPrecedingOrnament(
	content: string,
	headingStartOffset: number,
	ornamentClass: 'chapter-ornament' | 'subchapter-ornament'
): boolean {
	const tail = content.slice(Math.max(0, headingStartOffset - 500), headingStartOffset).trimEnd();
	if (!tail.endsWith('</div>')) return false;
	const lastOpenDiv = tail.lastIndexOf('<div');
	if (lastOpenDiv === -1) return false;
	return new RegExp(`^<div\\b[^>]*\\bclass=["'][^"']*\\b${ornamentClass}\\b`, 'i').test(
		tail.slice(lastOpenDiv)
	);
}

/**
 * Injects an ornament wrapper before matching heading tags unless excluded by class
 * or already immediately preceded by a matching ornament block.
 */
function injectHeadingOrnament(
	content: string,
	headingTag: 'h1' | 'h2',
	ornamentClass: 'chapter-ornament' | 'subchapter-ornament',
	ornament: { fileName: string; align?: OrnamentAlign } | undefined,
	excludedClasses: string[]
): string {
	if (!ornament?.fileName) return content;
	const imgPath = `../images/${escapeXml(ornament.fileName)}`;
	const alignClass = normalizeOrnamentAlign(ornament.align);
	const headingRegex = new RegExp(`(<${headingTag}\\b[^>]*>[\\s\\S]*?<\\/${headingTag}>)`, 'gi');
	return content.replace(headingRegex, (match, _group, offset: number) => {
		const classMatch = match.match(/class=["']([^"']*)["']/i);
		const classes = classMatch ? classMatch[1].split(/\s+/) : [];
		if (excludedClasses.some((cls) => classes.includes(cls))) {
			return match;
		}
		if (hasPrecedingOrnament(content, offset, ornamentClass)) {
			return match;
		}
		return (
			`<div class="${ornamentClass} ${alignClass}">\n    <img src="${imgPath}" alt=""/>\n  </div>\n  ` +
			match
		);
	});
}

/**
 * Hydrates `[orn-@@]` / `[orn-@]` (and `t`/`p` alignment variants) manual ornament placeholder divs
 * with the configured ornament image, preserving each tag's explicit alignment (defaulting to center),
 * or removes them cleanly if no matching ornament image is configured.
 */
function hydrateManualOrnaments(content: string, ornaments: OrnamentsConfig | null): string {
	const MANUAL_ORNAMENT_REGEX =
		/([ \t]*)<div\b[^>]*\bclass=["']([^"']*\born-manual\b[^"']*)["'][^>]*>\s*<\/div>[ \t]*\n?/gi;
	if (!/\born-manual\b/i.test(content)) return content;

	return content.replace(MANUAL_ORNAMENT_REGEX, (match, indent: string, rawClasses: string) => {
		const classTokens = rawClasses.trim().toLowerCase().split(/\s+/);
		const isChapter = classTokens.includes('chapter-ornament');
		const isSubchapter = classTokens.includes('subchapter-ornament');
		if (!isChapter && !isSubchapter) {
			return match;
		}
		const ornament = isChapter ? ornaments?.chapterOrnament : ornaments?.subchapterOrnament;
		if (!ornament?.fileName) {
			return '';
		}
		const cls = isChapter ? 'chapter-ornament' : 'subchapter-ornament';
		const imgPath = `../images/${escapeXml(ornament.fileName)}`;
		const alignClass: OrnamentAlign = classTokens.includes('left')
			? 'left'
			: classTokens.includes('right')
				? 'right'
				: 'center';
		return `${indent}<div class="${cls} ${alignClass} orn-manual">\n${indent}  <img src="${imgPath}" alt=""/>\n${indent}</div>\n`;
	});
}

/**
 * Extracts balanced HTML containers matching `openTagRegex` into placeholder tokens.
 */
function extractBalancedBlocks(
	html: string,
	openTagRegex: RegExp,
	makePlaceholder: (index: number, openTag: string) => string,
	singleTagName?: string
): { processedHtml: string; protectedBlocks: string[] } {
	const protectedBlocks: string[] = [];
	let out = '';
	let lastIndex = 0;
	let match: RegExpExecArray | null;

	while ((match = openTagRegex.exec(html)) !== null) {
		const startIndex = match.index;
		const openTagEnd = openTagRegex.lastIndex;
		const tagName = (singleTagName || match[1] || match[2]).toLowerCase();
		out += html.slice(lastIndex, startIndex);

		let depth = 1;
		const tagRegex = new RegExp(`<\\/?${tagName}\\b[^>]*>`, 'gi');
		tagRegex.lastIndex = openTagEnd;
		let closeEnd = -1;
		let nextMatch: RegExpExecArray | null;

		while ((nextMatch = tagRegex.exec(html)) !== null) {
			if (nextMatch[0].startsWith('</')) {
				depth--;
				if (depth === 0) {
					closeEnd = tagRegex.lastIndex;
					lastIndex = closeEnd;
					openTagRegex.lastIndex = closeEnd;
					break;
				}
			} else if (!nextMatch[0].endsWith('/>')) {
				depth++;
			}
		}

		if (closeEnd !== -1) {
			const block = html.slice(startIndex, closeEnd);
			const idx = protectedBlocks.length;
			protectedBlocks.push(block);
			out += makePlaceholder(idx, match[0]);
		} else {
			out += html.slice(startIndex, openTagEnd);
			lastIndex = openTagEnd;
		}
	}
	out += html.slice(lastIndex);
	return { processedHtml: out, protectedBlocks };
}

function protectSpecialBlocks(html: string): { processedHtml: string; protectedBlocks: string[] } {
	const OPEN_TAG_REGEX =
		/<((?:div|section))\b[^>]*\bclass=["'][^"']*(?<![\w-])(?:poem|letter|letter-box|heading-box|heading-box-wrap|wrap-box-outer|wrap-box|center-page)(?![\w-])[^"']*["'][^>]*>|<((?:blockquote|aside))\b[^>]*>/gi;
	return extractBalancedBlocks(html, OPEN_TAG_REGEX, (idx) => `___PROTECTED_BLOCK_${idx}___`);
}

export function mergeBrokenParagraphs(html: string): string {
	Logger.debug('[EpubPacker]', `mergeBrokenParagraphs called, html length: ${html.length}`);
	if (!html) return html;

	// Protect special block containers: poem, letter, letter-box, center-page, blockquote, aside (footnotes)
	const { processedHtml, protectedBlocks } = protectSpecialBlocks(html);

	// Sentence ending indicators: . ? ! … : ; ) ] } ” " ' » ›
	const SENTENCE_END_REGEX = /[.!?:;…()\]}"'”’»›]$/u;
	// Unicode lowercase letter
	const LOWERCASE_START_REGEX = /^\p{Ll}/u;

	// Tokenize HTML by matching <p ...>...</p> blocks and intervening non-<p> text
	const P_REGEX = /<p(\s+[^>]*)?>([\s\S]*?)<\/p>/gi;
	type Token =
		{ type: 'p'; attrs: string; content: string; raw: string } | { type: 'other'; raw: string };

	const tokens: Token[] = [];
	let lastIdx = 0;
	let match: RegExpExecArray | null;

	while ((match = P_REGEX.exec(processedHtml)) !== null) {
		if (match.index > lastIdx) {
			tokens.push({ type: 'other', raw: processedHtml.slice(lastIdx, match.index) });
		}
		tokens.push({
			type: 'p',
			attrs: match[1] || '',
			content: match[2],
			raw: match[0]
		});
		lastIdx = match.index + match[0].length;
	}
	if (lastIdx < processedHtml.length) {
		tokens.push({ type: 'other', raw: processedHtml.slice(lastIdx) });
	}

	// Iterate tokens and merge adjacent <p> elements if only whitespace separates them
	let i = 0;
	while (i < tokens.length) {
		const curr = tokens[i];
		if (curr.type !== 'p') {
			i++;
			continue;
		}

		// Look for next token
		let j = i + 1;
		let onlyWhitespaceBetween = true;
		while (j < tokens.length && tokens[j].type === 'other') {
			if (tokens[j].raw.trim() !== '') {
				onlyWhitespaceBetween = false;
				break;
			}
			j++;
		}

		if (onlyWhitespaceBetween && j < tokens.length && tokens[j].type === 'p') {
			const nextP = tokens[j] as { type: 'p'; attrs: string; content: string; raw: string };
			// Check if both are plain paragraphs (no special class/attrs like scene-break)
			if (!curr.attrs.trim() && !nextP.attrs.trim()) {
				const plain1 = curr.content.replace(/<[^>]+>/g, '').trim();
				const plain2 = nextP.content.replace(/<[^>]+>/g, '').trim();

				if (plain1 && plain2) {
					const endsSentence = SENTENCE_END_REGEX.test(plain1);
					const startsLower = LOWERCASE_START_REGEX.test(plain2);

					if (!endsSentence && startsLower) {
						// Merge nextP into curr
						curr.content = curr.content.trim() + ' ' + nextP.content.trim();
						curr.raw = '<p>' + curr.content + '</p>';
						// Remove intervening whitespace tokens and nextP
						tokens.splice(i + 1, j - i);
						// Do not increment i, re-check curr with its new next neighbour
						continue;
					}
				}
			}
		}
		i++;
	}

	let result = tokens
		.map((t) => (t.type === 'p' ? `<p${t.attrs}>${t.content}</p>` : t.raw))
		.join('');

	// Restore protected blocks
	for (let idx = 0; idx < protectedBlocks.length; idx++) {
		result = result.replace(`___PROTECTED_BLOCK_${idx}___`, () => protectedBlocks[idx]);
	}

	Logger.debug('[EpubPacker]', `mergeBrokenParagraphs finished, result length: ${result.length}`);
	return result;
}

/**
 * Classifies <h2> headings into main H2 vs H2 Sub according to typographical hierarchy:
 * - An <h2> is MAIN if:
 *   1. It immediately follows an <h1> (ignoring whitespace, comments, and ornaments like <div class="chapter-ornament"> / <div class="subchapter-ornament">)
 *   2. OR it is the first <h2> in a sequence of consecutive <h2> headings (e.g. h2 + h2, even with intervening subchapter ornament)
 * - Otherwise, it is H2 SUB:
 *   1. Subsequent <h2> in a consecutive sequence (2nd, 3rd... in h2 + h2)
 *   2. Standalone <h2> (surrounded by <p>, other tags, or at chapter start without following h2)
 *
 * H2 Sub headings receive the CSS class "h2-sub".
 */
export function classifyChapterHeadings(html: string): string {
	if (!html || !html.includes('<h2')) return html;

	const HEADING_REGEX = /<h([12])(\s+[^>]*)?>([\s\S]*?)<\/h\1>/gi;
	interface HeadingItem {
		level: number;
		fullMatch: string;
		attrs: string;
		content: string;
		startIndex: number;
		endIndex: number;
	}

	const headings: HeadingItem[] = [];
	let match: RegExpExecArray | null;
	while ((match = HEADING_REGEX.exec(html)) !== null) {
		headings.push({
			level: parseInt(match[1], 10),
			fullMatch: match[0],
			attrs: match[2] || '',
			content: match[3],
			startIndex: match.index,
			endIndex: match.index + match[0].length
		});
	}

	if (headings.length === 0) return html;

	const ORNAMENT_CONTAINER_REGEX =
		/<(?:div|p)\b[^>]*\bclass=["'][^"']*\b(?:chapter-ornament|subchapter-ornament|ornament)\b[^"']*["'][^>]*>[\s\S]*?<\/(?:div|p)>/gi;
	const ORNAMENT_IMG_REGEX =
		/<img\b[^>]*\bclass=["'][^"']*\b(?:chapter-ornament|subchapter-ornament|ornament)\b[^"']*\/?>/gi;

	const isAdjacent = (fromEnd: number, toStart: number): boolean => {
		const between = html
			.slice(fromEnd, toStart)
			.replace(/<!--[\s\S]*?-->/g, '')
			.replace(ORNAMENT_CONTAINER_REGEX, '')
			.replace(ORNAMENT_IMG_REGEX, '')
			.replace(/<span\b[^>]*\bclass=["'][^"']*\bheading-box-dot\b[^"']*["'][^>]*><\/span>/gi, '')
			.replace(/<div\b[^>]*\bclass=["'][^"']*\bhb-dot\b[^"']*["'][^>]*>\s*<\/div>/gi, '')
			.replace(/<div\b[^>]*\bclass=["'][^"']*\bhb-line\b[^"']*["'][^>]*>\s*<\/div>/gi, '')
			.replace(
				/<div\b[^>]*\bclass=["'][^"']*\b(?:hb-body|heading-box-body)\b[^"']*["'][^>]*>/gi,
				''
			)
			.replace(/<\/?(?:legend|fieldset|table|tbody|tr|td)\b[^>]*>/gi, '')
			.trim();
		return between === '';
	};

	const replacements = new Map<number, string>();

	for (let i = 0; i < headings.length; i++) {
		const curr = headings[i];
		if (curr.level !== 2) continue;

		const prev = i > 0 ? headings[i - 1] : null;
		const next = i < headings.length - 1 ? headings[i + 1] : null;

		const isPrecededByH1 = !!(
			prev &&
			prev.level === 1 &&
			isAdjacent(prev.endIndex, curr.startIndex)
		);
		const isPrecededByH2 = !!(
			prev &&
			prev.level === 2 &&
			isAdjacent(prev.endIndex, curr.startIndex)
		);
		const isFollowedByH2 = !!(
			next &&
			next.level === 2 &&
			isAdjacent(curr.endIndex, next.startIndex)
		);

		const isMain = isPrecededByH1 || (!isPrecededByH2 && isFollowedByH2);

		if (!isMain) {
			let newAttrs = curr.attrs;
			if (/class=["'][^"']*["']/i.test(newAttrs)) {
				newAttrs = newAttrs.replace(/class=["']([^"']*)["']/i, (_m, classNames) => {
					const trimmed = classNames.trim();
					if (trimmed.split(/\s+/).includes('h2-sub')) return _m;
					return `class="${trimmed} h2-sub"`;
				});
			} else {
				newAttrs = `${newAttrs} class="h2-sub"`.trimStart();
				if (!newAttrs.startsWith(' ')) newAttrs = ' ' + newAttrs;
			}
			const replacement = `<h2${newAttrs}>${curr.content}</h2>`;
			replacements.set(curr.startIndex, replacement);
		}
	}

	if (replacements.size === 0) return html;

	let resultHtml = '';
	let lastIndex = 0;
	for (const heading of headings) {
		const rep = replacements.get(heading.startIndex);
		if (rep !== undefined) {
			resultHtml += html.slice(lastIndex, heading.startIndex) + rep;
			lastIndex = heading.endIndex;
		}
	}
	resultHtml += html.slice(lastIndex);
	return resultHtml;
}

export function buildChapterXhtml(
	_meta: EpubMetadata,
	chapter: EpubChapterItem,
	preserveParagraphs = false,
	customCss = '',
	ornaments: OrnamentsConfig | null = null,
	lineBreakerId?: number,
	wrapBoxId?: number
): string {
	Logger.debug(
		'[EpubPacker]',
		`buildChapterXhtml called for: ${chapter.title}, preserveParagraphs: ${preserveParagraphs}`
	);
	const shouldPreserve = preserveParagraphs || !!chapter.features?.preserveParagraphs;
	const sanitizedInput = sanitizeXmlText(chapter.html || '');
	let content = shouldPreserve ? sanitizedInput : mergeBrokenParagraphs(sanitizedInput);
	if (lineBreakerId !== undefined) {
		content = applyLineBreakerSelection(content, lineBreakerId);
	}
	if (wrapBoxId !== undefined) {
		content = applyWrapBoxSelection(content, wrapBoxId);
	}
	content = content.replace(
		/<p>\s*###\s*<\/p>/g,
		'<p class="scene-break-big" role="separator">• • •</p>'
	);
	content = content.replace(
		/<p>\s*##\s*<\/p>/g,
		'<p class="scene-break-small" role="separator">*</p>'
	);
	content = content.replace(
		/<p>\s*#\s*<\/p>/g,
		'<p class="scene-break-small" role="separator"></p>'
	);

	const isSpecialPage = chapter.fileName === 'jacket' || chapter.fileName === 'cover';
	if (!isSpecialPage) {
		content = classifyChapterHeadings(content);
		const wrapProtected = extractBalancedBlocks(
			content,
			/<div\b[^>]*\bclass=["'][^"']*(?<![\w-])wrap-box-outer(?![\w-])[^"']*["'][^>]*>/gi,
			(idx) => `<!--PROTECTED_WRAP_BOX_${idx}-->`,
			'div'
		);
		content = injectHeadingOrnament(
			wrapProtected.processedHtml,
			'h1',
			'chapter-ornament',
			ornaments?.chapterOrnament,
			['break-main-chap', 'no-toc', 'heading-box-kicker', 'heading-box-title']
		);
		content = injectHeadingOrnament(
			content,
			'h2',
			'subchapter-ornament',
			ornaments?.subchapterOrnament,
			['no-toc', 'heading-box-kicker', 'heading-box-title']
		);
		content = content.replace(/<!--PROTECTED_WRAP_BOX_(\d+)-->/g, (_m, idx) => {
			return wrapProtected.protectedBlocks[Number(idx)];
		});
		content = hydrateManualOrnaments(content, ornaments);

		// Automatically add dropcap to the first paragraph immediately following h1, h2, line-breaker, heading-box, or wrap-box
		// (unless chapter is center-page, or paragraph has no-dropcap or already has dropcap/has-dropcap)
		const isCenterPage = !!chapter.features?.hasCenterPage;
		if (!isCenterPage) {
			const protectedBlocks: string[] = [];
			const protectedHeadingBoxes: string[] = [];
			const DROPCAP_CONTAINER_REGEX =
				/<div\b[^>]*\bclass=["'][^"']*(?<![\w-])(?:poem|letter|letter-box|heading-box|heading-box-wrap|wrap-box-outer)(?![\w-])[^"']*["'][^>]*>/gi;
			let dropcapOut = '';
			let dropcapLastIdx = 0;
			let dcMatch: RegExpExecArray | null;

			while ((dcMatch = DROPCAP_CONTAINER_REGEX.exec(content)) !== null) {
				const dcStart = dcMatch.index;
				const dcOpenEnd = DROPCAP_CONTAINER_REGEX.lastIndex;
				const isHeadingBoxWrap = /\b(?:heading-box|heading-box-wrap|wrap-box-outer)\b/i.test(
					dcMatch[0]
				);
				dropcapOut += content.slice(dropcapLastIdx, dcStart);

				let depth = 1;
				const tagRegex = /<\/?div\b[^>]*>/gi;
				tagRegex.lastIndex = dcOpenEnd;
				let dcCloseEnd = -1;
				let nextMatch: RegExpExecArray | null;

				while ((nextMatch = tagRegex.exec(content)) !== null) {
					if (nextMatch[0].startsWith('</')) {
						depth--;
						if (depth === 0) {
							dcCloseEnd = tagRegex.lastIndex;
							dropcapLastIdx = dcCloseEnd;
							DROPCAP_CONTAINER_REGEX.lastIndex = dcCloseEnd;
							break;
						}
					} else if (!nextMatch[0].endsWith('/>')) {
						depth++;
					}
				}

				if (dcCloseEnd !== -1) {
					const block = content.slice(dcStart, dcCloseEnd);
					if (isHeadingBoxWrap) {
						const idx = protectedHeadingBoxes.length;
						protectedHeadingBoxes.push(block);
						dropcapOut += `<!--PROTECTED_HEADING_BOX_${idx}-->`;
					} else {
						const idx = protectedBlocks.length;
						protectedBlocks.push(block);
						dropcapOut += `<!--PROTECTED_BLOCK_DROPCAP_${idx}-->`;
					}
				} else {
					dropcapOut += content.slice(dcStart, dcOpenEnd);
					dropcapLastIdx = dcOpenEnd;
				}
			}
			dropcapOut += content.slice(dropcapLastIdx);
			content = dropcapOut;

			const DROPCAP_OPEN_QUOTE = '(?:[“‘"\'«‹]|&ldquo;|&lsquo;|&quot;|&apos;|&laquo;|&lsaquo;)';
			const dropcapRegex = new RegExp(
				`((?:<h[12][^>]*>[\\s\\S]*?<\\/h[12]>|<div\\b[^>]*\\bclass=["'][^"']*\\bline-breaker-\\d+\\b[^"']*["'][^>]*>[\\s\\S]*?<\\/div>|<!--PROTECTED_HEADING_BOX_\\d+-->)\\s*)(<p[^>]*>\\s*)((?:<(?:b|strong|i|em|u|span)\\b[^>]*>)*)(${DROPCAP_OPEN_QUOTE}*\\p{L}\\p{M}*)`,
				'giu'
			);
			content = content.replace(dropcapRegex, (match, p1, p2, p3, p4) => {
				if (
					/\bno-dropcap\b/i.test(p2) ||
					/\bhas-dropcap\b/i.test(p2) ||
					/\bscene-break-(?:big|small)\b/i.test(p2) ||
					/\bsbreak\b/i.test(p2) ||
					/\brole=["']separator["']/i.test(p2) ||
					/class=["'][^"']*\bdropcap\b/i.test(p3)
				) {
					return match;
				}
				let updatedP2: string;
				if (p2.includes('class=')) {
					updatedP2 = p2.replace(
						/class=["']([^"']*)["']/i,
						(_cMatch: string, classNames: string) => {
							return `class="${classNames} has-dropcap"`;
						}
					);
				} else {
					updatedP2 = p2.replace(/<p/i, '<p class="has-dropcap"');
				}
				return p1 + updatedP2 + p3 + '<span class="dropcap">' + p4 + '</span>';
			});

			content = content.replace(/<!--PROTECTED_HEADING_BOX_(\d+)-->/g, (_m, idx) => {
				return protectedHeadingBoxes[Number(idx)];
			});
			content = content.replace(/<!--PROTECTED_BLOCK_DROPCAP_(\d+)-->/g, (_m, idx) => {
				return protectedBlocks[Number(idx)];
			});
		}

		// Ensure that any paragraph containing a dropcap has the "has-dropcap" class
		content = content.replace(
			/<p([^>]*)>([^<]*(?:<(?!p\b)[^>]*>)*?<span\s+class=["']dropcap["'])/gi,
			(match, pAttrs, contentBeforeDropcap) => {
				if (pAttrs.includes('has-dropcap')) {
					return match;
				}
				let updatedPAttrs: string;
				if (pAttrs.includes('class=')) {
					updatedPAttrs = pAttrs.replace(
						/class=["']([^"']*)["']/i,
						(_cMatch: string, classNames: string) => {
							return `class="${classNames} has-dropcap"`;
						}
					);
				} else {
					updatedPAttrs = pAttrs + ' class="has-dropcap"';
				}
				return `<p${updatedPAttrs}>${contentBeforeDropcap}`;
			}
		);
	}

	// Clean up internal marker classes (e.g. no-toc from headings, no-dropcap from p) from final XHTML
	content = content.replace(/(<h[12]\b[^>]*>)/gi, (match) => {
		return match
			.replace(/class=["']([^"']*)["']/gi, (_cMatch: string, classNames: string) => {
				const cleaned = classNames
					.replace(/\bno-toc\b/g, '')
					.trim()
					.replace(/\s+/g, ' ');
				return cleaned ? `class="${cleaned}"` : '';
			})
			.replace(/\s{2,}/g, ' ')
			.replace(/\s+>/g, '>');
	});

	content = content.replace(/(<p\b[^>]*>)/gi, (match) => {
		return match
			.replace(/class=["']([^"']*)["']/gi, (_cMatch: string, classNames: string) => {
				const cleaned = classNames
					.replace(/\bno-dropcap\b/g, '')
					.trim()
					.replace(/\s+/g, ' ');
				return cleaned ? `class="${cleaned}"` : '';
			})
			.replace(/\s{2,}/g, ' ')
			.replace(/\s+>/g, '>');
	});

	const cleanedCustomCss = customCss ? customCss.replace(/\/\*[\s\S]*?\*\//g, '').trim() : '';
	const styleBlock = cleanedCustomCss ? `  <style>\n${cleanedCustomCss}\n  </style>\n` : '';
	const linkStyle =
		chapter.fileName === 'cover'
			? ''
			: chapter.fileName === 'jacket'
				? '  <link rel="stylesheet" type="text/css" href="../styles/jacket.css"/>\n'
				: '  <link rel="stylesheet" type="text/css" href="../styles/style.css"/>\n';
	const isCenterPageWithoutHeading =
		!!chapter.features?.hasCenterPage &&
		(!chapter.hasCustomTitle || chapter.title === 'Giới Thiệu');
	const hasTitle = Boolean(chapter.title?.trim()) && !isCenterPageWithoutHeading;
	const titleTag = hasTitle ? `  <title>${escapeXml(chapter.title.trim())}</title>\n` : '';

	return (
		'<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n' +
		'<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="vi">\n' +
		'<head>\n  <meta charset="utf-8"/>\n' +
		titleTag +
		linkStyle +
		styleBlock +
		'</head>\n' +
		'<body>\n' +
		content +
		'\n</body>\n</html>'
	);
}
