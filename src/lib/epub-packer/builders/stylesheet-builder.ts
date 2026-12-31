// src/lib/epub-packer/builders/stylesheet-builder.ts
import { findFont, getFontCSSDeclaration } from '../templates/fonts';
import { JACKET_TEMPLATES } from '../templates/jacket-templates';
import { getLineBreakerCss, getLineBreakerTemplate } from '../templates/line-breakers';
import { getWrapBoxCss, getWrapBoxTemplate } from '../templates/wrap-boxes';
import baseCss from '../templates/css-template/base.css?raw';
import centerPageCss from '../templates/css-template/center-page.css?raw';
import headingsCss from '../templates/css-template/headings.css?raw';
import ornamentsCss from '../templates/css-template/ornaments.css?raw';
import headingCombinatorsCss from '../templates/css-template/heading-combinators.css?raw';
import quotesCss from '../templates/css-template/quotes.css?raw';
import breaksCss from '../templates/css-template/breaks.css?raw';
import notesCss from '../templates/css-template/notes.css?raw';

import type {
	EpubChapterItem,
	OrnamentsConfig,
	EpubFontsConfig,
	EpubJacketConfig,
	FontInfo
} from '$lib/types';

/**
 * Formats CSS font declarations for a selected font using its binary cssFamily
 * and explicit weight/style overrides when selecting non-normal variants.
 */
function buildFontDeclarations(font: FontInfo, multiline = false): string {
	const parts = [`font-family: "${font.cssFamily}", serif !important;`];
	if (font.fontWeight !== 'normal' || font.fontStyle !== 'normal') {
		parts.push(`font-weight: ${font.fontWeight} !important;`);
		parts.push(`font-style: ${font.fontStyle} !important;`);
	}
	return multiline ? parts.join('\n\t') : parts.join(' ');
}

export const EPUB_CSS =
	baseCss +
	'\n' +
	centerPageCss +
	'\n' +
	breaksCss +
	'\n' +
	getLineBreakerCss() +
	'\n' +
	notesCss +
	'\n' +
	headingsCss +
	'\n' +
	ornamentsCss +
	'\n' +
	headingCombinatorsCss +
	'\n' +
	quotesCss +
	'\n' +
	getWrapBoxCss();

