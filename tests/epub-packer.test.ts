import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockZipInstance = {
	file: vi.fn(),
	folder: vi.fn().mockImplementation(() => mockZipInstance),
	generateAsync: vi.fn().mockResolvedValue(new Blob(['mocked-epub'])),
	files: {}
};

vi.mock('jszip', () => {
	class MockJSZip {
		constructor() {
			return mockZipInstance;
		}
	}
	return {
		default: MockJSZip
	};
});

vi.mock('../src/lib/epub-packer/templates/css-template/base.css?raw', () => ({
	default: '/* base.css */'
}));
vi.mock('../src/lib/epub-packer/templates/css-template/center-page.css?raw', () => ({
	default:
		'/* center-page.css */ .center-page { display: table; } .center-page-content { display: table-cell; }'
}));
vi.mock('../src/lib/epub-packer/templates/css-template/headings.css?raw', () => ({
	default: '/* headings.css */ .main-chap { font-size: 1.5em; }'
}));
vi.mock('../src/lib/epub-packer/templates/css-template/quotes.css?raw', () => ({
	default: '/* quotes.css */ .letter { margin: 1em; }'
}));
vi.mock('../src/lib/epub-packer/templates/css-template/breaks.css?raw', () => ({
	default: '/* breaks.css */ .scene-break { text-align: center; }'
}));
vi.mock('../src/lib/epub-packer/templates/css-template/notes.css?raw', () => ({
	default: '/* notes.css */ .noteref { vertical-align: super; }'
}));
vi.mock('../src/lib/epub-packer/templates/css-template/ornaments.css?raw', () => ({
	default:
		'/* ornaments.css */ .chapter-ornament { text-align: center; } .subchapter-ornament { text-align: center; }'
}));
vi.mock('../src/lib/epub-packer/templates/css-template/cover.css?raw', () => ({
	default: '/* cover.css */ .cover-wrapper { margin: 0; }'
}));
vi.mock('../src/lib/epub-packer/templates/css-template/intro-css.css?raw', async () => {
	const fs = await import('node:fs');
	const path = await import('node:path');
	const content = fs.readFileSync(
		path.resolve(__dirname, '../src/lib/epub-packer/templates/css-template/intro-css.css'),
		'utf-8'
	);
	return { default: content };
});

import {
	buildChapterXhtml,
	classifyChapterHeadings,
	buildContainerXml,
	buildTocNcx,
	buildContentOpf,
	buildNavXhtml,
	mergeBrokenParagraphs,
	buildEpubBlob,
	injectHeadingIds,
	getTocEntries,
	getDynamicCss
} from '../src/lib/epub-packer/epub-packer';
import { parseTxtToChapters } from '../src/lib/epub-packer/parser/txt-parser';
import {
	AVAILABLE_FONTS,
	findFont,
	formatFontDisplayName
} from '../src/lib/epub-packer/templates/fonts';
import { assignSequentialChapterIds } from '../src/lib/epub-packer/parser/epub-chapter-utils';

