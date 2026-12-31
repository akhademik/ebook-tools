// src/lib/epub-packer/templates/wrap-boxes.ts
import type { WrapBoxTemplate } from '$lib/types';

export const DEFAULT_WRAP_BOX_ID = 1;
export const ROUND_WRAP_BOX_IDS = new Set([10, 11, 12, 13]);

function buildCornerRadiusProps(radius: [string] | [string, string, string, string]): string[] {
	const [tl, tr = tl, br = tl, bl = tr] = radius;
	if (tl === tr && tl === br && tl === bl) {
		return [
			`-webkit-border-radius: ${tl};`,
			`border-top-left-radius: ${tl};`,
			`border-top-right-radius: ${tl};`,
			`border-bottom-right-radius: ${tl};`,
			`border-bottom-left-radius: ${tl};`,
			`border-radius: ${tl};`
		];
	}
	return [
		`-webkit-border-top-left-radius: ${tl};`,
		`-webkit-border-top-right-radius: ${tr};`,
		`-webkit-border-bottom-right-radius: ${br};`,
		`-webkit-border-bottom-left-radius: ${bl};`,
		`border-top-left-radius: ${tl};`,
		`border-top-right-radius: ${tr};`,
		`border-bottom-right-radius: ${br};`,
		`border-bottom-left-radius: ${bl};`,
		`border-radius: ${tl} ${tr} ${br} ${bl};`
	];
}

function buildOuterProps(
	extraProps: string[],
	radius: [string] | [string, string, string, string]
): string {
	return [
		'display: table;',
		'width: auto;',
		'max-width: 100%;',
		'margin: 0 auto;',
		...extraProps,
		...buildCornerRadiusProps(radius),
		'box-sizing: border-box;'
	].join('\n\t');
}

function buildInnerProps(
	extraProps: string[],
	radius: [string] | [string, string, string, string]
): string {
	return [
		'width: auto;',
		'max-width: 100%;',
		...extraProps,
		...buildCornerRadiusProps(radius),
		'box-sizing: border-box;',
		'overflow-wrap: break-word;',
		'word-wrap: break-word;'
	].join('\n\t');
}

const PLAIN_INNER_CSS =
	'width: auto;\n\tmax-width: 100%;\n\tmargin: 0;\n\tpadding: 0;\n\tborder: 0;';

