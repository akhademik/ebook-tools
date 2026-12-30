// src/lib/epub-packer/templates/wrap-boxes.ts
import type { WrapBoxTemplate } from '$lib/types';

export const DEFAULT_WRAP_BOX_ID = 1;

export const WRAP_BOXES: WrapBoxTemplate[] = [
	{
		id: 1,
		name: 'Mẫu 1',
		className: 'wrap-box-1',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 3px;',
			'border: 2px solid;',
			'border-bottom-width: 5.5px;',
			'-webkit-border-radius: 2.9em;',
			'border-radius: 2.9em;',
			'background: transparent;',
			'box-sizing: border-box;'
		].join('\n\t'),
		innerCss: [
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.65em 2.15em;',
			'border: 1.5px solid;',
			'-webkit-border-radius: 2.6em;',
			'border-radius: 2.6em;',
			'background: transparent;',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t')
	},
	{
		id: 2,
		name: 'Mẫu 2',
		className: 'wrap-box-2',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.68em 2.15em;',
			'-webkit-border-radius: 2.8em;',
			'border-radius: 2.8em;',
			'background: transparent;',
			'border: 2px dashed;',
			'border-bottom: 4.5px solid;',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t'),
		innerCss: 'width: auto;\n\tmax-width: 100%;\n\tmargin: 0;\n\tpadding: 0;\n\tborder: 0;'
	},
	{
		id: 3,
		name: 'Mẫu 3',
		className: 'wrap-box-3',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 4px;',
			'border: 2px solid;',
			'-webkit-border-radius: 1.6em;',
			'border-radius: 1.6em;',
			'background-color: rgba(128, 128, 128, 0.09);',
			'box-sizing: border-box;'
		].join('\n\t'),
		innerCss: [
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.65em 1.85em;',
			'border: 1px solid;',
			'-webkit-border-radius: 1.3em;',
			'border-radius: 1.3em;',
			'background: transparent;',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t')
	},
	{
		id: 4,
		name: 'Mẫu 4',
		className: 'wrap-box-4',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 3.5px;',
			'border: 1.5px solid;',
			'-webkit-border-radius: 2.2em 0.55em 2.2em 0.55em;',
			'border-radius: 2.2em 0.55em 2.2em 0.55em;',
			'background: transparent;',
			'box-sizing: border-box;'
		].join('\n\t'),
		innerCss: [
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.65em 2em;',
			'border: 1px solid;',
			'-webkit-border-radius: 1.9em 0.35em 1.9em 0.35em;',
			'border-radius: 1.9em 0.35em 1.9em 0.35em;',
			'background-color: rgba(128, 128, 128, 0.09);',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t')
	},
	{
		id: 5,
		name: 'Mẫu 5',
		className: 'wrap-box-5',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 3px;',
			'border: 1.5px solid;',
			'-webkit-border-radius: 2.3em 0.45em 2.3em 0.45em;',
			'border-radius: 2.3em 0.45em 2.3em 0.45em;',
			'background: transparent;',
			'box-sizing: border-box;'
		].join('\n\t'),
		innerCss: [
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.65em 2.1em;',
			'-webkit-border-radius: 2.05em 0.32em 2.05em 0.32em;',
			'border-radius: 2.05em 0.32em 2.05em 0.32em;',
			'background-color: #202020;',
			'color: #ffffff;',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t')
	},
	{
		id: 6,
		name: 'Mẫu 6',
		className: 'wrap-box-6',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 3px;',
			'border: 1.5px solid;',
			'-webkit-border-radius: 2.3em 0.45em 2.3em 0.45em;',
			'border-radius: 2.3em 0.45em 2.3em 0.45em;',
			'background: transparent;',
			'box-sizing: border-box;'
		].join('\n\t'),
		innerCss: [
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.65em 2.1em;',
			'-webkit-border-radius: 2.05em 0.32em 2.05em 0.32em;',
			'border-radius: 2.05em 0.32em 2.05em 0.32em;',
			'background-color: #202020;',
			'background-image: linear-gradient(135deg, #161616 50%, #5a5a62 50%);',
			'color: #ffffff;',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t')
	},
	{
		id: 7,
		name: 'Mẫu 7',
		className: 'wrap-box-7',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 6px;',
			'border: 3.5px solid #0a2240;',
			'-webkit-border-radius: 2.3em 0.45em 2.3em 0.45em;',
			'border-radius: 2.3em 0.45em 2.3em 0.45em;',
			'background-color: #c8102e;',
			'background-image: linear-gradient(90deg, #ffffff 50%, #c8102e 50%);',
			'box-sizing: border-box;'
		].join('\n\t'),
		innerCss: [
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.65em 2.1em;',
			'border: 2px solid #0a2240;',
			'-webkit-border-radius: 1.9em 0.3em 1.9em 0.3em;',
			'border-radius: 1.9em 0.3em 1.9em 0.3em;',
			'background-color: #0a2240;',
			'color: #ffffff;',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t')
	},
	{
		id: 8,
		name: 'Mẫu 8',
		className: 'wrap-box-8',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.68em 2.1em;',
			'-webkit-border-radius: 0.35em 2.6em 0.35em 2.6em;',
			'border-radius: 0.35em 2.6em 0.35em 2.6em;',
			'background-color: rgba(128, 128, 128, 0.09);',
			'border-left: 5px solid;',
			'border-bottom: 5px solid;',
			'border-top: 1.5px solid;',
			'border-right: 1.5px solid;',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t'),
		innerCss: 'width: auto;\n\tmax-width: 100%;\n\tmargin: 0;\n\tpadding: 0;\n\tborder: 0;'
	},
	{
		id: 9,
		name: 'Mẫu 9',
		className: 'wrap-box-9',
		outerCss: [
			'display: inline-block;',
			'width: auto;',
			'max-width: 100%;',
			'padding: 4px;',
			'border: 2px dashed;',
			'-webkit-border-radius: 2.1em 0.45em 2.1em 0.45em;',
			'border-radius: 2.1em 0.45em 2.1em 0.45em;',
			'background: transparent;',
			'box-sizing: border-box;'
		].join('\n\t'),
		innerCss: [
			'width: auto;',
			'max-width: 100%;',
			'padding: 0.65em 2.05em;',
			'-webkit-border-radius: 0.4em 1.9em 0.4em 1.9em;',
			'border-radius: 0.4em 1.9em 0.4em 1.9em;',
			'background-color: #202020;',
			'color: #ffffff;',
			'box-sizing: border-box;',
			'overflow-wrap: break-word;',
			'word-wrap: break-word;'
		].join('\n\t')
	}
];