describe('epub-packer tests', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('buildChapterXhtml', () => {
		it('should wrap title and body in standard EPUB XHTML structure', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{ title: 'Chương 1', html: '<p>Nội dung</p>' }
			);
			expect(html).toContain('<title>Chương 1</title>');
			expect(html).toContain('<p>Nội dung</p>');
			expect(html).toContain('http://www.w3.org/1999/xhtml');
		});

		it('should clean up internal marker classes like no-toc from headings in final XHTML', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h2 class="side-chap center no-toc">Mục không TOC</h2>\n<p>Nội dung</p>'
				}
			);
			expect(html).toContain('<h2 class="side-chap center h2-sub">Mục không TOC</h2>');
			expect(html).not.toContain('no-toc');
		});

		it('should bypass paragraph merging if preserveParagraphs is true', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{ title: 'Chương 1', html: '<p>Đây là dòng dở</p>\n<p>tiếp tục dòng này.</p>' },
				true
			);
			expect(html).toContain('<p>Đây là dòng dở</p>\n<p>tiếp tục dòng này.</p>');
		});

		it('should add dropcap to the first paragraph immediately following h1 or h2', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1 class="main-chap center">18 PHÚT</h1>\n<p>Mỗi giây là một năm</p>'
				}
			);
			expect(html).toContain(
				'<h1 class="main-chap center">18 PHÚT</h1>\n<p class="has-dropcap"><span class="dropcap">M</span>ỗi giây là một năm</p>'
			);
		});

		it('should not add dropcap when paragraph has no-dropcap class and strip the class in output', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1 class="main-chap center">Chương 1</h1>\n<p class="no-dropcap">This should remain plain paragraph.</p>'
				}
			);
			expect(html).toContain(
				'<h1 class="main-chap center">Chương 1</h1>\n<p>This should remain plain paragraph.</p>'
			);
			expect(html).not.toContain('class="dropcap"');
			expect(html).not.toContain('has-dropcap');
			expect(html).not.toContain('no-dropcap');
		});

		it('should include starting quotes/entities/inline tags correctly in the dropcap', () => {
			const htmlQuotes = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1 class="main-chap center">18 PHÚT</h1>\n<p>“Mỗi giây là một năm”</p>'
				}
			);
			expect(htmlQuotes).toContain(
				'<h1 class="main-chap center">18 PHÚT</h1>\n<p class="has-dropcap"><span class="dropcap">“M</span>ỗi giây là một năm”</p>'
			);

			const htmlItalic = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1>18 PHÚT</h1>\n<p><i>M</i>ỗi giây là một năm</p>'
				}
			);
			expect(htmlItalic).toContain(
				'<h1>18 PHÚT</h1>\n<p class="has-dropcap"><i><span class="dropcap">M</span></i>ỗi giây là một năm</p>'
			);

			const htmlEntity = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h2>18 PHÚT</h2>\n<p>&ldquo;Mỗi giây là một năm&rdquo;</p>'
				}
			);
			expect(htmlEntity).toContain(
				'<h2 class="h2-sub">18 PHÚT</h2>\n<p class="has-dropcap"><span class="dropcap">&ldquo;M</span>ỗi giây là một năm&rdquo;</p>'
			);
		});

		it('should add has-dropcap class to paragraphs containing a dropcap span', () => {
			const htmlExplicit = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<p><span class="dropcap">N</span>ội dung</p>'
				}
			);
			expect(htmlExplicit).toContain(
				'<p class="has-dropcap"><span class="dropcap">N</span>ội dung</p>'
			);
		});

		it('should not double wrap dropcap when paragraph under heading already has [c] dropcap or has-dropcap class', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1 class="main-chap center">Chương 1</h1>\n<p class="has-dropcap"><span class="dropcap">N</span>gày xửa ngày xưa</p>'
				}
			);
			// Should contain exactly one occurrence of span class="dropcap"
			const matches = html.match(/class=["']dropcap["']/g);
			expect(matches).toHaveLength(1);
			expect(html).not.toContain('<span class="dropcap"><span class="dropcap">');
			expect(html).toContain(
				'<p class="has-dropcap"><span class="dropcap">N</span>gày xửa ngày xưa</p>'
			);
		});

		it('should not automatically add dropcap to center-page chapters (e.g. dedication)', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Giới Thiệu',
					fileName: 'chap_01',
					features: { hasCenterPage: true, preserveParagraphs: true },
					html: '<section class="center-page">\n<div class="center-page-content">\n<h2 class="side-chap center">Kính Tặng</h2>\n<p>Cuốn sách này dành cho gia đình.</p>\n</div>\n</section>'
				}
			);
			expect(html).not.toContain('class="dropcap"');
			expect(html).not.toContain('has-dropcap');
			expect(html).toContain('<p>Cuốn sách này dành cho gia đình.</p>');
		});

		it('should preserve manual dropcap [c] inside center-page chapters while ignoring automatic dropcaps', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Giới Thiệu',
					fileName: 'chap_01',
					features: { hasCenterPage: true, preserveParagraphs: true },
					html: '<section class="center-page">\n<div class="center-page-content">\n<h2 class="side-chap center">Kính Tặng</h2>\n<p class="has-dropcap"><span class="dropcap">K</span>ính tặng cha mẹ.</p>\n<p>Đoạn văn tiếp theo không dropcap.</p>\n</div>\n</section>'
				}
			);
			expect(html).toContain(
				'<p class="has-dropcap"><span class="dropcap">K</span>ính tặng cha mẹ.</p>'
			);
			expect(html).toContain('<p>Đoạn văn tiếp theo không dropcap.</p>');
		});

		it('should not insert <title> tag into <head> for center-page chapters without heading', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: '',
					hasCustomTitle: false,
					fileName: 'chap_01',
					features: { hasCenterPage: true, preserveParagraphs: true },
					html: '<section class="center-page">\n  <div class="center-page-content">\n    <p><b><i>Kính dâng đến Cha, và dành cho người thân đã đồng hành trên chặng đường qua</i></b></p>\n  </div>\n</section>'
				}
			);
			expect(html).not.toContain('<title>');
			expect(html).toContain('<section class="center-page">');
			expect(html).toContain('<head>\n  <meta charset="utf-8"/>\n  <link rel="stylesheet"');
		});

		it('should not insert <title> tag into <head> even if center-page chapter has default "Giới Thiệu" without custom title', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Giới Thiệu',
					hasCustomTitle: false,
					fileName: 'chap_01',
					features: { hasCenterPage: true, preserveParagraphs: true },
					html: '<section class="center-page">\n  <div class="center-page-content">\n    <p>Lời đề tặng</p>\n  </div>\n</section>'
				}
			);
			expect(html).not.toContain('<title>');
			expect(html).not.toContain('Giới Thiệu');
		});

		it('should insert <title> tag into <head> for center-page chapters when custom heading exists', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Lời Đề Tặng',
					hasCustomTitle: true,
					fileName: 'chap_01',
					features: { hasCenterPage: true, preserveParagraphs: true },
					html: '<section class="center-page">\n  <div class="center-page-content">\n    <h2 class="side-chap center">Lời Đề Tặng</h2>\n    <p>Kính tặng</p>\n  </div>\n</section>'
				}
			);
			expect(html).toContain('<title>Lời Đề Tặng</title>');
		});

		it('should not add dropcap to special pages like jacket or cover', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Giới thiệu',
					fileName: 'jacket',
					html: '<h1>18 PHÚT</h1>\n<p>Mỗi giây là một năm</p>'
				}
			);
			expect(html).not.toContain('class="dropcap"');
		});

		it('should disable automatic dropcaps in [letter] and [poem] by default, but allow forced [c] dropcaps', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: [
						'<h1 class="main-chap center">Chương 1</h1>',
						'<p>Đoạn mở đầu có dropcap tự động.</p>',
						'<div class="letter">',
						'  <h1 class="main-chap center no-toc">Tiêu Đề Thư</h1>',
						'  <p>Đoạn văn trong thư không bị tự động dropcap.</p>',
						'  <p class="has-dropcap"><span class="dropcap">K</span>ý tự cưỡng bức dropcap.</p>',
						'</div>',
						'<div class="poem">',
						'  <h2 class="side-chap center no-toc">Tiêu Đề Thơ</h2>',
						'  <p>Đoạn thơ không bị tự động dropcap.</p>',
						'</div>'
					].join('\n')
				}
			);
			expect(html).toContain(
				'<h1 class="main-chap center">Chương 1</h1>\n<p class="has-dropcap"><span class="dropcap">Đ</span>oạn mở đầu có dropcap tự động.</p>'
			);
			expect(html).toContain('<p>Đoạn văn trong thư không bị tự động dropcap.</p>');
			expect(html).toContain(
				'<p class="has-dropcap"><span class="dropcap">K</span>ý tự cưỡng bức dropcap.</p>'
			);
			expect(html).toContain('<p>Đoạn thơ không bị tự động dropcap.</p>');
		});

		it('should safely preserve nested [poem] in [letter] and [letter-box] through mergeBrokenParagraphs and dropcap protection', () => {
			const chapterHtml = [
				'<h1 class="main-chap center">Chương 1</h1>',
				'<div class="letter">',
				'  <p>Dòng mở đầu thư không có dấu chấm</p>',
				'  <p>Dòng tiếp theo viết thường.</p>',
				'  <div class="poem">',
				'    <p>Thơ câu 1</p>',
				'    <p>Thơ câu 2</p>',
				'  </div>',
				'  <p>Dòng cuối thư viết thường.</p>',
				'</div>',
				'<p>Đoạn văn sau thư.</p>'
			].join('\n');

			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: chapterHtml
				},
				false // preserveParagraphs = false -> runs mergeBrokenParagraphs
			);

			expect(html).toContain('<div class="letter">');
			expect(html).toContain('<div class="poem">');
			expect(html).toContain('<p>Thơ câu 1</p>');
			expect(html).toContain('<p>Thơ câu 2</p>');
			expect(html).toContain('</div>');
			expect(html).toContain('<p>Dòng cuối thư viết thường.</p>');
			expect(html).not.toContain('<span class="dropcap">D</span>òng mở đầu');
			expect(html).not.toContain('<span class="dropcap">T</span>hơ');
		});

		it('should inject chapter and subchapter ornaments and ignore break-main-chap and no-toc h1/h2', () => {
			const ornaments = {
				chapterOrnament: { fileName: 'pre-chap.png', mimeType: 'image/png' },
				subchapterOrnament: { fileName: 'pre-small-chap.png', mimeType: 'image/png' }
			};

			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1 class="main-chap center">CUỐN I</h1>\n<h1 class="main-chap center no-toc">H1 KHÔNG TOC</h1>\n<h2 class="side-chap center">1</h2>\n<h2 class="side-chap center no-toc">2</h2>\n<h1 class="break-main-chap">PHẦN I</h1>'
				},
				false,
				'',
				ornaments
			);

			expect(html).toContain(
				'<div class="chapter-ornament center">\n    <img src="../images/pre-chap.png" alt=""/>\n  </div>\n  <h1 class="main-chap center">CUỐN I</h1>'
			);
			expect(html).toContain('<h1 class="main-chap center">H1 KHÔNG TOC</h1>');
			expect(html).not.toContain(
				'<div class="chapter-ornament center">\n    <img src="../images/pre-chap.png" alt=""/>\n  </div>\n  <h1 class="main-chap center">H1 KHÔNG TOC</h1>'
			);
			expect(html).toContain(
				'<div class="subchapter-ornament center">\n    <img src="../images/pre-small-chap.png" alt=""/>\n  </div>\n  <h2 class="side-chap center">1</h2>'
			);
			expect(html).toContain('<h2 class="side-chap center h2-sub">2</h2>');
			expect(html).not.toContain(
				'<div class="subchapter-ornament center">\n    <img src="../images/pre-small-chap.png" alt=""/>\n  </div>\n  <h2 class="side-chap center">2</h2>'
			);
			expect(html).toContain('<h1 class="break-main-chap">PHẦN I</h1>');
			expect(html).not.toContain(
				'<div class="chapter-ornament center">\n    <img src="../images/pre-chap.png" alt=""/>\n  </div>\n  <h1 class="break-main-chap">PHẦN I</h1>'
			);
		});

		it('should apply configured left/right/center alignment classes on chapter and subchapter ornaments', () => {
			const html = buildChapterXhtml(
				{ language: 'vi' },
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1 class="main-chap left">CUỐN I</h1>\n<h2 class="side-chap right">1</h2>'
				},
				false,
				'',
				{
					chapterOrnament: { fileName: 'pre-chap.png', mimeType: 'image/png', align: 'left' },
					subchapterOrnament: {
						fileName: 'pre-small-chap.png',
						mimeType: 'image/png',
						align: 'right'
					}
				}
			);

			expect(html).toContain(
				'<div class="chapter-ornament left">\n    <img src="../images/pre-chap.png" alt=""/>\n  </div>\n  <h1 class="main-chap left">CUỐN I</h1>'
			);
			expect(html).toContain(
				'<div class="subchapter-ornament right">\n    <img src="../images/pre-small-chap.png" alt=""/>\n  </div>\n  <h2 class="side-chap right">1</h2>'
			);
		});
	});

	describe('classifyChapterHeadings', () => {
		it('should keep H2 directly after H1 as main H2 (no h2-sub class)', () => {
			const html =
				'<h1 class="main-chap center">Chương 1</h1>\n<h2 class="side-chap center">Tên chương</h2>';
			const result = classifyChapterHeadings(html);
			expect(result).not.toContain('h2-sub');
			expect(result).toContain('<h2 class="side-chap center">Tên chương</h2>');
		});

		it('should mark second H2 in h2 + h2 as h2-sub and keep first H2 as main H2', () => {
			const html =
				'<h2 class="side-chap center">Mở đầu</h2>\n<h2 class="side-chap center">Tiểu dẫn</h2>';
			const result = classifyChapterHeadings(html);
			expect(result).toContain('<h2 class="side-chap center">Mở đầu</h2>');
			expect(result).toContain('<h2 class="side-chap center h2-sub">Tiểu dẫn</h2>');
		});

		it('should mark standalone H2 (surrounded by p or without h1/h2 neighbors) as h2-sub', () => {
			const html = '<h2 class="side-chap center">Lời nói đầu</h2>\n<p>Đoạn văn</p>';
			const result = classifyChapterHeadings(html);
			expect(result).toContain('<h2 class="side-chap center h2-sub">Lời nói đầu</h2>');
		});

		it('should mark H2 after paragraph as h2-sub even if chapter has H1 earlier', () => {
			const html =
				'<h1 class="main-chap">Chương 1</h1>\n<p>Đoạn văn mở đầu</p>\n<h2 class="side-chap">Phần 1</h2>\n<p>Nội dung</p>';
			const result = classifyChapterHeadings(html);
			expect(result).toContain('<h2 class="side-chap h2-sub">Phần 1</h2>');
		});

		it('should handle H1 then H2 then H2: first H2 is main, second H2 is sub', () => {
			const html =
				'<h1 class="main-chap">Chương 1</h1>\n<h2 class="side-chap">Tên chương</h2>\n<h2 class="side-chap">Phụ đề</h2>';
			const result = classifyChapterHeadings(html);
			expect(result).toContain('<h2 class="side-chap">Tên chương</h2>');
			expect(result).toContain('<h2 class="side-chap h2-sub">Phụ đề</h2>');
		});

		it('should keep H2 as main H2 when preceded by H1 with chapter and subchapter ornaments (<ornamenth1> h1 <ornamenth2> h2)', () => {
			const html = [
				'<div class="chapter-ornament">',
				'    <img src="../images/pre-chap.png" alt=""/>',
				'</div>',
				'<h1 class="main-chap center">Chương 1: Khởi Đầu</h1>',
				'<div class="subchapter-ornament">',
				'    <img src="../images/pre-small-chap.png" alt=""/>',
				'</div>',
				'<h2 class="side-chap center">Phần Thứ Nhất</h2>',
				'<p>Đoạn văn mở đầu</p>'
			].join('\n');

			const result = classifyChapterHeadings(html);
			expect(result).not.toContain('h2-sub');
			expect(result).toContain('<h2 class="side-chap center">Phần Thứ Nhất</h2>');
		});

		it('should handle <ornamenth1> h1 <ornamenth2> h2 <ornamenth2> h2: first H2 is main, second H2 is sub', () => {
			const html = [
				'<div class="chapter-ornament">',
				'    <img src="../images/pre-chap.png" alt=""/>',
				'</div>',
				'<h1 class="main-chap center">Chương 1</h1>',
				'<div class="subchapter-ornament">',
				'    <img src="../images/pre-small-chap.png" alt=""/>',
				'</div>',
				'<h2 class="side-chap center">Tiêu đề chính</h2>',
				'<div class="subchapter-ornament">',
				'    <img src="../images/pre-small-chap.png" alt=""/>',
				'</div>',
				'<h2 class="side-chap center">Tiêu đề phụ nối tiếp</h2>'
			].join('\n');

			const result = classifyChapterHeadings(html);
			expect(result).toContain('<h2 class="side-chap center">Tiêu đề chính</h2>');
			expect(result).toContain('<h2 class="side-chap center h2-sub">Tiêu đề phụ nối tiếp</h2>');
		});
	});

	describe('buildContainerXml', () => {
		it('should generate standard container.xml file', () => {
			const xml = buildContainerXml();
			expect(xml).toContain('OEBPS/content.opf');
			expect(xml).toContain('urn:oasis:names:tc:opendocument:xmlns:container');
		});
	});

	describe('buildTocNcx', () => {
		it('should generate valid NCX Table of Contents', () => {
			const chapters = [{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01' }];
			const xml = buildTocNcx({ identifier: 'uuid-1234', title: 'My Book' }, chapters);
			expect(xml).toContain('<docTitle><text>My Book</text></docTitle>');
			expect(xml).toContain('<navLabel><text>Chương 1</text></navLabel>');
			expect(xml).toContain('<content src="text/chap_01.xhtml"/>');
		});
	});

	describe('buildContentOpf', () => {
		it('should generate valid OPF Package Document metadata', () => {
			const chapters = [{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01' }];
			const xml = buildContentOpf(
				{
					title: 'My Book',
					author: 'My Author',
					identifier: 'uuid-1234',
					language: 'vi',
					publisher: 'My Publisher'
				},
				chapters
			);
			expect(xml).toContain('<dc:title>My Book</dc:title>');
			expect(xml).toContain('<dc:creator id="creator">My Author</dc:creator>');
			expect(xml).toContain('<dc:publisher>My Publisher</dc:publisher>');
			expect(xml).toContain('<dc:contributor id="packer">akhademik &amp; vc</dc:contributor>');
			expect(xml).toContain(
				'<meta refines="#packer" property="role" scheme="marc:relators">mrk</meta>'
			);
			expect(xml).toContain('<meta refines="#packer" property="file-as">akhademik &amp; vc</meta>');
			expect(xml).toContain('<meta name="generator" content="akhademik &amp; vc"/>');
			expect(xml).toContain('<item id="chap1" href="text/chap_01.xhtml"');
			expect(xml).toContain('<itemref idref="chap1"');
		});

		it('should allow custom contributor in OPF metadata', () => {
			const chapters = [{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01' }];
			const xml = buildContentOpf(
				{
					title: 'My Book',
					author: 'My Author',
					identifier: 'uuid-1234',
					language: 'vi',
					contributor: 'Custom Packer'
				},
				chapters
			);
			expect(xml).toContain('<dc:contributor id="packer">Custom Packer</dc:contributor>');
			expect(xml).toContain('<meta name="generator" content="Custom Packer"/>');
		});

		it('should include styles/jacket.css in manifest when jacket is present', () => {
			const chapters = [{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01' }];
			const xmlWithoutJacket = buildContentOpf(
				{ title: 'Book', author: 'Author' },
				chapters,
				false,
				[],
				null,
				[],
				false
			);
			expect(xmlWithoutJacket).not.toContain('styles/jacket.css');

			const xmlWithJacket = buildContentOpf(
				{ title: 'Book', author: 'Author' },
				chapters,
				false,
				[],
				null,
				[],
				true
			);
			expect(xmlWithJacket).toContain(
				'<item id="css-jacket" href="styles/jacket.css" media-type="text/css"/>'
			);

			const chaptersWithJacket = [
				{ xmlId: 'jacket', title: 'Giới thiệu', fileName: 'jacket' },
				...chapters
			];
			const xmlAutoJacket = buildContentOpf(
				{ title: 'Book', author: 'Author' },
				chaptersWithJacket
			);
			expect(xmlAutoJacket).toContain(
				'<item id="css-jacket" href="styles/jacket.css" media-type="text/css"/>'
			);
		});

		it('should include fonts in manifest if activeFonts is specified', () => {
			const chapters = [{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01' }];
			const xml = buildContentOpf(
				{ title: 'My Book', author: 'My Author', identifier: 'uuid-1234', language: 'vi' },
				chapters,
				false,
				['Akashi', 'Polliwog']
			);
			expect(xml).toContain(
				'<item id="font-akashi-regular" href="fonts/akashi-regular.ttf" media-type="application/vnd.ms-opentype"/>'
			);
			expect(xml).toContain(
				'<item id="font-polliwog-regular" href="fonts/polliwog-regular.otf" media-type="application/vnd.ms-opentype"/>'
			);
		});

		it('should escape XML attributes properly in manifest items and hardcode language to vi', () => {
			const chapters = [{ xmlId: 'chap&"1"', title: 'Chương 1', fileName: 'chap_&_01' }];
			const images = [{ fileName: 'cover & art "1".jpg', mimeType: 'image/jpeg' }];
			const xml = buildContentOpf(
				{ title: 'Test Book', author: 'Author', identifier: '123', language: 'vi"&' },
				chapters,
				false,
				[],
				null,
				images
			);
			expect(xml).toContain('xml:lang="vi"');
			expect(xml).toContain('<dc:language>vi</dc:language>');
			expect(xml).toContain('<item id="chap&amp;&quot;1&quot;" href="text/chap_&amp;_01.xhtml"');
			expect(xml).toContain('<itemref idref="chap&amp;&quot;1&quot;"/>');
			expect(xml).toContain('href="images/cover &amp; art &quot;1&quot;.jpg"');
		});
	});

	describe('buildNavXhtml', () => {
		it('should generate valid EPUB 3 Navigation document with hardcoded lang="vi"', () => {
			const chapters = [{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01' }];
			const html = buildNavXhtml({ language: 'en' }, chapters);
			expect(html).toContain('lang="vi"');
			expect(html).toContain('<h1>Mục lục</h1>');
			expect(html).toContain('<a href="text/chap_01.xhtml">Chương 1</a>');
		});
	});

	describe('mergeBrokenParagraphs', () => {
		it('should merge broken paragraphs ending with hyphens or trailing lowercases', () => {
			let merged = mergeBrokenParagraphs('<p>Đây là một từ-</p>\n<p>sau đó là phần tiếp theo.</p>');
			expect(merged).toContain('<p>Đây là một từ- sau đó là phần tiếp theo.</p>');

			merged = mergeBrokenParagraphs('<p>Đây là câu đang viết dở</p>\n<p>tiếp tục câu này.</p>');
			expect(merged).toContain('<p>Đây là câu đang viết dở tiếp tục câu này.</p>');
		});

		it('should not merge paragraphs ending with sentence punctuation or starting with uppercase', () => {
			// Ends with sentence punctuation
			let merged = mergeBrokenParagraphs(
				'<p>Đây là câu hoàn chỉnh.</p>\n<p>sau đó là phần tiếp theo.</p>'
			);
			expect(merged).toBe('<p>Đây là câu hoàn chỉnh.</p>\n<p>sau đó là phần tiếp theo.</p>');

			// Starts with uppercase
			merged = mergeBrokenParagraphs('<p>Đây là câu chưa dở</p>\n<p>Sau đó viết tiếp.</p>');
			expect(merged).toBe('<p>Đây là câu chưa dở</p>\n<p>Sau đó viết tiếp.</p>');

			// Empty paragraphs
			merged = mergeBrokenParagraphs('<p></p>\n<p>nội dung</p>');
			expect(merged).toBe('<p></p>\n<p>nội dung</p>');
		});

		it('should safely merge paragraphs split across merged pages without trailing punctuation', () => {
			const input = `<p>Ông nhìn quanh bãi biển và bắt gặp Lesley đang đứng cạnh một người phụ nữ Mã Lai ở đường mép thủy triều. Người phụ nữ Mã Lai</p>\n\n<p>đang đào cát bằng một cây que, cạnh bà là một chiếc xô.</p>`;
			const merged = mergeBrokenParagraphs(input);
			expect(merged).toBe(
				'<p>Ông nhìn quanh bãi biển và bắt gặp Lesley đang đứng cạnh một người phụ nữ Mã Lai ở đường mép thủy triều. Người phụ nữ Mã Lai đang đào cát bằng một cây que, cạnh bà là một chiếc xô.</p>'
			);

			const userExcerpt = `<p>“Một nhà cách mạng”, Robert nói. “Hy vọng ông ta không gây rắc rối nào nơi đây.” Ông gõ ống tẩu vào thành đê rồi bỏ vào túi. “Tốt hơn cả là chúng ta nên vào lại, em yêu ạ”, ông nói. “Charles chắc chắn sẽ có bài diễn văn lê thê, anh cần một ly rượu lớn để chịu đựng được</p>\n\n  <p>nó.” Ông lắc đầu. “Ba mươi năm hôn nhân. Em nghĩ người nào trong số họ xứng đáng nhận huy chương hơn?”</p>`;
			const userMerged = mergeBrokenParagraphs(userExcerpt);
			expect(userMerged).toBe(
				'<p>“Một nhà cách mạng”, Robert nói. “Hy vọng ông ta không gây rắc rối nào nơi đây.” Ông gõ ống tẩu vào thành đê rồi bỏ vào túi. “Tốt hơn cả là chúng ta nên vào lại, em yêu ạ”, ông nói. “Charles chắc chắn sẽ có bài diễn văn lê thê, anh cần một ly rượu lớn để chịu đựng được nó.” Ông lắc đầu. “Ba mươi năm hôn nhân. Em nghĩ người nào trong số họ xứng đáng nhận huy chương hơn?”</p>'
			);
		});

		it('should not merge paragraphs if paragraph 1 ends with quotes or closing brackets', () => {
			expect(mergeBrokenParagraphs('<p>Ông nói: "Tôi đi đây."</p>\n<p>và ông bước đi.</p>')).toBe(
				'<p>Ông nói: "Tôi đi đây."</p>\n<p>và ông bước đi.</p>'
			);
			expect(
				mergeBrokenParagraphs(
					'<p>Một ngày đẹp trời (như mọi ngày)</p>\n<p>chúng tôi cùng nhau đi dạo.</p>'
				)
			).toBe('<p>Một ngày đẹp trời (như mọi ngày)</p>\n<p>chúng tôi cùng nhau đi dạo.</p>');
			expect(mergeBrokenParagraphs('<p>Kết quả như sau:</p>\n<p>chúng tôi thắng cuộc.</p>')).toBe(
				'<p>Kết quả như sau:</p>\n<p>chúng tôi thắng cuộc.</p>'
			);
		});

		it('should not merge paragraphs inside special block tags like poem, letter, center-page, blockquote', () => {
			// Poem
			const poemHtml = `<div class="poem">\n<p>Đây là câu thơ thứ nhất</p>\n<p>câu thơ thứ hai viết thường</p>\n</div>`;
			expect(mergeBrokenParagraphs(poemHtml)).toBe(poemHtml);

			// Letter
			const letterHtml = `<div class="letter">\n<p>Hà Nội ngày tháng năm</p>\n<p>gửi người phương xa</p>\n</div>`;
			expect(mergeBrokenParagraphs(letterHtml)).toBe(letterHtml);

			// Center page
			const centerPageHtml = `<section class="center-page">\n<div class="center-page-content">\n<p>Lời nói đầu</p>\n<p>dành tặng bạn</p>\n</div>\n</section>`;
			expect(mergeBrokenParagraphs(centerPageHtml)).toBe(centerPageHtml);

			// Letter-box
			const letterBoxHtml = `<div class="letter-box">\n<p>Dòng trong hộp 1</p>\n<p>dòng trong hộp 2 viết thường</p>\n</div>`;
			expect(mergeBrokenParagraphs(letterBoxHtml)).toBe(letterBoxHtml);

			// Mixed prose and poem
			const mixedHtml = `<p>Đoạn văn xuôi trước</p>\n<div class="poem">\n<p>Dòng thơ 1</p>\n<p>dòng thơ 2</p>\n</div>\n<p>Đoạn văn dở</p>\n<p>tiếp tục đoạn văn dở.</p>`;
			const expectedMixed = `<p>Đoạn văn xuôi trước</p>\n<div class="poem">\n<p>Dòng thơ 1</p>\n<p>dòng thơ 2</p>\n</div>\n<p>Đoạn văn dở tiếp tục đoạn văn dở.</p>`;
			expect(mergeBrokenParagraphs(mixedHtml)).toBe(expectedMixed);
		});
	});

	describe('buildEpubBlob', () => {
		it('should throw an error if no chapters are provided', async () => {
			const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

			await expect(buildEpubBlob({}, [], '')).rejects.toThrow('Không có chương nào để đóng gói.');

			expect(consoleErrorSpy).toHaveBeenCalled();

			consoleErrorSpy.mockRestore();
			consoleLogSpy.mockRestore();
		});

		it('should build EPUB blob successfully with metadata defaults and zip generation', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];

			const blob = await buildEpubBlob({}, chapters, 'body { color: black; }');

			expect(blob).toBeDefined();
			expect(mockZipInstance.file).toHaveBeenCalledWith('mimetype', 'application/epub+zip', {
				compression: 'STORE'
			});
			expect(mockZipInstance.folder).toHaveBeenCalledWith('META-INF');
			expect(mockZipInstance.folder).toHaveBeenCalledWith('OEBPS');

			consoleLogSpy.mockRestore();
		});

		it('should handle custom metadata and custom crypto randomUUID if available', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];

			const originalCrypto = globalThis.crypto;
			Object.defineProperty(globalThis, 'crypto', {
				value: {
					randomUUID: () => 'custom-uuid-1234'
				},
				configurable: true,
				writable: true
			});

			const metadata = {
				title: 'My Custom Book',
				author: 'My Custom Author',
				language: 'en',
				publisher: 'My Custom Publisher'
			};

			const blob = await buildEpubBlob(metadata, chapters, 'body {}', true);
			expect(blob).toBeDefined();

			// Restore crypto
			Object.defineProperty(globalThis, 'crypto', {
				value: originalCrypto,
				configurable: true,
				writable: true
			});

			consoleLogSpy.mockRestore();
		});

		it('should fallback to Date/Math identifier if crypto or randomUUID is missing', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];

			const originalCrypto = globalThis.crypto;
			Object.defineProperty(globalThis, 'crypto', {
				value: undefined,
				configurable: true,
				writable: true
			});

			const blob = await buildEpubBlob({}, chapters, 'body {}');
			expect(blob).toBeDefined();

			// Restore crypto
			Object.defineProperty(globalThis, 'crypto', {
				value: originalCrypto,
				configurable: true,
				writable: true
			});

			consoleLogSpy.mockRestore();
		});

		it('should prepend jacket page and append stylesheet when jacket is enabled', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];
			const jacket = {
				enabled: true,
				templateId: 1,
				title: 'Tác phẩm mẫu',
				author: 'Tác giả mẫu',
				originalTitle: 'Original Title',
				publisher: 'Phát hành',
				distributor: 'NXB Ebook'
			};

			const blob = await buildEpubBlob(
				{ title: 'Book Title', author: 'Author Name' },
				chapters,
				'body {}',
				false,
				jacket
			);
			expect(blob).toBeDefined();

			// Verify JSZip calls
			expect(mockZipInstance.folder).toHaveBeenCalledWith('OEBPS');
			// Since we mocked folder/file, check that they were called
			expect(mockZipInstance.file).toHaveBeenCalledWith('jacket.css', expect.any(String));
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'mimetype',
				'application/epub+zip',
				expect.any(Object)
			);
			consoleLogSpy.mockRestore();
		});

		it('should verify JACKET_SAMPLE_PLACEHOLDERS and preview rendering logic with placeholders and user inputs', async () => {
			const { JACKET_TEMPLATES, JACKET_SAMPLE_PLACEHOLDERS } =
				await import('../src/lib/epub-packer/templates/jacket-templates');

			// 1. Verify placeholder values match book metadata inputs
			expect(JACKET_SAMPLE_PLACEHOLDERS.title).toBe('Mật Mã Da Vinci');
			expect(JACKET_SAMPLE_PLACEHOLDERS.author).toBe('Dan Brown');
			expect(JACKET_SAMPLE_PLACEHOLDERS.originalTitle).toBe('The Da Vinci Code');
			expect(JACKET_SAMPLE_PLACEHOLDERS.translator).toBe('Đỗ Thu Hà');
			expect(JACKET_SAMPLE_PLACEHOLDERS.publisher).toBe('1980 Books');
			expect(JACKET_SAMPLE_PLACEHOLDERS.distributor).toBe('NXB Văn hóa Thông tin');

			// 2. Verify all jacket templates render placeholder values in initial preview state
			expect(JACKET_TEMPLATES.length).toBe(14);
			expect(JACKET_TEMPLATES.map((t) => t.id)).toEqual([
				1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16
			]);
			for (const template of JACKET_TEMPLATES) {
				const html = template.render(
					JACKET_SAMPLE_PLACEHOLDERS.title,
					JACKET_SAMPLE_PLACEHOLDERS.originalTitle,
					JACKET_SAMPLE_PLACEHOLDERS.author,
					JACKET_SAMPLE_PLACEHOLDERS.translator,
					JACKET_SAMPLE_PLACEHOLDERS.publisher,
					JACKET_SAMPLE_PLACEHOLDERS.distributor
				);
				expect(html).toContain('Mật Mã Da Vinci');
				expect(html).toContain('Dan Brown');
				expect(template.css).toContain(`.jacket-${template.id}`);
				expect(template.css).toContain('margin: auto');
			}

			const byId = (id: number) => {
				const tpl = JACKET_TEMPLATES.find((t) => t.id === id);
				if (!tpl) throw new Error(`Missing jacket template ${id}`);
				return tpl;
			};

			// Verify Mẫu 6-14, 16 custom structural layouts
			const template6Html = byId(6).render('Mật Mã Da Vinci', '', 'Dan Brown', '', '', '');
			expect(template6Html).toContain('<div class="jacket-6">');
			expect(template6Html).toContain('<div class="inner-box">');
			expect(template6Html).toContain('<div class="ornament">');

			const template7Html = byId(7).render(
				'Mật Mã Da Vinci',
				'The Da Vinci Code',
				'Dan Brown',
				'Đỗ Thu Hà',
				'1980 Books',
				''
			);
			expect(template7Html).toContain('<div class="dark-band">');
			expect(template7Html).toContain('<div class="light-band">');
			expect(template7Html).toContain('<div class="meta-bar">');

			const template8Html = byId(8).render('Mật Mã Da Vinci', '', 'Dan Brown', '', '', '');
			expect(template8Html).toContain('<p class="kicker">Dan Brown</p>');

			const template9Html = byId(9).render(
				'Mật Mã Da Vinci',
				'The Da Vinci Code',
				'Dan Brown',
				'',
				'',
				''
			);
			expect(template9Html).toContain('<div class="tilted-box">');

			const template10Html = byId(10).render(
				'Mật Mã Da Vinci',
				'The Da Vinci Code',
				'Dan Brown',
				'Đỗ Thu Hà',
				'1980 Books',
				''
			);
			expect(template10Html).toContain('<div class="stamp-row">');
			expect(template10Html).toContain('<span class="stamp">Dan Brown</span>');
			expect(template10Html).toContain('<p class="original">[ The Da Vinci Code ]</p>');
			expect(template10Html).toContain('<div class="dossier-grid">');

			const template11Html = byId(11).render(
				'Mật Mã Da Vinci',
				'The Da Vinci Code',
				'Dan Brown',
				'Đỗ Thu Hà',
				'1980 Books',
				''
			);
			expect(template11Html).toContain('<div class="director-tag">');
			expect(template11Html).toContain('<span class="author">Dan Brown</span>');
			expect(template11Html).toContain('<div class="credit-block">');

			const template12 = byId(12);
			const template12Html = template12.render(
				'Mật Mã Da Vinci',
				'The Da Vinci Code',
				'Dan Brown',
				'Đỗ Thu Hà',
				'1980 Books',
				'NXB Văn hóa Thông tin'
			);
			expect(template12Html).toContain('<div class="jacket-12">');
			expect(template12Html).toContain('<div class="top-bar"></div>');
			expect(template12Html).toContain('<div class="bot-bar"></div>');
			expect(template12Html).toContain('<div class="svg-corner c-tl"><svg');
			expect(template12Html).toContain('<div class="svg-corner c-br"><svg');
			expect(template12Html).toContain('<g transform="translate(80, 0) scale(-1, 1)">');
			expect(template12Html).toContain('<g transform="translate(0, 80) scale(1, -1)">');
			expect(template12Html).toContain('<g transform="translate(80, 80) scale(-1, -1)">');
			expect(template12.css).not.toMatch(/(?:^|[;\s{])transform\s*:/m);

			const template13 = byId(13);
			const template13Html = template13.render(
				'Mật Mã Da Vinci',
				'The Da Vinci Code',
				'Dan Brown',
				'Đỗ Thu Hà',
				'1980 Books',
				''
			);
			expect(template13Html).toContain('<div class="jacket-13">');
			expect(template13Html).toContain('<div class="vine-tl"><svg');
			expect(template13Html).toContain('<div class="vine-br"><svg');
			expect(template13Html).toContain('<g transform="rotate(180 60 60)">');
			expect(template13Html).toContain('<div class="line-tr"></div>');
			expect(template13Html).toContain('<div class="line-bl"></div>');
			expect(template13.css).not.toMatch(/(?:^|[;\s{])transform\s*:/m);

			const template14 = byId(14);
			const template14Html = template14.render(
				'Mật Mã Da Vinci',
				'The Da Vinci Code',
				'Dan Brown',
				'Đỗ Thu Hà',
				'1980 Books',
				''
			);
			expect(template14Html).toContain('<div class="jacket-14">');
			expect(template14Html).toContain('<div class="leaf-tl"><svg');
			expect(template14Html).toContain('<div class="leaf-br"><svg');
			expect(template14Html).toContain('<g transform="rotate(180 50 40)">');
			expect(template14Html).toContain('<div class="parallel-tr"></div>');
			expect(template14Html).toContain('<div class="parallel-bl"></div>');
			expect(template14.css).not.toMatch(/(?:^|[;\s{])transform\s*:/m);

			const template16 = byId(16);
			const template16Html = template16.render(
				'Mật Mã Da Vinci',
				'The Da Vinci Code',
				'Dan Brown',
				'Đỗ Thu Hà',
				'1980 Books',
				''
			);
			expect(template16Html).toContain('<div class="jacket-16">');
			expect(template16Html).toContain('<div class="c-orn c-tl"><svg');
			expect(template16Html).toContain('<div class="c-orn c-br"><svg');
			expect(template16Html).toContain('<g transform="translate(64, 64) scale(-1, -1)">');
			expect(template16.css).not.toMatch(/(?:^|[;\s{])transform\s*:/m);

			// 3. Verify that when user enters custom inputs, template renders user inputs and omits empty fields
			const customHtml = JACKET_TEMPLATES[0].render(
				'Mắt Biếc',
				'',
				'Nguyễn Nhật Ánh',
				'',
				'NXB Trẻ',
				''
			);
			expect(customHtml).toContain('Mắt Biếc');
			expect(customHtml).toContain('Nguyễn Nhật Ánh');
			expect(customHtml).toContain('NXB Trẻ');
			expect(customHtml).not.toContain('Dan Brown');
			expect(customHtml).not.toContain('The Da Vinci Code');
			expect(customHtml).not.toContain('Đỗ Thu Hà');
		});

		it('should package cover image and generate SVG cover XHTML when coverBlob is provided', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];
			const coverBlob = new Blob(['mock-cover-binary']);
			coverBlob.width = 1000;
			coverBlob.height = 1400;

			const blob = await buildEpubBlob(
				{ title: 'Book Title', author: 'Author Name' },
				chapters,
				'body {}',
				false,
				null,
				coverBlob
			);
			expect(blob).toBeDefined();

			// Check that cover is added to manifest in content.opf
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'content.opf',
				expect.stringContaining('id="cover-image"')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'content.opf',
				expect.stringContaining('properties="cover-image"')
			);

			// Check that cover image itself is written to zip with STORE compression
			expect(mockZipInstance.file).toHaveBeenCalledWith('cover.jpg', expect.anything(), {
				compression: 'STORE'
			});

			// Check that cover.xhtml contains the SVG wrapper and dimensions
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'cover.xhtml',
				expect.stringContaining('<svg')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'cover.xhtml',
				expect.stringContaining('viewBox="0 0 1000 1400"')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'cover.xhtml',
				expect.stringContaining('xlink:href="../images/cover.jpg"')
			);

			consoleLogSpy.mockRestore();
		});

		it('should package fonts inside ZIP and declare them in content.opf and styles', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];
			const fonts = {
				jacketFont: 'Akashi',
				h1Font: 'Polliwog',
				h2Font: 'Charlotte',
				blobs: {
					Akashi: new Blob(['akashi-binary']),
					Polliwog: new Blob(['polliwog-binary'])
				}
			};

			const blob = await buildEpubBlob(
				{ title: 'Book Title' },
				chapters,
				'body {}',
				false,
				null,
				null,
				fonts
			);
			expect(blob).toBeDefined();

			// Verify fonts folder calls
			expect(mockZipInstance.folder).toHaveBeenCalledWith('fonts');
			consoleLogSpy.mockRestore();
		});

		it('should embed Bookerly font in the EPUB when available in fonts configuration', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];

			const blob = await buildEpubBlob(
				{ title: 'Book Title' },
				chapters,
				'body {}',
				false,
				null,
				null,
				{ blobs: { Bookerly: new Blob(['bookerly-data']) } }
			);
			expect(blob).toBeDefined();

			// Verify Bookerly is declared in the content.opf manifest and compressed with DEFLATE
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'content.opf',
				expect.stringContaining('href="fonts/bookerly-regular.ttf"')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith('bookerly-regular.ttf', expect.anything(), {
				compression: 'DEFLATE'
			});
			consoleLogSpy.mockRestore();
		});

		it('should deduplicate Bookerly in manifest and ZIP when selected explicitly by id alongside Bookerly key', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];

			await buildEpubBlob({ title: 'Dedup Bookerly' }, chapters, 'body {}', false, null, null, {
				h1Font: 'bookerly-regular',
				dropcapFont: 'bookerly-regular',
				blobs: {
					'bookerly-regular': new Blob(['bookerly-id']),
					Bookerly: new Blob(['bookerly-alias'])
				}
			});

			const opfCall = mockZipInstance.file.mock.calls.find((c) => c[0] === 'content.opf');
			expect(opfCall).toBeDefined();
			const opfXml = String(opfCall?.[1] ?? '');
			const matches = opfXml.match(/href="fonts\/bookerly-regular\.ttf"/g) ?? [];
			expect(matches).toHaveLength(1);

			const fontWriteCalls = mockZipInstance.file.mock.calls.filter(
				(c) => c[0] === 'bookerly-regular.ttf'
			);
			expect(fontWriteCalls).toHaveLength(1);
			consoleLogSpy.mockRestore();
		});

		it('should inject separate font rules for h2 (main after h1) and h2SubFont (standalone or h2 + h2)', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];
			const fonts = {
				h2Font: 'akashi-regular',
				h2SubFont: 'bookerly-regular',
				blobs: {
					'akashi-regular': new Blob(['akashi-binary']),
					'bookerly-regular': new Blob(['bookerly-binary'])
				}
			};

			const blob = await buildEpubBlob(
				{ title: 'Book Title' },
				chapters,
				'body {}',
				false,
				null,
				null,
				fonts
			);
			expect(blob).toBeDefined();

			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'style.css',
				expect.stringContaining('h2, .side-chap { font-family: "UTM Akashi", serif !important; }')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'style.css',
				expect.stringContaining('h2 + h2 { font-family: "Bookerly", serif !important; }')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'style.css',
				expect.stringContaining(
					'.side-chap.h2-sub, .side-chap + .side-chap { font-family: "Bookerly", serif !important; }'
				)
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'style.css',
				expect.stringContaining('h1 + h2 { font-family: "UTM Akashi", serif !important; }')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'style.css',
				expect.stringContaining(
					'h1.main-chap + h2.side-chap, h1.main-chap + .subchapter-ornament + h2.side-chap { font-family: "UTM Akashi", serif !important; }'
				)
			);
			consoleLogSpy.mockRestore();
		});

		it('should conditionally include CSS snippets based on chapter features and content', async () => {
			const chapters = [
				{
					xmlId: 'chap1',
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1 class="main-chap">Tiêu đề</h1>\n<blockquote class="letter"><p>Thư</p></blockquote>\n<p class="scene-break">*</p>',
					features: { hasHeadings: true, hasQuotes: true, hasBreaks: true, hasNotes: false }
				}
			];

			const dynamicCss = getDynamicCss(chapters);
			expect(dynamicCss).toContain('.main-chap');
			expect(dynamicCss).toContain('.letter');
			expect(dynamicCss).toContain('.scene-break');
			expect(dynamicCss).not.toContain('aside[epub\\:type="footnote"]');

			const blob = await buildEpubBlob({ title: 'Book Title' }, chapters);
			expect(blob).toBeDefined();
			expect(mockZipInstance.file).toHaveBeenCalledWith('style.css', expect.any(String));
		});
	});

	describe('injectHeadingIds and getTocEntries', () => {
		it('should inject unique IDs for h1 and h2 elements without existing IDs', () => {
			const chapters = [
				{
					fileName: 'chap_01',
					html: '<h1>Tiêu đề 1</h1>\n<h2 class="sub">Tiêu đề 2</h2>\n<h1 id="existing">Existing 1</h1>'
				}
			];
			const processed = injectHeadingIds(chapters);
			expect(processed[0].html).toContain('id="heading-1-1"');
			expect(processed[0].html).toContain('id="heading-2-2"');
			expect(processed[0].html).toContain('id="existing"');
			expect(processed[0].html).not.toContain('id="heading-1-3"');
		});

		it('should return a flat list of TOC entries for all h1 and h2 headings', () => {
			const chapters = [
				{
					fileName: 'chap_01',
					title: 'Chương 1',
					html: '<h1 id="h1-1">Tiêu đề H1</h1>\n<p>Nội dung</p>\n<h2 id="h2-1">Mục H2.1</h2>\n<h2 id="h2-2">Mục H2.2</h2>'
				},
				{
					fileName: 'chap_02',
					title: 'Chương 2',
					html: '<h2 id="h2-3">Mục H2.3</h2>'
				}
			];
			const entries = getTocEntries(chapters);
			expect(entries).toEqual([
				{ title: 'Tiêu đề H1', url: 'text/chap_01.xhtml' },
				{ title: 'Mục H2.1', url: 'text/chap_01.xhtml#h2-1' },
				{ title: 'Mục H2.2', url: 'text/chap_01.xhtml#h2-2' },
				{ title: 'Chương 2', url: 'text/chap_02.xhtml' },
				{ title: 'Mục H2.3', url: 'text/chap_02.xhtml#h2-3' }
			]);
		});

		it('should flatly display h1 and h2 headings in buildNavXhtml and buildTocNcx', () => {
			const chapters = [
				{
					fileName: 'chap_01',
					title: 'Chương 1',
					html: '<h1>Tiêu đề H1</h1>\n<h2>Mục H2.1</h2>'
				}
			];
			const nav = buildNavXhtml({ language: 'vi' }, chapters);
			expect(nav).toContain('<a href="text/chap_01.xhtml">Tiêu đề H1</a>');
			expect(nav).toContain('<a href="text/chap_01.xhtml#heading-2-2">Mục H2.1</a>');

			const ncx = buildTocNcx({ identifier: 'uuid-1234', title: 'My Book' }, chapters);
			expect(ncx).toContain('<content src="text/chap_01.xhtml"/>');
			expect(ncx).toContain('<content src="text/chap_01.xhtml#heading-2-2"/>');
		});

		it('should exclude headings with no-toc class from TOC entries', () => {
			const chapters = [
				{
					fileName: 'chap_01',
					title: 'Chương 1',
					html: '<h1 id="h1-1">Tiêu đề H1</h1>\n<h2 id="h2-1" class="side-chap center">Mục H2.1 Có TOC</h2>\n<h2 id="h2-2" class="side-chap center no-toc">Mục H2.2 Không TOC</h2>'
				}
			];
			const entries = getTocEntries(chapters);
			expect(entries).toEqual([
				{ title: 'Tiêu đề H1', url: 'text/chap_01.xhtml' },
				{ title: 'Mục H2.1 Có TOC', url: 'text/chap_01.xhtml#h2-1' }
			]);
		});

		it('should deduplicate TOC when chapter has "Giới Thiệu" title or first heading matches chapter title', () => {
			const chapters = [
				{
					fileName: 'chap_01',
					title: 'Giới Thiệu',
					html: '<h2 id="heading-2-1" class="side-chap center">Lời Nói Đầu</h2>'
				},
				{
					fileName: 'chap_02',
					title: 'Chương 1',
					html: '<h2 id="heading-2-2" class="side-chap center">Chương 1</h2>\n<h2 id="heading-2-3" class="side-chap center">Phần 1</h2>'
				}
			];
			const nav = buildNavXhtml({ language: 'vi' }, chapters);
			expect(nav).toContain('<a href="text/chap_01.xhtml">Lời Nói Đầu</a>');
			expect(nav).not.toContain('>Giới Thiệu<');
			expect(nav).toContain('<a href="text/chap_02.xhtml">Chương 1</a>');
			expect(nav).toContain('<a href="text/chap_02.xhtml#heading-2-3">Phần 1</a>');

			const ncx = buildTocNcx({ identifier: 'uuid-1234', title: 'My Book' }, chapters);
			expect(ncx).toContain('<text>Lời Nói Đầu</text>');
			expect(ncx).not.toContain('<text>Giới Thiệu</text>');
		});

		it('should strip footnote references from heading titles in TOC while preserving footnote in HTML', () => {
			const chapters = [
				{
					fileName: 'chap_01',
					title: 'ANH TÔNG',
					html: '<h1 class="main-chap center">ANH TÔNG<a class="noteref" epub:type="noteref" id="fnref642" href="notes.xhtml#fn642"><sup>642</sup></a></h1>'
				}
			];
			const nav = buildNavXhtml({ language: 'vi' }, chapters);
			expect(nav).toContain('<a href="text/chap_01.xhtml">ANH TÔNG</a>');
			expect(nav).not.toContain('642');

			const ncx = buildTocNcx({ identifier: 'uuid-1234', title: 'My Book' }, chapters);
			expect(ncx).toContain('<text>ANH TÔNG</text>');
			expect(ncx).not.toContain('642');
		});

		it('should exclude [new] and [new:center] from TOC when they do not contain headings', () => {
			const chapters = [
				{
					fileName: 'chap_01',
					title: 'Giới Thiệu',
					hasCustomTitle: false,
					html: '<p>Trang lời đề tặng không có tiêu đề</p>'
				},
				{
					fileName: 'chap_02',
					title: 'Chương 1',
					hasCustomTitle: true,
					html: '<h1 class="main-chap center">Chương 1</h1>'
				}
			];
			const nav = buildNavXhtml({ language: 'vi' }, chapters);
			expect(nav).not.toContain('Giới Thiệu');
			expect(nav).toContain('<a href="text/chap_02.xhtml">Chương 1</a>');

			const ncx = buildTocNcx({ identifier: 'uuid-1234', title: 'My Book' }, chapters);
			expect(ncx).not.toContain('Giới Thiệu');
			expect(ncx).toContain('<text>Chương 1</text>');
		});

		it('should handle full scenario: exclude untitled continuation page after [/new] from TOC and ignore {n}', () => {
			const txt = `[new:center]
@@ ANH TÔNG{642}
@! THỰC LỤC
[/new]
*[868] Ngày 9 tháng 2 năm Tuyên Đức thứ 10 [8/3/1435]*
/Chiếu truyền thiên hạ. Chiếu rằng:/
/“... Trước đây các quan lại văn võ...”/

Chú thích:
{642} Ghi chú niên hiệu Anh Tông.`;

			const rawChapters = parseTxtToChapters(txt, {}, 'MTL Gop');
			const chapters = assignSequentialChapterIds(rawChapters);
			expect(chapters).toHaveLength(3);
			expect(chapters[0].title).toBe('ANH TÔNG');
			expect(chapters[0].html).toContain('ANH TÔNG<a class="noteref"');
			expect(chapters[1].hasCustomTitle).toBe(false);

			const nav = buildNavXhtml({ language: 'vi' }, chapters);
			expect(nav).toContain('<a href="text/chap_01.xhtml">ANH TÔNG</a>');
			expect(nav).not.toContain('642');
			expect(nav).not.toContain('>MTL Gop<');
			expect(nav).not.toContain('THỰC LỤC');

			const ncx = buildTocNcx({ identifier: 'uuid-1234', title: 'MTL Gop' }, chapters);
			expect(ncx).toContain('<navLabel><text>ANH TÔNG</text></navLabel>');
			expect(ncx).not.toContain('642');
			expect(ncx).not.toContain('<navLabel><text>MTL Gop</text></navLabel>');
		});

		it('should add illustrations to manifest in content.opf and package images to zip', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];
			const mockBlob = new Blob(['mock-image-data']);
			const illustrations = [
				{
					id: 'img-hinh-1',
					name: 'hinh-1',
					fileName: 'hinh-1.jpg',
					mimeType: 'image/jpeg',
					blob: mockBlob
				},
				{
					id: 'img-hinh-2',
					name: 'hinh-2',
					fileName: 'hinh-2.png',
					mimeType: 'image/png',
					blob: mockBlob
				}
			];

			const blob = await buildEpubBlob(
				{ title: 'Book' },
				chapters,
				'body {}',
				false,
				null,
				null,
				null,
				null,
				illustrations
			);

			expect(blob).toBeDefined();
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'content.opf',
				expect.stringContaining('id="img-hinh-1"')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'content.opf',
				expect.stringContaining('href="images/hinh-1.jpg"')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'content.opf',
				expect.stringContaining('id="img-hinh-2"')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'content.opf',
				expect.stringContaining('href="images/hinh-2.png"')
			);
			expect(mockZipInstance.file).toHaveBeenCalledWith('hinh-1.jpg', expect.anything(), {
				compression: 'STORE'
			});
			expect(mockZipInstance.file).toHaveBeenCalledWith('hinh-2.png', expect.anything(), {
				compression: 'STORE'
			});
			consoleLogSpy.mockRestore();
		});

		it('should inject ornaments.css when ornaments are configured', async () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			const chapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung</p>' }
			];
			const ornaments = {
				chapterOrnament: { file: new File([''], 'orn1.png'), previewUrl: 'blob:orn1' },
				subchapterOrnament: null
			};

			const blob = await buildEpubBlob(
				{ title: 'Book Title' },
				chapters,
				undefined,
				false,
				null,
				null,
				null,
				ornaments
			);

			expect(blob).toBeDefined();
			expect(mockZipInstance.file).toHaveBeenCalledWith(
				'style.css',
				expect.stringContaining('.chapter-ornament')
			);
			consoleLogSpy.mockRestore();
		});

		it('should dynamically inject center-page.css only when center-page is present in chapters', () => {
			const normalChapters = [
				{ xmlId: 'chap1', title: 'Chương 1', fileName: 'chap_01', html: '<p>Nội dung thường</p>' }
			];
			const centerChapters = [
				{
					xmlId: 'chap1',
					title: 'Tập 1',
					fileName: 'chap_01',
					html: '<section class="center-page"><div class="center-page-content"><p>Giới thiệu</p></div></section>',
					features: { hasCenterPage: true }
				}
			];

			const normalCss = getDynamicCss(normalChapters);
			expect(normalCss).not.toContain('.center-page');

			const centerCss = getDynamicCss(centerChapters);
			expect(centerCss).toContain('.center-page');
			expect(centerCss).toContain('.center-page-content');
		});
	});

	describe('EpubState title and metadata loading', () => {
		it('should normalize NFD filename to NFC on file loaded', async () => {
			const { EpubState } = await import('../src/lib/epub-packer/epub-state.svelte');
			const state = new EpubState();
			const nfdName = 'Đo\u0302\u0303 Thu Ha\u0300.txt';
			const fakeFile = new File(['# Tiêu đề trong file\nNội dung'], nfdName, {
				type: 'text/plain'
			});
			await state.source.handleFile(fakeFile);
			expect(state.metadata.title).toBe('Đỗ Thu Hà');
			expect(state.metadata.title).toBe('Đỗ Thu Hà'.normalize('NFC'));
		});

		it('should intelligently extract metadata from txt when filename lacks diacritics', async () => {
			const { EpubState } = await import('../src/lib/epub-packer/epub-state.svelte');
			const state = new EpubState();
			const txtContent = `
# Đắc Nhân Tâm
Tác giả: Dale Carnegie
Dịch giả: Nguyễn Hiến Lê
NXB: Nhà xuất bản Trẻ

# Chương 1
Nội dung...
`;
			const fakeFile = new File([txtContent], 'dac-nhan-tam.txt', { type: 'text/plain' });
			await state.source.handleFile(fakeFile);
			expect(state.metadata.title).toBe('Đắc Nhân Tâm');
			expect(state.metadata.author).toBe('Dale Carnegie');
			expect(state.jacket.translator).toBe('Nguyễn Hiến Lê');
			expect(state.metadata.publisher).toBe('Nhà xuất bản Trẻ');
		});

		it('should safely parse inline formatting without corrupting URLs, units or snake_case', () => {
			const txt = `@@ Chương 1
Truy cập https://a.com/b/c để xem chi tiết.
Vận tốc trung bình là 60 km/h/s trong thí nghiệm.
Đọc file tại file_name_here và database_connection_string.
Đoạn văn có *chữ đậm*, /chữ nghiêng/ và _chữ gạch chân_ chuẩn.`;

			const chapters = parseTxtToChapters(txt, {}, 'Book Test');
			expect(chapters).toHaveLength(1);
			const html = chapters[0].html;

			// URL must remain intact without <i> tags
			expect(html).toContain('https://a.com/b/c');
			expect(html).not.toContain('https:/<i>');

			// km/h/s must remain intact without <i>h</i>
			expect(html).toContain('60 km/h/s');
			expect(html).not.toContain('<i>h</i>');

			// file_name_here must remain intact without <u>name</u>
			expect(html).toContain('file_name_here');
			expect(html).not.toContain('file<u>name</u>here');

			// Valid inline formatting must be converted
			expect(html).toContain('<b>chữ đậm</b>');
			expect(html).toContain('<i>chữ nghiêng</i>');
			expect(html).toContain('<u>chữ gạch chân</u>');
		});

		it('should format URLs wrapped in formatting markers correctly', () => {
			const txt = `@@ Chương 1
Liên kết *https://a.com* in đậm.
Liên kết /xem https://a.com/ in nghiêng.
Liên kết _http://a.com/x_ gạch chân.
URL bình thường https://a.com/ kết thúc bằng dấu gạch chéo.`;

			const chapters = parseTxtToChapters(txt, {}, 'Book Test');
			const html = chapters[0].html;

			expect(html).toContain('<b>https://a.com</b>');
			expect(html).toContain('<i>xem https://a.com</i>');
			expect(html).toContain('<u>http://a.com/x</u>');
			expect(html).toContain('https://a.com/');
		});

		it('should format URLs followed immediately by punctuation or multiple URLs on one line', () => {
			const txt = `@@ Chương 1
Câu 1: *https://a.com*.
Câu 2: /xem https://a.com/.
Câu 3: /xem https://a.com/, rồi đi
Câu 4: https://x.com/p /xem https://a.com/ tiếp tục
Câu 5: /https://a.com/ đứng ngay sau dấu mở nghiêng`;

			const chapters = parseTxtToChapters(txt, {}, 'Book Test');
			const html = chapters[0].html;

			expect(html).toContain('<b>https://a.com</b>.');
			expect(html).toContain('<i>xem https://a.com</i>.');
			expect(html).toContain('<i>xem https://a.com</i>, rồi đi');
			expect(html).toContain('https://x.com/p <i>xem https://a.com</i> tiếp tục');
			expect(html).toContain('<i>https://a.com</i> đứng ngay sau dấu mở nghiêng');
		});
	});

	describe('Font Display Names & Lookup', () => {
		it('should format clean human-readable font names without variable brackets or vendor clutter', () => {
			expect(formatFontDisplayName('Phudu[wght]', 'Phudu Light')).toBe('Phudu');
			expect(formatFontDisplayName('Unbounded[wght]', 'Unbounded')).toBe('Unbounded');
			expect(formatFontDisplayName('IBMPlexSans-Italic[wdth,wght]', 'IBM Plex Sans')).toBe(
				'IBM Plex Sans Italic'
			);
			expect(formatFontDisplayName('Font-Lourena-Viet-Hoa', 'Lourena')).toBe('Lourena');
			expect(formatFontDisplayName('GrenzeGotisch-Regular', 'Grenze Gotisch')).toBe(
				'Grenze Gotisch'
			);
			expect(formatFontDisplayName('DFVN-Gulax', 'DFVN Gulax')).toBe('Gulax');
			expect(formatFontDisplayName('1FTV-Hirosaki', '1FTV Hirosaki')).toBe('Hirosaki');
			expect(formatFontDisplayName('UTM-Bebas', 'UTM Bebas')).toBe('Bebas');
			expect(formatFontDisplayName('VL-Emphatic-Regular', 'VL Emphatic')).toBe('Emphatic');
			expect(formatFontDisplayName('DeBorstel-Brush', 'LNTH-DeBorstel Brush Reduced')).toBe(
				'DeBorstel Brush'
			);
		});

		it('should expose all bundled fonts sorted alphabetically with canonical ten-font-variation filenames and no brackets in display names', () => {
			expect(AVAILABLE_FONTS.length).toBe(44);
			for (const font of AVAILABLE_FONTS) {
				expect(font.name).not.toMatch(/\[|\]/);
				expect(font.name.length).toBeGreaterThan(0);
				expect(font.fileName).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)+\.(?:ttf|otf|woff|woff2)$/);
			}
			const names = AVAILABLE_FONTS.map((f) => f.name);
			const sorted = [...names].sort((a, b) => a.localeCompare(b, 'vi'));
			expect(names).toEqual(sorted);

			// Lookup continues working by id, clean metadata display name, and cssFamily
			expect(findFont('phudu-light')?.name).toBe('Phudu Light');
			expect(findFont('Phudu')?.id).toBe('phudu-light');
			expect(findFont('IBM Plex Sans Italic')?.id).toBe('ibm-plex-sans-italic');
			expect(findFont('Orcish')?.fileName).toBe('orcish-regular.ttf');
			expect(findFont('Fantomen')?.fileName).toBe('fantomen-regular.ttf');
			expect(findFont('Fantomen Press')).toBeNull();
			expect(findFont('Jaapokki')?.fileName).toBe('jaapokki-regular.otf');
			expect(findFont('Jaapokki Enchance')).toBeNull();
			expect(findFont('Jaapokki Subtract')?.fileName).toBe('jaapokki-subtract.otf');
			expect(findFont('goatskin-brush-regular')).toBeNull();
			expect(findFont('Unbounded')?.fileName).toBe('unbounded-regular.ttf');
			expect(findFont('Matterdi Bold')?.fileName).toBe('matterdi-bold.ttf');
			expect(findFont('matterdi-regular')).toBeNull();
		});
	});

	describe('SVG Line Breaker Stylesheet & Packing', () => {
		it('should inject CSS solely for the active line-breaker-{n} and omit line-breaker rules when unused', async () => {
			const { getDynamicCss, prepareFinalCss } =
				await import('../src/lib/epub-packer/builders/stylesheet-builder');
			const chaptersWithBreaker = [
				{
					title: 'Chương 1',
					fileName: 'chap_01',
					xmlId: 'chap_01',
					html: '<p>A</p><div class="line-breaker-3" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 26"></svg></div><p>B</p>'
				}
			];
			const dynamicCss = getDynamicCss(chaptersWithBreaker);
			expect(dynamicCss.match(/\.line-breaker-\d+/g)).toEqual([
				'.line-breaker-3',
				'.line-breaker-3'
			]);
			expect(dynamicCss).toContain('max-height: 28px;');

			const customCss = prepareFinalCss(chaptersWithBreaker, undefined, { lineBreakerId: 11 });
			expect(customCss.match(/\.line-breaker-\d+/g)).toEqual([
				'.line-breaker-11',
				'.line-breaker-11'
			]);
			expect(customCss).not.toContain('.line-breaker-3');

			const unusedCss = prepareFinalCss(
				[{ title: 'Chương 1', fileName: 'chap_01', xmlId: 'chap_01', html: '<p>Chỉ chữ.</p>' }],
				undefined,
				{ lineBreakerId: 11 }
			);
			expect(unusedCss).not.toMatch(/\.line-breaker-\d+/);
		});
	});
});