export const WRAP_BOXES: WrapBoxTemplate[] = [
	{
		id: 1,
		name: 'Mẫu 1',
		className: 'wrap-box-1',
		outerCss: buildOuterProps(
			[
				'padding: 3px;',
				'border: 2px solid;',
				'border-bottom-width: 5.5px;',
				'background: transparent;'
			],
			['1.65em']
		),
		innerCss: buildInnerProps(
			['padding: 0.65em 1.2em;', 'border: 1.5px solid;', 'background: transparent;'],
			['1.4em']
		)
	},
	{
		id: 2,
		name: 'Mẫu 2',
		className: 'wrap-box-2',
		outerCss: buildOuterProps(
			[
				'padding: 0.68em 1.2em;',
				'background: transparent;',
				'border: 2px dashed;',
				'border-bottom: 4.5px solid;',
				'overflow-wrap: break-word;',
				'word-wrap: break-word;'
			],
			['1.6em']
		),
		innerCss: PLAIN_INNER_CSS
	},
	{
		id: 3,
		name: 'Mẫu 3',
		className: 'wrap-box-3',
		outerCss: buildOuterProps(
			['padding: 4px;', 'border: 2px solid;', 'background-color: rgba(128, 128, 128, 0.09);'],
			['1.35em']
		),
		innerCss: buildInnerProps(
			['padding: 0.65em 1.2em;', 'border: 1px solid;', 'background: transparent;'],
			['1.05em']
		)
	},
	{
		id: 4,
		name: 'Mẫu 4',
		className: 'wrap-box-4',
		outerCss: buildOuterProps(
			['padding: 3.5px;', 'border: 1.5px solid;', 'background: transparent;'],
			['1.55em', '0.45em', '1.55em', '0.45em']
		),
		innerCss: buildInnerProps(
			[
				'padding: 0.65em 1.2em;',
				'border: 1px solid;',
				'background-color: rgba(128, 128, 128, 0.09);'
			],
			['1.25em', '0.28em', '1.25em', '0.28em']
		)
	},
	{
		id: 5,
		name: 'Mẫu 5',
		className: 'wrap-box-5',
		outerCss: buildOuterProps(
			['padding: 3px;', 'border: 1.5px solid;', 'background: transparent;'],
			['1.55em', '0.45em', '1.55em', '0.45em']
		),
		innerCss: buildInnerProps(
			['padding: 0.65em 1.2em;', 'background-color: #202020;', 'color: #ffffff;'],
			['1.3em', '0.28em', '1.3em', '0.28em']
		)
	},
	{
		id: 6,
		name: 'Mẫu 6',
		className: 'wrap-box-6',
		outerCss: buildOuterProps(
			['padding: 3.5px;', 'border: 1.8px solid;', 'background: transparent;'],
			['1.55em', '0.45em', '1.55em', '0.45em']
		),
		innerCss: buildInnerProps(
			[
				'padding: 0.65em 1.2em;',
				'border: 1.2px solid;',
				'background-color: rgba(128, 128, 128, 0.08);',
				'background-image: linear-gradient(135deg, rgba(128, 128, 128, 0.03) 50%, rgba(128, 128, 128, 0.14) 50%);'
			],
			['1.3em', '0.28em', '1.3em', '0.28em']
		)
	},
	{
		id: 7,
		name: 'Mẫu 7',
		className: 'wrap-box-7',
		outerCss: buildOuterProps(
			[
				'padding: 6px;',
				'border: 3.5px solid #0a2240;',
				'background-color: #c8102e;',
				'background-image: linear-gradient(90deg, #ffffff 50%, #c8102e 50%);'
			],
			['1.55em', '0.45em', '1.55em', '0.45em']
		),
		innerCss: buildInnerProps(
			[
				'padding: 0.65em 1.2em;',
				'border: 2px solid #0a2240;',
				'background-color: #0a2240;',
				'color: #ffffff;'
			],
			['1.15em', '0.25em', '1.15em', '0.25em']
		)
	},
	{
		id: 8,
		name: 'Mẫu 8',
		className: 'wrap-box-8',
		outerCss: buildOuterProps(
			[
				'padding: 0.68em 1.2em;',
				'background-color: rgba(128, 128, 128, 0.09);',
				'border-left: 5px solid;',
				'border-bottom: 5px solid;',
				'border-top: 1.5px solid;',
				'border-right: 1.5px solid;',
				'overflow-wrap: break-word;',
				'word-wrap: break-word;'
			],
			['0.45em', '1.55em', '0.45em', '1.55em']
		),
		innerCss: PLAIN_INNER_CSS
	},
	{
		id: 9,
		name: 'Mẫu 9',
		className: 'wrap-box-9',
		outerCss: buildOuterProps(
			['padding: 4px;', 'border: 2px dashed;', 'background: transparent;'],
			['1.55em', '0.45em', '1.55em', '0.45em']
		),
		innerCss: buildInnerProps(
			['padding: 0.65em 1.2em;', 'background-color: #202020;', 'color: #ffffff;'],
			['1.25em', '0.25em', '1.25em', '0.25em']
		)
	},
	{
		id: 10,
		name: 'Mẫu 10',
		className: 'wrap-box-10',
		outerCss: buildOuterProps(
			['padding: 4px;', 'border: 2px solid;', 'background: transparent;'],
			['50%']
		),
		innerCss: buildInnerProps(
			['padding: 2.4em 2.35em;', 'border: 1.5px solid;', 'background: transparent;'],
			['50%']
		)
	},
	{
		id: 11,
		name: 'Mẫu 11',
		className: 'wrap-box-11',
		outerCss: buildOuterProps(
			['padding: 4px;', 'border: 1.5px solid;', 'background: transparent;'],
			['50%']
		),
		innerCss: buildInnerProps(
			[
				'padding: 2.4em 2.35em;',
				'border: 1.5px dashed;',
				'background-color: rgba(128, 128, 128, 0.08);'
			],
			['50%']
		)
	},
	{
		id: 12,
		name: 'Mẫu 12',
		className: 'wrap-box-12',
		outerCss: buildOuterProps(
			['padding: 4px;', 'border: 2px solid;', 'background: transparent;'],
			['50%', '50%', '1.1em', '1.1em']
		),
		innerCss: buildInnerProps(
			[
				'padding: 2.4em 2.1em;',
				'border: 1.2px solid;',
				'background-color: rgba(128, 128, 128, 0.06);'
			],
			['50%', '50%', '0.85em', '0.85em']
		)
	},
	{
		id: 13,
		name: 'Mẫu 13',
		className: 'wrap-box-13',
		outerCss: buildOuterProps(
			['padding: 6px;', 'border: 1.8px solid;', 'background: transparent;'],
			['50%']
		),
		innerCss: buildInnerProps(
			['padding: 2.4em 2.25em;', 'border: 0;', 'background-color: rgba(128, 128, 128, 0.12);'],
			['50%']
		)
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
 * Selector specificities strictly exceed earlier base/headings/quotes/ornaments/line-breaker layers.
 */
export function getWrapBoxCss(id?: number, lineBreakerIds?: number[]): string {
	const tpl = getWrapBoxTemplate(id);
	const lineBreakerRules = (lineBreakerIds ?? []).flatMap((lbId) => [
		`.wrap-box-outer .wrap-box .wrap-box-inner .line-breaker-${lbId} {`,
		'\twidth: 85%;',
		'\tmargin: 0.55em auto;',
		'}',
		'',
		`.wrap-box-outer .wrap-box .wrap-box-inner .line-breaker-${lbId}:first-child {`,
		'\tmargin-top: 0;',
		'}',
		'',
		`.wrap-box-outer .wrap-box .wrap-box-inner .line-breaker-${lbId}:last-child {`,
		'\tmargin-bottom: 0;',
		'}',
		''
	]);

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
		'.wrap-box-outer .wrap-box .wrap-box-inner {',
		'\tword-break: break-word;',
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
		'.wrap-box-outer .wrap-box .wrap-box-inner .chapter-ornament:last-child,',
		'.wrap-box-outer .wrap-box .wrap-box-inner .subchapter-ornament:last-child {',
		'\tmargin-bottom: 0;',
		'}',
		'',
		...lineBreakerRules,
		'.wrap-box-outer .wrap-box .wrap-box-inner h1.main-chap {',
		'\tmargin: 0.35em 0 0;',
		'\tline-height: 1.3;',
		'\tcolor: inherit;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner h2.side-chap {',
		'\tmargin: 0.35em 0 0;',
		'\tline-height: 1.35;',
		'\tcolor: inherit;',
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
		'\tcolor: inherit;',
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
		'\tcolor: inherit;',
		'}',
		'',
		'.wrap-box-outer .wrap-box .wrap-box-inner blockquote footer {',
		'\tmargin-top: 0.35em;',
		'\tcolor: inherit;',
		'}',
		'',
		...(ROUND_WRAP_BOX_IDS.has(tpl.id)
			? [
					`.wrap-box-outer .${tpl.className} .wrap-box-inner blockquote footer {`,
					'\ttext-align: center;',
					'}',
					''
				]
			: []),
		'.wrap-box-outer .wrap-box .wrap-box-inner a {',
		'\tcolor: inherit;',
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
