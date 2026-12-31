// tests/epub-to-txt.test.ts
import { describe, it, expect, vi } from 'vitest';
import JSZip from 'jszip';
import {
	decodeHtmlEntities,
	cleanTextFormatting,
	convertInlineHtmlToTxt,
	htmlToCleanText,
	extractEpubToTxt
} from '../src/lib/epub-to-txt/epub-to-txt';
import { extractEpubMedia } from '../src/lib/epub-to-txt/media-extractor';
import {
	deobfuscateIdpfFont,
	isValidFontMagic
} from '../src/lib/epub-editor/editor/html-validator';

describe('EPUB to TXT Converter & Reverse Engine Rules', () => {
	describe('cleanTextFormatting', () => {
		it('should collapse multiple horizontal spaces between words to exactly 1 space', () => {
			const raw = 'Đây   là    một     đoạn    văn\tcó\t\tnhiều   khoảng   trắng.';
			const cleaned = cleanTextFormatting(raw);
			expect(cleaned).toBe('Đây là một đoạn văn có nhiều khoảng trắng.');
		});

		it('should handle non-breaking spaces (NBSP) and special spaces', () => {
			const raw = 'Từ1\u00A0\u00A0Từ2\u3000\u3000Từ3   Từ4';
			const cleaned = cleanTextFormatting(raw);
			expect(cleaned).toBe('Từ1 Từ2 Từ3 Từ4');
		});

		it('should ensure no more than 1 empty line between rows (never 2+ consecutive empty rows)', () => {
			const raw = 'Dòng 1\n\n\n\nDòng 2\n\n\n\n\n\nDòng 3\n\nDòng 4';
			const cleaned = cleanTextFormatting(raw);
			expect(cleaned).toBe('Dòng 1\n\nDòng 2\n\nDòng 3\n\nDòng 4');
		});

		it('should trim leading and trailing blank lines and per-line spaces', () => {
			const raw = '\n\n   \n   Dòng đầu tiên   \n\n   Dòng thứ hai   \n\n   \n\n';
			const cleaned = cleanTextFormatting(raw);
			expect(cleaned).toBe('Dòng đầu tiên\n\nDòng thứ hai');
		});
	});

	describe('decodeHtmlEntities', () => {
		it('should decode named and numeric entities', () => {
			const input =
				'&laquo;Ch&#224;o b&#7841;n&raquo; &amp; &quot;T&aacute;c ph&#7849;m&quot; &mdash; 100&#37;';
			const decoded = decodeHtmlEntities(input);
			expect(decoded).toContain('Chào bạn');
			expect(decoded).toContain('& "Tác phẩm" —');
		});
	});

	describe('convertInlineHtmlToTxt', () => {
		it('should convert bold, italic, underline, and footnote links correctly', () => {
			const input =
				'Chữ <b>in đậm</b> và <strong>rất đậm</strong> cùng <i>in nghiêng</i>, <em>nhấn mạnh</em> và <u>gạch chân</u><a class="noteref" href="notes.xhtml#fn1"><sup>1</sup></a>.';
			const output = convertInlineHtmlToTxt(input);
			expect(output).toBe(
				'Chữ *in đậm* và *rất đậm* cùng /in nghiêng/, /nhấn mạnh/ và _gạch chân_{1}.'
			);
		});

		it('should convert styled span elements in general EPUBs to inline markdown', () => {
			const input =
				'<span style="font-weight: bold">Đậm CSS</span>, <span style="font-style: italic">Nghiêng CSS</span>, <span class="underline">Gạch chân CSS</span>';
			const output = convertInlineHtmlToTxt(input);
			expect(output).toBe('*Đậm CSS*, /Nghiêng CSS/, _Gạch chân CSS_');
		});
	});

	describe('htmlToCleanText Reverse Engine', () => {
		it('should detect h1 with classes and convert to @@ / @@t / @@p', () => {
			const html = `
				<h1 id="heading-1-1" class="main-chap center"><u>LỜI NGƯỜI DỊCH</u></h1>
				<p>Đoạn văn sau tiêu đề.</p>
				<h1 class="main-chap left">Chương Trái</h1>
				<h1 class="main-chap right">Chương Phải</h1>
				<h1 class="title">Chương Chung Không Class Hệ Thống</h1>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain('@@ _LỜI NGƯỜI DỊCH_');
			expect(text).toContain('@@t Chương Trái');
			expect(text).toContain('@@p Chương Phải');
			expect(text).toContain('@@ Chương Chung Không Class Hệ Thống');
		});

		it('should detect h1 with no-toc and convert to @@! / @@!t / @@!p', () => {
			const html = `
				<h1 class="main-chap center no-toc">Tiêu Đề Lớn Không Mục Lục</h1>
				<h1 class="main-chap left no-toc">Tiêu Đề Trái Ẩn TOC</h1>
				<h1 class="main-chap right no-toc">Tiêu Đề Phải Ẩn TOC</h1>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain('@@! Tiêu Đề Lớn Không Mục Lục');
			expect(text).toContain('@@!t Tiêu Đề Trái Ẩn TOC');
			expect(text).toContain('@@!p Tiêu Đề Phải Ẩn TOC');
		});

		it('should detect h2 with classes and convert to @ / @t / @p and @! / @!t / @!p for no-toc', () => {
			const html = `
				<h2 id="heading-2-2" class="side-chap center">THÁNH NHÂN ĐÃI KẺ KHÙ KHỜ...</h2>
				<h2 class="side-chap left">Mục Lục Trái</h2>
				<h2 class="side-chap right">Mục Lục Phải</h2>
				<h2 class="side-chap center no-toc">Ghi Chú Ẩn</h2>
				<h2 class="side-chap left no-toc">Ẩn Trái</h2>
				<h2 class="side-chap right no-toc">Ẩn Phải</h2>
				<h2>Tiêu Đề Phụ General</h2>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain('@ THÁNH NHÂN ĐÃI KẺ KHÙ KHỜ...');
			expect(text).toContain('@t Mục Lục Trái');
			expect(text).toContain('@p Mục Lục Phải');
			expect(text).toContain('@! Ghi Chú Ẩn');
			expect(text).toContain('@!t Ẩn Trái');
			expect(text).toContain('@!p Ẩn Phải');
			expect(text).toContain('@ Tiêu Đề Phụ General');
		});

		it('should detect blockquotes and footers/citations with ~ and >', () => {
			const html = `
				<blockquote class="center">
					<p>Đây là lời thoại căn giữa.</p>
					<footer>Nguyễn Du</footer>
				</blockquote>
				<blockquote class="left">
					<p>Lời thoại căn trái.</p>
				</blockquote>
				<blockquote class="right">
					<p>Lời thoại căn phải.</p>
				</blockquote>
				<blockquote>
					<p>Trích dẫn thông thường.</p>
					<cite>Hồ Chí Minh</cite>
				</blockquote>
				<blockquote class="center">
					<p>Trích dẫn có nhiều footer.</p>
					<footer>Tác giả 1</footer>
					<footer>Tác giả 2</footer>
					<footer>Tác giả 3</footer>
				</blockquote>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain('~ Đây là lời thoại căn giữa.\n> Nguyễn Du');
			expect(text).toContain('~t Lời thoại căn trái.');
			expect(text).toContain('~p Lời thoại căn phải.');
			expect(text).toContain('~ Trích dẫn thông thường.\n> Hồ Chí Minh');
			expect(text).toContain('~ Trích dẫn có nhiều footer.\n> Tác giả 1\n> Tác giả 2\n> Tác giả 3');
		});

		it('should detect footers with alignment classes (>t, >p, >c)', () => {
			const html = `
				<blockquote class="left">
					<p>Lời thoại căn trái.</p>
					<footer class="right">Tác giả Căn Phải</footer>
					<footer class="left">Tác giả Căn Trái</footer>
					<footer class="center">Tác giả Căn Giữa</footer>
				</blockquote>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain(
				'~t Lời thoại căn trái.\n>p Tác giả Căn Phải\n>t Tác giả Căn Trái\n>c Tác giả Căn Giữa'
			);
		});

		it('should convert figure illustrations and general img tags to [tag-name]', () => {
			const html = `
				<figure class="illust-box">
					<img class="illust-img" src="../images/hinh-1.png" alt="hinh-1"/>
				</figure>
				<figure class="illust-box">
					<img class="illust-img" src="../images/hinh-chap1.2.4.png" alt="hinh-chap1.2.4"/>
				</figure>
				<figure class="illust-box">
					<img class="illust-img" src="../images/anh-minh-hoa.jpg" alt="anh-minh-hoa"/>
				</figure>
				<p class="image">
					<img src="OEBPS/images/general-pic.png" alt="general-pic"/>
				</p>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain('[hinh-1]');
			expect(text).toContain('[hinh-chap1.2.4]');
			expect(text).toContain('[anh-minh-hoa]');
			expect(text).toContain('[general-pic]');
		});

		it('should keep auto-dropcaps after h1/h2 as normal text, reverse-engineer standalone/container dropcaps to [...], and detect !D', () => {
			const html = `
				<h1 class="main-chap center">Chương 1</h1>
				<p class="has-dropcap"><span class="dropcap">K</span>hi xưa ta còn bé...</p>
				<p class="has-dropcap"><span class="dropcap">N</span>gày tiếp theo...</p>
				<p class="has-dropcap"><span class="dropcap">&quot;A</span>nh đã đến hay chưa.</p>
				<p class="has-dropcap"><span class="dropcap">N</span><i>gày</i> mới.</p>
				<h2 class="side-chap">Mục nhỏ</h2>
				<p class="has-dropcap"><span class="dropcap">“M</span>ỗi giây phút...</p>
				<p class="no-dropcap">Đoạn văn này không muốn dropcap.</p>
				<p class="has-dropcap"><span class="dropcap">Ngày</span> quá dài nên giữ nguyên.</p>
				<p class="has-dropcap"><span class="dropcap">A</span> man walked.</p>
				<div class="letter">
					<h1 class="main-chap center no-toc">Tiêu đề thư</h1>
					<p class="has-dropcap"><span class="dropcap">&quot;A</span>nh ơi.</p>
				</div>
				<div class="poem">
					<p class="has-dropcap"><span class="dropcap">T</span>hơ đầu câu.</p>
				</div>
				<section class="center-page"><div class="center-page-content">
					<h2 class="side-chap center">Kính Tặng</h2>
					<p class="has-dropcap"><span class="dropcap">K</span>ính tặng.</p>
				</div></section>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain('@@ Chương 1\n\nKhi xưa ta còn bé...');
			expect(text).toContain('[N] gày tiếp theo...');
			expect(text).toContain('["A] nh đã đến hay chưa.');
			expect(text).toContain('[N] /gày/ mới.');
			expect(text).toContain('@ Mục nhỏ\n\n“Mỗi giây phút...');
			expect(text).toContain('!D Đoạn văn này không muốn dropcap.');
			expect(text).toContain('Ngày quá dài nên giữ nguyên.');
			expect(text).toContain('A man walked.');
			expect(text).toContain('[letter]\n@@! Tiêu đề thư\n\n["A] nh ơi.\n[/letter]');
			expect(text).toContain('[poem]\n[T] hơ đầu câu.\n[/poem]');
			expect(text).toContain('[new:center]\n@ Kính Tặng\n\n[K] ính tặng.\n[/new]');
		});

		it('should convert scene breaks to ###, ##, # including general EPUB break patterns', () => {
			const html = `
				<p class="scene-break-big" role="separator">• • •</p>
				<p>Đoạn 1.</p>
				<p>***</p>
				<p>Đoạn 2.</p>
				<p>---</p>
				<p>Đoạn 3.</p>
				<hr/>
				<p>Đoạn 4.</p>
				<p class="scene-break-small" role="separator">*</p>
				<p>Đoạn 5.</p>
				<p>*</p>
				<p>Đoạn 6.</p>
				<p class="scene-break-small" role="separator"></p>
				<p class="separator"></p>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain(
				'###\n\nĐoạn 1.\n\n###\n\nĐoạn 2.\n\n###\n\nĐoạn 3.\n\n###\n\nĐoạn 4.\n\n##\n\nĐoạn 5.\n\n##\n\nĐoạn 6.\n\n#\n\n#'
			);
		});

		it('should convert poem, letter, letter-box, and center-page containers', () => {
			const html = `
				<div class="letter-box">
					<p>Nội dung trong hộp viền</p>
					<div class="letter">
						<p>Thư lồng trong hộp</p>
					</div>
				</div>
				<div class="poem">
					<p>Sông Mã xa rồi Tây Tiến ơi</p>
					<p>Nhớ về rừng núi nhớ chơi vơi</p>
				</div>
				<div class="letter">
					<p>Gửi người phương xa,</p>
					<p>Tôi vẫn khỏe.</p>
				</div>
				<section class="center-page">
					<div class="center-page-content">
						<p>Trang Căn Giữa Độc Lập</p>
					</div>
				</section>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain(
				'[letter-box]\nNội dung trong hộp viền\n\n[letter]\nThư lồng trong hộp\n[/letter]\n[/letter-box]'
			);
			expect(text).toContain(
				'[poem]\nSông Mã xa rồi Tây Tiến ơi\nNhớ về rừng núi nhớ chơi vơi\n[/poem]'
			);
			expect(text).toContain('[letter]\nGửi người phương xa,\nTôi vẫn khỏe.\n[/letter]');
			expect(text).toContain('[new:center]\nTrang Căn Giữa Độc Lập\n[/new]');
		});

		it('should convert [poem] nested inside [letter] and [letter-box] accurately', () => {
			const html = `
				<div class="letter">
					<p>Thư gửi em,</p>
					<div class="poem">
						<p>Ánh trăng đầu ngõ</p>
						<p>Gió thổi qua thềm</p>
					</div>
					<p>Thương nhớ nhiều,</p>
				</div>
				<div class="letter-box">
					<p>Hộp lời tựa</p>
					<div class="poem">
						<p>Bài thơ trong hộp</p>
					</div>
					<p>Hộp kết</p>
				</div>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain(
				'[letter]\nThư gửi em,\n\n[poem]\nÁnh trăng đầu ngõ\nGió thổi qua thềm\n[/poem]\n\nThương nhớ nhiều,\n[/letter]'
			);
			expect(text).toContain(
				'[letter-box]\nHộp lời tựa\n\n[poem]\nBài thơ trong hộp\n[/poem]\n\nHộp kết\n[/letter-box]'
			);
		});

		it('should convert 3-level nesting [letter-box] -> [letter] -> [poem] accurately', () => {
			const html = `
				<div class="letter-box">
					<p>Đầu hộp</p>
					<div class="letter">
						<p>Thư trong hộp</p>
						<div class="poem">
							<p>Thơ trong thư</p>
						</div>
					</div>
				</div>
			`;
			const text = htmlToCleanText(html);
			expect(text).toContain(
				'[letter-box]\nĐầu hộp\n\n[letter]\nThư trong hộp\n\n[poem]\nThơ trong thư\n[/poem]\n[/letter]\n[/letter-box]'
			);
		});

		it('should preserve indentation, multiple spaces, tabs, and blank lines inside <pre> while still normalizing prose', () => {
			const html = `
				<p>Đoạn văn    có   nhiều   dấu cách.</p>
				<pre>
  Họ tên        Tuổi    Điểm
  Nguyễn An     20      9.5

  Trần Bình\t21\t8.0
				</pre>
				<div class="letter-box">
					<p>Ví dụ   code:</p>
					<pre>
    function hello() {
        return true;
    }
					</pre>
				</div>
			`;
			const text = htmlToCleanText(html);
			expect(text).toBe(
				[
					'Đoạn văn có nhiều dấu cách.',
					'',
					'  Họ tên        Tuổi    Điểm',
					'  Nguyễn An     20      9.5',
					'',
					'  Trần Bình\t21\t8.0',
					'',
					'[letter-box]',
					'Ví dụ code:',
					'',
					'    function hello() {',
					'        return true;',
					'    }',
					'[/letter-box]'
				].join('\n')
			);
		});
	});

	describe('extractEpubToTxt', () => {
		it('should read mock EPUB zip with footnotes and reverse all syntax accurately', async () => {
			const zip = new JSZip();

			// Add container.xml
			zip.file(
				'META-INF/container.xml',
				`<?xml version="1.0"?>
				<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
					<rootfiles>
						<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
					</rootfiles>
				</container>`
			);

			// Add content.opf
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?>
				<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="3.0">
					<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
						<dc:title>Sách Thử Nghiệm</dc:title>
						<dc:creator>Tác Giả Mẫu</dc:creator>
					</metadata>
					<manifest>
						<item id="c1" href="chap1.xhtml" media-type="application/xhtml+xml"/>
						<item id="c2" href="chap2.xhtml" media-type="application/xhtml+xml"/>
						<item id="notes" href="notes.xhtml" media-type="application/xhtml+xml"/>
					</manifest>
					<spine>
						<itemref idref="c1"/>
						<itemref idref="c2"/>
						<itemref idref="notes"/>
					</spine>
				</package>`
			);

			// Add chapters
			zip.file(
				'OEBPS/chap1.xhtml',
				`<?xml version="1.0" encoding="utf-8"?>
				<!DOCTYPE html>
				<html xmlns="http://www.w3.org/1999/xhtml">
				<body>
					<h1 class="main-chap center">Chương 1: Khởi Đầu</h1>
					<p>Đoạn văn mở đầu với từ <a class="noteref" href="notes.xhtml#fn1"><sup>1</sup></a> và chữ <b>in đậm</b>.</p>
					<figure class="illust-box">
						<img class="illust-img" src="../images/hinh-1.png" alt="hinh-1"/>
					</figure>
				</body>
				</html>`
			);

			zip.file(
				'OEBPS/chap2.xhtml',
				`<?xml version="1.0" encoding="utf-8"?>
				<!DOCTYPE html>
				<html xmlns="http://www.w3.org/1999/xhtml">
				<body>
					<h1 class="main-chap center">Chương 2: Kết Thúc</h1>
					<blockquote class="center">
						<p>Vạn sự tùy duyên.</p>
						<footer>Cổ Nhân</footer>
					</blockquote>
				</body>
				</html>`
			);

			zip.file(
				'OEBPS/notes.xhtml',
				`<?xml version="1.0" encoding="utf-8"?>
				<!DOCTYPE html>
				<html xmlns="http://www.w3.org/1999/xhtml">
				<head><title>Chú thích</title></head>
				<body>
					<h1 class="main-chap center">Chú thích:</h1>
					<aside epub:type="footnote" id="fn1" class="note">
						<p><a class="notenum" href="chap1.xhtml#fnref1">1.</a> Từ ngữ cổ trong văn học.</p>
					</aside>
				</body>
				</html>`
			);

			const result = await extractEpubToTxt(zip);

			expect(result.title).toBe('Sách Thử Nghiệm');
			expect(result.author).toBe('Tác Giả Mẫu');
			expect(result.chapterCount).toBe(3);
			expect(result.fileName).toBe('sach-thu-nghiem.txt');

			// Verify reverse engine syntax in final extracted text
			expect(result.text).toContain('@@ Chương 1: Khởi Đầu');
			expect(result.text).toContain('Đoạn văn mở đầu với từ {1} và chữ *in đậm*.');
			expect(result.text).toContain('[hinh-1]');
			expect(result.text).toContain('@@ Chương 2: Kết Thúc');
			expect(result.text).toContain('~ Vạn sự tùy duyên.\n> Cổ Nhân');
			expect(result.text).toContain('Chú thích:\n{1} Từ ngữ cổ trong văn học.');
		});
	});

	describe('extractEpubToTxt — Complete Extraction & Content Fidelity', () => {
		function createSampleEpubZip(
			chapters: Array<{ id: string; href: string; content: string }>,
			options: { opfPath?: string; title?: string; author?: string; spineIds?: string[] } = {}
		): JSZip {
			const zip = new JSZip();
			const opfPath = options.opfPath ?? 'OEBPS/content.opf';
			const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
			const title = options.title ?? 'Sách Kiểm Tra';
			const author = options.author ?? 'Tác Giả';
			const spineIds = options.spineIds ?? chapters.map((c) => c.id);

			zip.file('mimetype', 'application/epub+zip');
			zip.file(
				'META-INF/container.xml',
				`<?xml version="1.0" encoding="utf-8"?>
				<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
					<rootfiles>
						<rootfile full-path="${opfPath}" media-type="application/oebps-package+xml"/>
					</rootfiles>
				</container>`
			);

			const manifestItems = chapters
				.map((c) => `<item id="${c.id}" href="${c.href}" media-type="application/xhtml+xml"/>`)
				.join('\n\t\t\t\t');
			const spineItems = spineIds.map((id) => `<itemref idref="${id}"/>`).join('\n\t\t\t\t');

			zip.file(
				opfPath,
				`<?xml version="1.0" encoding="utf-8"?>
				<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="3.0">
					<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
						<dc:title>${title}</dc:title>
						<dc:creator>${author}</dc:creator>
					</metadata>
					<manifest>
						${manifestItems}
					</manifest>
					<spine>
						${spineItems}
					</spine>
				</package>`
			);

			for (const ch of chapters) {
				const resolvedHref = ch.href.startsWith('../')
					? ch.href.replace('../', '')
					: `${opfDir}${ch.href}`;
				zip.file(
					resolvedHref,
					`<?xml version="1.0" encoding="utf-8"?>
					<!DOCTYPE html>
					<html xmlns="http://www.w3.org/1999/xhtml">
					<head><title>${title}</title></head>
					<body>
						${ch.content}
					</body>
					</html>`
				);
			}

			return zip;
		}

		it('1. puts each consecutive plain <p> on its own newline (never space-joined)', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'Text/c1.xhtml',
					content: '<h1>Chương 1</h1><p>noi dung1</p><p>noi dung 2</p><p>noi dung 3</p>'
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toBe('@@ Chương 1\n\nnoi dung1\nnoi dung 2\nnoi dung 3');
		});

		it('2. preserves spaces across inline elements (including whitespace inside inline tags)', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content:
						'<p>Từ<b> </b>thứ<i> </i>nhất <span class="w">hai</span> <em class="x">ba</em> <strong>bốn</strong>.</p>'
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toContain('Từ thứ nhất hai /ba/ *bốn*.');
		});

		it('3. preserves Vietnamese Unicode diacritics and special punctuation verbatim', async () => {
			const sample =
				'Trăm năm trong cõi người ta — chữ tài, chữ mệnh khéo là ghét nhau… «Thử dấu» & dấu "ngoặc"!';
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: `<p>${sample.replace('&', '&amp;')}</p>`
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toBe(sample);
		});

		it('4. decodes named, decimal, and hex HTML entities accurately', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content:
						'<p>&ldquo;A &amp; B&rdquo; &mdash; &#169; &#x2026; &lt;tag&gt; &nbsp;&nbsp;X</p>'
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toBe('“A & B” — © … <tag> X');
		});

		it('5. extracts deeply nested elements without losing content or leaking raw tags', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: `
						<section class="chapter">
							<div class="outer">
								<div class="inner">
									<div class="leaf">
										<p>Nội dung <span class="a"><span class="b">lồng sâu</span></span> đầy đủ.</p>
									</div>
								</div>
							</div>
						</section>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toBe('Nội dung lồng sâu đầy đủ.');
		});

		it('6. preserves all headings in exact document order', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: `
						<p>Lời mở đầu.</p>
						<h1>Phần Một</h1>
						<h2 class="section-heading">Mục 1.1</h2>
						<p>Đoạn A.</p>
						<h3>Tiểu mục 1.1.1</h3>
						<p>Đoạn B.</p>
						<h4>Ghi chú nhỏ</h4>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);
			const lines = result.text.split('\n').filter((l) => l.trim().length > 0);
			expect(lines).toEqual([
				'Lời mở đầu.',
				'@@ Phần Một',
				'@ Mục 1.1',
				'Đoạn A.',
				'@ Tiểu mục 1.1.1',
				'Đoạn B.',
				'@ Ghi chú nhỏ'
			]);
		});

		it('7. preserves <br> line breaks inside paragraphs, headings, and prose blocks', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: '<p>Dòng một<br/>Dòng hai<br />Dòng ba</p>'
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toBe('Dòng một\nDòng hai\nDòng ba');
		});

		it('8. preserves line breaks in multi-stanza poem blocks and letter blocks', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: `
						<div class="poem">
							<div class="stanza">
								<p>Khổ thơ một dòng 1<br/>Khổ thơ một dòng 2</p>
							</div>
							<div class="stanza">
								<p>Khổ thơ hai dòng 1</p>
								<p>Khổ thơ hai dòng 2</p>
							</div>
						</div>
						<div class="letter">
							<div class="letter-inner">
								<p>Thân gửi bạn,</p>
								<p>Đây là nội dung thư.</p>
							</div>
						</div>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toContain(
				'[poem]\nKhổ thơ một dòng 1\nKhổ thơ một dòng 2\n\nKhổ thơ hai dòng 1\nKhổ thơ hai dòng 2\n[/poem]'
			);
			expect(result.text).toContain('[letter]\nThân gửi bạn,\nĐây là nội dung thư.\n[/letter]');
		});

		it('9. preserves all paragraphs and attribution inside blockquote without truncation', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: `
						<blockquote>
							<div class="quote-body">
								<p>Trích dẫn đoạn một.</p>
								<p>Trích dẫn đoạn hai<br/>xuống dòng.</p>
							</div>
							<footer>— Tác Giả Trích Dẫn</footer>
						</blockquote>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toBe(
				'~ Trích dẫn đoạn một.\n~ Trích dẫn đoạn hai\n~ xuống dòng.\n> — Tác Giả Trích Dẫn'
			);
		});

		it('10. extracts footnote references and endnotes consistently while keeping non-footnote <aside> content', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: `
						<p>Khái niệm <a epub:type="noteref" href="notes.xhtml#fn1">[1]</a> và ghi chú <a class="noteref" href="#fn2"><sup>2</sup></a>.</p>
						<aside class="callout-box">
							<p>Hộp thông tin bổ sung không phải chú thích cuối trang.</p>
						</aside>
					`
				},
				{
					id: 'notes',
					href: 'notes.xhtml',
					content: `
						<h1 class="main-chap center">Chú thích:</h1>
						<aside epub:type="footnote" id="fn1" class="note">
							<p><a class="notenum" href="c1.xhtml">1.</a> Giải thích số một.</p>
						</aside>
						<aside epub:type="footnote" id="fn2" class="note">
							<p><a class="notenum" href="c1.xhtml">2.</a> Giải thích số hai.</p>
						</aside>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toContain('Khái niệm {1} và ghi chú {2}.');
			expect(result.text).toContain('Hộp thông tin bổ sung không phải chú thích cuối trang.');
			expect(result.text).toContain('Chú thích:\n{1} Giải thích số một.\n{2} Giải thích số hai.');
		});

		it('11. extracts multiple XHTML files strictly in OPF <spine> order even when out of alphabetical order', async () => {
			const zip = createSampleEpubZip(
				[
					{
						id: 'zeta',
						href: 'Text/z_first.xhtml',
						content: '<h1>Đoạn Đầu Spine</h1><p>Thứ nhất</p>'
					},
					{
						id: 'alpha',
						href: 'Text/a_second.xhtml',
						content: '<h1>Đoạn Giữa Spine</h1><p>Thứ hai</p>'
					},
					{
						id: 'mid',
						href: 'Text/m_third.xhtml',
						content: '<h1>Đoạn Cuối Spine</h1><p>Thứ ba</p>'
					}
				],
				{
					opfPath: 'OEBPS/content.opf',
					spineIds: ['zeta', 'alpha', 'mid']
				}
			);

			const result = await extractEpubToTxt(zip);
			const idx1 = result.text.indexOf('Thứ nhất');
			const idx2 = result.text.indexOf('Thứ hai');
			const idx3 = result.text.indexOf('Thứ ba');
			expect(idx1).toBeGreaterThan(-1);
			expect(idx2).toBeGreaterThan(idx1);
			expect(idx3).toBeGreaterThan(idx2);
			expect(result.chapterCount).toBe(3);
		});

		it('12. does NOT invent synthetic [new] or fake heading markers absent from EPUB', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: '<p>Chỉ có nội dung bình thường không có tiêu đề.</p>'
				},
				{
					id: 'c2',
					href: 'c2.xhtml',
					content: '<h2>Tiêu đề phụ</h2><p>Văn bản tiếp theo.</p>'
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).not.toContain('[new]');
			expect(result.text).not.toContain('[/new]');
			expect(result.text).toContain('Chỉ có nội dung bình thường không có tiêu đề.');
			expect(result.text).toContain('@ Tiêu đề phụ\n\nVăn bản tiếp theo.');
		});

		it('13. does NOT drop content inside unrecognized blocks (article, ul/li, table, dl, figcaption)', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: `
						<article>
							<header><p>Đầu bài viết</p></header>
							<ul>
								<li>Mục danh sách một</li>
								<li>Mục danh sách hai</li>
							</ul>
							<table>
								<tr><th>Cột A</th><th>Cột B</th></tr>
								<tr><td>Giá trị 1</td><td>Giá trị 2</td></tr>
							</table>
							<dl>
								<dt>Thuật ngữ</dt>
								<dd>Định nghĩa đầy đủ</dd>
							</dl>
							<figure>
								<img src="../images/map.png" alt="bản đồ"/>
								<figcaption>Chú thích ảnh bản đồ</figcaption>
							</figure>
						</article>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toContain('Đầu bài viết');
			expect(result.text).toContain('Mục danh sách một');
			expect(result.text).toContain('Mục danh sách hai');
			expect(result.text).toContain('Cột A');
			expect(result.text).toContain('Giá trị 1');
			expect(result.text).toContain('Thuật ngữ');
			expect(result.text).toContain('Định nghĩa đầy đủ');
			expect(result.text).toContain('[map]');
			expect(result.text).toContain('Chú thích ảnh bản đồ');
		});

		it('14. handles invalid EPUB archives or missing META-INF/OPF safely with descriptive errors', async () => {
			const missingContainerZip = new JSZip();
			missingContainerZip.file('mimetype', 'application/epub+zip');
			await expect(extractEpubToTxt(missingContainerZip)).rejects.toThrow(
				'Không tìm thấy file content.opf trong EPUB.'
			);

			const brokenOpfRefZip = new JSZip();
			brokenOpfRefZip.file(
				'META-INF/container.xml',
				`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/missing.opf"/></rootfiles></container>`
			);
			await expect(extractEpubToTxt(brokenOpfRefZip)).rejects.toThrow(
				'Không tìm thấy file content.opf trong EPUB.'
			);

			const corruptedBlob = new Blob(['not a valid epub archive'], {
				type: 'application/epub+zip'
			});
			await expect(extractEpubToTxt(corruptedBlob)).rejects.toThrow();

			const emptySpineZip = new JSZip();
			emptySpineZip.file(
				'META-INF/container.xml',
				`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="content.opf"/></rootfiles></container>`
			);
			emptySpineZip.file(
				'content.opf',
				`<?xml version="1.0"?><package><metadata></metadata><manifest></manifest><spine></spine></package>`
			);
			const emptyResult = await extractEpubToTxt(emptySpineZip);
			expect(emptyResult.text).toBe('');
			expect(emptyResult.chapterCount).toBe(0);
		});

		it('15. normalizes same-chapter external EPUB footnotes (backref + span[n] + per-chapter fn-X-Y reset) into global Chú thích: {1}, {2}...', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'Text/chap01.xhtml',
					content: `
						<h1>Chương 1</h1>
						<p>trước áo quan<a id="fnref-1-1" href="#fn-1-1" class="noteref" epub:type="noteref" role="doc-noteref">[1]</a> cho mình,</p>
						<p>lại nhắc áo quan<a href="#fn-1-1" class="noteref" epub:type="noteref">[1]</a> lần nữa.</p>
						<aside epub:type="footnote" id="fn-1-1" role="doc-footnote" class="footnote-item">
							<p><a href="#fnref-1-1" class="footnote-backref" aria-label="Quay lại chú thích 1">↩</a> <span>[1]</span> <strong>Áo quan</strong>: Cách gọi tôn kính và kiêng kỵ trong nghi lễ tang ma truyền thống Á Đông để chỉ cỗ quan tài gỗ dùng để an táng thi thể người quá cố.</p>
						</aside>
					`
				},
				{
					id: 'c2',
					href: 'Text/chap02.xhtml',
					content: `
						<h1>Chương 2</h1>
						<p>Điểm mốc thứ nhất<a id="fnref-2-1" href="#fn-2-1" class="noteref" epub:type="noteref" role="doc-noteref">[1]</a> và năm 1945<a id="fnref-2-2" href="#fn-2-2" class="noteref" epub:type="noteref" role="doc-noteref">[2]</a>.</p>
						<aside class="sidebar">Ghi chú khung phụ bên lề vẫn giữ nguyên.</aside>
						<section epub:type="footnotes">
							<aside epub:type="footnote" id="fn-2-1" role="doc-footnote" class="footnote-item">
								<p><a href="#fnref-2-1" class="footnote-backref">↩</a> <span>[1]</span> Giải thích mục một của chương hai.</p>
							</aside>
							<aside epub:type="footnote" id="fn-2-2" role="doc-footnote" class="footnote-item">
								<p>[2] 1945 là mốc thời gian cụ thể <a href="#fnref-2-2" role="doc-backlink">↑</a></p>
							</aside>
						</section>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);

			// Body text must have {1}, {1} (reused), {2}, {3} and NO raw footnote aside text or backref arrows
			expect(result.text).toContain('trước áo quan{1} cho mình,');
			expect(result.text).toContain('lại nhắc áo quan{1} lần nữa.');
			expect(result.text).toContain('Điểm mốc thứ nhất{2} và năm 1945{3}.');
			expect(result.text).toContain('Ghi chú khung phụ bên lề vẫn giữ nguyên.');
			expect(result.text).not.toContain('↩');
			expect(result.text).not.toContain('↑');

			// All footnotes must be cleanly standardized and globally numbered in Chú thích: at end
			expect(result.text).toContain(
				[
					'Chú thích:',
					'{1} *Áo quan*: Cách gọi tôn kính và kiêng kỵ trong nghi lễ tang ma truyền thống Á Đông để chỉ cỗ quan tài gỗ dùng để an táng thi thể người quá cố.',
					'{2} Giải thích mục một của chương hai.',
					'{3} 1945 là mốc thời gian cụ thể'
				].join('\n')
			);
		});

		it('16. extracts bidirectional external Notes.xhtml (<a id="b1" href="../Text/Notes.xhtml#n1"><sup>[1]</sup></a> <-> <p id="n1">) accurately', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'ch002',
					href: 'Text/CH002.xhtml',
					content: `
						<h1>Chương 2</h1>
						<p>Illas hét lên. Thật ra anh đã nói: “Đưa phần việc của thằng ranh con này.” Thằng ranh con<a id="b1" href="../Text/Notes.xhtml#n1"><sup>[1]</sup></a> ấy là một bạn da đen nên đó là một câu chửi độc địa.</p>
						<p>Xem lại <a href="CH002.xhtml#sec-ref">đoạn trước</a> không phải chú thích.</p>
					`
				},
				{
					id: 'notes',
					href: 'Text/Notes.xhtml',
					content: `
						<h1>Chú thích</h1>
						<p id="n1"><a href="../Text/CH002.xhtml#b1"><sup>[1]</sup></a> Dịch gượng từ “boy” trong tiếng Anh thường dùng với nghĩa “cậu con trai” nhưng nhiều người Mỹ lại dùng để gọi người da đen bất kể còn trẻ hay đã già, ra ý khinh miệt.</p>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);

			expect(result.text).toContain(
				'Thằng ranh con{1} ấy là một bạn da đen nên đó là một câu chửi độc địa.'
			);
			expect(result.text).toContain('Xem lại đoạn trước không phải chú thích.');
			expect(result.text).toContain(
				'Chú thích:\n{1} Dịch gượng từ “boy” trong tiếng Anh thường dùng với nghĩa “cậu con trai” nhưng nhiều người Mỹ lại dùng để gọi người da đen bất kể còn trẻ hay đã già, ra ý khinh miệt.'
			);
			// No duplicate empty "@@ Chú thích" chapter header
			expect(result.text).not.toContain('@@ Chú thích');
		});

		it('17. discovers un-spined Notes.xhtml via href links and handles Notes.xhtml appearing before chapters in spine', async () => {
			// Case A: Notes.xhtml exists in archive/manifest but is omitted from <spine>
			const unspinedZip = createSampleEpubZip(
				[
					{
						id: 'ch1',
						href: 'Text/CH001.xhtml',
						content:
							'<p>Từ ngữ đặc biệt<a id="b1" href="../Text/Notes.xhtml#n1"><sup>[1]</sup></a> trong chương.</p>'
					},
					{
						id: 'notes',
						href: 'Text/Notes.xhtml',
						content:
							'<p id="n1"><a href="../Text/CH001.xhtml#b1"><sup>[1]</sup></a> Giải thích ở file ngoài spine.</p>'
					}
				],
				{ spineIds: ['ch1'] }
			);

			const unspinedRes = await extractEpubToTxt(unspinedZip);
			expect(unspinedRes.text).toContain('Từ ngữ đặc biệt{1} trong chương.');
			expect(unspinedRes.text).toContain('Chú thích:\n{1} Giải thích ở file ngoài spine.');

			// Case B: Notes.xhtml appears BEFORE CH002.xhtml in <spine>
			const notesFirstZip = createSampleEpubZip(
				[
					{
						id: 'notes',
						href: 'Text/Notes.xhtml',
						content:
							'<p id="n1"><a href="../Text/CH002.xhtml#b1"><sup>[1]</sup></a> Chú thích đặt đầu spine.</p>'
					},
					{
						id: 'ch2',
						href: 'Text/CH002.xhtml',
						content:
							'<p>Đoạn văn có chú thích<a id="b1" href="../Text/Notes.xhtml#n1"><sup>[1]</sup></a> ở sau.</p>'
					}
				],
				{ spineIds: ['notes', 'ch2'] }
			);

			const notesFirstRes = await extractEpubToTxt(notesFirstZip);
			expect(notesFirstRes.text).toContain('Đoạn văn có chú thích{1} ở sau.');
			expect(notesFirstRes.text).toContain('Chú thích:\n{1} Chú thích đặt đầu spine.');
		});

		it('18. never drops non-footnote content in Notes.xhtml (plain notes or mixed prose + footnotes)', async () => {
			// Case A: Notes.xhtml has plain text without recognized footnotes
			const plainNotesZip = createSampleEpubZip([
				{
					id: 'ch1',
					href: 'Text/CH001.xhtml',
					content: '<h1>Chương 1</h1><p>Nội dung chính.</p>'
				},
				{
					id: 'notes',
					href: 'Text/Notes.xhtml',
					content:
						'<h1>Ghi chú của dịch giả</h1><p>Toàn bộ ghi chú dạng đoạn văn tự do không đánh số phải được giữ nguyên.</p>'
				}
			]);

			const plainRes = await extractEpubToTxt(plainNotesZip);
			expect(plainRes.text).toContain('@@ Ghi chú của dịch giả');
			expect(plainRes.text).toContain(
				'Toàn bộ ghi chú dạng đoạn văn tự do không đánh số phải được giữ nguyên.'
			);

			// Case B: Notes.xhtml has both extracted footnotes AND extra non-footnote commentary
			const mixedNotesZip = createSampleEpubZip([
				{
					id: 'ch1',
					href: 'Text/CH001.xhtml',
					content: '<p>Chi tiết<a id="b1" href="../Text/Notes.xhtml#n1"><sup>[1]</sup></a>.</p>'
				},
				{
					id: 'notes',
					href: 'Text/Notes.xhtml',
					content: `
						<h1>Chú thích</h1>
						<p id="n1"><a href="../Text/CH001.xhtml#b1"><sup>[1]</sup></a> Chú thích số một.</p>
						<p>Bình luận bổ sung cuối sách không phải footnote đánh số.</p>
					`
				}
			]);

			const mixedRes = await extractEpubToTxt(mixedNotesZip);
			expect(mixedRes.text).toContain('Chi tiết{1}.');
			expect(mixedRes.text).toContain('Bình luận bổ sung cuối sách không phải footnote đánh số.');
			expect(mixedRes.text).toContain('Chú thích:\n{1} Chú thích số một.');
		});

		it('19. applies both tool-standard structures and external list/div footnotes on external EPUBs without akhademik meta', async () => {
			const zip = createSampleEpubZip([
				{
					id: 'c1',
					href: 'c1.xhtml',
					content: `
						<h1>Chương 1</h1>
						<div class="poem"><p>Thơ theo chuẩn tool</p></div>
						<p>Chú thích kiểu tool<a class="noteref" href="endnotes.xhtml#fn1"><sup>1</sup></a> và kiểu ngoài<sup><a id="ref2" href="endnotes.xhtml#ftn2">2</a></sup>.</p>
					`
				},
				{
					id: 'endnotes',
					href: 'endnotes.xhtml',
					content: `
						<aside epub:type="footnote" id="fn1" class="note"><p><a class="notenum" href="c1.xhtml">1.</a> Nội dung chuẩn tool.</p></aside>
						<ol class="footnotes">
							<li id="ftn2"><p>Nội dung trong thẻ li có link quay lại. <a href="c1.xhtml#ref2">[Quay lại]</a></p></li>
						</ol>
					`
				}
			]);

			const result = await extractEpubToTxt(zip);
			expect(result.text).toContain('[poem]\nThơ theo chuẩn tool\n[/poem]');
			expect(result.text).toContain('Chú thích kiểu tool{1} và kiểu ngoài{2}.');
			expect(result.text).toContain(
				'Chú thích:\n{1} Nội dung chuẩn tool.\n{2} Nội dung trong thẻ li có link quay lại.'
			);
			expect(result.text).not.toContain('[Quay lại]');
		});

		it('20. converts external EPUBs exceeding 5,000 entries (e.g. 6,000+ chapters) cleanly under the 30,000 limit', async () => {
			const count = 6000;
			const chapters = Array.from({ length: count }, (_, idx) => ({
				id: `c${idx + 1}`,
				href: `Text/c${idx + 1}.xhtml`,
				content: `<p>Chương ${idx + 1}</p>`
			}));
			const zip = createSampleEpubZip(chapters);
			const result = await extractEpubToTxt(zip);

			expect(result.chapterCount).toBe(count);
			expect(result.text).toContain('Chương 1');
			expect(result.text).toContain(`Chương ${count}`);
		}, 15000);
	});

	describe('extractEpubMedia — Font, Image & Media ZIP Extraction', () => {
		it('extracts embedded fonts, images, and audio/video flat into ZIP while skipping XHTML/CSS/OPF/META-INF', async () => {
			const zip = new JSZip();
			zip.file('mimetype', 'application/epub+zip');
			zip.file(
				'META-INF/container.xml',
				`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
			);
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Sách Có Media</dc:title></metadata><manifest></manifest><spine></spine></package>`
			);
			zip.file('OEBPS/Styles/main.css', 'body { font-family: abc; }');
			zip.file('OEBPS/Text/chap1.xhtml', '<html><body><p>Hi</p></body></html>');

			const ttfBytes = new Uint8Array([0x00, 0x01, 0x00, 0x00, 0x00, 0x10]);
			const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
			const mp3Bytes = new Uint8Array([0x49, 0x44, 0x33, 0x03]);
			zip.file('OEBPS/Fonts/abc.ttf', ttfBytes);
			zip.file('OEBPS/Images/ahh.jpg', jpgBytes);
			zip.file('OEBPS/Audio/theme.mp3', mp3Bytes);

			const res = await extractEpubMedia(zip);
			expect(res.fileName).toBe('sach-co-media-media.zip');
			expect(res.fontCount).toBe(1);
			expect(res.imageCount).toBe(1);
			expect(res.otherMediaCount).toBe(1);
			expect(res.totalCount).toBe(3);
			expect(res.extractedFiles.sort()).toEqual(['abc.ttf', 'ahh.jpg', 'theme.mp3']);

			const outZip = await JSZip.loadAsync(await res.zipBlob.arrayBuffer());
			expect(Object.keys(outZip.files).sort()).toEqual(['abc.ttf', 'ahh.jpg', 'theme.mp3']);
			const extractedTtf = await outZip.file('abc.ttf')!.async('uint8array');
			const extractedJpg = await outZip.file('ahh.jpg')!.async('uint8array');
			expect(extractedTtf).toEqual(ttfBytes);
			expect(extractedJpg).toEqual(jpgBytes);
		});

		it('deduplicates colliding media filenames from different EPUB directories and de-obfuscates IDPF fonts', async () => {
			const uid = 'urn:uuid:11112222-3333-4444-5555-666677778888';
			const rawOtfo = new Uint8Array(2000);
			rawOtfo[0] = 0x4f;
			rawOtfo[1] = 0x54;
			rawOtfo[2] = 0x54;
			rawOtfo[3] = 0x4f; // 'OTTO'
			const scrambled = deobfuscateIdpfFont(rawOtfo, uid);
			expect(isValidFontMagic(scrambled)).toBe(false);

			const zip = new JSZip();
			zip.file('mimetype', 'application/epub+zip');
			zip.file(
				'META-INF/container.xml',
				`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
			);
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Book Font</dc:title><dc:identifier id="uid">${uid}</dc:identifier></metadata><manifest></manifest><spine></spine></package>`
			);
			zip.file('OEBPS/Fonts/abc.otf', scrambled);
			zip.file('OEBPS/Images/ch1/photo.png', new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
			zip.file('OEBPS/Images/ch2/photo.png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x01]));

			const res = await extractEpubMedia(zip);
			expect(res.deobfuscatedFontCount).toBe(1);
			expect(res.imageCount).toBe(2);
			expect(res.extractedFiles).toContain('abc.otf');
			expect(res.extractedFiles).toContain('photo.png');
			expect(res.extractedFiles).toContain('photo-2.png');

			const outZip = await JSZip.loadAsync(await res.zipBlob.arrayBuffer());
			const restoredFont = await outZip.file('abc.otf')!.async('uint8array');
			expect(isValidFontMagic(restoredFont)).toBe(true);
		});

		it('throws a clear message when EPUB contains no embedded fonts or media files', async () => {
			const zip = new JSZip();
			zip.file('mimetype', 'application/epub+zip');
			zip.file(
				'META-INF/container.xml',
				`<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>`
			);
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0"?><package><metadata></metadata><manifest></manifest><spine></spine></package>`
			);
			zip.file('OEBPS/chap1.xhtml', '<html><body><p>Văn bản thuần.</p></body></html>');

			await expect(extractEpubMedia(zip)).rejects.toThrow(
				'File EPUB này không chứa font hay tệp media nào để trích xuất.'
			);
		});
	});

	describe('SVG Line Breaker reverse extraction', () => {
		it('extracts standalone line-breaker-1..15 back to ___ and keeps <p>___</p> inside blocks without converting nested SVGs', () => {
			const html = [
				'<body>',
				'<h1 class="main-chap center">Chương 1</h1>',
				'<p>Đoạn mở.</p>',
				'<div class="line-breaker-1" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28"><line x1="0" y1="14" x2="112" y2="14"/></svg></div>',
				'<p class="has-dropcap"><span class="dropcap">K</span>hi qua dòng kẻ.</p>',
				'<div class="letter">',
				'  <p>Dòng thư 1</p>',
				'  <p>___</p>',
				'  <div class="line-breaker-6" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28"></svg></div>',
				'  <p>Dòng thư 2</p>',
				'</div>',
				'<div class="poem">',
				'  <p>Thơ 1</p>',
				'  <p>___</p>',
				'  <div class="line-breaker-10" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28"></svg></div>',
				'  <p>Thơ 2</p>',
				'</div>',
				'<div class="letter-box">',
				'  <p>Trong khung 1</p>',
				'  <p>___</p>',
				'  <div class="line-breaker-15" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28"></svg></div>',
				'  <p>Trong khung 2</p>',
				'</div>',
				'<section class="center-page"><div class="center-page-content">',
				'  <p>Đề tặng</p>',
				'  <div class="line-breaker-11" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28"></svg></div>',
				'  <p>Cuối trang</p>',
				'</div></section>',
				'</body>'
			].join('\n');

			const txt = htmlToCleanText(html);
			expect(txt).toContain('Đoạn mở.\n\n___\n\nKhi qua dòng kẻ.');
			expect(txt).toContain('[letter]\nDòng thư 1\n___\nDòng thư 2\n[/letter]');
			expect(txt).toContain('[poem]\nThơ 1\n___\nThơ 2\n[/poem]');
			expect(txt).toContain('[letter-box]\nTrong khung 1\n___\nTrong khung 2\n[/letter-box]');
			expect(txt).toContain('[new:center]\nĐề tặng\n\n___\n\nCuối trang\n[/new]');
			// Nested line-breaker-* divs inside letter/poem/letter-box are ignored; center-page keeps its standalone ___
			expect(txt.match(/^___$/gm)?.length).toBe(5);
		});

		it('recovers @@! and @! for no-toc headings stripped during packing by matching against nav.xhtml TOC', async () => {
			const { parseTxtToChapters } = await import('../src/lib/epub-packer/parser/txt-parser');
			const { buildEpubBlob } = await import('../src/lib/epub-packer/epub-packer');

			const rawTxt = [
				'@@ Chương 1: Công Khai',
				'@! Mục Ẩn Trong Chương',
				'@ Mục Hiện Trong Mục Lục',
				'@@! Tiêu Đề H1 Ẩn',
				'Nội dung đoạn văn.'
			].join('\n');

			const { assignSequentialChapterIds } =
				await import('../src/lib/epub-packer/parser/epub-chapter-utils');
			const chapters = assignSequentialChapterIds(parseTxtToChapters(rawTxt));
			const blob = await buildEpubBlob(
				{ title: 'No-TOC Roundtrip', author: 'Tester' },
				chapters,
				undefined,
				false
			);
			const zip = await JSZip.loadAsync(await blob.arrayBuffer());
			const extracted = await extractEpubToTxt(zip);

			expect(extracted.text).toContain('@@ Chương 1: Công Khai');
			expect(extracted.text).toContain('@! Mục Ẩn Trong Chương');
			expect(extracted.text).toContain('@ Mục Hiện Trong Mục Lục');
			expect(extracted.text).toContain('@@! Tiêu Đề H1 Ẩn');
		});

		it('does NOT misclassify real headings as @@! or @! on external EPUBs and skips external jacket pages', async () => {
			const zip = new JSZip();
			zip.file('mimetype', 'application/epub+zip');
			zip.file(
				'META-INF/container.xml',
				'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
			);
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?>
				<package xmlns="http://www.idpf.org/opf/2007/opf" version="3.0" unique-identifier="uid">
					<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
						<dc:title>External EPUB</dc:title>
						<dc:creator>External Author</dc:creator>
						<dc:identifier id="uid">ext-1</dc:identifier>
					</metadata>
					<manifest>
						<item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/>
						<item id="j" href="text/jacket.xhtml" media-type="application/xhtml+xml"/>
						<item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
					</manifest>
					<spine>
						<itemref idref="j"/>
						<itemref idref="c1"/>
					</spine>
				</package>`
			);
			zip.file(
				'OEBPS/nav.xhtml',
				`<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
					<body><nav epub:type="toc"><ol>
						<li><a href="text/c1.xhtml">Chương 1</a></li>
						<li><a href="text/c1.xhtml#sec2">1. Phần Hai</a></li>
					</ol></nav></body>
				</html>`
			);
			zip.file(
				'OEBPS/text/jacket.xhtml',
				'<html xmlns="http://www.w3.org/1999/xhtml"><head><link rel="stylesheet" href="../styles/jacket.css"/></head><body><div class="jacket-1"><p class="title">External EPUB</p><p class="author">External Author</p></div></body></html>'
			);
			const nfdTitle = 'Tiê\u0301ng Viê\u0323t';
			zip.file(
				'OEBPS/text/c1.xhtml',
				`<html xmlns="http://www.w3.org/1999/xhtml"><body>
					<h1>Chương 1: Khởi đầu</h1>
					<section id="sec2"><h2>Phần Hai</h2></section>
					<h2><a id="a3"></a>Mục Ba<br/>Phụ Đề</h2>
					<h2>${nfdTitle}</h2>
					<p>Nội dung truyện thật.</p>
				</body></html>`
			);

			const extracted = await extractEpubToTxt(zip);
			expect(extracted.text).not.toContain('[info]');
			expect(extracted.text).not.toContain('External Author');
			expect(extracted.text).toContain('@@ Chương 1: Khởi đầu');
			expect(extracted.text).toContain('@ Phần Hai');
			expect(extracted.text).toContain('@ Mục Ba Phụ Đề');
			expect(extracted.text).toContain('@ Tiếng Việt');
			expect(extracted.text).not.toContain('@@!');
			expect(extracted.text).not.toContain('@!');
		});

		it('does NOT drop an external EPUB chapter that happens to use <div class="jacket-1">', async () => {
			const zip = new JSZip();
			zip.file('mimetype', 'application/epub+zip');
			zip.file(
				'META-INF/container.xml',
				'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
			);
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?>
				<package xmlns="http://www.idpf.org/opf/2007/opf" version="3.0" unique-identifier="uid">
					<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
						<dc:title>External Jacket Class Chapter</dc:title>
						<dc:identifier id="uid">ext-jacket-cls</dc:identifier>
					</metadata>
					<manifest>
						<item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
						<item id="c2" href="text/c2.xhtml" media-type="application/xhtml+xml"/>
					</manifest>
					<spine>
						<itemref idref="c1"/>
						<itemref idref="c2"/>
					</spine>
				</package>`
			);
			zip.file(
				'OEBPS/text/c1.xhtml',
				'<html xmlns="http://www.w3.org/1999/xhtml"><body><div class="jacket-1"><h1>Chương 1</h1><p>Nội dung chương đầu tiên không được phép bị mất.</p></div></body></html>'
			);
			zip.file(
				'OEBPS/text/c2.xhtml',
				'<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Chương 2</h1><p>Nội dung chương thứ hai.</p></body></html>'
			);

			const extracted = await extractEpubToTxt(zip);
			expect(extracted.text).toContain('@@ Chương 1');
			expect(extracted.text).toContain('Nội dung chương đầu tiên không được phép bị mất.');
			expect(extracted.text).toContain('@@ Chương 2');
			expect(extracted.text).toContain('Nội dung chương thứ hai.');
		});

		it('extracts [info] cleanly and stays idempotent across 3 TXT <-> EPUB round-trips via EpubState', async () => {
			const { EpubState } = await import('../src/lib/epub-packer/epub-state.svelte');
			const fetchSpy = vi
				.spyOn(globalThis, 'fetch')
				.mockImplementation(async () => new Response(new Blob(['mock-font']), { status: 200 }));

			let currentTxt = [
				'@@ Chương 1: Bắt Đầu',
				'@! Mục Ẩn Trong Chương',
				'@ Mục Hiện Trong TOC',
				'Đoạn văn thứ nhất.',
				'___',
				'Đoạn văn sau đường kẻ.'
			].join('\n');

			const outputs: string[] = [];

			try {
				for (let round = 0; round < 3; round++) {
					const state = new EpubState();
					const file = new File([currentTxt], 'sach-thu-nghiem.txt', { type: 'text/plain' });
					await state.source.handleFile(file);

					if (round === 0) {
						// No [info] in initial TXT: jacket fields stay blank without errors
						expect(state.jacket.originalTitle).toBe('');
						expect(state.jacket.translator).toBe('');
						expect(state.jacket.distributor).toBe('');

						state.metadata.title = 'Mật Mã Da Vinci';
						state.metadata.author = 'Dan Brown';
						state.metadata.publisher = '1980 Books';
						state.jacket.originalTitle = 'The Da Vinci Code';
						state.jacket.translator = 'Đỗ Thu Hà';
						state.jacket.distributor = 'NXB Văn hóa Thông tin';
						state.jacket.jacketTemplateId = 10;
					} else {
						// On rounds 2 & 3, metadata & jacket must be auto-populated from [info]...[/info]
						expect(state.metadata.title).toBe('Mật Mã Da Vinci');
						expect(state.metadata.author).toBe('Dan Brown');
						expect(state.metadata.publisher).toBe('1980 Books');
						expect(state.jacket.originalTitle).toBe('The Da Vinci Code');
						expect(state.jacket.translator).toBe('Đỗ Thu Hà');
						expect(state.jacket.distributor).toBe('NXB Văn hóa Thông tin');
					}

					await state.processEpub();
					expect(state.epubBlob).toBeTruthy();

					const zip = await JSZip.loadAsync(await state.epubBlob!.arrayBuffer());
					const extracted = await extractEpubToTxt(zip);
					outputs.push(extracted.text);
					currentTxt = extracted.text;
				}
			} finally {
				fetchSpy.mockRestore();
			}

			expect(outputs[0]).toContain('[info]');
			expect(outputs[0]).toContain('Tên sách: Mật Mã Da Vinci');
			expect(outputs[0]).toContain('Tên gốc: The Da Vinci Code');
			expect(outputs[0]).toContain('Tác giả: Dan Brown');
			expect(outputs[0]).toContain('Dịch giả: Đỗ Thu Hà');
			expect(outputs[0]).toContain('Nhà xuất bản: 1980 Books');
			expect(outputs[0]).toContain('Nhà phát hành: NXB Văn hóa Thông tin');
			expect(outputs[0]).toContain('[/info]');
			expect(outputs[0]).toContain('@@ Chương 1: Bắt Đầu');
			expect(outputs[0]).toContain('@! Mục Ẩn Trong Chương');
			expect(outputs[0]).toContain('@ Mục Hiện Trong TOC');
			expect(outputs[0]).toContain('___');

			// Round 2 and Round 3 must remain byte-for-byte identical to Round 1 (no info duplication)
			expect(outputs[1]).toBe(outputs[0]);
			expect(outputs[2]).toBe(outputs[0]);
		}, 30000);

		it('handles partial optional fields in [info] (e.g. only distributor without publisher) cleanly across round-trip', async () => {
			const { EpubState } = await import('../src/lib/epub-packer/epub-state.svelte');
			const fetchSpy = vi
				.spyOn(globalThis, 'fetch')
				.mockImplementation(async () => new Response(new Blob(['mock-font']), { status: 200 }));

			const partialTxt = [
				'[info]',
				'Tác giả: Albert Camus',
				'Nhà phát hành: Nhã Nam',
				'Dòng ghi chú tự do *không* lỗi',
				'[/info]',
				'',
				'@@ Chương 1',
				'Nội dung mở đầu.'
			].join('\n');

			try {
				const state = new EpubState();
				await state.source.handleFile(
					new File([partialTxt], 'nguoi-dung.txt', { type: 'text/plain' })
				);
				expect(state.source.parseIsError).toBe(false);
				expect(state.source.parseWarnings).toEqual([]);
				expect(state.metadata.author).toBe('Albert Camus');
				expect(state.jacket.distributor).toBe('Nhã Nam');
				expect(state.metadata.publisher).toBe('');
				expect(state.jacket.originalTitle).toBe('');
				expect(state.jacket.translator).toBe('');

				state.jacket.jacketTemplateId = 5;
				await state.processEpub();
				const zip = await JSZip.loadAsync(await state.epubBlob!.arrayBuffer());
				const extracted = await extractEpubToTxt(zip);

				expect(extracted.text).toContain('[info]');
				expect(extracted.text).toContain('Tác giả: Albert Camus');
				expect(extracted.text).toContain('Nhà phát hành: Nhã Nam');
				expect(extracted.text).not.toContain('Nhà xuất bản:');
				expect(extracted.text).toContain('[/info]');
			} finally {
				fetchSpy.mockRestore();
			}
		}, 15000);

		it('preserves quotes and long values in [info] and omits default Khuyết danh author on round-trip', async () => {
			const { EpubState } = await import('../src/lib/epub-packer/epub-state.svelte');
			const fetchSpy = vi
				.spyOn(globalThis, 'fetch')
				.mockImplementation(async () => new Response(new Blob(['mock-font']), { status: 200 }));

			const longTitle = `"Tôi & Em" - Tập 1 ${'X'.repeat(110)}`; // >= 120 chars with leading quote
			const longAuthor = 'Nguyễn Văn A '.repeat(9).trim(); // >= 100 chars

			try {
				// 1. Explicit [info] with quotes and long values survives round-trip intact
				const state1 = new EpubState();
				const infoTxt = [
					'[info]',
					`Tên sách: ${longTitle}`,
					`Tác giả: ${longAuthor}`,
					'Tên gốc: Lập trình C#',
					'[/info]',
					'',
					'@@ Chương 1',
					'Nội dung thử.'
				].join('\n');
				await state1.source.handleFile(new File([infoTxt], 'sach.txt', { type: 'text/plain' }));
				expect(state1.metadata.title).toBe(longTitle);
				expect(state1.metadata.author).toBe(longAuthor);
				expect(state1.jacket.originalTitle).toBe('Lập trình C#');

				await state1.processEpub();
				const zip1 = await JSZip.loadAsync(await state1.epubBlob!.arrayBuffer());
				const extracted1 = await extractEpubToTxt(zip1);
				expect(extracted1.text).toContain(`Tên sách: ${longTitle}`);
				expect(extracted1.text).toContain(`Tác giả: ${longAuthor}`);
				expect(extracted1.text).toContain('Tên gốc: Lập trình C#');

				// 2. TXT without [info] / without author does not emit default "Tác giả: Khuyết danh"
				const state2 = new EpubState();
				const bareTxt = '@@ Chương 1\nNội dung không có info.';
				await state2.source.handleFile(
					new File([bareTxt], 'truyen-ngan.txt', { type: 'text/plain' })
				);
				expect(state2.metadata.author).toBe('');
				await state2.processEpub();

				const zip2 = await JSZip.loadAsync(await state2.epubBlob!.arrayBuffer());
				const extracted2 = await extractEpubToTxt(zip2);
				expect(extracted2.text).toContain('[info]');
				expect(extracted2.text).toContain('Tên sách: Truyen Ngan');
				expect(extracted2.text).not.toContain('Tác giả: Khuyết danh');

				// Reloading extracted2 keeps author empty instead of promoting fallback to real data
				const state3 = new EpubState();
				await state3.source.handleFile(
					new File([extracted2.text], 'truyen-ngan.txt', { type: 'text/plain' })
				);
				expect(state3.metadata.author).toBe('');
			} finally {
				fetchSpy.mockRestore();
			}
		}, 20000);

		it('decodes &Dagger;/&dagger;/&Prime;, splits bold across <br>, escapes @ Nam prose, and preserves [Vol] Two [End] originalTitle', async () => {
			const { EpubState } = await import('../src/lib/epub-packer/epub-state.svelte');
			const { parseTxtToChapters } =
				await import('../src/lib/epub-packer/parser/epub-source-parser');
			const fetchSpy = vi
				.spyOn(globalThis, 'fetch')
				.mockImplementation(async () => new Response(new Blob(['mock-font']), { status: 200 }));

			try {
				// 1. External EPUB with &Dagger;, &dagger;, &Prime;, <b>...<br/>...</b>, and <p>@ Nam</p>
				const zip = new JSZip();
				zip.file('mimetype', 'application/epub+zip');
				zip.file(
					'META-INF/container.xml',
					'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
				);
				zip.file(
					'OEBPS/content.opf',
					`<?xml version="1.0" encoding="utf-8"?>
					<package xmlns="http://www.idpf.org/opf/2007/opf" version="3.0" unique-identifier="uid">
						<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
							<dc:title>External Fixes</dc:title>
							<dc:identifier id="uid">ext-fixes</dc:identifier>
						</metadata>
						<manifest>
							<item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
						</manifest>
						<spine><itemref idref="c1"/></spine>
					</package>`
				);
				zip.file(
					'OEBPS/text/c1.xhtml',
					`<html xmlns="http://www.w3.org/1999/xhtml"><body>
						<h1>Chương 1</h1>
						<p>Ký hiệu &dagger; và &Dagger; và &prime;&Prime;.</p>
						<p><b>Dòng một<br/>Dòng hai</b></p>
						<p>@ Nam</p>
						<p>~ Trích dẫn giả</p>
						<p>###</p>
					</body></html>`
				);

				const extracted = await extractEpubToTxt(zip);
				expect(extracted.text).toContain('Ký hiệu † và ‡ và ′″.');
				expect(extracted.text).toContain('*Dòng một*\n*Dòng hai*');
				expect(extracted.text).toContain('\\@ Nam');
				expect(extracted.text).toContain('\\~ Trích dẫn giả');
				expect(extracted.text).toContain('\\###');

				// Re-packing the extracted TXT keeps @ Nam, ~ Trích dẫn giả, and ### as <p>, not headings/breaks
				const repacked = parseTxtToChapters(extracted.text, {}, 'External Fixes');
				expect(repacked).toHaveLength(1);
				expect(repacked[0].html).toContain('<p>@ Nam</p>');
				expect(repacked[0].html).toContain('<p>~ Trích dẫn giả</p>');
				expect(repacked[0].html).toContain('<p>###</p>');
				expect(repacked[0].html).toContain('<b>Dòng một</b>');
				expect(repacked[0].html).toContain('<b>Dòng hai</b>');

				// 2. Bracketed originalTitle on both template 1 (16/17) and template 10 (brackets) + quoted TOC heading
				for (const templateId of [1, 10]) {
					const state = new EpubState();
					const txt = [
						'[info]',
						'Tên sách: "Tôi & Em"',
						'Tên gốc: [Vol] Two [End]',
						'[/info]',
						'',
						'@@ "Mở Đầu"',
						'@ "ăn cơm"',
						'Nội dung.'
					].join('\n');
					await state.source.handleFile(new File([txt], 'test.txt', { type: 'text/plain' }));
					state.jacket.jacketTemplateId = templateId;
					await state.processEpub();

					const packedZip = await JSZip.loadAsync(await state.epubBlob!.arrayBuffer());
					const navXml = await packedZip.file('OEBPS/nav.xhtml')!.async('string');
					expect(navXml).toContain('&quot;ăn cơm&quot;');
					expect(navXml).not.toContain('&amp;quot;');

					const roundTrip = await extractEpubToTxt(packedZip);
					expect(roundTrip.text).toContain('Tên gốc: [Vol] Two [End]');
					expect(roundTrip.text).toContain('@ "ăn cơm"');
				}
			} finally {
				fetchSpy.mockRestore();
			}
		}, 20000);

		it('keeps TOC entries with &, <, >, straight quotes across 3 TXT <-> EPUB round-trips', async () => {
			const { EpubState } = await import('../src/lib/epub-packer/epub-state.svelte');
			const fetchSpy = vi
				.spyOn(globalThis, 'fetch')
				.mockImplementation(async () => new Response(new Blob(['mock-font']), { status: 200 }));

			let currentTxt = [
				'@@ Tom & Jerry',
				"@ O'Neil & <Bạn>",
				'@ "ăn cơm" > "uống trà"',
				'Nội dung mở đầu.'
			].join('\n');

			try {
				for (let round = 0; round < 3; round++) {
					const state = new EpubState();
					await state.source.handleFile(
						new File([currentTxt], 'toc-special.txt', { type: 'text/plain' })
					);
					await state.processEpub();
					expect(state.epubBlob).toBeTruthy();

					const zip = await JSZip.loadAsync(await state.epubBlob!.arrayBuffer());
					const navXml = await zip.file('OEBPS/nav.xhtml')!.async('string');
					const tocNcx = await zip.file('OEBPS/toc.ncx')!.async('string');

					expect(navXml).toContain('Tom &amp; Jerry');
					expect(navXml).toContain('O&apos;Neil &amp; &lt;Bạn&gt;');
					expect(navXml).toContain('&quot;ăn cơm&quot; &gt; &quot;uống trà&quot;');
					expect(navXml).not.toContain('&amp;amp;');
					expect(navXml).not.toContain('&amp;quot;');

					expect(tocNcx).toContain('Tom &amp; Jerry');
					expect(tocNcx).toContain('O&apos;Neil &amp; &lt;Bạn&gt;');
					expect(tocNcx).toContain('&quot;ăn cơm&quot; &gt; &quot;uống trà&quot;');

					const extracted = await extractEpubToTxt(zip);
					expect(extracted.text).toContain('@@ Tom & Jerry');
					expect(extracted.text).toContain("@ O'Neil & <Bạn>");
					expect(extracted.text).toContain('@ "ăn cơm" > "uống trà"');
					expect(extracted.text).not.toContain('@@!');
					expect(extracted.text).not.toContain('@!');

					currentTxt = extracted.text;
				}
			} finally {
				fetchSpy.mockRestore();
			}
		}, 30000);

		it('decodes &scaron;/&Scaron; and escapes literal syntax inside div.poem and div.letter without escaping generated tags', async () => {
			const { parseTxtToChapters, validateTxtSyntax } =
				await import('../src/lib/epub-packer/parser/epub-source-parser');

			const zip = new JSZip();
			zip.file('mimetype', 'application/epub+zip');
			zip.file(
				'META-INF/container.xml',
				'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
			);
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?>
				<package xmlns="http://www.idpf.org/opf/2007/opf" version="3.0" unique-identifier="uid">
					<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
						<dc:title>Poem Letter Escape</dc:title>
						<dc:identifier id="uid">poem-letter-esc</dc:identifier>
					</metadata>
					<manifest>
						<item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
					</manifest>
					<spine><itemref idref="c1"/></spine>
				</package>`
			);
			zip.file(
				'OEBPS/text/c1.xhtml',
				`<html xmlns="http://www.w3.org/1999/xhtml"><body>
					<h1>Chương 1: &Scaron;koda &amp; &scaron;</h1>
					<div class="poem">
						<p>&gt; 10 người</p>
						<p>~ ngã ba</p>
						<p>@! ẩn trong thơ</p>
						<p>[M] ặt trời</p>
						<p>[&quot;A] nh đã đến</p>
						<p>[1] Giải nghĩa</p>
						<p>[new]</p>
					</div>
					<div class="letter">
						<h2 class="no-toc">Thư gửi bạn</h2>
						<p>&gt; 10 người</p>
						<p>~ ngã</p>
						<p>@! ẩn trong thư</p>
						<p>[M] ặt trăng</p>
						<p>[1] Giải nghĩa</p>
						<p>[poem]</p>
						<p>[info]</p>
						<p>[hinh-chap1.2.4]</p>
						<blockquote><p>Trích dẫn thật</p><footer>Người viết</footer></blockquote>
						<div class="poem"><p>Thơ lồng thật</p></div>
					</div>
				</body></html>`
			);

			const extracted = await extractEpubToTxt(zip);
			expect(extracted.text).toContain('@@ Chương 1: Škoda & š');

			// Literal colliding lines in [poem] & [letter] must be escaped
			expect(extracted.text).toContain('\\> 10 người');
			expect(extracted.text).toContain('\\~ ngã ba');
			expect(extracted.text).toContain('\\@! ẩn trong thơ');
			expect(extracted.text).toContain('\\[M] ặt trời');
			expect(extracted.text).toContain('\\["A] nh đã đến');
			expect(extracted.text).toContain('\\[1] Giải nghĩa');
			expect(extracted.text).toContain('\\[new]');
			expect(extracted.text).toContain('\\~ ngã');
			expect(extracted.text).toContain('\\@! ẩn trong thư');
			expect(extracted.text).toContain('\\[M] ặt trăng');
			expect(extracted.text).toContain('\\[poem]');
			expect(extracted.text).toContain('\\[info]');
			expect(extracted.text).toContain('\\[hinh-chap1.2.4]');

			// Structural tags generated by converter must NOT be escaped
			expect(extracted.text).toContain('[poem]\n\\> 10 người');
			expect(extracted.text).toContain('[letter]\n@! Thư gửi bạn\n\n\\> 10 người');
			expect(extracted.text).toContain('~ Trích dẫn thật\n> Người viết');
			expect(extracted.text).toContain('[poem]\nThơ lồng thật\n[/poem]');

			// Re-validating and re-parsing must pass cleanly and keep original literal text without backslashes
			const validation = validateTxtSyntax(extracted.text);
			expect(validation.isValid).toBe(true);
			expect(validation.errors).toEqual([]);

			const chapters = parseTxtToChapters(extracted.text, {}, 'Poem Letter Escape');
			expect(chapters).toHaveLength(1);
			const html = chapters[0].html;
			expect(html).toContain('<p>&gt; 10 người</p>');
			expect(html).toContain('<p>~ ngã ba</p>');
			expect(html).toContain('<p>@! ẩn trong thơ</p>');
			expect(html).toContain('<p>[M] ặt trời</p>');
			expect(html).toContain('<p>[&quot;A] nh đã đến</p>');
			expect(html).toContain('<p>[1] Giải nghĩa</p>');
			expect(html).toContain('<p>[new]</p>');
			expect(html).toContain('<p>[poem]</p>');
			expect(html).toContain('<p>[info]</p>');
			expect(html).toContain('<h2 class="side-chap center no-toc">Thư gửi bạn</h2>');
			expect(html).toContain(
				'<blockquote class="center"><p>Trích dẫn thật</p><footer>Người viết</footer></blockquote>'
			);
			expect(html).toContain('<div class="poem">\n  <p>Thơ lồng thật</p>\n</div>');
		});

		it('escapes literal !D prose and forces @@! / @! inside div.letter on external EPUBs', async () => {
			const { parseTxtToChapters, validateTxtSyntax } =
				await import('../src/lib/epub-packer/parser/epub-source-parser');

			const zip = new JSZip();
			zip.file('mimetype', 'application/epub+zip');
			zip.file(
				'META-INF/container.xml',
				'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
			);
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?>
				<package xmlns="http://www.idpf.org/opf/2007/opf" version="3.0" unique-identifier="uid">
					<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
						<dc:title>External Letter Headings</dc:title>
						<dc:identifier id="uid">ext-letter-h</dc:identifier>
					</metadata>
					<manifest>
						<item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
					</manifest>
					<spine><itemref idref="c1"/></spine>
				</package>`
			);
			zip.file(
				'OEBPS/text/c1.xhtml',
				`<html xmlns="http://www.w3.org/1999/xhtml"><body>
					<h1>Chương 1</h1>
					<p>!D chữ thường</p>
					<p>!Đi đâu đấy</p>
					<div class="poem"><p>!D trong thơ</p></div>
					<div class="letter">
						<h1>Tiêu đề H1 trong thư</h1>
						<h2 class="left">Tiêu đề H2 trong thư</h2>
						<h3>Tiêu đề H3 trong thư</h3>
						<p>!D trong thư</p>
					</div>
				</body></html>`
			);

			const extracted = await extractEpubToTxt(zip);
			expect(extracted.text).toContain('\\!D chữ thường');
			expect(extracted.text).toContain('!Đi đâu đấy');
			expect(extracted.text).not.toContain('\\!Đi đâu đấy');
			expect(extracted.text).toContain('\\!D trong thơ');
			expect(extracted.text).toContain('\\!D trong thư');

			// Headings inside [letter] must always be forced to @@! / @! (never @@ or @)
			expect(extracted.text).toContain('@@! Tiêu đề H1 trong thư');
			expect(extracted.text).toContain('@!t Tiêu đề H2 trong thư');
			expect(extracted.text).toContain('@! Tiêu đề H3 trong thư');

			const validation = validateTxtSyntax(extracted.text);
			expect(validation.isValid).toBe(true);
			expect(validation.errors).toEqual([]);
			expect(validation.warnings).toEqual([]);

			const repacked = parseTxtToChapters(extracted.text, {}, 'External Letter Headings');
			expect(repacked).toHaveLength(1);
			expect(repacked[0].html).toContain('<p>!D chữ thường</p>');
			expect(repacked[0].html).toContain('<p>!Đi đâu đấy</p>');
			expect(repacked[0].html).toContain('<p>!D trong thơ</p>');
			expect(repacked[0].html).toContain('<p>!D trong thư</p>');
			expect(repacked[0].html).toContain(
				'<h1 class="main-chap center no-toc">Tiêu đề H1 trong thư</h1>'
			);
			expect(repacked[0].html).toContain(
				'<h2 class="side-chap left no-toc">Tiêu đề H2 trong thư</h2>'
			);
			expect(repacked[0].html).toContain(
				'<h2 class="side-chap center no-toc">Tiêu đề H3 trong thư</h2>'
			);
		});

		it('should preserve <pre> formatting end-to-end in extractEpubToTxt including chapter-leading indentation', async () => {
			const zip = new JSZip();
			zip.file(
				'META-INF/container.xml',
				`<?xml version="1.0"?>
				<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
					<rootfiles>
						<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
					</rootfiles>
				</container>`
			);
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?>
				<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="3.0">
					<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
						<dc:title>Preformatted Book</dc:title>
						<dc:language>vi</dc:language>
					</metadata>
					<manifest>
						<item id="c1" href="text/c1.xhtml" media-type="application/xhtml+xml"/>
					</manifest>
					<spine><itemref idref="c1"/></spine>
				</package>`
			);
			zip.file(
				'OEBPS/text/c1.xhtml',
				`<html xmlns="http://www.w3.org/1999/xhtml"><body><pre>  Sách
  ├── Chương 1
  │   ├── Mục 1.1
  │   └── Mục 1.2</pre><p>Văn   bản   thường.</p></body></html>`
			);

			const extracted = await extractEpubToTxt(zip);
			expect(extracted.text).toBe(
				'  Sách\n  ├── Chương 1\n  │   ├── Mục 1.1\n  │   └── Mục 1.2\n\nVăn bản thường.'
			);
		});
	});

	describe('Force Dropcap Round-Trip (TXT -> EPUB -> TXT)', () => {
		it('preserves forced [...] dropcaps when not preceded by h1/h2/line-breaker and leaves auto-dropcaps as plain text', async () => {
			const { parseTxtToChapters } = await import('../src/lib/epub-packer/parser/txt-parser');
			const { buildEpubBlob } = await import('../src/lib/epub-packer/epub-packer');

			const rawTxt = `@@ Chương 1
Đoạn mở đầu tự động dropcap sau h1.
["A] nh đã đến hay chưa.
[N] gày tiếp theo có dropcap thủ công.
[letter]
@@! Thư ngỏ
["A] nh ơi trong thư.
[/letter]`;

			const { assignSequentialChapterIds } =
				await import('../src/lib/epub-packer/parser/epub-chapter-utils');
			const chapters = assignSequentialChapterIds(
				parseTxtToChapters(rawTxt, {}, 'Dropcap Roundtrip')
			);
			const blob = await buildEpubBlob(
				{ title: 'Dropcap Roundtrip', author: 'Tester' },
				chapters,
				undefined,
				false
			);
			const zip = await JSZip.loadAsync(await blob.arrayBuffer());
			const extracted = await extractEpubToTxt(zip);

			expect(extracted.text).toContain('@@ Chương 1\n\nĐoạn mở đầu tự động dropcap sau h1.');
			expect(extracted.text).toContain('["A] nh đã đến hay chưa.');
			expect(extracted.text).toContain('[N] gày tiếp theo có dropcap thủ công.');
			expect(extracted.text).toContain('[letter]\n@@! Thư ngỏ\n\n["A] nh ơi trong thư.\n[/letter]');
		});

		it('round-trips [heading-box] with @@t/@p/center, no-toc, [new:center], auto-dropcap after box, and escaped literal [heading-box]', async () => {
			const { parseTxtToChapters, validateTxtSyntax } =
				await import('../src/lib/epub-packer/parser/txt-parser');
			const { buildEpubBlob } = await import('../src/lib/epub-packer/epub-packer');

			const { assignSequentialChapterIds } =
				await import('../src/lib/epub-packer/parser/epub-chapter-utils');

			const rawTxt = `[new:center]
[heading-box]
@@ PHẦN I
@! Khởi Đầu
[/heading-box]
[/new]

[heading-box]
@@t Chương 1
@! LỪA ĐẢO LỘ DIỆN, KIẾM TIỀN KẾT THÚC
[/heading-box]
Đoạn văn tự động dropcap sau hộp tiêu đề.

[heading-box]
@p Mục Phụ Căn Phải
@!t Phụ đề căn trái
[/heading-box]
\\[heading-box]`;

			expect(validateTxtSyntax(rawTxt).isValid).toBe(true);
			const chapters = assignSequentialChapterIds(
				parseTxtToChapters(rawTxt, {}, 'Heading Box Roundtrip')
			);
			const blob = await buildEpubBlob(
				{ title: 'Heading Box Roundtrip', author: 'Tester' },
				chapters,
				undefined,
				false
			);
			const zip = await JSZip.loadAsync(await blob.arrayBuffer());
			const extracted = await extractEpubToTxt(zip);

			expect(extracted.text).toContain(
				'[new:center]\n[heading-box]\n@@ PHẦN I\n@! Khởi Đầu\n[/heading-box]\n[/new]'
			);
			expect(extracted.text).toContain(
				'[heading-box]\n@@t Chương 1\n@! LỪA ĐẢO LỘ DIỆN, KIẾM TIỀN KẾT THÚC\n[/heading-box]\n\nĐoạn văn tự động dropcap sau hộp tiêu đề.'
			);
			expect(extracted.text).toContain(
				'[heading-box]\n@p Mục Phụ Căn Phải\n@!t Phụ đề căn trái\n[/heading-box]'
			);
			expect(extracted.text).toContain('\\[heading-box]');
			expect(validateTxtSyntax(extracted.text).isValid).toBe(true);
		});

		it('still converts legacy fieldset-based heading-box HTML back to [heading-box] TXT', async () => {
			const zip = new JSZip();
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Legacy Box</dc:title><dc:creator>Author</dc:creator></metadata><manifest><item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`
			);
			zip.file(
				'OEBPS/text/ch1.xhtml',
				`<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Ch1</title></head><body><div class="heading-box-wrap"><fieldset class="heading-box"><legend class="heading-box-legend left"><span class="heading-box-dot heading-box-dot-left"></span><h1 class="main-chap heading-box-kicker">Chương Cũ</h1><span class="heading-box-dot heading-box-dot-right"></span></legend><h2 class="side-chap center no-toc heading-box-title">Phụ đề cũ</h2></fieldset></div><p class="has-dropcap"><span class="dropcap">N</span>ội dung sau hộp cũ.</p></body></html>`
			);
			const extracted = await extractEpubToTxt(zip);
			expect(extracted.text).toContain(
				'[heading-box]\n@@t Chương Cũ\n@! Phụ đề cũ\n[/heading-box]\n\nNội dung sau hộp cũ.'
			);
		});

		it('round-trips [wrap] with @@p/@t/~/&gt;, ornaments, [new:center], auto-dropcap after [/wrap], and escaped literal [wrap]', async () => {
			const { parseTxtToChapters, validateTxtSyntax } =
				await import('../src/lib/epub-packer/parser/txt-parser');
			const { buildEpubBlob } = await import('../src/lib/epub-packer/epub-packer');

			const { assignSequentialChapterIds } =
				await import('../src/lib/epub-packer/parser/epub-chapter-utils');

			const rawTxt = `[new:center]
[wrap]
@@ PHẦN I
~ Lời mở đầu.
>p Tác giả
[/wrap]
[/new]

[wrap]
@@p Chương 1
@t Những Ngày Mưa Bên Đồi
[/wrap]
Đoạn văn tự động dropcap sau khung wrap.

\\[wrap]`;

			expect(validateTxtSyntax(rawTxt).isValid).toBe(true);
			const chapters = assignSequentialChapterIds(
				parseTxtToChapters(rawTxt, { wrapBoxId: 4 }, 'Wrap Box Roundtrip')
			);
			const blob = await buildEpubBlob(
				{ title: 'Wrap Box Roundtrip', author: 'Tester' },
				chapters,
				undefined,
				false,
				null,
				null,
				{ wrapBoxId: 7 },
				{
					chapterOrnament: {
						blob: new Blob([new Uint8Array([1])]),
						fileName: 'pre-chap.png',
						mimeType: 'image/png'
					}
				}
			);
			const zip = await JSZip.loadAsync(await blob.arrayBuffer());
			const extracted = await extractEpubToTxt(zip);

			expect(extracted.text).toContain(
				'[new:center]\n[wrap]\n@@ PHẦN I\n~ Lời mở đầu.\n>p Tác giả\n[/wrap]\n[/new]'
			);
			expect(extracted.text).toContain(
				'[wrap]\n@@p Chương 1\n@t Những Ngày Mưa Bên Đồi\n[/wrap]\n\nĐoạn văn tự động dropcap sau khung wrap.'
			);
			expect(extracted.text).toContain('\\[wrap]');
			expect(validateTxtSyntax(extracted.text).isValid).toBe(true);
		});

		it('preserves swallowed <p> elements inside .wrap-box-inner and .hb-body when converting EPUB to TXT', async () => {
			const { validateTxtSyntax } =
				await import('../src/lib/epub-packer/parser/txt-syntax-validator');
			const zip = new JSZip();
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Swallowed P Test</dc:title><dc:creator>Author</dc:creator></metadata><manifest><item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`
			);
			zip.file(
				'OEBPS/text/ch1.xhtml',
				`<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Ch1</title></head><body><div class="wrap-box-outer"><div class="wrap-box wrap-box-5"><div class="wrap-box-inner"><h1 class="main-chap center">Chương 1</h1><p class="has-dropcap"><span class="dropcap">Đ</span>oạn văn lọt trong wrap.</p><p>Đoạn tiếp theo.</p></div></div></div><div class="heading-box hb-align-center"><table class="hb-top"><tr><td class="hb-top-center"><h2 class="side-chap">Mục 1</h2></td></tr></table><div class="hb-body"><p class="has-dropcap"><span class="dropcap">N</span>ội dung lọt trong heading-box.</p></div></div></body></html>`
			);
			const extracted = await extractEpubToTxt(zip);
			expect(extracted.text).toContain(
				'[wrap]\n@@ Chương 1\n[/wrap]\n\nĐoạn văn lọt trong wrap.\nĐoạn tiếp theo.'
			);
			expect(extracted.text).toContain(
				'[heading-box]\n@ Mục 1\n[/heading-box]\n\nNội dung lọt trong heading-box.'
			);
			expect(validateTxtSyntax(extracted.text).isValid).toBe(true);
		});

		it('round-trips [wrap] with ___ and [orn-@@]/[orn-@], preserves manual ornaments everywhere, and escapes literal [orn-@@]/[orn-@]', async () => {
			const { parseTxtToChapters, validateTxtSyntax } =
				await import('../src/lib/epub-packer/parser/txt-parser');
			const { buildChapterXhtml } =
				await import('../src/lib/epub-packer/xml-builders/chapter-builder');
			const { assignSequentialChapterIds } =
				await import('../src/lib/epub-packer/parser/epub-chapter-utils');

			const srcTxt = [
				'[wrap]',
				'@@ Chương 1',
				'___',
				'[orn-@t]',
				'~ Lời tựa',
				'> Tác giả',
				'[/wrap]',
				'Đoạn mở đầu chương 1.',
				'[orn-@@]',
				'[orn-@@p]',
				'Đoạn văn bình thường sau hoa văn.',
				'[letter-box]',
				'[orn-@@t]',
				'[poem]',
				'[orn-@p]',
				'Dòng thơ',
				'[/poem]',
				'[/letter-box]',
				'\\[orn-@@]',
				'\\[orn-@@t]',
				'\\[orn-@p]'
			].join('\n');

			const chapters = assignSequentialChapterIds(
				parseTxtToChapters(srcTxt, { lineBreakerId: 9, wrapBoxId: 3 }, 'Sách')
			);
			const meta = {
				title: 'Orn Roundtrip',
				author: 'Tác giả',
				language: 'vi',
				publisher: '',
				identifier: 'urn:uuid:orn-roundtrip'
			};
			const ornaments = {
				chapterOrnament: {
					blob: new Blob([new Uint8Array([1])]),
					fileName: 'chap.png',
					mimeType: 'image/png',
					align: 'center' as const
				},
				subchapterOrnament: {
					blob: new Blob([new Uint8Array([1])]),
					fileName: 'sub.png',
					mimeType: 'image/png',
					align: 'center' as const
				}
			};
			const xhtml = buildChapterXhtml(meta, chapters[0], false, '', ornaments, 9, 3);

			const zip = new JSZip();
			zip.file(
				'OEBPS/content.opf',
				`<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Orn Roundtrip</dc:title><dc:creator>Tác giả</dc:creator></metadata><manifest><item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`
			);
			zip.file('OEBPS/text/ch1.xhtml', xhtml);

			const extracted = await extractEpubToTxt(zip);
			expect(extracted.text).toContain(
				'[wrap]\n@@ Chương 1\n___\n[orn-@t]\n~ Lời tựa\n> Tác giả\n[/wrap]'
			);
			expect(extracted.text).toContain(
				'Đoạn mở đầu chương 1.\n\n[orn-@@]\n\n[orn-@@p]\n\nĐoạn văn bình thường sau hoa văn.'
			);
			expect(extracted.text).toContain(
				'[letter-box]\n[orn-@@t]\n\n[poem]\n[orn-@p]\nDòng thơ\n[/poem]\n[/letter-box]'
			);
			expect(extracted.text).toContain('\\[orn-@@]');
			expect(extracted.text).toContain('\\[orn-@@t]');
			expect(extracted.text).toContain('\\[orn-@p]');
			expect(validateTxtSyntax(extracted.text).isValid).toBe(true);
		});
	});
});