/**
 * Returns the requested wrap box template, falling back to Mẫu 1 if invalid.
 */
export function getWrapBoxTemplate(id?: number): WrapBoxTemplate {
	return WRAP_BOXES.find((item) => item.id === id) ?? WRAP_BOXES[0];
}

const WRAP_BOX_DIV_REGEX =
	/(<div\b[^>]*\bclass=["'][^"']*\b)wrap-box\s+wrap-box-\d+(\b[^"']*["'][^>]*>)/gi;

/**
 * Builds the shared layout + inner typography reset CSS + specific selected wrap-box style.
 * Selector specificities strictly exceed earlier base/headings/quotes/ornaments layers.
 */
export function getWrapBoxCss(id?: number): string {
	const tpl = getWrapBoxTemplate(id);
	return [
		'.wrap-box-outer {',
		'\twidth: 100%;',
		'\tmargin: 1.8em 0 1.6em;',
		'\ttext-align: center;',
		'\tpage-break-inside: avoid;',
		'\tbreak-inside: avoid;',
		'\tbox-sizing: border-box;',
		'}',
		'',
		`.${tpl.className} {`,
		`\t${tpl.outerCss}`,
		'}',
		'',
		`.${tpl.className} .wrap-box-inner {`,
		`\t${tpl.innerCss}`,
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner .chapter-ornament {',
		'\tmargin: 0.55em auto 0.25em auto;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner .subchapter-ornament {',
		'\tmargin: 0.55em auto 0.2em auto;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner .chapter-ornament:first-child,',
		'.wrap-box-outer .wrap-box .wrap-box-inner .subchapter-ornament:first-child {',
		'\tmargin-top: 0;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner h1.main-chap {',
		'\tmargin: 0.35em 0 0;',
		'\tline-height: 1.3;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner h2.side-chap {',
		'\tmargin: 0.35em 0 0;',
		'\tline-height: 1.35;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner h1.main-chap:first-child {',
		'\tmargin-top: 0;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner h2.side-chap:first-child {',
		'\tmargin-top: 0;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner .chapter-ornament + h1.main-chap {',
		'\tmargin-top: 0.2em !important;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner .subchapter-ornament + h2.side-chap {',
		'\tmargin-top: 0.2em !important;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner h1.main-chap + h1.main-chap {',
		'\tmargin-top: 0.35em !important;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner h1.main-chap + h2.side-chap,',
		'.wrap-box-outer .wrap-box .wrap-box-inner h2.side-chap + h2.side-chap {',
		'\tmargin-top: 0.35em !important;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner blockquote {',
		'\tdisplay: block;',
		'\twidth: auto;',
		'\tmax-width: 100%;',
		'\tmargin: 0.55em 0 0;',
		'\tpadding: 0;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner blockquote.left {',
		'\ttext-align: left;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner blockquote.center {',
		'\ttext-align: center;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner blockquote.right {',
		'\ttext-align: right;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner blockquote:first-child {',
		'\tmargin-top: 0;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner blockquote p {',
		'\tmargin: 0;',
		'\tpadding: 0;',
		'\ttext-indent: 0;',
		'\tline-height: 1.45;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner blockquote footer {',
		'\tmargin-top: 0.35em;',
		'}'
	].join('\n');
}

/**
 * Updates any rendered `.wrap-box` wrappers in chapter HTML to match the selected template ID.
 */
export function applyWrapBoxSelection(html: string, id?: number): string {
	if (!html || !/\bwrap-box-\d+\b/i.test(html)) return html;
	const tpl = getWrapBoxTemplate(id);
	return html.replace(WRAP_BOX_DIV_REGEX, `$1wrap-box ${tpl.className}$2`);
}