export function getDynamicCss(
	chapters: EpubChapterItem[],
	ornaments?: OrnamentsConfig | null,
	lineBreakerId?: number,
	wrapBoxId?: number
): string {
	let css = baseCss;
	let hasCenterPage = false;
	let hasHeadings = false;
	let hasQuotes = false;
	let hasBreaks = false;
	let hasLineBreaker = false;
	const detectedBreakerIds = new Set<number>();
	let hasWrapBox = false;
	const detectedWrapBoxIds = new Set<number>();
	let hasNotes = false;

	for (const ch of chapters) {
		if (ch.features) {
			if (ch.features.hasCenterPage) hasCenterPage = true;
			if (ch.features.hasHeadings) hasHeadings = true;
			if (ch.features.hasQuotes) hasQuotes = true;
			if (ch.features.hasBreaks) hasBreaks = true;
			if (ch.features.hasNotes) hasNotes = true;
		}

		if (ch.isNotes) {
			hasNotes = true;
		}

		const html = ch.html || '';
		if (!hasCenterPage && /class=["'][^"']*(?:center-page)[^"']*["']/i.test(html)) {
			hasCenterPage = true;
		}
		if (
			!hasHeadings &&
			(/<h[1-6]\b/i.test(html) ||
				/class=["'][^"']*(?:main-chap|side-chap|break-main-chap|chno|dropcap|heading-box|line-breaker-\d+)[^"']*["']/i.test(
					html
				))
		) {
			hasHeadings = true;
		}
		if (
			!hasQuotes &&
			(/<blockquote\b/i.test(html) || /class=["'][^"']*(?:letter|poem)[^"']*["']/i.test(html))
		) {
			hasQuotes = true;
		}
		if (!hasBreaks && /class=["'][^"']*(?:scene-break|sbreak)[^"']*["']/i.test(html)) {
			hasBreaks = true;
		}
		if (/class=["'][^"']*\bline-breaker-\d+\b[^"']*["']/i.test(html)) {
			hasLineBreaker = true;
			for (const match of html.matchAll(/\bline-breaker-(\d+)\b/gi)) {
				const parsed = Number.parseInt(match[1], 10);
				if (!Number.isNaN(parsed)) {
					detectedBreakerIds.add(getLineBreakerTemplate(parsed).id);
				}
			}
		}
		if (/class=["'][^"']*\bwrap-box\b[^"']*["']/i.test(html)) {
			hasWrapBox = true;
			for (const match of html.matchAll(/\bwrap-box-(\d+)\b/gi)) {
				const parsed = Number.parseInt(match[1], 10);
				if (!Number.isNaN(parsed)) {
					detectedWrapBoxIds.add(getWrapBoxTemplate(parsed).id);
				}
			}
		}
		if (
			!hasNotes &&
			(/<aside\b[^>]*epub:type=["']footnote["']/i.test(html) ||
				/class=["'][^"']*(?:noteref|footnote|notenum)[^"']*["']/i.test(html))
		) {
			hasNotes = true;
		}
	}

	let activeBreakerIds: number[] = [];
	if (hasCenterPage) css += '\n' + centerPageCss;
	if (hasBreaks) css += '\n' + breaksCss;
	if (hasLineBreaker) {
		activeBreakerIds =
			lineBreakerId !== undefined
				? [getLineBreakerTemplate(lineBreakerId).id]
				: Array.from(detectedBreakerIds).sort((a, b) => a - b);
		for (const id of activeBreakerIds) {
			css += '\n' + getLineBreakerCss(id);
		}
	}
	if (hasNotes) css += '\n' + notesCss;
	if (hasHeadings) css += '\n' + headingsCss;
	if (ornaments?.chapterOrnament || ornaments?.subchapterOrnament) {
		css += '\n' + ornamentsCss;
	}
	if (hasHeadings) css += '\n' + headingCombinatorsCss;
	if (hasQuotes) css += '\n' + quotesCss;
	if (hasWrapBox) {
		const targetWrapIds =
			wrapBoxId !== undefined
				? [getWrapBoxTemplate(wrapBoxId).id]
				: detectedWrapBoxIds.size > 0
					? Array.from(detectedWrapBoxIds).sort((a, b) => a - b)
					: [getWrapBoxTemplate().id];
		for (const id of targetWrapIds) {
			css += '\n' + getWrapBoxCss(id, activeBreakerIds);
		}
	}

	return css
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

/**
 * Prepare final CSS with font declarations and ornament styles (strictly non-descending specificity)
 */
export function prepareFinalCss(
	chapters: EpubChapterItem[],
	customCss?: string,
	fonts?: EpubFontsConfig | null,
	ornaments?: OrnamentsConfig | null
): string {
	let finalCss =
		customCss && customCss !== EPUB_CSS
			? customCss
			: getDynamicCss(chapters, ornaments, fonts?.lineBreakerId, fonts?.wrapBoxId);

	if (
		(ornaments?.chapterOrnament || ornaments?.subchapterOrnament) &&
		!finalCss.includes('.chapter-ornament')
	) {
		if (finalCss.includes('h1.main-chap + h1.main-chap')) {
			finalCss = finalCss.replace(
				'h1.main-chap + h1.main-chap',
				`${ornamentsCss}\n\nh1.main-chap + h1.main-chap`
			);
		} else {
			finalCss += '\n' + ornamentsCss;
		}
	}

	// Generate @font-face and element-level font rules categorized by specificity layers
	let fontFaces = '';
	let fontBaseRules = ''; // Layer 2: specificity (0, 0, x) / (0, 1, 0)
	let fontSubchapterRules = ''; // Layer 3: specificity (0, 1, 1) / (0, 1, 2)
	let fontCompoundRules = ''; // Layer 4: specificity (0, 2, 0)
	let fontHighSpecificityRules = ''; // Layer 5: specificity (0, 2, 2) / (0, 3, 2)

	if (fonts) {
		const f1 = fonts.h1Font && fonts.h1Font !== 'default' ? findFont(fonts.h1Font) : null;
		const f2 = fonts.h2Font && fonts.h2Font !== 'default' ? findFont(fonts.h2Font) : null;
		const f2Sub =
			fonts.h2SubFont && fonts.h2SubFont !== 'default' ? findFont(fonts.h2SubFont) : null;
		const fd =
			fonts.dropcapFont && fonts.dropcapFont !== 'default' ? findFont(fonts.dropcapFont) : null;
		const fq = fonts.quoteFont && fonts.quoteFont !== 'default' ? findFont(fonts.quoteFont) : null;
		const fqa =
			fonts.quoteAuthorFont && fonts.quoteAuthorFont !== 'default'
				? findFont(fonts.quoteAuthorFont)
				: null;

		// Deduplicate @font-face declarations per font file; for normal/normal fonts, also honor existing family rules in customCss
		const fontFaceIds = new Set<string>();
		for (const f of [f1, f2, f2Sub, fd, fq, fqa]) {
			if (f && !fontFaceIds.has(f.id)) {
				fontFaceIds.add(f.id);
				const alreadyDeclared =
					finalCss.includes(f.fileName) ||
					(f.fontWeight === 'normal' &&
						f.fontStyle === 'normal' &&
						(finalCss.includes(`font-family: '${f.cssFamily}'`) ||
							finalCss.includes(`font-family: "${f.cssFamily}"`)));
				if (!alreadyDeclared) {
					fontFaces += getFontCSSDeclaration(f.id);
				}
			}
		}

		if (f1) {
			fontBaseRules += `\nh1 { ${buildFontDeclarations(f1)} }`;
		}

		if (fq) {
			const fqDecl = buildFontDeclarations(fq);
			if (finalCss.includes('blockquote p {')) {
				finalCss = finalCss.replace(
					'blockquote p {',
					`blockquote, blockquote p { ${fqDecl} }\n\nblockquote p {`
				);
			} else {
				fontBaseRules += `\nblockquote, blockquote p { ${fqDecl} }`;
			}
		}

		if (fqa) {
			if (finalCss.includes('blockquote footer {')) {
				finalCss = finalCss.replace(
					'blockquote footer {',
					`blockquote footer {\n\t${buildFontDeclarations(fqa, true)}`
				);
			} else {
				fontBaseRules += `\nblockquote footer { ${buildFontDeclarations(fqa)} }`;
			}
		}

		if (f2 && f2Sub) {
			const f2Decl = buildFontDeclarations(f2);
			const f2SubDecl = buildFontDeclarations(f2Sub);

			// Base layer (0, 0, x)
			fontBaseRules += `\nh2, .side-chap { ${f2Decl} }`;
			fontBaseRules += `\nh1 + h2 { ${f2Decl} }`;
			fontBaseRules += `\nh2 + h2 { ${f2SubDecl} }`;

			// Subchapter layer (0, 1, 1) and (0, 1, 2)
			fontSubchapterRules += `\nh2.h2-sub { ${f2SubDecl} }`;
			fontSubchapterRules += `\nh1 + .subchapter-ornament + h2 { ${f2Decl} }`;

			// Compound class layer (0, 2, 0)
			fontCompoundRules += `\n.side-chap.h2-sub, .side-chap + .side-chap { ${f2SubDecl} }`;

			// High specificity layer (0, 2, 2) and (0, 3, 2)
			fontHighSpecificityRules += `\nh1.main-chap + h2.side-chap, h1.main-chap + .subchapter-ornament + h2.side-chap { ${f2Decl} }`;
		} else if (f2 && !f2Sub) {
			fontBaseRules += `\nh2, .side-chap { ${buildFontDeclarations(f2)} }`;
		} else if (!f2 && f2Sub) {
			const f2SubDecl = buildFontDeclarations(f2Sub);
			fontBaseRules += `\nh2 + h2 { ${f2SubDecl} }`;
			fontSubchapterRules += `\nh2.h2-sub { ${f2SubDecl} }`;
			fontCompoundRules += `\n.side-chap.h2-sub, .side-chap + .side-chap { ${f2SubDecl} }`;
		}

		if (fd) {
			if (finalCss.includes('.dropcap {')) {
				finalCss = finalCss.replace(
					'.dropcap {',
					`.dropcap {\n\t${buildFontDeclarations(fd, true)}`
				);
			} else {
				fontBaseRules += `\n.dropcap { ${buildFontDeclarations(fd)} }`;
			}
		}
	}

	// Layered injection ensuring strictly ascending specificity order
	// Layer 2: Base rules (before headings.css)
	if (fontBaseRules) {
		const marker = '.dropcap {\n\tfloat: left;';
		if (finalCss.includes(marker)) {
			finalCss = finalCss.replace(marker, `${fontBaseRules.trim()}\n\n${marker}`);
		} else if (finalCss.includes('.break-main-chap {\n\tmargin-top: 2em;')) {
			finalCss = finalCss.replace(
				'.break-main-chap {\n\tmargin-top: 2em;',
				`${fontBaseRules.trim()}\n\n.break-main-chap {\n\tmargin-top: 2em;`
			);
		} else {
			finalCss += `\n${fontBaseRules.trim()}`;
		}
	}

	// Layer 3: Subchapter rules (specificity 0, 1, 1 and 0, 1, 2)
	if (fontSubchapterRules) {
		const marker =
			'.subchapter-ornament + h2 {\n\tmargin-top: 0.2em !important;\n\tpadding-top: 0 !important;\n}';
		if (finalCss.includes(marker)) {
			finalCss = finalCss.replace(marker, `${marker}\n${fontSubchapterRules.trim()}`);
		} else if (finalCss.includes('h1.main-chap + h1.main-chap')) {
			finalCss = finalCss.replace(
				'h1.main-chap + h1.main-chap',
				`${fontSubchapterRules.trim()}\n\nh1.main-chap + h1.main-chap`
			);
		} else {
			finalCss += `\n${fontSubchapterRules.trim()}`;
		}
	}

	// Layer 4: Compound class rules (specificity 0, 2, 0)
	if (fontCompoundRules) {
		if (finalCss.includes('h1.main-chap + h1.main-chap')) {
			finalCss = finalCss.replace(
				'h1.main-chap + h1.main-chap',
				`${fontCompoundRules.trim()}\n\nh1.main-chap + h1.main-chap`
			);
		} else {
			finalCss += `\n${fontCompoundRules.trim()}`;
		}
	}

	// Layer 5: High specificity rules (specificity 0, 2, 2 and 0, 3, 2)
	if (fontHighSpecificityRules) {
		const marker = 'h1.main-chap + h2.side-chap {\n\tmargin-top: 1.2em !important;\n}';
		if (finalCss.includes(marker)) {
			finalCss = finalCss.replace(marker, `${marker}\n${fontHighSpecificityRules.trim()}`);
		} else {
			finalCss += `\n${fontHighSpecificityRules.trim()}`;
		}
	}

	// Layer 1: @font-face rules at the absolute top
	if (fontFaces) {
		finalCss = fontFaces.trim() + '\n\n' + finalCss;
	}

	// Strip all CSS comments (/* ... */) and collapse excessive blank lines
	return finalCss
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

/**
 * Builds OEBPS/styles/jacket.css for the jacket/dedication page
 */
export function buildJacketCss(
	jacket: EpubJacketConfig | null,
	fonts: EpubFontsConfig | null = null
): string {
	if (!jacket || !jacket.enabled) return '';
	const template = JACKET_TEMPLATES.find((t) => t.id === jacket.templateId);
	let css = template ? template.css : '';

	const fontFaceIds = new Set<string>();
	const fontDeclarations: string[] = [];

	const candidateFontIds = [
		fonts?.jacketFont,
		fonts?.jacketTitleFont,
		fonts?.jacketAuthorFont,
		fonts?.jacketMetaFont
	].filter((id): id is string => Boolean(id && id !== 'default'));

	for (const fontId of candidateFontIds) {
		const f = findFont(fontId);
		if (f && !fontFaceIds.has(f.id)) {
			fontFaceIds.add(f.id);
			const decl = getFontCSSDeclaration(fontId);
			if (decl) fontDeclarations.push(decl);
		}
	}

	const pageLayoutCss = [
		'@page {',
		'\tmargin: 0;',
		'\tpadding: 0;',
		'}',
		'',
		'html {',
		'\tmargin: 0;',
		'\tpadding: 0;',
		'\twidth: 100%;',
		'\theight: 100%;',
		'}',
		'',
		'body {',
		'\tmargin: 0;',
		'\tpadding: 1em 0;',
		'\twidth: 100%;',
		'\tmin-height: 100%;',
		'\tmin-height: 100vh;',
		'\tdisplay: flex;',
		'\tflex-direction: column;',
		'\tjustify-content: center;',
		'\talign-items: center;',
		'\tbox-sizing: border-box;',
		'}'
	].join('\n');

	let header = [...fontDeclarations, pageLayoutCss].join('\n\n');

	if (fonts?.jacketFont && fonts.jacketFont !== 'default') {
		const jFont = findFont(fonts.jacketFont);
		if (jFont) {
			const baseRule = `body, p, span, div, hr, h1, h2 { ${buildFontDeclarations(jFont)} }`;
			header = header ? `${header}\n\n${baseRule}` : baseRule;
		}
	}

	const injectFontIntoRules = (cssText: string, targetPattern: RegExp, font: FontInfo): string => {
		return cssText.replace(
			/([^{}]+)\{([^{}]+)\}/g,
			(match: string, selectors: string, declarations: string) => {
				const sels = selectors.split(',').map((s: string) => s.trim());
				const matches = sels.some((s: string) => targetPattern.test(s));
				if (matches) {
					return `${selectors}{\n\t${buildFontDeclarations(font, true)}${declarations}}`;
				}
				return match;
			}
		);
	};

	if (fonts?.jacketTitleFont && fonts.jacketTitleFont !== 'default') {
		const fTitle = findFont(fonts.jacketTitleFont);
		if (fTitle) {
			css = injectFontIntoRules(css, /\.(?:title|original)\b(?!\s*::)/, fTitle);
		}
	}

	if (fonts?.jacketAuthorFont && fonts.jacketAuthorFont !== 'default') {
		const fAuthor = findFont(fonts.jacketAuthorFont);
		if (fAuthor) {
			css = injectFontIntoRules(css, /\.(?:author|kicker|stamp|translator)\b(?!\s*::)/, fAuthor);
		}
	}

	if (fonts?.jacketMetaFont && fonts.jacketMetaFont !== 'default') {
		const fMeta = findFont(fonts.jacketMetaFont);
		if (fMeta) {
			css = injectFontIntoRules(css, /\.meta\b(?!\s*::)/, fMeta);
		}
	}

	if (header) {
		css = `${header}\n\n${css}`;
	}

	return css
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}
