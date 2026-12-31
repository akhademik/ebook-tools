import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import type { RawChapterItem } from '../src/lib/types/epub.type';

import {
	cleanHeaderFooterOcr,
	parseMarkdownBlocks,
	groupChapters,
	getCleanedLinesReport,
	analyzeChapterCandidates,
	convertTxtInline,
	parseTxtToChapters,
	renderMarkdownBlocks,
	assignSequentialChapterIds,
	extractTxtIllustrationTags,
	reconcileTxtIllustrations,
	validateTxtSyntax
} from '../src/lib/epub-packer/parser/epub-source-parser';
import { buildChapterXhtml } from '../src/lib/epub-packer/xml-builders/chapter-builder';
import { buildNavXhtml, buildTocNcx } from '../src/lib/epub-packer/xml-builders/nav-builder';
import { LINE_BREAKERS } from '../src/lib/epub-packer/templates/line-breakers';
import { escapeXml, validateXhtmlWellFormed } from '../src/lib/utils/xml';

describe('epub-parser tests', () => {
	describe('cleanHeaderFooterOcr', () => {
		it('should clean arabic numbers when {no} is passed', () => {
			const text = 'Header\n123\nLine 3\nLine 4\nLine 5\n456';
			const cleaned = cleanHeaderFooterOcr(text, ['{no}'], 2);
			expect(cleaned).toBe('Header\nLine 3\nLine 4\nLine 5');
		});

		it('should clean roman numerals when {roman_no} is passed', () => {
			const text = 'iv\nLine 2\nLine 3\nLine 4\nLine 5\nXII';
			const cleaned = cleanHeaderFooterOcr(text, ['{roman_no}'], 2);
			expect(cleaned).toBe('Line 2\nLine 3\nLine 4\nLine 5');
		});

		it('should clean keyword matches case-insensitively', () => {
			const text = 'My Novel Title\nLine 2\nLine 3\nLine 4\nLine 5\nPublisher Name';
			const cleaned = cleanHeaderFooterOcr(text, ['novel title', 'publisher name'], 2);
			expect(cleaned).toBe('Line 2\nLine 3\nLine 4\nLine 5');
		});

		it('should only clean lines within lineLimit scanned range', () => {
			const text = 'Line 1\nLine 2\nLine 3\n123\nLine 5\nLine 6\nLine 7';
			const cleaned = cleanHeaderFooterOcr(text, ['{no}'], 2);
			expect(cleaned).toBe('Line 1\nLine 2\nLine 3\n123\nLine 5\nLine 6\nLine 7');
		});

		it('should skip cleaning if file has less than 6 lines', () => {
			const text = 'Header\n123\nLine 3\nLine 4\n456';
			const cleaned = cleanHeaderFooterOcr(text, ['{no}'], 2);
			expect(cleaned).toBe(text);
		});

		it('should skip cleaning if first line is a real paragraph', () => {
			const text =
				'This is a complete first paragraph of text.\nLine 2\nLine 3\nLine 4\nLine 5\n123';
			const cleaned = cleanHeaderFooterOcr(text, ['{no}'], 2);
			expect(cleaned).toBe(text);
		});

		it('should skip cleaning if last line is a real paragraph', () => {
			const text =
				'123\nLine 2\nLine 3\nLine 4\nLine 5\nThis is a complete last paragraph of text.';
			const cleaned = cleanHeaderFooterOcr(text, ['{no}'], 2);
			expect(cleaned).toBe(text);
		});
	});

	describe('parseMarkdownBlocks', () => {
		it('should parse headings and paragraphs correctly', () => {
			const md = '# Title\nParagraph text\n## Subtitle';
			const blocks = parseMarkdownBlocks(md);
			expect(blocks).toHaveLength(3);
			expect(blocks[0]).toEqual({ type: 'heading', level: 1, text: 'Title' });
			expect(blocks[1]).toEqual({ type: 'p', text: 'Paragraph text' });
			expect(blocks[2]).toEqual({ type: 'heading', level: 2, text: 'Subtitle' });
		});

		it('should parse fences, quotes, lists, hr, and consecutive paragraphs', () => {
			const md = [
				'```js',
				'const a = 1;',
				'```',
				'',
				'> Quote line 1',
				'> Quote line 2',
				'',
				'- Item 1',
				'- Item 2',
				'',
				'1. Num 1',
				'2. Num 2',
				'',
				'---',
				'',
				'Line one here',
				'and line two starts with lowercase.',
				'',
				'Another line ending in.',
				'Line three starts with capital.'
			].join('\n');

			const blocks = parseMarkdownBlocks(md);
			expect(blocks).toHaveLength(8);

			expect(blocks[0]).toEqual({ type: 'code', content: 'const a = 1;' });
			expect(blocks[1]).toEqual({ type: 'blockquote', text: 'Quote line 1 Quote line 2' });
			expect(blocks[2]).toEqual({ type: 'ul', items: ['Item 1', 'Item 2'] });
			expect(blocks[3]).toEqual({ type: 'ol', items: ['Num 1', 'Num 2'] });
			expect(blocks[4]).toEqual({ type: 'hr' });

			// Merged paragraph (lowercase nextLine)
			expect(blocks[5]).toEqual({
				type: 'p',
				text: 'Line one here\nand line two starts with lowercase.'
			});

			// Not merged paragraph (starts with capital)
			expect(blocks[6]).toEqual({ type: 'p', text: 'Another line ending in.' });
			expect(blocks[7]).toEqual({ type: 'p', text: 'Line three starts with capital.' });
		});
	});

	describe('renderMarkdownBlocks', () => {
		it('should render various markdown blocks to HTML and extract title', () => {
			const blocks = [
				{ type: 'heading', level: 1, text: 'Title' },
				{ type: 'heading', level: 2, text: 'Subtitle with `code span`' },
				{ type: 'heading', level: 3, text: 'Heading 3' },
				{
					type: 'p',
					text: 'Paragraph with **bold** and *italic* and ***bold italic*** and _other italic_ and <u>underline</u> and <ins>ins</ins>'
				},
				{ type: 'blockquote', text: 'Quote text with [link](http://url)' },
				{ type: 'ul', items: ['Item 1 with ![img](img.png)', 'Item 2'] },
				{ type: 'ol', items: ['Num 1', 'Num 2'] },
				{ type: 'hr' },
				{ type: 'code', content: 'const x = 1;' }
			];

			const result = renderMarkdownBlocks(blocks);

			expect(result.title).toBe('Title');
			expect(result.html).toContain('<h1>Title</h1>');
			expect(result.html).toContain(
				'<h2>Subtitle with <b><i>CODESPAN</i></b>0<b><i>CODESPAN</i></b></h2>'
			);
			expect(result.html).toContain('<h3>Heading 3</h3>');
			expect(result.html).toContain(
				'<p>Paragraph with <b>bold</b> and <i>italic</i> and <b><i>bold italic</i></b> and <i>other italic</i> and <u>underline</u> and <u>ins</u></p>'
			);
			expect(result.html).toContain(
				'<blockquote><p>Quote text with <a href="http://url">link</a></p></blockquote>'
			);
			expect(result.html).toContain(
				'<ul>\n<li>Item 1 with <img alt="img" src="img.png"/></li>\n<li>Item 2</li>\n</ul>'
			);
			expect(result.html).toContain('<ol>\n<li>Num 1</li>\n<li>Num 2</li>\n</ol>');
			expect(result.html).toContain('<hr/>');
			expect(result.html).toContain('<pre><code>const x = 1;</code></pre>');
		});

		it('should bypass formatting if ignoreMarkdownFormat option is true', () => {
			const blocks = [
				{
					type: 'p',
					text: 'Paragraph with **bold** and *italic* and _underscore_ and <u>underline</u> and `code` and [link](url)'
				}
			];

			const result = renderMarkdownBlocks(blocks, { ignoreMarkdownFormat: true });

			expect(result.html).toBe(
				'<p>Paragraph with **bold** and *italic* and _underscore_ and &lt;u&gt;underline&lt;/u&gt; and `code` and [link](url)</p>\n'
			);
		});

		it('should support ***bold italic** (three stars opening, two stars closing) format', () => {
			const blocks = [{ type: 'p', text: 'Paragraph with ***bold italic** format' }];

			const result = renderMarkdownBlocks(blocks);

			expect(result.html).toBe('<p>Paragraph with <b><i>bold italic</i></b> format</p>\n');
		});

		it('should render markdown dropcaps correctly', () => {
			const blocks = [
				{ type: 'p', text: '[T] ôi có một giấc mơ.' },
				{ type: 'p', text: '["A] nh đã đến hay chưa.' },
				{ type: 'p', text: '[“A] nh đã đến hay chưa.' },
				{ type: 'p', text: '[abc] không phải dropcap.' },
				{ type: 'p', text: '[Cụm từ] này là dropcap cụm từ.' },
				{ type: 'p', text: '[chữ]' }
			];

			const result = renderMarkdownBlocks(blocks);

			expect(result.html).toContain(
				'<p class="has-dropcap"><span class="dropcap">T</span>ôi có một giấc mơ.</p>'
			);
			expect(result.html).toContain(
				'<p class="has-dropcap"><span class="dropcap">&quot;A</span>nh đã đến hay chưa.</p>'
			);
			expect(result.html).toContain(
				'<p class="has-dropcap"><span class="dropcap">“A</span>nh đã đến hay chưa.</p>'
			);
			expect(result.html).toContain('<p>[abc] không phải dropcap.</p>');
			expect(result.html).toContain('<p>[Cụm từ] này là dropcap cụm từ.</p>');
			expect(result.html).toContain('<p>[chữ]</p>');
		});
	});

	describe('getCleanedLinesReport', () => {
		it('should return a report of all scanned lines with their removed status', () => {
			const files = [
				{
					baseName: 'chap1',
					rawText: 'My Title\nLine 2\nLine 3\nLine 4\nLine 5\n123'
				}
			];
			const report = getCleanedLinesReport(files, 'My Title, {no}', 2);
			expect(report).toHaveLength(1);
			expect(report[0].fileName).toBe('chap1');
			expect(report[0].scanned).toHaveLength(4);

			expect(report[0].scanned[0]).toEqual({
				lineNum: 1,
				text: 'My Title',
				location: 'Đầu file',
				isRemoved: true
			});
			expect(report[0].scanned[1]).toEqual({
				lineNum: 2,
				text: 'Line 2',
				location: 'Đầu file',
				isRemoved: false
			});
			expect(report[0].scanned[2]).toEqual({
				lineNum: 5,
				text: 'Line 5',
				location: 'Cuối file',
				isRemoved: false
			});
			expect(report[0].scanned[3]).toEqual({
				lineNum: 6,
				text: '123',
				location: 'Cuối file',
				isRemoved: true
			});
		});
	});

	describe('groupChapters', () => {
		it('should group files correctly when no split marker is matched', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'heading', level: 1, text: 'Chương 1' },
						{ type: 'p', text: 'Nội dung 1' }
					]
				},
				{
					baseName: 'File 2',
					path: 'file2.md',
					blocks: [{ type: 'p', text: 'Nội dung 2' }]
				}
			];
			const grouped = groupChapters(files, '', false, 1, 2);
			expect(grouped).toHaveLength(2);
			expect(grouped[0].title).toBe('Chương 1');
			expect(grouped[0].isChapter).toBe(false);
			expect(grouped[1].title).toBe('File 2');
			expect(grouped[1].isChapter).toBe(false);
		});

		it('should split chapters when regex matches', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'p', text: 'Giới thiệu' },
						{ type: 'heading', level: 1, text: 'Chương I: Khởi đầu' },
						{ type: 'p', text: 'Nội dung chương I' }
					]
				}
			];
			const grouped = groupChapters(files, '/Chương [IVXLCDM]+/i', false, 1, 1);
			expect(grouped).toHaveLength(2);
			expect(grouped[0].title).toBe('File 1');
			expect(grouped[0].isChapter).toBe(false);
			expect(grouped[1].title).toBe('Chương I: Khởi đầu');
			expect(grouped[1].isChapter).toBe(true);
		});

		it('should append content of subsequent file without markers to the last active chapter', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'heading', level: 1, text: 'Chương 1' },
						{ type: 'hr' },
						{ type: 'p', text: 'Nội dung 1' }
					]
				},
				{
					baseName: 'File 2',
					path: 'file2.md',
					blocks: [{ type: 'p', text: 'Nội dung 2' }]
				}
			];
			const grouped = groupChapters(files, '/Chương [0-9]+/i', false, 1, 2);

			expect(grouped).toHaveLength(1);
			expect(grouped[0].title).toBe('Chương 1');
			expect(grouped[0].html).toContain('<h1>Chương 1</h1>');
			expect(grouped[0].html).toContain('<hr/>');
			expect(grouped[0].html).toContain('<p>Nội dung 1</p>');
			expect(grouped[0].html).toContain('<p>Nội dung 2</p>');
			expect(grouped[0].sources).toEqual(['file1.md', 'file2.md']);
		});

		it('should append leading blocks of a file to previous chapter if seenMarker is true', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'heading', level: 1, text: 'Chương 1' },
						{ type: 'p', text: 'Nội dung 1' }
					]
				},
				{
					baseName: 'File 2',
					path: 'file2.md',
					blocks: [{ type: 'p', text: 'Nội dung trước mốc.\nChương 2: Bắt đầu' }]
				}
			];
			const grouped = groupChapters(files, '/Chương [0-9]+/i', false, 1, 2);

			expect(grouped).toHaveLength(2);
			expect(grouped[0].title).toBe('Chương 1');
			expect(grouped[0].html).toContain('<p>Nội dung trước mốc.</p>');
			expect(grouped[0].sources).toEqual(['file1.md', 'file2.md (phần trước mốc)']);
			expect(grouped[1].title).toBe('Chương 2: Bắt đầu');
		});

		it('should split chapters using heuristic if useHeuristic is true', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'p', text: 'Nội dung trước.' },
						{ type: 'p', text: '**Chương 1**' },
						{ type: 'p', text: 'Nội dung sau.' }
					]
				}
			];
			// Since we pass a single file, limitOneChapter is false, isFirstNonEmpty is true for all blocks.
			const grouped = groupChapters(files, '', true, 1, 1, 5);
			expect(grouped).toHaveLength(2);
			expect(grouped[0].title).toBe('File 1');
			expect(grouped[0].isChapter).toBe(false);
			expect(grouped[1].title).toBe('Chương 1'); // **Chương 1** stripped to 'Chương 1'
			expect(grouped[1].isChapter).toBe(true);
		});

		it('should match plain string chapter markers (non-regex)', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [{ type: 'heading', level: 1, text: 'Chương 1: Bắt đầu' }]
				},
				{
					baseName: 'File 2',
					path: 'file2.md',
					blocks: [
						// "aChương" will be skipped, then "\nChương" will match
						{ type: 'p', text: 'aChương và\nChương 2' }
					]
				}
			];
			const grouped = groupChapters(files, 'Chương', false, 1, 2);
			expect(grouped).toHaveLength(2);
			expect(grouped[0].title).toBe('Chương 1: Bắt đầu');
			expect(grouped[1].title).toBe('Chương 2');
		});

		it('should handle invalid regex pattern and fallback to null matcher', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [{ type: 'heading', level: 1, text: 'Chương 1' }]
				}
			];
			// Invalid regex pattern
			const grouped = groupChapters(files, '/[a-z/', false, 1, 1);
			expect(grouped).toHaveLength(1);
			expect(grouped[0].title).toBe('Chương 1');
		});

		it('should match keyword chapter markers even if not the first non-empty block of the file', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'p', text: 'Tác giả: Nguyễn Văn A' },
						{ type: 'p', text: 'Thể loại: Truyện dài' },
						{ type: 'heading', level: 1, text: 'Chương 1: Khởi hành' },
						{ type: 'p', text: 'Nội dung truyện ở đây.' }
					]
				}
			];
			const grouped = groupChapters(files, 'Chương', false, 1, 1);
			expect(grouped).toHaveLength(2);
			expect(grouped[0].title).toBe('File 1');
			expect(grouped[0].isChapter).toBe(false);
			expect(grouped[1].title).toBe('Chương 1: Khởi hành');
			expect(grouped[1].isChapter).toBe(true);
		});

		it('should skip paragraph blocks in heuristic mode if they are in the middle of the file', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'heading', level: 1, text: 'Chương 1' },
						{ type: 'p', text: 'Dòng 1.' },
						{ type: 'p', text: 'Dòng 2.' },
						{ type: 'p', text: 'Dòng 3.' },
						{ type: 'p', text: 'Dòng 4.' },
						{ type: 'p', text: 'Dòng 5.' },
						{ type: 'p', text: 'Dòng 6.' },
						// This bold paragraph has high score but is at blockIndex 7 (nonEmptyCount = 8)
						{ type: 'p', text: '**Người La Mã đã hủy hoại tiền tệ của họ như thế nào**' },
						{ type: 'p', text: 'Dòng 8.' }
					]
				}
			];
			const grouped = groupChapters(files, '', true, 1, 1, 5);
			// It should split at block 0 (Chương 1) but NOT at block 7
			expect(grouped).toHaveLength(1);
			expect(grouped[0].title).toBe('Chương 1');
		});

		it('should ignore the file entirely in heuristic mode if the first block is a long paragraph', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{
							type: 'p',
							text: 'Đây là một đoạn văn rất dài và đầy đủ ý nghĩa, đóng vai trò là một phần nội dung tiếp diễn của chương trước đó chứ không phải là một tiêu đề chương mới.'
						},
						{ type: 'heading', level: 1, text: 'Chương 1' }
					]
				},
				{
					baseName: 'File 2',
					path: 'file2.md',
					blocks: [{ type: 'p', text: 'Nội dung tiếp theo.' }]
				}
			];
			const grouped = groupChapters(files, '', true, 1, 2, 5);
			// Since File 1 starts with a long paragraph, it ignores File 1's chapter marker.
			// And File 2 has no markers.
			// So it should return 2 items with isChapter = false.
			expect(grouped).toHaveLength(2);
			expect(grouped[0].isChapter).toBe(false);
			expect(grouped[0].title).toBe('Chương 1');
			expect(grouped[1].isChapter).toBe(false);
			expect(grouped[1].title).toBe('File 2');
		});

		it('should ignore the file entirely in heuristic mode if the first block is regular prose even if split into small paragraphs', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'p', text: 'kiến mọi thứ đổ vỡ. Như chúng ta sẽ thấy, trong lịch sử nghề đi' },
						{
							type: 'p',
							text: 'tìm vàng, kiểu cốt truyện này tuyệt nhiên không phải là hiểm gặp.'
						},
						{
							type: 'p',
							text: '**Một quả táo vàng châm ngòi cho cuộc đại chiến đầu tiên**\n**của lịch sử**'
						},
						{
							type: 'p',
							text: '“Chỉ cần phân tích là sẽ thấy rất đơn giản... nguyên nhân của\nmọi cuộc chiến đều là vàng.”'
						}
					]
				},
				{
					baseName: 'File 2',
					path: 'file2.md',
					blocks: [{ type: 'p', text: 'Nội dung tiếp theo.' }]
				}
			];
			const grouped = groupChapters(files, '', true, 1, 2, 5);
			// Since File 1 starts with a regular paragraph, it ignores the entire file including the bold header.
			expect(grouped).toHaveLength(2);
			expect(grouped[0].isChapter).toBe(false);
			expect(grouped[0].title).toBe('File 1');
			expect(grouped[1].isChapter).toBe(false);
			expect(grouped[1].title).toBe('File 2');
		});

		it('should ignore the file entirely in heuristic mode if the first block starts with lowercase prose (user case)', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{
							type: 'p',
							text: 'quân đội, nhưng ông củng cố đế chế bằng tiền tệ: kiểm soát nguồn cung vàng và bạc rồi dùng nó để áp đặt đồng tiền của mình, thứ tiền mang tính quốc tế nhất mà thế giới từng thấy. Vàng có thể tạo điều kiện cho chiến tranh, và nó cũng tạo điều kiện cho sự cai trị. Kể từ ngày đó, chưa từng có một đồng tiền dự trữ toàn cầu nào mà không bắt đầu từ nền tảng vàng, và đôi khi là cả bạc. Đây là một bài học mà chúng ta sẽ thấy hết lần này đến lần khác: ai nắm vàng sẽ đặt ra luật chơi.'
						},
						{ type: 'p', text: '**Người La Mã đã hủy hoại tiền tệ của họ như thế nào**' },
						{ type: 'p', text: '"*Aurum potestas est* (Vàng là quyền lực)."' }
					]
				},
				{
					baseName: 'File 2',
					path: 'file2.md',
					blocks: [{ type: 'p', text: 'Nội dung tiếp theo.' }]
				}
			];
			const grouped = groupChapters(files, '', true, 1, 2, 5);
			expect(grouped).toHaveLength(2);
			expect(grouped[0].isChapter).toBe(false);
			expect(grouped[0].title).toBe('File 1');
			expect(grouped[1].isChapter).toBe(false);
			expect(grouped[1].title).toBe('File 2');
		});

		it('should match lowercase accentless keyword "chuong" against "Chương"', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [{ type: 'heading', level: 1, text: 'Chương 1' }]
				}
			];
			const grouped = groupChapters(files, 'chuong', false, 1, 1);
			expect(grouped).toHaveLength(1);
			expect(grouped[0].isChapter).toBe(true);
			expect(grouped[0].title).toBe('Chương 1');
		});
	});

	describe('analyzeChapterCandidates', () => {
		it('should find and score chapter heading candidates', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						{ type: 'heading', level: 1, text: 'Chương I: Mở đầu' },
						{ type: 'p', text: 'Đây là nội dung.' }
					]
				}
			];
			const candidates = analyzeChapterCandidates(files, '/Chương [IVXLCDM]+/i', false, 1, 1, 5);
			expect(candidates).toHaveLength(2);
			expect(candidates[0].text).toBe('Chương I: Mở đầu');
			expect(candidates[0].regexMatch).toBe(true);
			expect(candidates[0].isMatch).toBe(true);
			expect(candidates[1].text).toBe('Đây là nội dung.');
			expect(candidates[1].regexMatch).toBe(false);
			expect(candidates[1].isMatch).toBe(false);
		});

		it('should evaluate score correctly for long headings', () => {
			const files = [
				{
					baseName: 'File 1',
					path: 'file1.md',
					blocks: [
						// Score will be reduced because length > 80
						{ type: 'heading', level: 1, text: 'Chương ' + 'A'.repeat(80) }
					]
				}
			];
			const candidates = analyzeChapterCandidates(files, '', true, 1, 1, 5);
			expect(candidates).toHaveLength(1);
			expect(candidates[0].score).toBeLessThan(5); // should be low score due to length > 80
		});
	});

	describe('assignSequentialChapterIds', () => {
		it('should assign sequential chapter ids and filenames', () => {
			const chapters = [
				{ isChapter: false, firstSourcePageNum: 1 },
				{ isChapter: true, firstSourcePageNum: 5 },
				{ isChapter: false, firstSourcePageNum: 12 },
				{ isChapter: true, firstSourcePageNum: 20 },
				{ isChapter: true, fileName: 'notes', isNotes: true }
			] as unknown as RawChapterItem[];
			const assigned = assignSequentialChapterIds(chapters);
			expect(assigned).toHaveLength(5);
			expect(assigned[0]).toEqual({
				isChapter: false,
				firstSourcePageNum: 1,
				fileName: 'p01',
				xmlId: 'p01',
				chapterIndex: null
			});
			expect(assigned[1]).toEqual({
				isChapter: true,
				firstSourcePageNum: 5,
				fileName: 'chap_01',
				xmlId: 'chap01',
				chapterIndex: 1
			});
			expect(assigned[2]).toEqual({
				isChapter: false,
				firstSourcePageNum: 12,
				fileName: 'p12',
				xmlId: 'p12',
				chapterIndex: null
			});
			expect(assigned[3]).toEqual({
				isChapter: true,
				firstSourcePageNum: 20,
				fileName: 'chap_02',
				xmlId: 'chap02',
				chapterIndex: 2
			});
			expect(assigned[4]).toEqual({
				isChapter: true,
				fileName: 'notes',
				isNotes: true,
				xmlId: 'notes'
			});
		});
	});

	describe('convertTxtInline & parseTxtToChapters', () => {
		it('should convert custom syntax tags to HTML tags correctly', () => {
			const text = 'Nội dung với *nghiêng*, [đậm] và $$$định nghĩa$$$';
			const html = convertTxtInline(text, [{ pattern: '$$$', tag: '<span class="xya">' }]);
			expect(html).toBe(
				'Nội dung với <i>nghiêng</i>, <b>đậm</b> và <span class="xya">định nghĩa</span>'
			);
		});

		it('should parse single .txt file into chapters based on @@ delimiters and ignore splitting inside [new]', () => {
			const txt = `@@ Giới thiệu
Lời mở đầu bài viết.

[new]
@@ Chương 1: Bắt đầu
@ 1.1 Khởi động
@! Ghi chú bí mật
Đoạn văn chương 1.
Có từ *quan trọng*.
@@ Chương 1.2: Tiếp diễn
[/new]

@@ Chương 2: Kết thúc
Đoạn kết.`;

			const chapters = parseTxtToChapters(txt, {}, 'Default Title');

			expect(chapters).toHaveLength(3);

			expect(chapters[0].title).toBe('Giới thiệu');
			expect(chapters[0].html).toContain('<h1 class="main-chap center">Giới thiệu</h1>');
			expect(chapters[0].html).toContain('<p>Lời mở đầu bài viết.</p>');

			expect(chapters[1].title).toBe('Chương 1: Bắt đầu');
			expect(chapters[1].html).toContain('<h1 class="main-chap center">Chương 1: Bắt đầu</h1>');
			expect(chapters[1].html).toContain('<h2 class="side-chap center">1.1 Khởi động</h2>');
			expect(chapters[1].html).toContain('<h2 class="side-chap center no-toc">Ghi chú bí mật</h2>');
			expect(chapters[1].html).toContain('<b>quan trọng</b>');
			expect(chapters[1].html).toContain('<h1 class="main-chap center">Chương 1.2: Tiếp diễn</h1>');

			expect(chapters[2].title).toBe('Chương 2: Kết thúc');
			expect(chapters[2].html).toContain('<h1 class="main-chap center">Chương 2: Kết thúc</h1>');
			expect(chapters[2].html).toContain('<p>Đoạn kết.</p>');
		});

		it('should parse [new:center] ... [/new] into a centered page section and enable dynamic CSS injection', () => {
			const txt = `[new:center]
@ TẬP THỨ NHẤT
Dành tặng những người bạn đồng hành...
[/new]

@@ Chương 1: Bắt đầu
Nội dung chương 1.`;

			const chapters = parseTxtToChapters(txt, {}, 'Default Title');
			expect(chapters).toHaveLength(2);

			expect(chapters[0].title).toBe('TẬP THỨ NHẤT');
			expect(chapters[0].html).toContain('<section class="center-page">');
			expect(chapters[0].html).toContain('<div class="center-page-content">');
			expect(chapters[0].html).toContain('<h2 class="side-chap center">TẬP THỨ NHẤT</h2>');
			expect(chapters[0].html).toContain('<p>Dành tặng những người bạn đồng hành...</p>');
			expect(chapters[0].html).toContain('</div>\n</section>');
			expect(chapters[0].features?.hasCenterPage).toBe(true);

			expect(chapters[1].title).toBe('Chương 1: Bắt đầu');
			expect(chapters[1].html).toContain('<h1 class="main-chap center">Chương 1: Bắt đầu</h1>');
		});

		it('should warn when [new:center] or [new] is missing closing tag [/new] without arbitrarily auto-closing HTML', () => {
			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const warnings: string[] = [];
			const txt = `[new:center]
@ Trang Đơn
Nội dung chưa đóng thẻ.`;
			const chapters = parseTxtToChapters(
				txt,
				{ warnings, validateSyntax: false },
				'Default Title'
			);
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<section class="center-page">\n  <div class="center-page-content">\n'
			);
			// Should NOT contain auto-closed tags
			expect(chapters[0].html).not.toContain('</div>\n</section>\n');
			expect(warnings).toHaveLength(1);
			expect(warnings[0]).toContain('Cảnh báo: Thẻ [new:center] chưa có mã đóng [/new] tương ứng.');
			expect(consoleWarnSpy).toHaveBeenCalled();
			consoleWarnSpy.mockRestore();
		});

		it('should support @!, @!t, and @!p tags for h2 with no-toc', () => {
			const txt = `@@ Chương 1
@! Mục giữa không TOC
@!t Mục trái không TOC
@!p Mục phải không TOC`;

			const chapters = parseTxtToChapters(txt, {}, 'Chương 1');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<h2 class="side-chap center no-toc">Mục giữa không TOC</h2>'
			);
			expect(chapters[0].html).toContain(
				'<h2 class="side-chap left no-toc">Mục trái không TOC</h2>'
			);
			expect(chapters[0].html).toContain(
				'<h2 class="side-chap right no-toc">Mục phải không TOC</h2>'
			);
		});

		it('should handle alignments for headings and blockquotes correctly', () => {
			const txt = `@@t Chương căn trái
@t Subtitle căn trái

@@p Chương căn phải
@p Subtitle căn phải`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');

			expect(chapters).toHaveLength(2);
			expect(chapters[0].html).toContain('<h1 class="main-chap left">Chương căn trái</h1>');
			expect(chapters[0].html).toContain('<h2 class="side-chap left">Subtitle căn trái</h2>');

			expect(chapters[1].html).toContain('<h1 class="main-chap right">Chương căn phải</h1>');
			expect(chapters[1].html).toContain('<h2 class="side-chap right">Subtitle căn phải</h2>');
		});

		it('should render page break scene-break-big class when encountering ### delimiter', () => {
			const txt = `@@ Chương 1
Nội dung phần 1.

###

Nội dung phần 2.`;

			const chapters = parseTxtToChapters(txt, {}, 'Chương 1');

			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain('<p class="scene-break-big" role="separator">• • •</p>');
		});

		it('should render page break scene-break-small class when encountering ## delimiter', () => {
			const txt = `@@ Chương 1
Nội dung phần 1.

##

Nội dung phần 2.`;

			const chapters = parseTxtToChapters(txt, {}, 'Chương 1');

			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain('<p class="scene-break-small" role="separator">*</p>');
		});

		it('should render page break scene-break-small class without star when encountering # delimiter', () => {
			const txt = `@@ Chương 1
Nội dung phần 1.

#

Nội dung phần 2.`;

			const chapters = parseTxtToChapters(txt, {}, 'Chương 1');

			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain('<p class="scene-break-small" role="separator"></p>');
		});

		it('should create a fallback chapter if text starts immediately without delimiter', () => {
			const txt = `Lời mở đầu không có tiêu đề.
Tiếp tục lời mở đầu.`;
			const chapters = parseTxtToChapters(txt, {}, 'Mở đầu mặc định');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].title).toBe('Mở đầu mặc định');
			expect(chapters[0].html).toContain(
				'<p>Lời mở đầu không có tiêu đề.</p>\n<p>Tiếp tục lời mở đầu.</p>'
			);
		});

		it('should create an empty fallback chapter if input text is empty', () => {
			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const chapters = parseTxtToChapters('', {}, 'Mặc định trống');

			expect(chapters).toHaveLength(1);
			expect(chapters[0].title).toBe('Mặc định trống');
			expect(chapters[0].html).toBe('');
			expect(consoleWarnSpy).toHaveBeenCalled();

			consoleWarnSpy.mockRestore();
		});

		it('should process quotes and author footers correctly', () => {
			const txt = `@@ Chương 1
~ Câu trích dẫn căn giữa
> Tác giả A

~t Trích dẫn căn trái
> Tác giả B

~p Trích dẫn căn phải`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');

			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<blockquote class="center"><p>Câu trích dẫn căn giữa</p><footer>Tác giả A</footer></blockquote>'
			);
			expect(chapters[0].html).toContain(
				'<blockquote class="left"><p>Trích dẫn căn trái</p><footer>Tác giả B</footer></blockquote>'
			);
			expect(chapters[0].html).toContain(
				'<blockquote class="right"><p>Trích dẫn căn phải</p></blockquote>'
			);
		});

		it('should support unlimited consecutive seamless footers in blockquote, breaking on empty line', () => {
			const txt = `@@ Chương 1
~ Câu trích dẫn có 3 footer liền mạch
> Dòng footer 1
> Dòng footer 2
> Dòng footer 3

~t Trích dẫn bị ngăn cách bởi dòng trống
> Footer 1

> Footer 2
> Footer 3

~p Trích dẫn vượt quá 3 footer liên tiếp không giới hạn
> Footer A
> Footer B
> Footer C
> Footer D
> Footer E`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');

			expect(chapters).toHaveLength(1);
			// 1. Trích dẫn 3 footer liền mạch
			expect(chapters[0].html).toContain(
				'<blockquote class="center"><p>Câu trích dẫn có 3 footer liền mạch</p><footer>Dòng footer 1</footer><footer>Dòng footer 2</footer><footer>Dòng footer 3</footer></blockquote>'
			);

			// 2. Trích dẫn bị ngắt bởi dòng trống: Footer 1 nằm trong quote, 2 footer sau là <p>> ...</p>
			expect(chapters[0].html).toContain(
				'<blockquote class="left"><p>Trích dẫn bị ngăn cách bởi dòng trống</p><footer>Footer 1</footer></blockquote>'
			);
			expect(chapters[0].html).toContain('<p>&gt; Footer 2</p>');
			expect(chapters[0].html).toContain('<p>&gt; Footer 3</p>');

			// 3. Vượt quá 3 footer: Tất cả footer liền mạch đều gom vào quote không giới hạn số lượng
			expect(chapters[0].html).toContain(
				'<blockquote class="right"><p>Trích dẫn vượt quá 3 footer liên tiếp không giới hạn</p><footer>Footer A</footer><footer>Footer B</footer><footer>Footer C</footer><footer>Footer D</footer><footer>Footer E</footer></blockquote>'
			);
		});

		it('should support multiple seamless footers inside [letter-box]', () => {
			const txt = `[new]
[letter-box]
~ Lời nhắn trong hộp
> Người gửi 1
> Người gửi 2
[/letter-box]
[/new]`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<blockquote class="center"><p>Lời nhắn trong hộp</p><footer>Người gửi 1</footer><footer>Người gửi 2</footer></blockquote>'
			);
		});

		it('should support independent alignment for footers (>t, >p, >c)', () => {
			const txt = `@@ Chương 1
~t Trích dẫn căn trái nhưng tác giả căn phải
>p Tác giả Phải

~p Trích dẫn căn phải nhưng tác giả căn trái
>t Tác giả Trái

~ Trích dẫn căn giữa với nhiều tác giả căn lề khác nhau
>t Tác giả Trái
>p Tác giả Phải
>c Tác giả Giữa
> Tác giả Thứ Tư`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<blockquote class="left"><p>Trích dẫn căn trái nhưng tác giả căn phải</p><footer class="right">Tác giả Phải</footer></blockquote>'
			);
			expect(chapters[0].html).toContain(
				'<blockquote class="right"><p>Trích dẫn căn phải nhưng tác giả căn trái</p><footer class="left">Tác giả Trái</footer></blockquote>'
			);
			expect(chapters[0].html).toContain(
				'<blockquote class="center"><p>Trích dẫn căn giữa với nhiều tác giả căn lề khác nhau</p><footer class="left">Tác giả Trái</footer><footer class="right">Tác giả Phải</footer><footer class="center">Tác giả Giữa</footer><footer>Tác giả Thứ Tư</footer></blockquote>'
			);
		});

		it('should support standalone footers with alignment inside [letter] and [poem]', () => {
			const txt = `[letter]
Nội dung thư
>p Người Ký Tên
[/letter]
[poem]
Câu thơ một
Câu thơ hai
>t Tác giả Thơ
[/poem]`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'  <blockquote class="center"><footer class="right">Người Ký Tên</footer></blockquote>'
			);
			expect(chapters[0].html).toContain(
				'  <blockquote class="center"><footer class="left">Tác giả Thơ</footer></blockquote>'
			);
		});

		it('should parse nested formatting without tag collision (slash matching issue)', () => {
			const txt = `@@ Chương 1
Một câu có *nhiều* từ *in đậm* liên tiếp và cả /nghiêng/ xen kẽ, thử xem regex có bắt đúng từng cặp không: *đậm 1* bình thường /nghiêng 1/ bình thường *đậm 2*.`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');

			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<p>Một câu có <b>nhiều</b> từ <b>in đậm</b> liên tiếp và cả <i>nghiêng</i> xen kẽ, thử xem regex có bắt đúng từng cặp không: <b>đậm 1</b> bình thường <i>nghiêng 1</i> bình thường <b>đậm 2</b>.</p>'
			);
		});

		it('should handle escapes with backslash correctly', () => {
			const txt = `@@ Chương 1
\\@ Dòng này escape @
\\~ Dòng này escape ~
\\> Dòng này escape >`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');

			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain('<p>@ Dòng này escape @</p>');
			expect(chapters[0].html).toContain('<p>~ Dòng này escape ~</p>');
			expect(chapters[0].html).toContain('<p>&gt; Dòng này escape &gt;</p>');
		});

		it('should process footnotes correctly and separate them into a notes chapter', () => {
			const txt = `@@ Chương 1
Đây là chương {1} và chương {2}.

Chú thích:
{1} Chú thích thứ nhất.
{2} Chú thích thứ hai.`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');

			expect(chapters).toHaveLength(2);

			expect(chapters[0].title).toBe('Chương 1');
			expect(chapters[0].html).toContain(
				'<a class="noteref" epub:type="noteref" role="doc-noteref" id="fnref1" href="notes.xhtml#fn1"><sup>1</sup></a>'
			);
			expect(chapters[0].html).toContain(
				'<a class="noteref" epub:type="noteref" role="doc-noteref" id="fnref2" href="notes.xhtml#fn2"><sup>2</sup></a>'
			);

			const notes = chapters[1];
			expect(notes.title).toBe('Chú thích');
			expect(notes.fileName).toBe('notes');
			expect(notes.isNotes).toBe(true);
			expect(notes.html).toContain('<h1 class="main-chap center">Chú thích:</h1>');
			expect(notes.html).toContain(
				'<aside epub:type="footnote" role="doc-footnote" id="fn1" class="note">'
			);
			expect(notes.html).toContain(
				'<a class="notenum" role="doc-backlink" href="__FNREF_SRC_1__.xhtml#fnref1">1.</a> Chú thích thứ nhất.'
			);
			expect(notes.html).toContain(
				'<aside epub:type="footnote" role="doc-footnote" id="fn2" class="note">'
			);
			expect(notes.html).toContain(
				'<a class="notenum" role="doc-backlink" href="__FNREF_SRC_2__.xhtml#fnref2">2.</a> Chú thích thứ hai.'
			);
		});

		it('should strictly require "Chú thích:" with colon and reject "chú thích" without colon when footnotes are present', () => {
			const invalidTxt = `@@ Chương 1
Đây là chương {1}.

chú thích
{1} Chú thích thứ nhất.`;

			expect(() => parseTxtToChapters(invalidTxt, {}, 'Mặc định')).toThrow(/Chú thích:/);

			const validTxt = `@@ Chương 1
Đây là chương {1}.

chú thích:
{1} Chú thích thứ nhất.`;

			const chapters = parseTxtToChapters(validTxt, {}, 'Mặc định');

			expect(chapters).toHaveLength(2);
			expect(chapters[0].title).toBe('Chương 1');
			expect(chapters[0].html).toContain(
				'<a class="noteref" epub:type="noteref" role="doc-noteref" id="fnref1" href="notes.xhtml#fn1"><sup>1</sup></a>'
			);

			const notes = chapters[1];
			expect(notes.title).toBe('Chú thích');
			expect(notes.fileName).toBe('notes');
			expect(notes.isNotes).toBe(true);
			expect(notes.html).toContain('<h1 class="main-chap center">Chú thích:</h1>');
			expect(notes.html).toContain(
				'<aside epub:type="footnote" role="doc-footnote" id="fn1" class="note">'
			);
		});

		it('should parse [letter] and [poem] blocks correctly', () => {
			const txt = `[letter]
Hà Nội, ngày 12 tháng 8 năm 2026

Con gái yêu của mẹ,

Đừng *buồn*, vì mẹ đã sống một cuộc đời trọn vẹn.

Yêu con nhiều,
Mẹ
[/letter]

[poem]
Quê hương là chùm khế ngọt
Cho con trèo hái mỗi ngày
*Quê hương* là đường đi học
Con về /rợp bướm/ vàng bay
[/poem]`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<div class="letter">\n  <p>Hà Nội, ngày 12 tháng 8 năm 2026</p>\n  <p>Con gái yêu của mẹ,</p>\n  <p>Đừng <b>buồn</b>, vì mẹ đã sống một cuộc đời trọn vẹn.</p>\n  <p>Yêu con nhiều,</p>\n  <p>Mẹ</p>\n</div>'
			);
			expect(chapters[0].html).toContain(
				'<div class="poem">\n  <p>Quê hương là chùm khế ngọt</p>\n  <p>Cho con trèo hái mỗi ngày</p>\n  <p><b>Quê hương</b> là đường đi học</p>\n  <p>Con về <i>rợp bướm</i> vàng bay</p>\n</div>'
			);
		});

		it('should warn and close unclosed blocks at EOF', () => {
			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const txt = `[letter]
Thư chưa đóng.`;
			const chapters = parseTxtToChapters(txt, { validateSyntax: false }, 'Mặc định');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain('<div class="letter">\n  <p>Thư chưa đóng.</p>\n</div>');
			expect(consoleWarnSpy).toHaveBeenCalled();
		});

		it('should parse sample novel text correctly', () => {
			const testFileContent = `@@ TIỂU THUYẾT MẪU

@@t PHẦN MỘT: KHỞI ĐẦU

@@ Chương 1: Cơn Mưa Đầu Mùa

Hà Nội vào những ngày cuối thu, trời đổ mưa liên tục ba ngày liền. *Lan* đứng bên cửa sổ, nhìn từng giọt nước rơi xuống mái tôn nhà hàng xóm, lòng /nặng trĩu/ một nỗi buồn không tên.

~p Đời là bể khổ, nhưng ta vẫn phải bơi.
> Khuyết danh

Cô nhớ lại lời mẹ dặn trước lúc lên đường: "Con phải _cẩn thận_ với người lạ, đừng tin ai quá sớm."

@ Buổi sáng hôm ấy

Chuông đồng hồ báo thức reo lúc 5*3 = 15 phút sau 5 giờ sáng — đúng 5 giờ 15. Lan giật mình tỉnh dậy, kiểm tra điện thoại thấy 3 tin nhắn mới, trong đó có một email từ admin@congty.com nhắc việc nộp báo cáo.

###

Buổi chiều, cơn mưa vẫn chưa dứt. Lan mở cuốn sổ tay, viết vài dòng nhật ký ngắn.

~ Không ai đánh thuế ước mơ, nhưng đời sẽ đánh thuế những kẻ mơ mà không làm.

Đoạn văn tiếp theo không có dòng tác giả phía sau, nên quote trên phải tự đóng đúng cách.

@@ Chương 2: Ngã Rẽ

Ngày 10/08/2026, Lan quyết định rời khỏi thành phố. Cô tính nhẩm: quãng đường 120/4 = 30 km mỗi ngày, đi trong 4 ngày là vừa đủ.

~t Ta không sợ con đường dài, ta chỉ sợ mình dừng lại giữa chừng.
> Trích lời một người bạn

@t Ghi chú của biên tập viên

Đây là dòng chương nhỏ căn trái, nằm ngay trong Chương 2, không tách file riêng.

Một câu có *nhiều* từ *in đậm* liên tiếp và cả /nghiêng/ xen kẽ, thử xem regex có bắt đúng từng cặp không: *đậm 1* bình thường /nghiêng 1/ bình thường *đậm 2*.

\\@ Dòng này bắt đầu bằng @ nhưng đã được escape, không được coi là lệnh chương.

\\~ Dòng này cũng escape dấu ngã, không tạo blockquote.

> Dòng này bắt đầu bằng dấu > nhưng KHÔNG đứng ngay sau dòng ~, nên phải được giữ nguyên là văn bản thường, không tạo thẻ footer.

###

Câu hỏi vu vơ: "Ê, *đi đâu đó*?" Lan hỏi lại: "Đi /đâu/ cũng được, miễn là đi."

@@p PHẦN HAI: KẾT THÚC

@@p Chương 3: Trở Về

Ba năm sau, Lan quay lại con phố cũ. Căn nhà số 12A/3 vẫn còn đó, chỉ khác là bảng hiệu đã đổi màu.

~p Quê hương là chùm khế ngọt, cho con trèo hái mỗi ngày.
> Đỗ Trung Quân

Dòng cuối cùng của chương, không có mã đặc biệt gì, chỉ là một đoạn văn thường để kết truyện. _Hết._

@@ Chương 4: Bức Thư Cuối

Lan cầm trên tay lá thư đã ố vàng vì thời gian, mở ra đọc lại từng dòng chữ quen thuộc.

[letter]
Hà Nội, ngày 12 tháng 8 năm 2026

Con gái yêu của mẹ,

Mẹ biết con sẽ đọc được lá thư này khi mẹ không còn ở bên con nữa. Đừng *buồn*, vì mẹ đã sống một cuộc đời trọn vẹn.

Hãy nhớ lấy lời mẹ dặn: /sống tử tế/, yêu thương mọi người, và đừng bao giờ đánh mất chính mình.

Yêu con nhiều,
Mẹ
[/letter]

Đọc xong, nước mắt Lan rơi lã chã. Cô gấp lá thư lại, cất vào ngăn kéo bàn học như một kỷ vật (xem thêm chú thích [1] ở cuối chương).

@ Bài thơ mẹ hay ngâm

Trước khi khép lại chương này, Lan còn nhớ bài thơ mẹ vẫn hay ngâm nga mỗi tối.

[poem]
Quê hương là chùm khế ngọt
Cho con trèo hái mỗi ngày
*Quê hương* là đường đi học
Con về /rợp bướm/ vàng bay
[/poem]

###

Ghi chú: [1] đây là một dòng có ngoặc vuông nhưng KHÔNG phải mã block (không đúng từ khóa letter/poem và không đứng riêng 1 dòng), phải được giữ nguyên là văn bản thường.`;
			const chapters = parseTxtToChapters(testFileContent, {}, 'Mặc định');

			expect(chapters.length).toBeGreaterThan(3);

			// Verify Bức Thư Cuối chapter contains letter block
			const chapLetter = chapters.find((c) => c.title === 'Chương 4: Bức Thư Cuối');
			expect(chapLetter).toBeDefined();
			expect(chapLetter!.html).toContain('<div class="letter">');
			expect(chapLetter!.html).toContain('  <p>Hà Nội, ngày 12 tháng 8 năm 2026</p>');
			expect(chapLetter!.html).toContain('  <p>Con gái yêu của mẹ,</p>');
			expect(chapLetter!.html).toContain('<b>buồn</b>');
			expect(chapLetter!.html).toContain('<i>sống tử tế</i>');
			expect(chapLetter!.html).toContain('</div>');

			// Verify it contains poem block
			expect(chapLetter!.html).toContain('<div class="poem">');
			expect(chapLetter!.html).toContain('  <p>Quê hương là chùm khế ngọt</p>');
			expect(chapLetter!.html).toContain('<b>Quê hương</b>');
			expect(chapLetter!.html).toContain('<i>rợp bướm</i>');
			expect(chapLetter!.html).toContain('</div>');

			// Verify [1] annotation is kept as text
			expect(chapLetter!.html).toContain('chú thích [1] ở cuối chương');
			expect(chapLetter!.html).toContain('Ghi chú: [1] đây là một dòng có ngoặc vuông');
		});

		it('should parse [chữ] dropcaps correctly', () => {
			const txt = `[T] ôi có một giấc mơ.
["A] nh đã đến hay chưa.
[“A] nh đã đến hay chưa.
[abc] không phải dropcap.
[Cụm từ] này là dropcap cụm từ.
[chữ]
Dòng trên chỉ có [chữ] đơn độc nên không phải dropcap.`;

			const chapters = parseTxtToChapters(txt, {}, 'Mặc định');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<p class="has-dropcap"><span class="dropcap">T</span>ôi có một giấc mơ.</p>'
			);
			expect(chapters[0].html).toContain(
				'<p class="has-dropcap"><span class="dropcap">&quot;A</span>nh đã đến hay chưa.</p>'
			);
			expect(chapters[0].html).toContain(
				'<p class="has-dropcap"><span class="dropcap">“A</span>nh đã đến hay chưa.</p>'
			);
			expect(chapters[0].html).toContain('<p>[abc] không phải dropcap.</p>');
			expect(chapters[0].html).toContain('<p>[Cụm từ] này là dropcap cụm từ.</p>');
			expect(chapters[0].html).toContain('<p>[chữ]</p>');
			expect(chapters[0].html).toContain(
				'<p>Dòng trên chỉ có [chữ] đơn độc nên không phải dropcap.</p>'
			);
		});

		it('should parse !D prefix to prevent dropcap in subsequent processing', () => {
			const txt = `@@ Chương 1
!D This is normal text without dropcap.
This is another paragraph.`;

			const chapters = parseTxtToChapters(txt, {}, 'Chương 1');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain(
				'<p class="no-dropcap">This is normal text without dropcap.</p>'
			);
			expect(chapters[0].html).toContain('<p>This is another paragraph.</p>');
		});

		it('should correctly ignore page55.md continuation and merge into page54.md', () => {
			const p54 = `Alexander Đại đế là đúc tiền ở khắp mọi nơi ông đi qua, những đồng xu tetradrachm này có thể được xem là đồng tiền toàn cầu đầu tiên trên thế giới. Chẳng hạn, hầu như chắc chắn là Judas đã được trả bằng tiền xu tetradrachm để phản bội Chúa Jesus: ba mươi đồng xu – khoảng mười sáu ounce – tức là tương đương khoảng 120 ngày công.

Tetradrachm được đúc với số lượng nhiều hơn bất kỳ đồng tiền cổ nào khác, thậm chí còn được đúc trong suốt hơn 300 năm. Đến nay vẫn còn hàng nghìn đồng xu dạng này, nhiều đồng ở tình trạng rất tốt. Bạn thử xem trên eBay sẽ thấy đôi khi chúng không được giao dịch với mức chênh lệch lớn so với lượng kim loại chứa trong đó như bạn tưởng. Mặt trước của xu là đầu Hercules, vị thần sức mạnh và người được coi là thủy tổ của Macedonia, khoác tấm da sư tử. Mặt sau là Zeus, vị thần quyền lực, ngồi trên ngai, một tay cầm vương trượng, tay kia giữ một con đại bàng. Cũng như trên đồng stater, phía sau Zeus ta lại thấy chữ *Alexandrou*. Hình Hercules – thường là một gương mặt trẻ trung, không có râu – có nét tương đồng đáng kể với Alexander Đại đế thời trẻ. Với cách làm của mình, Alexander Đại đế đã mở đường cho tập quan đóng dấu chân dung các nhà cai trị lên tiền xu thay vì các vị thần.

Alexander qua đời năm 323 TCN, và một trong những người kế tục ông là vua Ptolemy I còn đi xa hơn một bước khi khắc lên tiền xu chân dung của chính Alexander. Có một ví dụ cho thấy Alexander mang diện mạo giống Hercules, đội trên đầu một mảnh da đầu của voi với ngà và vòi, tượng trưng cho cuộc chinh phục Ấn Độ, nơi Alexander lần đầu đem tiền xu tới. Chỉ trong vài thập kỷ, có lẽ với Demetrius I là người đầu tiên, các vị vua đã công khai đặt hình đầu mình lên tiền xu. Chân dung trở thành một công cụ tuyên truyền quan trọng.

Đế chế của Alexander, xét theo diện tích lãnh thổ, là một trong những đế chế lớn nhất lịch sử. Chỉ các đế chế Mông Cổ, Anh và Liên Xô là lớn hơn nó mà thôi. Ông có thể đã chinh phục bằng`;

			const p55 = `quân đội, nhưng ông củng cố đế chế bằng tiền tệ: kiểm soát nguồn cung vàng và bạc rồi dùng nó để áp đặt đồng tiền của mình, thứ tiền mang tính quốc tế nhất mà thế giới từng thấy. Vàng có thể tạo điều kiện cho chiến tranh, và nó cũng tạo điều kiện cho sự cai trị. Kể từ ngày đó, chưa từng có một đồng tiền dự trữ toàn cầu nào mà không bắt đầu từ nền tảng vàng, và đôi khi là cả bạc. Đây là một bài học mà chúng ta sẽ thấy hết lần này đến lần khác: ai nắm vàng sẽ đặt ra luật chơi.

**Người La Mã đã hủy hoại tiền tệ của họ như thế nào**

"*Aurum potestas est* (Vàng là quyền lực)."

– Tục ngữ La Mã

Đồng bạc *denarius* của La Mã lúc ban đầu có hàm lượng 95-98% bạc. Nhưng đến năm 275 thì hàm lượng bạc trong đồng xu này chỉ còn chưa tới 1%. Lượng vàng trong một đồng tiền vàng cũng bị giảm gần một nửa.

Làm thế nào đồng tiền của đế chế quyền lực nhất thế giới có thể đi từ gần như bạc nguyên chất đến gần như không còn bạc?

Người La Mã có lẽ nổi tiếng vì việc làm giảm hàm lượng kim loại quý trong tiền tệ của họ hơn là vì chính đồng tiền đó, nhưng để cả một quá trình kéo dài đến vậy (diễn ra trong hàng trăm năm), và theo một số người là có hiệu quả, thì ngay từ đầu họ phải có một đồng tiền được thiết lập vững vàng, được thừa nhận rộng rãi và đáng tin cậy.

Ở thời cực thịnh, có tới 50 triệu người sống trong Đế quốc La Mã. Hòa bình được duy trì nhờ đạo quân La Mã hùng mạnh với hơn mười vạn binh sĩ, tất cả đều được trả bằng tiền thực, bằng vàng và bạc.

Khi ấy, lượng vàng lưu hành đạt đến một quy mô chưa từng có, và phải tới các cơn sốt vàng của thế kỷ XIX người ta mới lại chứng kiến mức tương đương. Một phép tính cho thấy vào thời`;

			const files = [
				{
					baseName: 'CHƯƠNG 4',
					path: 'page50.md',
					rawText: 'CHƯƠNG 4'
				},
				{
					baseName: 'page54',
					path: 'page54.md',
					rawText: p54
				},
				{
					baseName: 'Chương 13: Người La Mã đã hủy hoại tiền tệ của họ như thế nào',
					path: 'page55.md',
					rawText: p55
				}
			];

			const keywords = ['{no}', '{roman_no}', 'Tên sách'];
			const processedFiles = files.map((f) => {
				const cleaned = cleanHeaderFooterOcr(f.rawText, keywords, 2);
				return {
					path: f.path,
					baseName: f.baseName,
					blocks: parseMarkdownBlocks(cleaned)
				};
			});

			const grouped = groupChapters(processedFiles, '', true, 1, 3, 5);
			console.log('GROUPED COUNT:', grouped.length);
			for (const g of grouped) {
				console.log('GROUP TITLE:', g.title, 'isChapter:', g.isChapter, 'sources:', g.sources);
			}
		});

		it('should correctly parse the comprehensive test.txt file', () => {
			const content = `@@ TIỂU THUYẾT THỬ NGHIỆM: VÒNG XOÁY KHÔNG GIAN
Trong một buổi chiều{1}

@ Khởi nguồn những bí ẩn

@! Ghi chú mật của thanh tra (Không vào TOC)

[hinh-1]

~t Đôi khi bí mật vĩ đại nhất lại ẩn mình trong những điều bình dị nhất.
> Giáo sư Hùng - Trích "Nhật ký không gian"

###

[new]
@@ PHẦN ĐẶC BIỆT: HỒI KÝ VÀ TƯ LIỆU GOM CHUNG

@@ Hồ Sơ Nhân Vật A: Thư Tín Cổ
[letter]
Gửi người bạn phương xa...{2}
[/letter]

[hinh-2]

@!t Nhật ký nội bộ ngày mưa (Căn trái, không vào TOC)

##

@@p Hồ Sơ Nhân Vật B: Thi Ca Đương Đại (Căn phải)
[poem]
Trăng rơi đáy nước lung linh...{3}
[/poem]

@p Điểm xuyết vần thơ (Căn phải, có trong TOC)
[/new]

@@t CHƯƠNG 3: NHỮNG THỬ THÁCH MỚI (Căn trái)
Cuộc hành trình tiếp tục

~p Kẻ chiến thắng
~ Lời độc thoại căn giữa

Đoạn văn ngăn cách

> Dòng này bắt đầu bằng dấu > đứng độc lập

@!p Các điều khoản pháp lý (Căn phải, không vào TOC)

\\@ Dòng này bắt đầu bằng @

\\[new] Thẻ new đã escape

Chú thích:
{1} *chữ in đậm*
{2} /chữ in nghiêng/
{3} _gạch chân_`;
			const chapters = parseTxtToChapters(content, {}, 'Mặc định');

			// 3 main chapters + 1 notes chapter = 4 chapters
			expect(chapters).toHaveLength(4);

			// Chapter 1: TIỂU THUYẾT THỬ NGHIỆM: VÒNG XOÁY KHÔNG GIAN
			expect(chapters[0].html).toContain('<p>Trong một buổi chiều');
			expect(chapters[0].html).toContain(
				'<h2 class="side-chap center">Khởi nguồn những bí ẩn</h2>'
			);
			expect(chapters[0].html).toContain(
				'<h2 class="side-chap center no-toc">Ghi chú mật của thanh tra (Không vào TOC)</h2>'
			);
			expect(chapters[0].html).toContain(
				'<figure class="illust-box">\n  <img class="illust-img" src="../images/hinh-1.jpg" alt="hinh-1" />\n</figure>'
			);
			expect(chapters[0].html).toContain(
				'<blockquote class="left"><p>Đôi khi bí mật vĩ đại nhất lại ẩn mình trong những điều bình dị nhất.</p><footer>Giáo sư Hùng - Trích &quot;Nhật ký không gian&quot;</footer></blockquote>'
			);
			expect(chapters[0].html).toContain('<p class="scene-break-big" role="separator">• • •</p>');

			// Chapter 2: [new] block containing multiple @@ headings merged into single chapter
			expect(chapters[1].title).toBe('PHẦN ĐẶC BIỆT: HỒI KÝ VÀ TƯ LIỆU GOM CHUNG');
			expect(chapters[1].html).toContain(
				'<h1 class="main-chap center">PHẦN ĐẶC BIỆT: HỒI KÝ VÀ TƯ LIỆU GOM CHUNG</h1>'
			);
			expect(chapters[1].html).toContain(
				'<h1 class="main-chap center">Hồ Sơ Nhân Vật A: Thư Tín Cổ</h1>'
			);
			expect(chapters[1].html).toContain('<div class="letter">');
			expect(chapters[1].html).toContain(
				'<figure class="illust-box">\n  <img class="illust-img" src="../images/hinh-2.jpg" alt="hinh-2" />\n</figure>'
			);
			expect(chapters[1].html).toContain(
				'<h2 class="side-chap left no-toc">Nhật ký nội bộ ngày mưa (Căn trái, không vào TOC)</h2>'
			);
			expect(chapters[1].html).toContain('<p class="scene-break-small" role="separator">*</p>');
			expect(chapters[1].html).toContain(
				'<h1 class="main-chap right">Hồ Sơ Nhân Vật B: Thi Ca Đương Đại (Căn phải)</h1>'
			);
			expect(chapters[1].html).toContain('<div class="poem">');
			expect(chapters[1].html).toContain(
				'<h2 class="side-chap right">Điểm xuyết vần thơ (Căn phải, có trong TOC)</h2>'
			);

			// Chapter 3: CHƯƠNG 3: NHỮNG THỬ THÁCH MỚI
			expect(chapters[2].title).toBe('CHƯƠNG 3: NHỮNG THỬ THÁCH MỚI (Căn trái)');
			expect(chapters[2].html).toContain(
				'<h1 class="main-chap left">CHƯƠNG 3: NHỮNG THỬ THÁCH MỚI (Căn trái)</h1>'
			);
			expect(chapters[2].html).toContain('<p>Cuộc hành trình tiếp tục');
			expect(chapters[2].html).toContain('<blockquote class="right"><p>Kẻ chiến thắng');
			expect(chapters[2].html).toContain('<blockquote class="center"><p>Lời độc thoại căn giữa');
			expect(chapters[2].html).toContain('<p>&gt; Dòng này bắt đầu bằng dấu &gt; đứng độc lập');
			expect(chapters[2].html).toContain(
				'<h2 class="side-chap right no-toc">Các điều khoản pháp lý (Căn phải, không vào TOC)</h2>'
			);
			expect(chapters[2].html).toContain('<p>@ Dòng này bắt đầu bằng @');
			expect(chapters[2].html).toContain('<p>[new] Thẻ new đã escape');

			// Chapter 4: Footnotes
			expect(chapters[3].title).toBe('Chú thích');
			expect(chapters[3].fileName).toBe('notes');
			expect(chapters[3].isNotes).toBe(true);
			expect(chapters[3].html).toContain('<b>chữ in đậm</b>');
			expect(chapters[3].html).toContain('<i>chữ in nghiêng</i>');
			expect(chapters[3].html).toContain('<u>gạch chân</u>');
		});

		it('should match strict [hinh-N] illustrations with custom extension from images map', () => {
			const txt = `@@ Chương 1
[hinh-1]
Đoạn văn tiếp theo.
[hinh-2]`;

			const options = {
				images: {
					'hinh-1': { fileName: 'hinh-1.webp' },
					'hinh-2': { fileName: 'hinh-2.png' }
				}
			};

			const chapters = parseTxtToChapters(txt, options, 'Chương 1');
			expect(chapters[0].html).toContain(
				'<figure class="illust-box">\n  <img class="illust-img" src="../images/hinh-1.webp" alt="hinh-1" />\n</figure>'
			);
			expect(chapters[0].html).toContain(
				'<figure class="illust-box">\n  <img class="illust-img" src="../images/hinh-2.png" alt="hinh-2" />\n</figure>'
			);
		});

		it('should support quotes (~) and authors (>) as well as @@! and @! inside [letter] and [poem]', () => {
			const txt = `@@ Chương Thử Nghiệm
[letter]
@@! Tiêu đề trong thư
@! Tiêu đề con trong thư
~ Lời nhắn trong thư
> Người gửi A
Dòng văn bản bình thường trong thư.
[/letter]
[poem]
~t Câu thơ trích dẫn căn trái
> Tác giả thơ
Đoạn thơ tiếp theo.
[/poem]`;
			const chapters = parseTxtToChapters(txt, {}, 'Chương 1');
			expect(chapters).toHaveLength(1);
			expect(chapters[0].html).toContain('<div class="letter">');
			expect(chapters[0].html).toContain(
				'  <h1 class="main-chap center no-toc">Tiêu đề trong thư</h1>'
			);
			expect(chapters[0].html).toContain(
				'  <h2 class="side-chap center no-toc">Tiêu đề con trong thư</h2>'
			);
			expect(chapters[0].html).toContain(
				'  <blockquote class="center"><p>Lời nhắn trong thư</p><footer>Người gửi A</footer></blockquote>'
			);
			expect(chapters[0].html).toContain('<p>Dòng văn bản bình thường trong thư.</p>');
			expect(chapters[0].html).toContain('<div class="poem">');
			expect(chapters[0].html).toContain(
				'  <blockquote class="left"><p>Câu thơ trích dẫn căn trái</p><footer>Tác giả thơ</footer></blockquote>'
			);
			expect(chapters[0].html).toContain('<p>Đoạn thơ tiếp theo.</p>');
		});

		it('should parse TXT asynchronously with parseTxtToChaptersAsync', async () => {
			const { parseTxtToChaptersAsync } =
				await import('../src/lib/epub-packer/parser/epub-source-parser');
			const txt = `@@ Chương 1\nNội dung chương 1.\n@@ Chương 2\nNội dung chương 2.`;
			const chapters = await parseTxtToChaptersAsync(txt);
			expect(chapters).toHaveLength(2);
			expect(chapters[0].title).toBe('Chương 1');
			expect(chapters[1].title).toBe('Chương 2');
		});

		it('should abort parseTxtToChaptersAsync when signal is aborted', async () => {
			const { parseTxtToChaptersAsync } =
				await import('../src/lib/epub-packer/parser/epub-source-parser');
			const txt = `@@ Chương 1\nNội dung chương 1.`;
			const ac = new AbortController();
			ac.abort();
			await expect(parseTxtToChaptersAsync(txt, { signal: ac.signal })).rejects.toThrow();
		});

		it('should parse large text (>50KB) asynchronously via parseTxtToChaptersAsync with worker/fallback', async () => {
			const { parseTxtToChaptersAsync } =
				await import('../src/lib/epub-packer/parser/epub-source-parser');
			const largeTxt =
				`@@ Chương 1\n` +
				'Đoạn văn bản mẫu kiểm tra độ dài lớn hơn 50KB để kích hoạt luồng worker. '.repeat(1000);
			expect(largeTxt.length).toBeGreaterThan(50_000);
			const chapters = await parseTxtToChaptersAsync(largeTxt);
			expect(chapters).toHaveLength(1);
			expect(chapters[0].title).toBe('Chương 1');
		});

		it('should reject immediately if signal is already aborted before starting large parse', async () => {
			const { parseTxtToChaptersAsync } =
				await import('../src/lib/epub-packer/parser/epub-source-parser');
			const largeTxt = `@@ Chương 1\n` + 'Nội dung kiểm tra abort signal. '.repeat(2000);
			const ac = new AbortController();
			ac.abort();
			await expect(parseTxtToChaptersAsync(largeTxt, { signal: ac.signal })).rejects.toThrow(
				'Tác vụ đọc TXT đã bị hủy'
			);
		});

		it('should not break concurrent parsing jobs when one job is aborted', async () => {
			const { parseTxtToChaptersAsync } =
				await import('../src/lib/epub-packer/parser/epub-source-parser');
			const largeTxt1 = `@@ Chương 1\n` + 'Nội dung kiểm tra abort concurrency 1. '.repeat(2000);
			const largeTxt2 = `@@ Chương 2\n` + 'Nội dung kiểm tra abort concurrency 2. '.repeat(2000);

			const origWindow = (globalThis as any).window;
			const origWorker = globalThis.Worker;

			class AsyncWorkerMock {
				onmessage: any = null;
				onerror: any = null;
				onmessageerror: any = null;
				terminate = vi.fn();
				postMessage = vi.fn().mockImplementation((data: any) => {
					setTimeout(() => {
						this.onmessage?.({
							data: {
								id: data.id,
								type: 'success',
								chapters: [{ title: data.fallbackTitle, html: '', isChapter: true, sources: [] }]
							}
						});
					}, 20);
				});
			}

			(globalThis as any).window = {};
			(globalThis as any).Worker = AsyncWorkerMock;

			try {
				const ac1 = new AbortController();
				const p1 = parseTxtToChaptersAsync(largeTxt1, { signal: ac1.signal }, 'Chương 1');
				const p2 = parseTxtToChaptersAsync(largeTxt2, {}, 'Chương 2');

				ac1.abort();

				await expect(p1).rejects.toThrow('Tác vụ đọc TXT đã bị hủy');
				const res2 = await p2;
				expect(res2).toHaveLength(1);
				expect(res2[0].title).toBe('Chương 2');
			} finally {
				if (origWindow !== undefined) {
					(globalThis as any).window = origWindow;
				} else {
					delete (globalThis as any).window;
				}
				if (origWorker) {
					globalThis.Worker = origWorker;
				} else {
					delete (globalThis as any).Worker;
				}
			}
		});

		it('should validate and report unclosed [poem] with exact line number', () => {
			const txt = `@@ Chương 1\nNội dung mở đầu.\n[poem]\nMột dòng thơ.\nKhông có thẻ đóng.`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(false);
			expect(validation.errors).toHaveLength(1);
			expect(validation.errors[0].lineNum).toBe(3);
			expect(validation.errors[0].tag).toBe('[poem]');
			expect(validation.errors[0].message).toContain(
				'Dòng 3: Thẻ [poem] đã mở nhưng chưa có thẻ đóng [/poem]'
			);

			expect(() => parseTxtToChapters(txt)).toThrow(
				'Dòng 3: Thẻ [poem] đã mở nhưng chưa có thẻ đóng [/poem]'
			);
		});

		it('should validate and report unclosed [letter] with exact line number', () => {
			const txt = `@@ Chương 1\n[letter]\nThư không có thẻ đóng.`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(false);
			expect(validation.errors).toHaveLength(1);
			expect(validation.errors[0].lineNum).toBe(2);
			expect(validation.errors[0].tag).toBe('[letter]');
			expect(validation.errors[0].message).toContain(
				'Dòng 2: Thẻ [letter] đã mở nhưng chưa có thẻ đóng [/letter]'
			);
		});

		it('should validate and report unclosed [new] or [new:center]', () => {
			const txt = `[new:center]\nNội dung trang đơn.\n@@ Chương kế`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(false);
			expect(validation.errors).toHaveLength(1);
			expect(validation.errors[0].lineNum).toBe(1);
			expect(validation.errors[0].message).toContain(
				'Dòng 1: Thẻ [new:center] đã mở nhưng chưa có thẻ đóng [/new]'
			);
		});

		it('should validate and report orphan closing tags', () => {
			const txt = `@@ Chương 1\n[/poem]\nNội dung sau.`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(false);
			expect(validation.errors).toHaveLength(1);
			expect(validation.errors[0].lineNum).toBe(2);
			expect(validation.errors[0].message).toContain(
				'Dòng 2: Thấy thẻ đóng [/poem] nhưng không có thẻ mở [poem]'
			);
		});

		it('should validate and report mismatched or overlapping blocks', () => {
			const txt = `[poem]\nThơ dòng 1\n[letter]\nThư lồng nhau\n[/poem]\n[/letter]`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(false);
			expect(validation.errors.some((e) => e.lineNum === 3)).toBe(true);
		});

		it('should pass validation when all tags are properly matched and closed', () => {
			const txt = `@@ Chương 1\n[poem]\nDòng thơ 1\n[/poem]\n[letter]\nThư gửi\n[/letter]\n[new]\nTrang đơn\n[/new]`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(true);
			expect(validation.errors).toHaveLength(0);
			expect(() => parseTxtToChapters(txt)).not.toThrow();
		});

		it('should report error for unclosed footnote {n without closing brace', () => {
			const txt = `@@ Chương 1\nĐoạn văn có chú thích {1 chưa đóng ngoặc nhọn.`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(false);
			expect(validation.errors).toHaveLength(1);
			expect(validation.errors[0].lineNum).toBe(2);
			expect(validation.errors[0].message).toContain(
				"Dòng 2: Dấu chú thích '{1 chưa đóng ngoặc nhọn.' mở nhưng thiếu dấu ngoặc nhọn đóng '}'."
			);
			expect(() => parseTxtToChapters(txt)).toThrow(
				"Dòng 2: Dấu chú thích '{1 chưa đóng ngoặc nhọn.' mở nhưng thiếu dấu ngoặc nhọn đóng '}'."
			);
		});

		it('should report warnings for odd/unclosed inline formatting markers (*, /, _) with context snippets', () => {
			const txt = `@@ Chương 1\nĐoạn văn này có *in đậm chưa đóng\nĐoạn văn này có /in nghiêng chưa đóng\nĐoạn văn này có _gạch chân chưa đóng`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(true); // Inline unclosed are warnings, not blocking errors
			expect(validation.warnings).toBeDefined();
			expect(validation.warnings?.length).toBe(3);
			expect(validation.warnings?.[0].lineNum).toBe(2);
			expect(validation.warnings?.[0].message).toContain("Dòng 2: Có khả năng thiếu dấu '*'");
			expect(validation.warnings?.[0].message).toContain('ngữ cảnh: "...y có *in đậ..."');
			expect(validation.warnings?.[0].context).toBe('...y có *in đậ...');
			expect(validation.warnings?.[1].lineNum).toBe(3);
			expect(validation.warnings?.[1].message).toContain("Dòng 3: Có khả năng thiếu dấu '/'");
			expect(validation.warnings?.[1].message).toContain('ngữ cảnh: "...y có /in ng..."');
			expect(validation.warnings?.[1].context).toBe('...y có /in ng...');
			expect(validation.warnings?.[2].lineNum).toBe(4);
			expect(validation.warnings?.[2].message).toContain("Dòng 4: Có khả năng thiếu dấu '_'");
			expect(validation.warnings?.[2].message).toContain('ngữ cảnh: "...y có _gạch ..."');
			expect(validation.warnings?.[2].context).toBe('...y có _gạch ...');

			const warnings: string[] = [];
			parseTxtToChapters(txt, { warnings });
			expect(warnings.length).toBe(3);
		});

		it('should extract context snippet for house numbers or incomplete slash markers', () => {
			const txt = `@@ Chương 1\nTôi tìm đến nhà số 21/ Lê Hồng Phong để gặp bạn.\nỞ đây có /đoạn chưa đóng`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(true);
			expect(validation.warnings?.length).toBe(2);
			expect(validation.warnings?.[0].lineNum).toBe(2);
			expect(validation.warnings?.[0].message).toContain("Dòng 2: Có khả năng thiếu dấu '/'");
			expect(validation.warnings?.[0].message).toContain('ngữ cảnh: "...số 21/ Lê H..."');
			expect(validation.warnings?.[1].lineNum).toBe(3);
			expect(validation.warnings?.[1].message).toContain("Dòng 3: Có khả năng thiếu dấu '/'");
			expect(validation.warnings?.[1].message).toContain('ngữ cảnh: "...y có /đoạn ..."');
		});

		it('should not warn on valid Vietnamese house numbers and addresses (21/1, 21/1A, 21/1/3)', () => {
			const txt = `@@ Chương 1\nNhà số 21/1 Lê Hồng Phong và số 21/1A hoặc 21/1/3 Trần Hưng Đạo.`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(true);
			expect(validation.warnings).toHaveLength(0);
		});

		it('should ignore URLs and dates when checking italic slashes', () => {
			const txt = `@@ Chương 1\nXem tại https://example.com/book và ngày 15/10/2026 hoặc tỷ lệ 1/2.`;
			const validation = validateTxtSyntax(txt);
			expect(validation.isValid).toBe(true);
			expect(validation.warnings).toHaveLength(0);
		});

		it('should bundle multiple lines following {n} into the same <aside> footnote block until next {m}', () => {
			const txt = `@@ Chương 1
Nội dung có trích dẫn {1} và bài thơ {2} và đoạn sau {3}.
Chú thích:
{1} Năm Càn Phù Hữu Đạo thứ hai: năm 1040.
{2} Bản dịch nghĩa trích trong /Đại Việt sử ký toàn thư/, in năm 1993, NXB Khoa học Xã hội (Hà Nội), trang 78:
/“Gốc rễ thăm thẳm/
/Ngọn cây xanh xanh/
/Dao chặt cây rụng/
/Mười tám hạt thành.”/
{3} Theo hệ đo lường cổ, 1 thước bằng khoảng 40cm.`;

			const chapters = parseTxtToChapters(txt, {}, 'Chương 1');
			const notesChapter = chapters.find((c) => c.fileName === 'notes');
			expect(notesChapter).toBeDefined();
			expect(notesChapter?.html).toContain(
				'<aside epub:type="footnote" role="doc-footnote" id="fn1" class="note">'
			);
			expect(notesChapter?.html).toContain(
				'<aside epub:type="footnote" role="doc-footnote" id="fn2" class="note">'
			);
			expect(notesChapter?.html).toContain(
				'<aside epub:type="footnote" role="doc-footnote" id="fn3" class="note">'
			);

			// Extract fn2 content
			const fn2Match = notesChapter?.html?.match(
				/<aside epub:type="footnote" role="doc-footnote" id="fn2" class="note">([\s\S]*?)<\/aside>/
			);
			expect(fn2Match).not.toBeNull();
			const fn2Content = fn2Match![1];
			// Verify all 4 poem lines are inside fn2 aside
			expect(fn2Content).toContain('Bản dịch nghĩa trích trong <i>Đại Việt sử ký toàn thư</i>');
			expect(fn2Content).toContain('<i>“Gốc rễ thăm thẳm</i>');
			expect(fn2Content).toContain('<i>Ngọn cây xanh xanh</i>');
			expect(fn2Content).toContain('<i>Dao chặt cây rụng</i>');
			expect(fn2Content).toContain('<i>Mười tám hạt thành.”</i>');

			// fn3 must be outside fn2
			expect(fn2Content).not.toContain('id="fn3"');
			expect(fn2Content).not.toContain('Theo hệ đo lường cổ');
		});

		describe('[letter-box] wrapper tests', () => {
			it('should parse [letter-box] as a wrapper containing paragraphs, quotes and nested letter block', () => {
				const txt = `@@ Chương 1
[letter-box]
noi dung 1
~ Trích dẫn bên trong hộp
> Tác giả
@! Tiêu đề nhỏ
[letter]
Thư lồng trong hộp
[/letter]
noi dung 2
[/letter-box]`;

				const chapters = parseTxtToChapters(txt, {}, 'Chương 1');
				expect(chapters).toHaveLength(1);
				const html = chapters[0].html;

				expect(html).toContain('<div class="letter-box">');
				expect(html).toContain('<p>noi dung 1</p>');
				expect(html).toContain(
					'<blockquote class="center"><p>Trích dẫn bên trong hộp</p><footer>Tác giả</footer></blockquote>'
				);
				expect(html).toContain('<h2 class="side-chap center no-toc">Tiêu đề nhỏ</h2>');
				expect(html).toContain('<div class="letter">');
				expect(html).toContain('<p>Thư lồng trong hộp</p>');
				expect(html).toContain('</div>');
				expect(html).toContain('<p>noi dung 2</p>');
				expect(html).toContain('</div>');
			});

			it('should validate [letter-box] open/close and detect unclosed tag', () => {
				const txt = `@@ Chương 1\n[letter-box]\nNội dung chưa đóng thẻ`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(false);
				expect(validation.errors).toHaveLength(1);
				expect(validation.errors[0].message).toContain(
					'Thẻ [letter-box] đã mở nhưng chưa có thẻ đóng [/letter-box]'
				);
			});

			it('should reject opening [new] inside [letter-box]', () => {
				const txt = `@@ Chương 1\n[letter-box]\n[new]\nTrang mới\n[/new]\n[/letter-box]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(false);
				expect(validation.errors[0].message).toContain(
					'Mở trang mới [new] bên trong khối [letter-box]'
				);
			});

			it('should allow [letter-box] inside [new] or [new:center]', () => {
				const txt = `[new:center]
[letter-box]
Khối hộp trong trang độc lập
[/letter-box]
[/new]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(true);
				expect(validation.errors).toHaveLength(0);

				const chapters = parseTxtToChapters(txt, {}, 'Trang');
				expect(chapters).toHaveLength(1);
				expect(chapters[0].html).toContain('class="center-page"');
				expect(chapters[0].html).toContain('<div class="letter-box">');
				expect(chapters[0].html).toContain('<p>Khối hộp trong trang độc lập</p>');
			});

			it('should reject @@ inside [letter-box] when not wrapped by [new]', () => {
				const txt = `@@ Chương 1
[letter-box]
Đoạn văn trong hộp
@@ Chương 2
[/letter-box]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(false);
				expect(
					validation.errors.some((e) =>
						e.message.includes("Tiêu đề phân chương '@@' nằm bên trong khối [letter-box]")
					)
				).toBe(true);
				expect(() => parseTxtToChapters(txt)).toThrow(
					"Tiêu đề phân chương '@@' nằm bên trong khối [letter-box]"
				);
			});

			it('should allow @@ inside [letter-box] if wrapped by [new] as page wrapper', () => {
				const txt = `[new]
[letter-box]
@@ Chương 1 trong trang new
Nội dung
[/letter-box]
[/new]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(true);
				expect(validation.errors).toHaveLength(0);
			});
		});

		describe('NHOM 1 edge cases: uppercase tags, misplaced footnote warning, and multiple errors', () => {
			it('should correctly parse uppercase and mixed case tags ([NEW], [/NEW], [POEM], [LETTER-BOX]) without leaking tags to text', () => {
				const txt = `[NEW]
[LETTER-BOX]
[POEM]
Dòng thơ hoa
[/POEM]
[/LETTER-BOX]
[/NEW]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(true);
				expect(validation.errors).toHaveLength(0);

				const chapters = parseTxtToChapters(txt, {}, 'Trang hoa');
				expect(chapters).toHaveLength(1);
				expect(chapters[0].html).toContain('<div class="letter-box">');
				expect(chapters[0].html).toContain('<div class="poem">');
				expect(chapters[0].html).toContain('<p>Dòng thơ hoa</p>');
				expect(chapters[0].html).not.toContain('[NEW]');
				expect(chapters[0].html).not.toContain('[LETTER-BOX]');
				expect(chapters[0].html).not.toContain('[POEM]');
			});

			it('should reject content (@@ or [new]) appearing after "Chú thích:" line', () => {
				const txt = `@@ Chương 1
Nội dung có chú thích {1}.
Chú thích:
{1} Lời giải thích.
@@ Chương 2 lạc sau chú thích`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(false);
				expect(validation.errors.some((e) => e.message.includes("nằm sau dòng 'Chú thích:'"))).toBe(
					true
				);

				expect(() => parseTxtToChapters(txt)).toThrow(/nằm sau dòng 'Chú thích:'/);
			});

			it('should consolidate multiple syntax error messages separated by newline', () => {
				const txt = `[poem]\nThơ không đóng\n[letter]\nThư không đóng\n{999 chú thích dở dang`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(false);
				expect(validation.errors.length).toBeGreaterThan(1);

				expect(() => parseTxtToChapters(txt)).toThrow(/\n/);
				try {
					parseTxtToChapters(txt);
				} catch (err: unknown) {
					const msg = err instanceof Error ? err.message : String(err);
					const lines = msg.split('\n');
					expect(lines.length).toBeGreaterThan(1);
				}
			});
		});

		describe('Remaining Review Improvements: [/new:center], Giới Thiệu placeholder, @@! no-toc', () => {
			it('should allow [/new:center] to close [new:center]', () => {
				const txt = `[new:center]\nNội dung trang căn giữa\n[/new:center]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(true);
				expect(validation.errors).toHaveLength(0);

				const chapters = parseTxtToChapters(txt, {}, 'MyBook');
				expect(chapters).toHaveLength(1);
				expect(chapters[0].title).toBe('');
				expect(chapters[0].html).toContain('class="center-page"');
			});

			it('should reject [/new:center] when trying to close standard [new] block', () => {
				const txt = `[new]\nNội dung trang thường\n[/new:center]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(false);
				expect(validation.errors).toHaveLength(1);
				expect(validation.errors[0].message).toContain(
					'Thẻ đóng [/new:center] chỉ được dùng để đóng khối [new:center]'
				);
			});

			it('should allow standard [/new] to close both [new] and [new:center]', () => {
				const txt1 = `[new]\nTrang thường\n[/new]`;
				const txt2 = `[new:center]\nTrang giữa\n[/new]`;
				expect(validateTxtSyntax(txt1).isValid).toBe(true);
				expect(validateTxtSyntax(txt2).isValid).toBe(true);
			});

			it('should not assign title to [new:center] without heading and keep "Giới Thiệu" placeholder for [new]', () => {
				const warnings: string[] = [];
				const txt = `[new:center]\nLời đề tặng\n[/new:center]\n[new]\nTrang trắng ảnh\n[/new]`;
				const chapters = parseTxtToChapters(txt, { warnings }, 'Tên Sách');
				expect(chapters[0].title).toBe('');
				expect(chapters[1].title).toBe('Giới Thiệu');
				// [new:center] does not warn about missing title, only [new] does
				expect(warnings.filter((w) => w.includes('Khối [new] không chứa tiêu đề'))).toHaveLength(1);
			});

			it('should override title if @@ or @ exists inside [new] / [new:center]', () => {
				const txt = `[new:center]\n@ Lời Đề Tặng Riêng\nKính tặng mẹ\n[/new:center]\n[new]\n@@ Lời Mở Đầu Tác Giả\nNội dung\n[/new]`;
				const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
				expect(chapters[0].title).toBe('Lời Đề Tặng Riêng');
				expect(chapters[1].title).toBe('Lời Mở Đầu Tác Giả');
			});

			it('should strip footnote references from chapter title when @@ or @ contains {n}', () => {
				const txt = `[new:center]\n@@ ANH TÔNG{642}\n@! THỰC LỤC\n[/new]\n\nChú thích:\n{642} Ghi chú Anh Tông.`;
				const chapters = parseTxtToChapters(txt, {}, 'MTL Gop');
				expect(chapters[0].title).toBe('ANH TÔNG');
				expect(chapters[0].html).toContain(
					'ANH TÔNG<a class="noteref" epub:type="noteref" role="doc-noteref" id="fnref642"'
				);
			});

			it('should support @@! to apply h1 main-chap style and no-toc without splitting into a new chapter page', () => {
				const txt = `@@ Chương 1
Nội dung phần 1
@@! Tiêu Đề Lớn Cùng Trang
Nội dung phần 2
@@ Chương 2
Nội dung chương 2`;
				const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
				expect(chapters).toHaveLength(2);
				expect(chapters[0].title).toBe('Chương 1');
				expect(chapters[0].html).toContain('<h1 class="main-chap center">Chương 1</h1>');
				expect(chapters[0].html).toContain(
					'<h1 class="main-chap center no-toc">Tiêu Đề Lớn Cùng Trang</h1>'
				);
				expect(chapters[0].html).toContain('<p>Nội dung phần 2</p>');
				expect(chapters[1].title).toBe('Chương 2');
			});

			it('should allow @@! inside [letter-box] without throwing page-split syntax error', () => {
				const txt = `@@ Chương 1
[letter-box]
@@! Tiêu Đề H1 Trong Hộp
Nội dung trong hộp
[/letter-box]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(true);
				expect(validation.errors).toHaveLength(0);

				const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
				expect(chapters).toHaveLength(1);
				expect(chapters[0].html).toContain(
					'<div class="letter-box">\n<h1 class="main-chap center no-toc">Tiêu Đề H1 Trong Hộp</h1>'
				);
			});

			it('should support @@!t and @@!p for left and right aligned h1 without TOC and page split', () => {
				const txt = `@@ Chương 1
@@!t Tiêu Đề Trái Không TOC
Nội dung 1
@@!p Tiêu Đề Phải Không TOC
Nội dung 2`;
				const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
				expect(chapters).toHaveLength(1);
				expect(chapters[0].html).toContain(
					'<h1 class="main-chap left no-toc">Tiêu Đề Trái Không TOC</h1>'
				);
				expect(chapters[0].html).toContain(
					'<h1 class="main-chap right no-toc">Tiêu Đề Phải Không TOC</h1>'
				);
			});

			it('should support formatted heading inside [new:center] and strip tags for chapter title', () => {
				const txt = `[new:center]
@ *Lời Tựa Đặc Biệt*
Nội dung trang giữa
[/new:center]`;
				const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
				expect(chapters).toHaveLength(1);
				expect(chapters[0].title).toBe('Lời Tựa Đặc Biệt');
				expect(chapters[0].html).toContain(
					'<h2 class="side-chap center"><b>Lời Tựa Đặc Biệt</b></h2>'
				);
			});

			it('should throw syntax error when parseTxtToChapters is called with invalid [/new:center] closing [new]', () => {
				const txt = `[new]\nTrang thường\n[/new:center]`;
				expect(() => parseTxtToChapters(txt, {}, 'Tên Sách')).toThrow(
					'Thẻ đóng [/new:center] chỉ được dùng để đóng khối [new:center]'
				);
			});

			it('should allow @@! and @! inside [letter] and [poem] without chapter split and with no-toc', () => {
				const txt = `@@ Chương 1
[letter-box]
[letter]
@@! Tiêu Đề Thư H1
@! Tiêu Đề Thư H2
Nội dung bức thư
[/letter]
[/letter-box]`;
				const validation = validateTxtSyntax(txt);
				expect(validation.isValid).toBe(true);
				expect(validation.errors).toHaveLength(0);

				const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
				expect(chapters).toHaveLength(1);
				expect(chapters[0].html).toContain(
					'<h1 class="main-chap center no-toc">Tiêu Đề Thư H1</h1>'
				);
				expect(chapters[0].html).toContain(
					'<h2 class="side-chap center no-toc">Tiêu Đề Thư H2</h2>'
				);
			});

			it('should warn and render plain <p> without stopping when @@ and @ appear inside [letter] or [poem]', () => {
				const txtWithChapter = `@@ Chương 1
[letter]
@@ Tên người dùng hoặc ký hiệu @@
[/letter]`;
				const val1 = validateTxtSyntax(txtWithChapter);
				expect(val1.isValid).toBe(true);
				expect(val1.errors).toHaveLength(0);
				expect(
					val1.warnings?.some(
						(w) =>
							w.message.toLowerCase().includes('trong khối [letter]') &&
							w.message.includes("chỉ có '@@!' mới được chuyển")
					)
				).toBe(true);

				const chapters1 = parseTxtToChapters(txtWithChapter, {}, 'Tên Sách');
				expect(chapters1).toHaveLength(1);
				expect(chapters1[0].html).toContain('<p>@@ Tên người dùng hoặc ký hiệu @@</p>');

				const txtWithSideChap = `@@ Chương 1
[poem]
@ Tác giả thơ @author
[/poem]`;
				const val2 = validateTxtSyntax(txtWithSideChap);
				expect(val2.isValid).toBe(true);
				expect(val2.errors).toHaveLength(0);
				expect(
					val2.warnings?.some(
						(w) =>
							w.message.toLowerCase().includes('trong khối [poem]') &&
							w.message.includes("chỉ có '@!' mới được chuyển")
					)
				).toBe(true);

				const chapters2 = parseTxtToChapters(txtWithSideChap, {}, 'Tên Sách');
				expect(chapters2).toHaveLength(1);
				expect(chapters2[0].html).toContain('<p>@ Tác giả thơ @author</p>');
			});

			it('should disable automatic dropcaps in [letter] and [poem] by default, but allow forced [c] dropcaps', () => {
				const txt = `@@ Chương 1
[letter]
@@! Tiêu Đề Thư
Đoạn văn bình thường không có dropcap dù đứng sau h1.
[N] gày tháng năm được dropcap thủ công bằng [c].
["A] nh đã đến hay chưa.
[/letter]`;
				const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
				expect(chapters).toHaveLength(1);
				expect(chapters[0].html).toContain(
					'<p>Đoạn văn bình thường không có dropcap dù đứng sau h1.</p>'
				);
				expect(chapters[0].html).toContain(
					'<p class="has-dropcap"><span class="dropcap">N</span>gày tháng năm được dropcap thủ công bằng [c].</p>'
				);
				expect(chapters[0].html).toContain(
					'<p class="has-dropcap"><span class="dropcap">&quot;A</span>nh đã đến hay chưa.</p>'
				);
			});

			it('should warn when [new] block does not contain any heading and receives default title', () => {
				const txt = `[new]
Trang lời đề tặng không có tiêu đề
[/new]
@@ Chương 1
Nội dung chương 1`;
				const warnings: string[] = [];
				const chapters = parseTxtToChapters(txt, { warnings }, 'Tên Sách');
				expect(chapters).toHaveLength(2);
				expect(chapters[0].title).toBe('Giới Thiệu');
				expect(chapters[0].hasCustomTitle).toBe(false);
				expect(warnings.some((w) => w.includes('Khối [new] không chứa tiêu đề'))).toBe(true);
			});

			describe('nested [poem] inside [letter] and [letter-box] tests', () => {
				it('should allow [poem] inside [letter] and parse into nested XHTML correctly', () => {
					const txt = `@@ Chương 1
[letter]
Gửi người em phương xa,
[poem]
Ánh trăng đầu ngõ
Gió thổi qua thềm
[/poem]
Thương nhớ nhiều,
[/letter]`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(true);
					expect(validation.errors).toHaveLength(0);

					const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
					expect(chapters).toHaveLength(1);
					const html = chapters[0].html;
					expect(html).toContain('<div class="letter">');
					expect(html).toContain('<p>Gửi người em phương xa,</p>');
					expect(html).toContain('<div class="poem">');
					expect(html).toContain('<p>Ánh trăng đầu ngõ</p>');
					expect(html).toContain('<p>Gió thổi qua thềm</p>');
					expect(html).toContain('</div>');
					expect(html).toContain('<p>Thương nhớ nhiều,</p>');
				});

				it('should allow [poem] inside [letter-box] and parse into nested XHTML correctly', () => {
					const txt = `@@ Chương 1
[letter-box]
Lời tựa trong khung hộp
[poem]
Rừng thu xào xạc lá rơi
Trăng non lấp ló sáng ngời trên cao
[/poem]
Lời kết trong khung hộp
[/letter-box]`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(true);
					expect(validation.errors).toHaveLength(0);

					const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
					expect(chapters).toHaveLength(1);
					const html = chapters[0].html;
					expect(html).toContain('<div class="letter-box">');
					expect(html).toContain('<p>Lời tựa trong khung hộp</p>');
					expect(html).toContain('<div class="poem">');
					expect(html).toContain('<p>Rừng thu xào xạc lá rơi</p>');
					expect(html).toContain('<p>Trăng non lấp ló sáng ngời trên cao</p>');
					expect(html).toContain('</div>');
					expect(html).toContain('<p>Lời kết trong khung hộp</p>');
				});

				it('should support 3-level nesting: [letter-box] -> [letter] -> [poem]', () => {
					const txt = `@@ Chương 1
[letter-box]
Mở đầu hộp
[letter]
Thư trong hộp
[poem]
Thơ trong thư trong hộp
[/poem]
Cuối thư
[/letter]
Kết thúc hộp
[/letter-box]`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(true);
					expect(validation.errors).toHaveLength(0);

					const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
					expect(chapters).toHaveLength(1);
					const html = chapters[0].html;
					expect(html).toContain('<div class="letter-box">');
					expect(html).toContain('<div class="letter">');
					expect(html).toContain('<div class="poem">');
					expect(html).toContain('<p>Thơ trong thư trong hộp</p>');
				});

				it('should catch error when [poem] inside [letter] is unclosed', () => {
					const txt = `@@ Chương 1
[letter]
Gửi em,
[poem]
Thơ dở dang không đóng
[/letter]`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(false);
					expect(
						validation.errors.some(
							(e) => e.message.includes('thẻ [poem]') && e.message.includes('chưa được đóng')
						)
					).toBe(true);
				});

				it('should reject nesting [poem] inside another [poem]', () => {
					const txt = `@@ Chương 1
[poem]
Thơ cha
[poem]
Thơ con không hợp lệ
[/poem]
[/poem]`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(false);
					expect(
						validation.errors.some((e) => e.message.includes('Mở thẻ [poem] khi thẻ [poem]'))
					).toBe(true);
				});

				it('should reject nesting [letter] inside [poem]', () => {
					const txt = `@@ Chương 1
[poem]
Thơ
[letter]
Thư không được nằm trong thơ
[/letter]
[/poem]`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(false);
					expect(
						validation.errors.some((e) => e.message.includes('Mở thẻ [letter] khi thẻ [poem]'))
					).toBe(true);
				});

				it('should support quotes and headings inside nested [poem] within [letter]', () => {
					const txt = `@@ Chương 1
[letter]
Thư mở đầu
[poem]
@! Tiêu Đề Bài Thơ
~ Trích thơ cổ
> Danh nhân
Dòng thơ tiếp
[/poem]
Thư kết thúc
[/letter]`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(true);

					const chapters = parseTxtToChapters(txt, {}, 'Tên Sách');
					const html = chapters[0].html;
					expect(html).toContain('<h2 class="side-chap center no-toc">Tiêu Đề Bài Thơ</h2>');
					expect(html).toContain(
						'<blockquote class="center"><p>Trích thơ cổ</p><footer>Danh nhân</footer></blockquote>'
					);
					expect(html).toContain('<p>Dòng thơ tiếp</p>');
				});
			});

			describe('TXT Safety Fixes: line breaks, crossed formatting, mid-book Chú thích, {n} & missing images', () => {
				it('should preserve separate lines in TXT poetry/lists even after assignSequentialChapterIds', () => {
					const txt = `@@ Chương 1
Thân em như tấm lụa đào
phất phơ giữa chợ biết vào tay ai

Mục một
mục hai`;
					const rawChapters = parseTxtToChapters(txt, {}, 'Sách');
					const chapters = assignSequentialChapterIds(rawChapters);
					expect(chapters[0].html).toContain('<p>Thân em như tấm lụa đào</p>');
					expect(chapters[0].html).toContain('<p>phất phơ giữa chợ biết vào tay ai</p>');
					expect(chapters[0].html).toContain('<p>Mục một</p>');
					expect(chapters[0].html).toContain('<p>mục hai</p>');
				});

				it('should warn on crossed inline formatting markers and avoid overlapping XHTML tags', () => {
					const txt = `@@ Chương 1\nCâu có _đậm /và_ nghiêng/ bị đan chéo.`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(true);
					expect(validation.warnings?.some((w) => w.message.includes('đan chéo nhau'))).toBe(true);

					const warnings: string[] = [];
					const chapters = parseTxtToChapters(txt, { warnings }, 'Sách');
					expect(warnings.some((w) => w.includes('đan chéo nhau'))).toBe(true);
					expect(chapters[0].html).toContain('<u>đậm /và</u> nghiêng/');
					expect(chapters[0].html).not.toContain('<u>đậm <i>và</u>');
				});

				it('should ignore standalone "Chú thích" or "Chú thích:" lines inside body prose', () => {
					const txt = `@@ Chương 1
Đoạn mở đầu.
Chú thích
Nội dung giải thích nằm trong chương 1.
@@ Chương 2
Nội dung chương 2 bình thường.`;
					const chapters = parseTxtToChapters(txt, {}, 'Sách');
					expect(chapters).toHaveLength(2);
					expect(chapters[0].html).toContain('<p>Chú thích</p>');
					expect(chapters[0].html).toContain('<p>Nội dung giải thích nằm trong chương 1.</p>');
					expect(chapters[1].title).toBe('Chương 2');
					expect(chapters.some((c) => c.fileName === 'notes')).toBe(false);
				});

				it('should stop and error on {2024} without Chú thích: section', () => {
					const txt = `@@ Chương 1\nNăm {2024} là một dấu mốc.`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(false);
					expect(validation.errors.some((e) => e.message.includes("'{2024}'"))).toBe(true);
					expect(() => parseTxtToChapters(txt, {}, 'Sách')).toThrow(/\{2024\}/);
				});

				it('should stop and error on missing/orphan/duplicate {n} footnotes (strict count === 2)', () => {
					const missingAndOrphanTxt = `@@ Chương 1
Đoạn có {1} hợp lệ và {2} bị thiếu.

Chú thích:
{1} Giải thích một.
{3} Giải thích thừa chưa gọi.`;
					const v1 = validateTxtSyntax(missingAndOrphanTxt);
					expect(v1.isValid).toBe(false);
					expect(v1.errors.some((e) => e.message.includes("'{2}'"))).toBe(true);
					expect(v1.errors.some((e) => e.message.includes("'{3}'"))).toBe(true);
					expect(() => parseTxtToChapters(missingAndOrphanTxt, {}, 'Sách')).toThrow(/\{2\}/);

					const duplicateCallTxt = `@@ Chương 1
Lần gọi đầu{1} và lần gọi thứ hai{1}.

Chú thích:
{1} Một giải thích.`;
					const v2 = validateTxtSyntax(duplicateCallTxt);
					expect(v2.isValid).toBe(false);
					expect(v2.errors.some((e) => e.message.includes("'{1}'"))).toBe(true);
					expect(() => parseTxtToChapters(duplicateCallTxt, {}, 'Sách')).toThrow(/\{1\}/);

					const duplicateDefTxt = `@@ Chương 1
Lần gọi duy nhất{1}.

Chú thích:
{1} Định nghĩa A.
{1} Định nghĩa B.`;
					const v3 = validateTxtSyntax(duplicateDefTxt);
					expect(v3.isValid).toBe(false);
					expect(v3.errors.some((e) => e.message.includes("'{1}'"))).toBe(true);
					expect(() => parseTxtToChapters(duplicateDefTxt, {}, 'Sách')).toThrow(/\{1\}/);
				});

				it('should stop and error when Chú thích: has leading prose/separator before {n} or multiple sections', () => {
					const leadingTextTxt = `@@ Chương 1
Nội dung có chú thích{1}.

Chú thích:
(Chú thích của dịch giả)
{1} Giải thích một.`;
					const v1 = validateTxtSyntax(leadingTextTxt);
					expect(v1.isValid).toBe(false);
					expect(v1.errors.some((e) => e.message.includes("Ngay sau 'Chú thích:' bắt buộc"))).toBe(
						true
					);
					expect(() => parseTxtToChapters(leadingTextTxt, {}, 'Sách')).toThrow(/Chú thích:/);

					const leadingDashTxt = `@@ Chương 1
Nội dung có chú thích{1}.

Chú thích:
---
{1} Giải thích một.`;
					expect(validateTxtSyntax(leadingDashTxt).isValid).toBe(false);

					const multiHeaderTxt = `@@ Chương 1
Nội dung{1}.

Chú thích:
{1} A.

Chú thích:
{2} B.`;
					const vMulti = validateTxtSyntax(multiHeaderTxt);
					expect(vMulti.isValid).toBe(false);
					expect(
						vMulti.errors.some((e) => e.message.includes("nhiều hơn một mục 'Chú thích:'"))
					).toBe(true);
				});

				it('should not emit false warnings for km/h or multi-underscore identifiers like ten_bien_nay', () => {
					const txt = `@@ Chương 1
Tốc độ đạt 60 km/h và biến tên là ten_bien_nay trong tài liệu.`;
					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(true);
					expect(validation.warnings ?? []).toHaveLength(0);
				});

				it('should not render <p>[hinh-9]</p> or dropcap when illustration is missing at Step 1 and should detect mismatches in reconciliation', () => {
					const txt = `@@ Chương 1
[hinh-9]
Đoạn sau ảnh.`;
					const warnings: string[] = [];
					const rawChapters = parseTxtToChapters(txt, { images: {}, warnings }, 'Sách');
					expect(rawChapters[0].html).not.toContain('<p>[hinh-9]</p>');
					expect(rawChapters[0].html).not.toContain('[hinh-9]');
					expect(rawChapters[0].html).not.toContain('<img');
					expect(warnings.some((w) => w.includes("'[hinh-9]' chưa có file ảnh minh họa"))).toBe(
						true
					);

					const chapters = assignSequentialChapterIds(rawChapters);
					const xhtml = buildChapterXhtml(
						{ title: 'Sách', author: 'A', language: 'vi' },
						chapters[0],
						false,
						'',
						null
					);
					expect(xhtml).not.toContain('<span class="dropcap">[</span>');
					expect(xhtml).not.toContain('[hinh-9]');

					// Pattern extraction & two-way reconciliation (supports [hinh-{anything}] with ASCII letters, digits, -, _, .)
					const tags = extractTxtIllustrationTags(
						`@@ C1\n[hinh-1]\n[hình-2]\n[hinh-3.jpg]\n[anh-4]\n[hinh-10]\n[hinh-chapter1-3]\n[hinh-chap_1_2]\n[hinh-chap1.2.4]\n[hinh-1..2]\n[hinh-.1]\n[hinh-1.]\n[hinh-]`
					);
					expect(tags.map((t) => t.tag)).toEqual([
						'hinh-1',
						'hinh-10',
						'hinh-chapter1-3',
						'hinh-chap_1_2',
						'hinh-chap1.2.4'
					]);

					const mismatchCheck = reconcileTxtIllustrations(tags, [
						{ name: 'hinh-1', fileName: 'hinh-1.jpg' },
						{ name: 'anh-10', fileName: 'anh-10.jpg' }
					]);
					expect(mismatchCheck.isValid).toBe(false);
					expect(mismatchCheck.missingTags).toEqual([
						'hinh-10',
						'hinh-chapter1-3',
						'hinh-chap_1_2',
						'hinh-chap1.2.4'
					]);
					expect(mismatchCheck.unmatchedFiles).toEqual(['anh-10.jpg']);

					// Case-insensitive match while preserving display tag and filename
					const caseCheck = reconcileTxtIllustrations(
						[
							{ tag: 'hinh-Chapter1-3', lineNum: 2 },
							{ tag: 'hinh-chap_1_2', lineNum: 3 },
							{ tag: 'hinh-chap1.2.4', lineNum: 4 }
						],
						[
							{ name: 'hinh-chapter1-3', fileName: 'hinh-chapter1-3.jpg' },
							{ name: 'hinh-chap_1_2', fileName: 'hinh-chap_1_2.png' },
							{ name: 'hinh-chap1.2.4', fileName: 'hinh-chap1.2.4.webp' }
						]
					);
					expect(caseCheck.isValid).toBe(true);
					expect(caseCheck.missingTags).toEqual([]);
					expect(caseCheck.unmatchedFiles).toEqual([]);

					// Render & syntax validation with _, -, and .
					const flexTxt = `@@ Chương 1\n[hinh-Chapter1-3]\n[hinh-chap_1_2]\n[hinh-chap1.2.4]`;
					const flexSyntax = validateTxtSyntax(flexTxt);
					expect(flexSyntax.isValid).toBe(true);
					expect(flexSyntax.warnings).toEqual([]);
					const flexChapters = parseTxtToChapters(
						flexTxt,
						{
							images: {
								'hinh-chapter1-3': { fileName: 'hinh-chapter1-3.jpg' },
								'hinh-chap_1_2': { fileName: 'hinh-chap_1_2.png' },
								'hinh-chap1.2.4': { fileName: 'hinh-chap1.2.4.webp' }
							}
						},
						'Sách'
					);
					expect(flexChapters[0].html).toContain('src="../images/hinh-chapter1-3.jpg"');
					expect(flexChapters[0].html).toContain('src="../images/hinh-chap_1_2.png"');
					expect(flexChapters[0].html).toContain('src="../images/hinh-chap1.2.4.webp"');

					const duplicateCheck = reconcileTxtIllustrations(
						[{ tag: 'hinh-1', lineNum: 2 }],
						[
							{ name: 'hinh-1', fileName: 'hinh-1.jpg' },
							{ name: 'hinh-1', fileName: 'hinh-1.png' }
						]
					);
					expect(duplicateCheck.isValid).toBe(false);
					expect(duplicateCheck.duplicateBaseNames.length).toBe(1);
				});

				it('should count {n} footnotes on escaped lines (\\@) to prevent duplicate IDs and false missing errors', () => {
					const dupEscapeTxt = `@@ Chương 1
A{1}.
\\@ dòng được escape có {1}

Chú thích:
{1} a`;
					const vDup = validateTxtSyntax(dupEscapeTxt);
					expect(vDup.isValid).toBe(false);
					expect(vDup.errors.some((e) => e.message.includes("'{1}'"))).toBe(true);
					expect(() => parseTxtToChapters(dupEscapeTxt, {}, 'Sách')).toThrow(/\{1\}/);

					const singleEscapeTxt = `@@ Chương 1
\\@ dòng được escape có {1}

Chú thích:
{1} a`;
					const vSingle = validateTxtSyntax(singleEscapeTxt);
					expect(vSingle.isValid).toBe(true);
					const chaps = parseTxtToChapters(singleEscapeTxt, {}, 'Sách');
					expect(chaps[0].html).toContain('id="fnref1"');
					expect(chaps[1].html).toContain('id="fn1"');
				});

				it('should protect XML entities (&, <, >), ignore non-letter leading chars in dropcap, and keep quote+letter 2-char dropcap', () => {
					const cases = [
						{
							body: '& rồi họ đi.',
							mustNotContain: '<span class="dropcap">',
							mustContain: '&amp; rồi họ đi.'
						},
						{
							body: '<Nhật ký> ngày đầu.',
							mustNotContain: '<span class="dropcap">',
							mustContain: '&lt;Nhật ký&gt;'
						},
						{
							body: '> Trích đoạn đầu.',
							mustNotContain: '<span class="dropcap">',
							mustContain: '&gt; Trích đoạn đầu.'
						},
						{
							body: '— Anh đi đâu?',
							mustNotContain: '<span class="dropcap">',
							mustContain: '— Anh đi đâu?'
						},
						{
							body: '- Anh đi đâu?',
							mustNotContain: '<span class="dropcap">',
							mustContain: '- Anh đi đâu?'
						},
						{
							body: '… Rồi mọi chuyện',
							mustNotContain: '<span class="dropcap">',
							mustContain: '… Rồi mọi chuyện'
						},
						{
							body: '(Trích nhật ký)',
							mustNotContain: '<span class="dropcap">',
							mustContain: '(Trích nhật ký)'
						},
						{ body: '###', mustNotContain: '<span class="dropcap">', mustContain: '• • •' },
						{
							body: '😀 Hôm nay vui',
							mustNotContain: '<span class="dropcap">',
							mustContain: '😀 Hôm nay vui'
						}
					];

					for (const c of cases) {
						const chaps = assignSequentialChapterIds(
							parseTxtToChapters(`@@ Chương 1\n${c.body}`, {}, 'Sách')
						);
						const xhtml = buildChapterXhtml(
							{ title: 'Sách', author: 'A', language: 'vi' },
							chaps[0],
							false,
							'',
							null
						);
						expect(xhtml).not.toContain(c.mustNotContain);
						expect(xhtml).toContain(c.mustContain);
						expect(validateXhtmlWellFormed(xhtml).valid).toBe(true);
					}

					// Leading {1} footnote link must not turn digit 1 into dropcap
					const fnFirstChaps = assignSequentialChapterIds(
						parseTxtToChapters(
							'@@ Chương 1\n{1} Mở đầu đoạn.\n\nChú thích:\n{1} Giải thích.',
							{},
							'Sách'
						)
					);
					const fnXhtml = buildChapterXhtml(
						{ title: 'Sách', author: 'A', language: 'vi' },
						fnFirstChaps[0],
						false,
						'',
						null
					);
					expect(fnXhtml).not.toContain('<span class="dropcap">');
					expect(validateXhtmlWellFormed(fnXhtml).valid).toBe(true);

					// Quote + letter special case must produce 2-char dropcap
					const quoteSamples = [
						{ input: '"Anh đi đâu?', expected: '<span class="dropcap">&quot;A</span>nh đi đâu?' },
						{ input: "'Em ơi!", expected: '<span class="dropcap">&apos;E</span>m ơi!' },
						{ input: '“Mỗi giây phút', expected: '<span class="dropcap">“M</span>ỗi giây phút' }
					];
					for (const q of quoteSamples) {
						const chaps = assignSequentialChapterIds(
							parseTxtToChapters(`@@ Chương 1\n${q.input}`, {}, 'Sách')
						);
						const xhtml = buildChapterXhtml(
							{ title: 'Sách', author: 'A', language: 'vi' },
							chaps[0],
							false,
							'',
							null
						);
						expect(xhtml).toContain(q.expected);
						expect(validateXhtmlWellFormed(xhtml).valid).toBe(true);
					}
				});

				it('should strip U+FFFF/U+FFFE, reject trailing-space image names like "hinh-1 .png", handle lone CR line endings, and validate XML well-formedness', () => {
					expect(escapeXml('A\uFFFFB\uFFFEC😀')).toBe('ABC😀');

					const rawWithIllegal = '@@ Chương 1\nĐoạn có \uFFFF ký tự lỗi.';
					const chapsIllegal = assignSequentialChapterIds(
						parseTxtToChapters(rawWithIllegal, {}, 'Sách')
					);
					const xhtmlIllegal = buildChapterXhtml(
						{ title: 'Sách', author: 'A', language: 'vi' },
						chapsIllegal[0],
						false,
						'',
						null
					);
					expect(xhtmlIllegal).not.toContain('\uFFFF');
					expect(validateXhtmlWellFormed(xhtmlIllegal).valid).toBe(true);

					// Trailing space image name must fail reconciliation consistently
					const spaceCheck = reconcileTxtIllustrations(
						[{ tag: 'hinh-1', lineNum: 2 }],
						[{ name: 'hinh-1 ', fileName: 'hinh-1 .png' }]
					);
					expect(spaceCheck.isValid).toBe(false);
					expect(spaceCheck.missingTags).toEqual(['hinh-1']);
					expect(spaceCheck.unmatchedFiles).toEqual(['hinh-1 .png']);

					// Lone CR line endings (classic Mac)
					const crTxt = '@@ Chương 1\rDòng một.\rDòng hai.\r@@ Chương 2\rKết thúc.';
					expect(validateTxtSyntax(crTxt).isValid).toBe(true);
					const crChaps = parseTxtToChapters(crTxt, {}, 'Sách');
					expect(crChaps).toHaveLength(2);
					expect(crChaps[0].html).toContain('<p>Dòng một.</p>');
					expect(crChaps[0].html).toContain('<p>Dòng hai.</p>');

					// Well-formed XML validator catches unescaped & and duplicate id
					expect(validateXhtmlWellFormed('<p><span class="dropcap">&</span>amp;</p>').valid).toBe(
						false
					);
					expect(validateXhtmlWellFormed('<p id="a">1</p><p id="a">2</p>').valid).toBe(false);
				});

				it('should convert standalone ___ to SVG line breaker outside and inside [new], [letter], [letter-box], [poem] without underline warnings', () => {
					expect(LINE_BREAKERS.map((b) => b.id)).toEqual([
						1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15
					]);
					for (const breaker of LINE_BREAKERS) {
						expect(breaker.svg).toMatch(/^<svg\b[^>]*\baria-hidden="true"/);
					}
					for (const breaker of LINE_BREAKERS.slice(0, 5)) {
						expect(breaker.svg).not.toContain('stroke-opacity="0.65"');
					}

					const txt = [
						'@@ Chương 1',
						'Đoạn mở đầu.',
						'___',
						'Đoạn chứa ___ ở giữa không đổi.',
						'\\___',
						'___',
						'!D',
						'Đoạn không dropcap.',
						'[letter]',
						'Thân gửi bạn,',
						'___',
						'Hẹn gặp lại.',
						'[/letter]',
						'[poem]',
						'Câu thơ một',
						'___',
						'Câu thơ hai',
						'[/poem]',
						'[letter-box]',
						'Nội dung trong khung',
						'___',
						'Phần sau khung',
						'[/letter-box]'
					].join('\n');

					const validation = validateTxtSyntax(txt);
					expect(validation.isValid).toBe(true);
					expect(validation.warnings).toEqual([]);

					const defaultChaps = parseTxtToChapters(txt, {}, 'Sách');
					expect(defaultChaps).toHaveLength(1);
					const html1 = defaultChaps[0].html!;
					expect((html1.match(/class="line-breaker-1"/g) || []).length).toBe(2);
					expect(html1).toContain('<p>Đoạn chứa ___ ở giữa không đổi.</p>');
					expect(html1).toContain('<p>___</p>');
					expect(html1).toContain(
						'<div class="letter">\n  <p>Thân gửi bạn,</p>\n  <p>___</p>\n  <p>Hẹn gặp lại.</p>\n</div>'
					);
					expect(html1).toContain(
						'<div class="poem">\n  <p>Câu thơ một</p>\n  <p>___</p>\n  <p>Câu thơ hai</p>\n</div>'
					);
					expect(html1).toContain(
						'<div class="letter-box">\n<p>Nội dung trong khung</p>\n<p>___</p>\n<p>Phần sau khung</p>\n</div>'
					);

					// Selecting another line breaker (e.g. Mẫu 12) or swapping via buildChapterXhtml produces valid XHTML
					// and automatically applies dropcap after standalone ___ (respecting !D)
					const customChaps = parseTxtToChapters(txt, { lineBreakerId: 12 }, 'Sách');
					expect((customChaps[0].html!.match(/class="line-breaker-12"/g) || []).length).toBe(2);

					const xhtmlSwapped = buildChapterXhtml(
						{ title: 'Sách', author: 'Tác giả', language: 'vi' },
						assignSequentialChapterIds(defaultChaps)[0],
						true,
						'',
						null,
						15
					);
					expect((xhtmlSwapped.match(/class="line-breaker-15"/g) || []).length).toBe(2);
					expect(xhtmlSwapped).not.toContain('line-breaker-1"');
					expect(xhtmlSwapped).toContain('xmlns="http://www.w3.org/2000/svg"');
					expect(xhtmlSwapped).toContain(
						'<p class="has-dropcap"><span class="dropcap">Đ</span>oạn chứa ___ ở giữa không đổi.</p>'
					);
					expect(xhtmlSwapped).toContain('<p>Đoạn không dropcap.</p>');
					expect(xhtmlSwapped).toContain('<p>___</p>');
					expect(validateXhtmlWellFormed(xhtmlSwapped).valid).toBe(true);

					// Standalone ___ inside [new] still renders SVG line breaker and auto-dropcap
					const newPageChaps = parseTxtToChapters(
						'[new]\nĐoạn đầu.\n___\nSau kẻ.\n[/new]',
						{},
						'Sách'
					);
					expect((newPageChaps[0].html!.match(/class="line-breaker-1"/g) || []).length).toBe(1);
					const newPageXhtml = buildChapterXhtml(
						{ title: 'Sách', author: 'Tác giả', language: 'vi' },
						assignSequentialChapterIds(newPageChaps)[0],
						true,
						'',
						null,
						1
					);
					expect(newPageXhtml).toContain(
						'<p class="has-dropcap"><span class="dropcap">S</span>au kẻ.</p>'
					);

					// Standalone ___ inside [new:center] renders SVG line breaker without auto-dropcap and passes syntax validation
					const centerTxt = '[new:center]\nLời đề tặng\n___\nKính tặng bạn đọc\n[/new:center]';
					expect(validateTxtSyntax(centerTxt)).toMatchObject({ isValid: true, warnings: [] });
					const centerChaps = parseTxtToChapters(centerTxt, {}, 'Sách');
					expect((centerChaps[0].html!.match(/class="line-breaker-1"/g) || []).length).toBe(1);
					const centerXhtml = buildChapterXhtml(
						{ title: 'Sách', author: 'Tác giả', language: 'vi' },
						assignSequentialChapterIds(centerChaps)[0],
						true,
						'',
						null,
						11
					);
					expect(centerXhtml).toContain('<section class="center-page">');
					expect((centerXhtml.match(/class="line-breaker-11"/g) || []).length).toBe(1);
					expect(centerXhtml).not.toContain('has-dropcap');
					expect(validateXhtmlWellFormed(centerXhtml).valid).toBe(true);
				});

				it('should allow packing TXT with footnote syntax errors when validateSyntax is false without duplicate XML IDs', () => {
					const missingNotesTxt = '@@ Chương 1\nĐoạn thử {1} chưa có chú thích.';
					expect(() => parseTxtToChapters(missingNotesTxt, {}, 'Sách')).toThrow();
					const relaxedChaps = parseTxtToChapters(
						missingNotesTxt,
						{ validateSyntax: false },
						'Sách'
					);
					expect(relaxedChaps).toHaveLength(1);
					expect(relaxedChaps[0].html).toContain('{1}');

					// Duplicate {1} in body and Chú thích: must not emit duplicate XML id="fnref1" or id="fn1"
					const dupTxt = [
						'@@ Chương 1',
						'Lần 1 {1} và lần 2 {1}.',
						'Chú thích:',
						'{1} Giải nghĩa đầu.',
						'{1} Giải nghĩa trùng.'
					].join('\n');
					const dupChaps = assignSequentialChapterIds(
						parseTxtToChapters(dupTxt, { validateSyntax: false }, 'Sách')
					);
					expect(dupChaps).toHaveLength(2);
					const chap1Xhtml = buildChapterXhtml(
						{ title: 'Sách', author: 'A', language: 'vi' },
						dupChaps[0]
					);
					const notesXhtml = buildChapterXhtml(
						{ title: 'Sách', author: 'A', language: 'vi' },
						dupChaps[1]
					);
					expect(validateXhtmlWellFormed(chap1Xhtml).valid).toBe(true);
					expect(validateXhtmlWellFormed(notesXhtml).valid).toBe(true);
				});

				it('should validate optional single leading [info]...[/info] block rules strictly', () => {
					// 1. TXT without [info] passes with zero errors
					expect(validateTxtSyntax('@@ Chương 1\nNội dung thường.').isValid).toBe(true);

					// 2. Leading empty or partial [info] block passes cleanly with zero warnings
					const partialInfo = [
						'',
						'[info]',
						'Tác giả: Nam Cao',
						'Ghi chú tuỳ chọn không đầy đủ /không sao *hết {1}',
						'[/info]',
						'',
						'@@ Chương 1',
						'Chữ mở đầu.'
					].join('\n');
					expect(validateTxtSyntax(partialInfo)).toMatchObject({ isValid: true, warnings: [] });

					const emptyInfo = '[info]\n[/info]\n\n@@ Chương 1\nNội dung.';
					expect(validateTxtSyntax(emptyInfo).isValid).toBe(true);

					// Does not create a spurious chapter from [info]
					const parsed = parseTxtToChapters(partialInfo, {}, 'Sách');
					expect(parsed).toHaveLength(1);
					expect(parsed[0].title).toBe('Chương 1');

					// 3. [info] NOT first in file -> error
					const lateInfo = '@@ Chương 1\nNội dung.\n\n[info]\nTác giả: Nam Cao\n[/info]';
					const lateRes = validateTxtSyntax(lateInfo);
					expect(lateRes.isValid).toBe(false);
					expect(lateRes.errors[0].tag).toBe('[info]');
					expect(lateRes.errors[0].message).toContain('đứng đầu tiên');

					// 4. [info] nested inside [new] -> error
					const nestedInfo = '[new]\n[info]\nTác giả: Nam Cao\n[/info]\n[/new]';
					const nestedRes = validateTxtSyntax(nestedInfo);
					expect(nestedRes.isValid).toBe(false);
					expect(nestedRes.errors.some((e) => e.tag === '[info]')).toBe(true);

					// 5. Multiple [info] blocks (> 1) -> error
					const dupInfo = [
						'[info]',
						'Tác giả: A',
						'[/info]',
						'@@ Chương 1',
						'Nội dung.',
						'[info]',
						'Tác giả: B',
						'[/info]'
					].join('\n');
					const dupRes = validateTxtSyntax(dupInfo);
					expect(dupRes.isValid).toBe(false);
					expect(dupRes.errors[0].tag).toBe('[info]');
					expect(dupRes.errors[0].message).toContain('nhiều hơn một khối [info]');

					// 6. Unclosed [info] -> error
					const unclosedInfo = '[info]\nTác giả: A\n@@ Chương 1\nNội dung.';
					const unclosedRes = validateTxtSyntax(unclosedInfo);
					expect(unclosedRes.isValid).toBe(false);
					expect(unclosedRes.errors[0].message).toContain('[/info]');
				});

				it('should NOT double-escape quotes, ampersands, or angle brackets in chapter titles and TOC', () => {
					const txt = [
						'@@ "Mở Đầu" & \'Khúc Nhạc\' <1>',
						'@ "ăn cơm" & "uống trà"',
						'Nội dung.'
					].join('\n');

					const chapters = assignSequentialChapterIds(parseTxtToChapters(txt, {}, 'Sách'));
					expect(chapters).toHaveLength(1);
					expect(chapters[0].title).toBe('"Mở Đầu" & \'Khúc Nhạc\' <1>');

					const meta = {
						title: 'Sách Test',
						author: 'Tác giả',
						language: 'vi',
						publisher: '',
						identifier: 'urn:uuid:test-toc-escape'
					};
					const chapterXhtml = buildChapterXhtml(meta, chapters[0]);
					const navXhtml = buildNavXhtml(meta, chapters);
					const tocNcx = buildTocNcx(meta, chapters);

					expect(chapterXhtml).toContain(
						'<title>&quot;Mở Đầu&quot; &amp; &apos;Khúc Nhạc&apos; &lt;1&gt;</title>'
					);
					expect(navXhtml).toContain('&quot;ăn cơm&quot; &amp; &quot;uống trà&quot;');
					expect(tocNcx).toContain('&quot;ăn cơm&quot; &amp; &quot;uống trà&quot;');

					expect(chapterXhtml).not.toContain('&amp;quot;');
					expect(navXhtml).not.toContain('&amp;quot;');
					expect(navXhtml).not.toContain('&amp;amp;');
					expect(tocNcx).not.toContain('&amp;quot;');
					expect(tocNcx).not.toContain('&amp;amp;');
				});

				it('should unescape \\!D in prose and inside [poem]/[letter] without dropping !D', () => {
					const txt = [
						'@@ Chương 1',
						'\\!D Chữ thường đầu dòng',
						'[poem]',
						'\\!D Trong thơ',
						'[/poem]',
						'[letter]',
						'\\!D Trong thư',
						'[/letter]'
					].join('\n');

					expect(validateTxtSyntax(txt)).toMatchObject({ isValid: true, errors: [], warnings: [] });
					expect(extractTxtIllustrationTags(txt)).toEqual([]);

					const chapters = parseTxtToChapters(txt, {}, 'Sách');
					expect(chapters).toHaveLength(1);
					expect(chapters[0].html).toContain('<p>!D Chữ thường đầu dòng</p>');
					expect(chapters[0].html).toContain('<p>!D Trong thơ</p>');
					expect(chapters[0].html).toContain('<p>!D Trong thư</p>');
					expect(chapters[0].html).not.toContain('no-dropcap');
				});

				describe('[heading-box] block syntax, XHTML rendering, TOC, ornaments & dropcap', () => {
					it('should parse [heading-box] with @@t legend (left), @! inner heading (center, no-toc), TOC, no ornaments, and auto-dropcap after box', () => {
						const txt = [
							'@@ Chương Mở Đầu',
							'Đoạn mở đầu.',
							'[heading-box]',
							'@@t Chương 1',
							'@! LỪA ĐẢO LỘ DIỆN, KIẾM TIỀN KẾT THÚC',
							'[/heading-box]',
							'Đoạn văn ngay sau hộp tiêu đề tự động dropcap.',
							'[heading-box]',
							'@p Mục Phụ Trong Chương',
							'@!t Phụ đề căn trái',
							'[/heading-box]',
							'!D Đoạn này không dropcap.'
						].join('\n');

						const validation = validateTxtSyntax(txt);
						expect(validation).toMatchObject({ isValid: true, errors: [] });

						const chapters = assignSequentialChapterIds(parseTxtToChapters(txt, {}, 'Sách'));
						expect(chapters).toHaveLength(2);
						expect(chapters[1].title).toBe('Chương 1');

						const meta = {
							title: 'Heading Box Book',
							author: 'Tác giả',
							language: 'vi',
							publisher: '',
							identifier: 'urn:uuid:heading-box-test'
						};
						const ornaments = {
							chapterOrnament: {
								blob: new Blob([new Uint8Array([1])]),
								fileName: 'orn-h1.png',
								mimeType: 'image/png'
							},
							subchapterOrnament: {
								blob: new Blob([new Uint8Array([1])]),
								fileName: 'orn-h2.png',
								mimeType: 'image/png'
							}
						};

						const ch1Xhtml = buildChapterXhtml(meta, chapters[1], false, '', ornaments);
						// Box 1: left alignment, standard h1 main-chap inside table.hb-top, inner h2 center (H2 main, not h2-sub)
						expect(ch1Xhtml).toContain('<div class="heading-box hb-align-left">');
						expect(ch1Xhtml).toContain('<table class="hb-top">');
						expect(ch1Xhtml).toContain('<div class="hb-dot"></div>');
						expect(ch1Xhtml).toContain('<h1 class="main-chap heading-box-kicker">Chương 1</h1>');
						expect(ch1Xhtml).toContain('<div class="hb-body">');
						expect(ch1Xhtml).toContain(
							'<h2 class="side-chap center heading-box-title">LỪA ĐẢO LỘ DIỆN, KIẾM TIỀN KẾT THÚC</h2>'
						);
						// Second heading-box with @p (h2) right and @!t (h2) inner heading left (2nd consecutive h2 -> h2-sub)
						expect(ch1Xhtml).toContain('<div class="heading-box hb-align-right">');
						expect(ch1Xhtml).toContain(
							'<h2 class="side-chap heading-box-kicker">Mục Phụ Trong Chương</h2>'
						);
						expect(ch1Xhtml).toContain(
							'<h2 class="side-chap left heading-box-title h2-sub">Phụ đề căn trái</h2>'
						);
						// Zero ornaments inside or above heading-box headings
						expect(ch1Xhtml).not.toContain('chapter-ornament');
						expect(ch1Xhtml).not.toContain('subchapter-ornament');
						// Auto-dropcap applied to paragraph right after [/heading-box], skipped on !D paragraph
						expect(ch1Xhtml).toContain(
							'<p class="has-dropcap"><span class="dropcap">Đ</span>oạn văn ngay sau hộp tiêu đề tự động dropcap.</p>'
						);
						expect(ch1Xhtml).toContain('<p>Đoạn này không dropcap.</p>');

						// TOC includes @@t Chương 1 and @p Mục Phụ Trong Chương, excludes @! lines
						const navXhtml = buildNavXhtml(meta, chapters);
						expect(navXhtml).toContain('Chương 1');
						expect(navXhtml).toContain('Mục Phụ Trong Chương');
						expect(navXhtml).not.toContain('LỪA ĐẢO LỘ DIỆN');
						expect(navXhtml).not.toContain('Phụ đề căn trái');
					});

					it('should support center alignment, long kicker (.hb-long), and single-line box (.hb-body-empty) with unique heading IDs', () => {
						const txt = [
							'[heading-box]',
							'@@ Khung Tiêu Đề Căn Giữa Dài Hơn Hai Mươi Tám Ký Tự Để Tự Xuống Dòng',
							'@! Phụ đề 1',
							'@!p Phụ đề 2 căn phải',
							'[/heading-box]',
							'[heading-box]',
							'@! Hộp 1 dòng duy nhất',
							'[/heading-box]'
						].join('\n');

						const chapters = assignSequentialChapterIds(parseTxtToChapters(txt, {}, 'Sách'));
						expect(chapters).toHaveLength(1);
						const xhtml = buildChapterXhtml(
							{ title: 'T', author: 'A', language: 'vi', publisher: '', identifier: 'u' },
							chapters[0]
						);

						expect(xhtml).toContain('<div class="heading-box hb-align-center hb-long">');
						expect(xhtml).toContain('<h2 class="side-chap center heading-box-title">Phụ đề 1</h2>');
						expect(xhtml).toContain(
							'<h2 class="side-chap right heading-box-title h2-sub">Phụ đề 2 căn phải</h2>'
						);
						expect(xhtml).toContain('<div class="hb-body hb-body-empty"></div>');

						// Verify all heading IDs in the rendered chapter are unique
						const ids = Array.from(xhtml.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]);
						expect(new Set(ids).size).toBe(ids.length);
					});

					it('should validate strict [heading-box] rules: headings-only, no @@ on line 2+, no invalid nesting, and [new]/[new:center] exclusivity', () => {
						// 1. Plain text or other syntax inside [heading-box] -> error
						const proseInside = validateTxtSyntax(
							'[heading-box]\n@@ Chương 1\nVăn bản thường\n[/heading-box]'
						);
						expect(proseInside.isValid).toBe(false);
						expect(proseInside.errors[0].message).toContain('chỉ được phép chứa các dòng tiêu đề');

						const escapedInside = validateTxtSyntax(
							'[heading-box]\n@@ Chương 1\n\\@ Thoát\n[/heading-box]'
						);
						expect(escapedInside.isValid).toBe(false);

						// 2. Second line using @@ (without !) -> error
						const doubleAtLine2 = validateTxtSyntax(
							'[heading-box]\n@@ Chương 1\n@@ Chương 2\n[/heading-box]'
						);
						expect(doubleAtLine2.isValid).toBe(false);
						expect(doubleAtLine2.errors[0].message).toContain(
							'chỉ dòng tiêu đề đầu tiên mới được dùng'
						);

						// 3. Empty [heading-box] -> error
						const emptyBox = validateTxtSyntax('[heading-box]\n[/heading-box]');
						expect(emptyBox.isValid).toBe(false);

						// 4. Disallow nesting [heading-box] inside [letter-box], [poem], [letter], or [heading-box]
						expect(
							validateTxtSyntax(
								'[letter-box]\n[heading-box]\n@! A\n@! B\n[/heading-box]\n[/letter-box]'
							).isValid
						).toBe(false);
						expect(
							validateTxtSyntax(
								'[heading-box]\n@@ A\n[heading-box]\n@! B\n[/heading-box]\n[/heading-box]'
							).isValid
						).toBe(false);

						// 5. [new] / [new:center] with 1 [heading-box] and no outside headings -> valid
						const validNew = validateTxtSyntax(
							'[new:center]\n[heading-box]\n@@ PHẦN I\n@! Khởi Đầu\n[/heading-box]\nLời đề tặng.\n[/new]'
						);
						expect(validNew).toMatchObject({ isValid: true, errors: [] });

						// 6. [new] with 2 [heading-box] -> error
						const twoBoxesInNew = validateTxtSyntax(
							'[new]\n[heading-box]\n@@ A\n@! B\n[/heading-box]\n[heading-box]\n@ C\n@! D\n[/heading-box]\n[/new]'
						);
						expect(twoBoxesInNew.isValid).toBe(false);
						expect(twoBoxesInNew.errors[0].message).toContain('tối đa 1 khối [heading-box]');

						// 7. [new] with @@/@ outside BEFORE [heading-box] -> error
						const headingBeforeBox = validateTxtSyntax(
							'[new]\n@@ Tiêu đề ngoài\n[heading-box]\n@! Trong hộp\n@! Phụ đề\n[/heading-box]\n[/new]'
						);
						expect(headingBeforeBox.isValid).toBe(false);
						expect(headingBeforeBox.errors[0].message).toContain(
							'không được phép dùng thêm [heading-box]'
						);

						// 8. [new:center] with @@/@ outside AFTER [heading-box] -> error
						const headingAfterBox = validateTxtSyntax(
							'[new:center]\n[heading-box]\n@@ Trong hộp\n@! Phụ đề\n[/heading-box]\n@ Tiêu đề ngoài\n[/new]'
						);
						expect(headingAfterBox.isValid).toBe(false);
						expect(headingAfterBox.errors[0].message).toContain(
							'bắt buộc phải nằm bên trong [heading-box]'
						);
					});

					it('should validate and parse the downloadable sample TXT in docs/txt-syntax-guide.html cleanly', () => {
						const guidePath = path.resolve(process.cwd(), 'docs/txt-syntax-guide.html');
						const html = fs.readFileSync(guidePath, 'utf-8');
						const match = html.match(/<pre[^>]*id="full-sample-code"[^>]*>([\s\S]*?)<\/pre>/);
						expect(match).not.toBeNull();
						const rawSample = match![1]
							.replace(/<[^>]+>/g, '')
							.replace(/&gt;/g, '>')
							.replace(/&lt;/g, '<')
							.replace(/&amp;/g, '&')
							.trim();

						const validation = validateTxtSyntax(rawSample);
						expect(validation).toMatchObject({ isValid: true, errors: [], warnings: [] });

						const chapters = parseTxtToChapters(rawSample, {}, 'Default');
						expect(chapters.length).toBeGreaterThanOrEqual(4);
						const combinedHtml = chapters.map((c) => c.html).join('\n');
						expect(combinedHtml).toContain('class="center-page"');
						expect(combinedHtml).toMatch(/class="heading-box\b/);
						expect(combinedHtml).toContain('class="letter-box"');
						expect(combinedHtml).toContain('class="noteref"');
						expect(extractTxtIllustrationTags(rawSample).map((t) => t.tag)).toContain('hinh-1');
					});
				});

				describe('[wrap] block syntax, XHTML rendering, ornaments, wrapBoxId & dropcap', () => {
					it('should parse [wrap] with @@/@/~/&gt;/___/[orn-@@]/[orn-@], skip auto-ornaments for @@/@, update lineBreakerId/wrapBoxId dynamically, preserve TOC, and auto-dropcap after [/wrap]', () => {
						const txt = [
							'[wrap]',
							'@@p CHƯƠNG MỘT',
							'@t Những Ngày Mưa Rơi Trên Đồi Thông Cũ',
							'___',
							'~t Đừng đếm những ngày đã qua.',
							'>p — Khuyết danh',
							'[/wrap]',
							'Đoạn văn ngay sau khung wrap tự động dropcap.',
							'[wrap]',
							'[orn-@@]',
							'@! Tiêu đề phụ không mục lục',
							'> — Tác giả độc lập',
							'[/wrap]',
							'!D Đoạn này không dropcap.'
						].join('\n');

						const validation = validateTxtSyntax(txt);
						expect(validation).toMatchObject({ isValid: true, errors: [] });

						const chapters = assignSequentialChapterIds(
							parseTxtToChapters(txt, { wrapBoxId: 4, lineBreakerId: 2 }, 'Sách')
						);
						expect(chapters).toHaveLength(1);
						expect(chapters[0].title).toBe('CHƯƠNG MỘT');
						expect(chapters[0].html).toContain('class="wrap-box wrap-box-4"');
						expect(chapters[0].html).toContain('class="line-breaker-2"');

						const meta = {
							title: 'Wrap Box Book',
							author: 'Tác giả',
							language: 'vi',
							publisher: '',
							identifier: 'urn:uuid:wrap-box-test'
						};
						const ornaments = {
							chapterOrnament: {
								blob: new Blob([new Uint8Array([1])]),
								fileName: 'pre-chap.png',
								mimeType: 'image/png',
								align: 'center' as const
							},
							subchapterOrnament: {
								blob: new Blob([new Uint8Array([1])]),
								fileName: 'pre-small-chap.png',
								mimeType: 'image/png',
								align: 'center' as const
							}
						};

						// Dynamically switch lineBreakerId to 11 and wrapBoxId to 12 at pack time
						const xhtml12 = buildChapterXhtml(meta, chapters[0], false, '', ornaments, 11, 12);
						expect(xhtml12).toContain('<div class="wrap-box wrap-box-12">');

						// Dynamically switch lineBreakerId to 11 and wrapBoxId to 7 at pack time
						const xhtml = buildChapterXhtml(meta, chapters[0], false, '', ornaments, 11, 7);

						expect(xhtml).toContain('<div class="wrap-box-outer">');
						expect(xhtml).toContain('<div class="wrap-box wrap-box-7">');
						expect(xhtml).toContain('<div class="wrap-box-inner">');
						expect(xhtml).not.toContain('wrap-box-4');

						// Line breaker inside [wrap] updates dynamically to line-breaker-11
						expect(xhtml).toContain('<div class="line-breaker-11" aria-hidden="true">');
						expect(xhtml).not.toContain('line-breaker-2');

						// Auto ornaments are NOT injected for @@ or @ inside [wrap], only manual [orn-@@] renders
						expect(xhtml).toContain('<div class="chapter-ornament center orn-manual">');
						expect((xhtml.match(/class="chapter-ornament/g) || []).length).toBe(1);
						expect(xhtml).not.toContain('subchapter-ornament');

						// Individual alignment inside wrap box is preserved
						expect(xhtml).toContain('<h1 class="main-chap right"');
						expect(xhtml).toContain('<h2 class="side-chap left"');
						expect(xhtml).toContain('<blockquote class="left"><p>Đừng đếm những ngày đã qua.</p>');
						expect(xhtml).toContain('<footer class="right">— Khuyết danh</footer>');

						// Auto-dropcap applied to first paragraph right after [/wrap], NOT inside blockquote, skipped on !D
						expect(xhtml).toContain(
							'<p class="has-dropcap"><span class="dropcap">Đ</span>oạn văn ngay sau khung wrap tự động dropcap.</p>'
						);
						expect(xhtml).toContain('<p>Đoạn này không dropcap.</p>');
						expect(xhtml).not.toContain('<span class="dropcap">Đ</span>ừng đếm');

						// TOC includes @@p CHƯƠNG MỘT and @t Những Ngày..., excludes @!
						const navXhtml = buildNavXhtml(meta, chapters);
						expect(navXhtml).toContain('CHƯƠNG MỘT');
						expect(navXhtml).toContain('Những Ngày Mưa Rơi Trên Đồi Thông Cũ');
						expect(navXhtml).not.toContain('Tiêu đề phụ không mục lục');
					});

					it('should support [orn-@@] and ___ before @@ inside [wrap] without breaking chapter splitting', () => {
						const txt = [
							'@@ Chương 0',
							'Mở đầu.',
							'[wrap]',
							'[orn-@@]',
							'___',
							'@@ Chương 1',
							'[orn-@]',
							'[/wrap]',
							'Nội dung chương 1.'
						].join('\n');

						expect(validateTxtSyntax(txt)).toMatchObject({ isValid: true, errors: [] });
						const chapters = assignSequentialChapterIds(
							parseTxtToChapters(txt, { lineBreakerId: 5 }, 'Sách')
						);
						expect(chapters).toHaveLength(2);
						expect(chapters[1].title).toBe('Chương 1');
						expect(chapters[1].html).toContain('<div class="wrap-box-outer">');
						expect(chapters[1].html).toContain('class="chapter-ornament center orn-manual"');
						expect(chapters[1].html).toContain('class="line-breaker-5"');
						expect(chapters[1].html).toContain('class="subchapter-ornament center orn-manual"');
					});

					it('should enforce strict [wrap] validation: allow @@/@/~/&gt;/___/[orn-@@]/[orn-@]; reject plain text, escaped lines, empty [wrap], @@ after headings/quotes, and invalid nesting', () => {
						// Plain text inside [wrap] -> error
						expect(validateTxtSyntax('[wrap]\n@@ Chương 1\nĐoạn văn thường\n[/wrap]').isValid).toBe(
							false
						);
						// Escaped syntax inside [wrap] -> error
						expect(validateTxtSyntax('[wrap]\n@@ Chương 1\n\\@ Thoát\n[/wrap]').isValid).toBe(
							false
						);
						// Scene break ###, --- or !D inside [wrap] -> error
						expect(validateTxtSyntax('[wrap]\n@@ Chương 1\n###\n[/wrap]').isValid).toBe(false);
						expect(validateTxtSyntax('[wrap]\n@@ Chương 1\n---\n[/wrap]').isValid).toBe(false);
						expect(validateTxtSyntax('[wrap]\n!D Không dropcap\n[/wrap]').isValid).toBe(false);
						// ___ and [orn-@@]/[orn-@] inside [wrap] -> valid
						expect(
							validateTxtSyntax('[wrap]\n[orn-@@]\n___\n@@ Chương 1\n[orn-@]\n[/wrap]').isValid
						).toBe(true);
						// Empty [wrap] -> error
						expect(validateTxtSyntax('[wrap]\n[/wrap]').isValid).toBe(false);
						// Unclosed [wrap] -> error
						expect(validateTxtSyntax('[wrap]\n@@ Chương 1').isValid).toBe(false);
						// Second heading line using @@ without ! -> error
						expect(validateTxtSyntax('[wrap]\n@@ Chương 1\n@@ Chương 2\n[/wrap]').isValid).toBe(
							false
						);
						// Disallow nesting inside [letter-box], [poem], [letter], [heading-box], or [wrap]
						expect(
							validateTxtSyntax('[letter-box]\n[wrap]\n@! A\n[/wrap]\n[/letter-box]').isValid
						).toBe(false);
						expect(validateTxtSyntax('[wrap]\n@@ A\n[poem]\nThơ\n[/poem]\n[/wrap]').isValid).toBe(
							false
						);
						// Valid inside [new] and [new:center]
						expect(
							validateTxtSyntax(
								'[new:center]\n[wrap]\n@@ PHẦN I\n___\n~ Lời tựa\n>p Tác giả\n[/wrap]\n[/new]'
							).isValid
						).toBe(true);
					});

					it('should allow [orn-@@] and [orn-@] (center default, t=left, p=right) outside blocks and in [wrap], reject in [heading-box]/[letter]/[poem]/[letter-box], and ignore above @@/@ outside [wrap]', () => {
						const txt = [
							'[orn-@@]',
							'@@ Chương Đầu',
							'Đoạn mở đầu.',
							'[orn-@@]',
							'Đoạn giữa chương không tự dropcap.',
							'[orn-@@t]',
							'[orn-@@p]',
							'[orn-@]',
							'[orn-@t]',
							'[orn-@p]',
							'Đoạn sau ornament.',
							'[orn-@@]',
							'@@ Chương Tiếp',
							'[new]',
							'[orn-@@p]',
							'@@ Chương Trong New',
							'[orn-@t]',
							'@ Mục Trong New',
							'\\[orn-@@]',
							'\\[orn-@@t]',
							'\\[orn-@p]',
							'[/new]'
						].join('\n');

						expect(validateTxtSyntax(txt)).toMatchObject({ isValid: true, errors: [] });

						// Disallow [orn-...] inside [heading-box], [letter], [poem], [letter-box], and after Chú thích:
						expect(
							validateTxtSyntax('[heading-box]\n@@ Nhãn\n[orn-@]\n@ Tiêu đề\n[/heading-box]')
								.isValid
						).toBe(false);
						expect(validateTxtSyntax('[heading-box]\n[orn-@@]\n@@ A\n[/heading-box]').isValid).toBe(
							false
						);
						expect(validateTxtSyntax('[letter]\n[orn-@]\nThư\n[/letter]').isValid).toBe(false);
						expect(validateTxtSyntax('[poem]\n[orn-@@]\nThơ\n[/poem]').isValid).toBe(false);
						expect(validateTxtSyntax('[letter-box]\n[orn-@t]\nHộp\n[/letter-box]').isValid).toBe(
							false
						);
						expect(validateTxtSyntax('Đoạn{1}\n\nChú thích:\n{1} Giải\n[orn-@@p]').isValid).toBe(
							false
						);

						// Top-level [orn-@@] before [new] or [new:center] is also ignored without creating blank Chương 1
						const beforeNewChaps = parseTxtToChapters(
							'[orn-@@]\n[new]\n@@ Trang Bìa\nNội dung.\n[/new]',
							{},
							'Sách'
						);
						expect(beforeNewChaps).toHaveLength(1);
						expect(beforeNewChaps[0].title).toBe('Trang Bìa');
						expect(beforeNewChaps[0].html).not.toContain('orn-manual');

						// Even when validateSyntax is false, [orn-@] in [heading-box] no longer produces mismatched </div>
						const fallbackHeadingBoxChaps = parseTxtToChapters(
							'[heading-box]\n@@ Nhãn\n[orn-@]\n@ Tiêu đề\n[/heading-box]\nNội dung.',
							{ validateSyntax: false },
							'Sách'
						);
						expect(fallbackHeadingBoxChaps).toHaveLength(1);
						expect(fallbackHeadingBoxChaps[0].html).not.toContain('orn-manual');

						const chapters = assignSequentialChapterIds(parseTxtToChapters(txt, {}, 'Sách'));
						// Top-level [orn-@@] before first @@ is ignored -> does not create blank "Chương 1"
						expect(chapters).toHaveLength(3);
						expect(chapters.map((c) => c.title)).toEqual([
							'Chương Đầu',
							'Chương Tiếp',
							'Chương Trong New'
						]);

						const meta = {
							title: 'Manual Orn Book',
							author: 'Tác giả',
							language: 'vi',
							publisher: '',
							identifier: 'urn:uuid:manual-orn-test'
						};
						const ornaments = {
							chapterOrnament: {
								blob: new Blob([new Uint8Array([1])]),
								fileName: 'chap.png',
								mimeType: 'image/png',
								align: 'left' as const
							},
							subchapterOrnament: {
								blob: new Blob([new Uint8Array([1])]),
								fileName: 'sub.png',
								mimeType: 'image/png',
								align: 'right' as const
							}
						};

						const ch1Xhtml = buildChapterXhtml(meta, chapters[0], false, '', ornaments);
						// Only 1 auto ornament for @@ Chương Đầu (top-level [orn-@@] was ignored) + 6 standalone manual ornaments
						expect((ch1Xhtml.match(/class="chapter-ornament/g) || []).length).toBe(4);
						expect((ch1Xhtml.match(/class="subchapter-ornament/g) || []).length).toBe(3);
						expect(ch1Xhtml).toContain(
							'<div class="chapter-ornament center orn-manual">\n  <img src="../images/chap.png" alt=""/>\n</div>'
						);
						expect(ch1Xhtml).toContain(
							'<div class="chapter-ornament left orn-manual">\n  <img src="../images/chap.png" alt=""/>\n</div>'
						);
						expect(ch1Xhtml).toContain(
							'<div class="chapter-ornament right orn-manual">\n  <img src="../images/chap.png" alt=""/>\n</div>'
						);
						expect(ch1Xhtml).toContain(
							'<div class="subchapter-ornament center orn-manual">\n  <img src="../images/sub.png" alt=""/>\n</div>'
						);
						expect(ch1Xhtml).toContain(
							'<div class="subchapter-ornament left orn-manual">\n  <img src="../images/sub.png" alt=""/>\n</div>'
						);
						expect(ch1Xhtml).toContain(
							'<div class="subchapter-ornament right orn-manual">\n  <img src="../images/sub.png" alt=""/>\n</div>'
						);
						// Paragraph after standalone [orn-@@] does NOT auto-dropcap
						expect(ch1Xhtml).toContain('<p>Đoạn giữa chương không tự dropcap.</p>');

						// [orn-@@] / [orn-@] above @@ / @ in [new] are ignored so only heading's own ornament renders
						const ch3Xhtml = buildChapterXhtml(meta, chapters[2], false, '', ornaments);
						expect(ch3Xhtml).not.toContain('orn-manual');
						expect(ch3Xhtml).toContain('<div class="chapter-ornament left">');
						expect(ch3Xhtml).toContain('<div class="subchapter-ornament right">');
						expect((ch3Xhtml.match(/class="chapter-ornament/g) || []).length).toBe(1);
						expect((ch3Xhtml.match(/class="subchapter-ornament/g) || []).length).toBe(1);
						expect(ch3Xhtml).toContain('<p>[orn-@@]</p>');
						expect(ch3Xhtml).toContain('<p>[orn-@@t]</p>');
						expect(ch3Xhtml).toContain('<p>[orn-@p]</p>');

						// When ornaments are NOT configured, manual ornament slots are stripped cleanly
						const strippedXhtml = buildChapterXhtml(meta, chapters[0], false, '', null);
						expect(strippedXhtml).not.toContain('orn-manual');
						expect(strippedXhtml).not.toContain('chapter-ornament');
					});

					it('should auto-close unclosed [wrap] and [heading-box] before plain prose, scene breaks, or next @@ chapter when validateSyntax is false', () => {
						const txt = [
							'[wrap]',
							'@@ Chương A',
							'@ Tiêu đề phụ A',
							'Đoạn văn thường không bị nuốt vào wrap.',
							'###',
							'@@ Chương B',
							'[heading-box]',
							'@ Mục trong heading-box',
							'Đoạn văn không bị nuốt vào heading-box.',
							'@@ Chương C',
							'Nội dung chương C.'
						].join('\n');

						const chapters = parseTxtToChapters(txt, { validateSyntax: false }, 'Sách');
						expect(chapters.map((c) => c.title)).toEqual(['Chương A', 'Chương B', 'Chương C']);

						// Chương A: box closed before prose and ###
						expect(chapters[0].html).toContain('<div class="wrap-box-outer">');
						expect(chapters[0].html).toContain(
							'    </div>\n  </div>\n</div>\n<p>Đoạn văn thường không bị nuốt vào wrap.</p>\n<p class="scene-break-big" role="separator">• • •</p>'
						);

						// Chương B: heading-box closed before prose and before @@ Chương C
						expect(chapters[1].html).toContain('<div class="heading-box hb-align-center">');
						expect(chapters[1].html).toContain(
							'  <div class="hb-body hb-body-empty"></div>\n</div>\n<p>Đoạn văn không bị nuốt vào heading-box.</p>'
						);
						expect(chapters[1].html).not.toContain('Chương C');

						// Chương C: cleanly split into its own chapter
						expect(chapters[2].html).toContain('<h1 class="main-chap center">Chương C</h1>');
						expect(chapters[2].html).toContain('<p>Nội dung chương C.</p>');
					});
				});
			});
		});
	});
});
