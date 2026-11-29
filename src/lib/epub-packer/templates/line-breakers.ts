// src/lib/epub-packer/templates/line-breakers.ts
import type { LineBreakerTemplate } from '$lib/types';

export const DEFAULT_LINE_BREAKER_ID = 1;

export const LINE_BREAKERS: LineBreakerTemplate[] = [
	{
		id: 1,
		name: 'Mẫu 1',
		className: 'line-breaker-1',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><line x1="0" y1="14" x2="112" y2="14"/><path d="M112 14 C126 14, 130 4, 142 4 C152 4, 154 24, 144 24 C136 24, 138 10, 152 10 C160 10, 160 18, 168 18 C182 18, 184 4, 176 4 C166 4, 168 24, 178 24 C190 24, 194 14, 208 14"/><circle cx="160" cy="14" r="2" fill="currentColor"/><line x1="208" y1="14" x2="320" y2="14"/></svg>'
	},
	{
		id: 2,
		name: 'Mẫu 2',
		className: 'line-breaker-2',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 30" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><line x1="0" y1="15" x2="132" y2="15"/><circle cx="132" cy="15" r="1.8" fill="currentColor"/><path d="M160 4 C164 10, 163 16, 160 22 C157 16, 156 10, 160 4 Z" fill="currentColor"/><path d="M160 19 C153 19, 146 14, 148 9 C151 9, 154 14, 158 18 M160 19 C167 19, 174 14, 172 9 C169 9, 166 14, 162 18"/><line x1="151" y1="21" x2="169" y2="21" stroke-width="1.5"/><path d="M160 21 L157 26 L160 24 L163 26 Z" fill="currentColor"/><circle cx="188" cy="15" r="1.8" fill="currentColor"/><line x1="188" y1="15" x2="320" y2="15"/></svg>'
	},
	{
		id: 3,
		name: 'Mẫu 3',
		className: 'line-breaker-3',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 26" fill="none" stroke="currentColor" stroke-width="1.15" aria-hidden="true"><line x1="0" y1="13" x2="106" y2="13"/><path d="M106 13 Q132 13, 154 13 M214 13 Q188 13, 166 13"/><ellipse cx="143" cy="9" rx="5" ry="2.2" transform="rotate(-25 143 9)" fill="currentColor"/><ellipse cx="143" cy="17" rx="5" ry="2.2" transform="rotate(25 143 17)" fill="currentColor"/><ellipse cx="127" cy="9.5" rx="4.5" ry="2" transform="rotate(-20 127 9.5)" fill="currentColor"/><ellipse cx="127" cy="16.5" rx="4.5" ry="2" transform="rotate(20 127 16.5)" fill="currentColor"/><ellipse cx="177" cy="9" rx="5" ry="2.2" transform="rotate(25 177 9)" fill="currentColor"/><ellipse cx="177" cy="17" rx="5" ry="2.2" transform="rotate(-25 177 17)" fill="currentColor"/><ellipse cx="193" cy="9.5" rx="4.5" ry="2" transform="rotate(20 193 9.5)" fill="currentColor"/><ellipse cx="193" cy="16.5" rx="4.5" ry="2" transform="rotate(-20 193 16.5)" fill="currentColor"/><polygon points="160,8 164,13 160,18 156,13" fill="currentColor"/><line x1="214" y1="13" x2="320" y2="13"/></svg>'
	},
	{
		id: 4,
		name: 'Mẫu 4',
		className: 'line-breaker-4',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 26" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><line x1="0" y1="13" x2="128" y2="13"/><polygon points="136,13 141,9 146,13 141,17" fill="currentColor"/><polygon points="160,4 171,13 160,22 149,13"/><polygon points="160,8 166,13 160,18 154,13" fill="currentColor"/><polygon points="174,13 179,9 184,13 179,17" fill="currentColor"/><line x1="192" y1="13" x2="320" y2="13"/></svg>'
	},
	{
		id: 5,
		name: 'Mẫu 5',
		className: 'line-breaker-5',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.15" aria-hidden="true"><line x1="0" y1="14" x2="124" y2="14"/><circle cx="132" cy="14" r="1.5" fill="currentColor"/><circle cx="141" cy="14" r="2.2"/><path d="M160 3 L162 12 L171 14 L162 16 L160 25 L158 16 L149 14 L158 12 Z" fill="currentColor"/><path d="M154 8 L166 20 M166 8 L154 20" stroke-width="1"/><circle cx="179" cy="14" r="2.2"/><circle cx="188" cy="14" r="1.5" fill="currentColor"/><line x1="196" y1="14" x2="320" y2="14"/></svg>'
	},
	{
		id: 6,
		name: 'Mẫu 6',
		className: 'line-breaker-6',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.15" aria-hidden="true"><line x1="0" y1="14" x2="124" y2="14" stroke-opacity="0.65"/><path d="M136 21 C148 16, 166 9, 184 6" stroke-width="1.3"/><path d="M144 18 C148 11, 164 6, 184 6 C179 13, 166 18, 148 18" fill="currentColor" fill-opacity="0.18"/><path d="M156 11 L154 15 M165 9 L163 13 M173 7 L171 11"/><line x1="196" y1="14" x2="320" y2="14" stroke-opacity="0.65"/></svg>'
	},
	{
		id: 7,
		name: 'Mẫu 7',
		className: 'line-breaker-7',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.15" aria-hidden="true"><line x1="0" y1="14" x2="126" y2="14" stroke-opacity="0.6"/><path d="M138 15 C146 9, 154 11, 160 16 C166 10, 175 7, 184 11 C176 11, 167 14, 160 19 C154 15, 145 14, 138 15 Z" fill="currentColor" fill-opacity="0.16"/><line x1="194" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	},
	{
		id: 8,
		name: 'Mẫu 8',
		className: 'line-breaker-8',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><line x1="0" y1="14" x2="114" y2="14" stroke-opacity="0.6"/><circle cx="160" cy="14" r="2" fill="currentColor"/><path d="M156 14 C146 14, 136 11, 124 12"/><ellipse cx="147" cy="10.5" rx="4" ry="1.4" transform="rotate(-25 147 10.5)" fill="currentColor" fill-opacity="0.2"/><ellipse cx="136" cy="9.5" rx="4" ry="1.4" transform="rotate(-20 136 9.5)" fill="currentColor" fill-opacity="0.2"/><ellipse cx="143" cy="16.5" rx="3.8" ry="1.3" transform="rotate(20 143 16.5)" fill="currentColor" fill-opacity="0.2"/><path d="M164 14 C174 14, 184 11, 196 12"/><ellipse cx="173" cy="10.5" rx="4" ry="1.4" transform="rotate(25 173 10.5)" fill="currentColor" fill-opacity="0.2"/><ellipse cx="184" cy="9.5" rx="4" ry="1.4" transform="rotate(20 184 9.5)" fill="currentColor" fill-opacity="0.2"/><ellipse cx="177" cy="16.5" rx="3.8" ry="1.3" transform="rotate(-20 177 16.5)" fill="currentColor" fill-opacity="0.2"/><line x1="206" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	},
	{
		id: 9,
		name: 'Mẫu 9',
		className: 'line-breaker-9',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><line x1="0" y1="14" x2="118" y2="14" stroke-opacity="0.6"/><path d="M160 5 C163 10, 163 16, 160 20 C157 16, 157 10, 160 5 Z" fill="currentColor" fill-opacity="0.2"/><path d="M160 20 C152 19, 148 13, 152 8 C155 11, 157 16, 160 20 Z" fill="currentColor" fill-opacity="0.12"/><path d="M160 20 C168 19, 172 13, 168 8 C165 11, 163 16, 160 20 Z" fill="currentColor" fill-opacity="0.12"/><path d="M150 20 C142 21, 134 17, 128 14 M170 20 C178 21, 186 17, 192 14"/><line x1="202" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	},
	{
		id: 10,
		name: 'Mẫu 10',
		className: 'line-breaker-10',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><line x1="0" y1="14" x2="112" y2="14" stroke-opacity="0.6"/><path d="M160 11 L163 14 L160 17 L157 14 Z" fill="currentColor" fill-opacity="0.25"/><path d="M154 14 C144 6, 132 8, 124 14 C132 18, 142 18, 148 14"/><path d="M166 14 C176 6, 188 8, 196 14 C188 18, 178 18, 172 14"/><circle cx="136" cy="12" r="1" fill="currentColor"/><circle cx="184" cy="12" r="1" fill="currentColor"/><line x1="208" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	},
	{
		id: 11,
		name: 'Mẫu 11',
		className: 'line-breaker-11',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><line x1="0" y1="14" x2="118" y2="14" stroke-opacity="0.6"/><path d="M160 6 L161.8 12.2 L168 14 L161.8 15.8 L160 22 L158.2 15.8 L152 14 L158.2 12.2 Z" fill="currentColor" fill-opacity="0.2"/><path d="M148 8 C142 10, 142 18, 148 20 C144 17, 144 11, 148 8 Z" fill="currentColor" fill-opacity="0.25"/><path d="M172 8 C178 10, 178 18, 172 20 C176 17, 176 11, 172 8 Z" fill="currentColor" fill-opacity="0.25"/><circle cx="136" cy="14" r="1.1" fill="currentColor"/><circle cx="184" cy="14" r="1.1" fill="currentColor"/><line x1="202" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	},
	{
		id: 12,
		name: 'Mẫu 12',
		className: 'line-breaker-12',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.05" aria-hidden="true"><line x1="0" y1="14" x2="122" y2="14" stroke-opacity="0.6"/><line x1="160" y1="9" x2="160" y2="20" stroke-width="1.2"/><path d="M160 9 Q157 6, 155 6 M160 9 Q163 6, 165 6"/><path d="M159 12 C150 6, 140 8, 143 15 C145 18, 154 16, 159 15 Z" fill="currentColor" fill-opacity="0.14"/><path d="M161 12 C170 6, 180 8, 177 15 C175 18, 166 16, 161 15 Z" fill="currentColor" fill-opacity="0.14"/><path d="M159 16 C151 16, 147 21, 152 22 C156 23, 158 19, 159 17 Z" fill="currentColor" fill-opacity="0.1"/><path d="M161 16 C169 16, 173 21, 168 22 C164 23, 162 19, 161 17 Z" fill="currentColor" fill-opacity="0.1"/><line x1="198" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	},
	{
		id: 13,
		name: 'Mẫu 13',
		className: 'line-breaker-13',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><line x1="0" y1="14" x2="118" y2="14" stroke-opacity="0.6"/><circle cx="160" cy="17" r="1.4" fill="currentColor"/><path d="M160 17 L153 13 M160 17 L167 13"/><path d="M153 13 C146 7, 138 10, 140 16 C141 19, 147 19, 153 13 Z" fill="currentColor" fill-opacity="0.16"/><path d="M167 13 C174 7, 182 10, 180 16 C179 19, 173 19, 167 13 Z" fill="currentColor" fill-opacity="0.16"/><line x1="202" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	},
	{
		id: 14,
		name: 'Mẫu 14',
		className: 'line-breaker-14',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><line x1="0" y1="14" x2="116" y2="14" stroke-opacity="0.6"/><circle cx="160" cy="14" r="2" fill="currentColor" fill-opacity="0.3"/><path d="M158 13 C148 7, 140 10, 140 14 C140 18, 148 21, 158 15" fill="currentColor" fill-opacity="0.12"/><path d="M162 13 C172 7, 180 10, 180 14 C180 18, 172 21, 162 15" fill="currentColor" fill-opacity="0.12"/><path d="M158 16 L151 22 M162 16 L169 22"/><circle cx="132" cy="14" r="1.1" fill="currentColor"/><circle cx="188" cy="14" r="1.1" fill="currentColor"/><line x1="204" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	},
	{
		id: 15,
		name: 'Mẫu 15',
		className: 'line-breaker-15',
		svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><line x1="0" y1="14" x2="114" y2="14" stroke-opacity="0.6"/><path d="M160 8 L164 14 L160 20 L156 14 Z" fill="currentColor" fill-opacity="0.2"/><path d="M154 14 C146 14, 144 8, 136 9 C132 10, 132 15, 137 15 C140 15, 140 12, 138 12"/><path d="M166 14 C174 14, 176 8, 184 9 C188 10, 188 15, 183 15 C180 15, 180 12, 182 12"/><path d="M148 16 Q142 20, 136 18 M172 16 Q178 20, 184 18"/><line x1="206" y1="14" x2="320" y2="14" stroke-opacity="0.6"/></svg>'
	}
];

/**
 * Returns the requested line breaker template, falling back to Mẫu 1 if invalid.
 */
export function getLineBreakerTemplate(id?: number): LineBreakerTemplate {
	return LINE_BREAKERS.find((item) => item.id === id) ?? LINE_BREAKERS[0];
}

/**
 * Renders the HTML markup for a line breaker template.
 */
export function renderLineBreakerHtml(id?: number, indent = ''): string {
	const tpl = getLineBreakerTemplate(id);
	return `${indent}<div class="${tpl.className}" aria-hidden="true">\n${indent}  ${tpl.svg}\n${indent}</div>\n`;
}

const LINE_BREAKER_DIV_REGEX =
	/([ \t]*)<div\b[^>]*\bclass=["'][^"']*\bline-breaker-\d+\b[^"']*["'][^>]*>[\s\S]*?<\/div>\s*/gi;

/**
 * Generates CSS rules solely for the selected line breaker class (e.g. `.line-breaker-11`).
 */
export function getLineBreakerCss(id?: number): string {
	const tpl = getLineBreakerTemplate(id);
	return [
		`.${tpl.className} {`,
		'\twidth: 80%;',
		'\tmargin: 1.6em auto;',
		'\ttext-align: center;',
		'\tline-height: 0;',
		'}',
		'',
		`.${tpl.className} svg {`,
		'\twidth: 100%;',
		'\theight: auto;',
		'\tmax-height: 28px;',
		'\tdisplay: block;',
		'\tmargin: 0 auto;',
		'}'
	].join('\n');
}

/**
 * Updates any rendered line breaker blocks in chapter HTML to match the selected template ID.
 */
export function applyLineBreakerSelection(html: string, id?: number): string {
	if (!html || !/\bline-breaker-\d+\b/i.test(html)) return html;
	const tpl = getLineBreakerTemplate(id);
	return html.replace(LINE_BREAKER_DIV_REGEX, (_match, indent: string) => {
		return `${indent}<div class="${tpl.className}" aria-hidden="true">\n${indent}  ${tpl.svg}\n${indent}</div>\n`;
	});
}
