import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EpubSourceState } from '../src/lib/epub-packer/state/epub-source-state.svelte';
import { EpubImagesState } from '../src/lib/epub-packer/state/epub-images-state.svelte';
import { EpubState } from '../src/lib/epub-packer/epub-state.svelte';
import { buildContentOpf } from '../src/lib/epub-packer/xml-builders/opf-builder';
import { assembleEpubZip, buildEpubBlob } from '../src/lib/epub-packer/builders/zip-writer';
import JSZip from 'jszip';
import type { EpubMetadata, EpubChapterItem, IllustrationImageItem } from '$lib/types';
import {
	MAX_TXT_FILE_SIZE,
	MAX_ZIP_MARKDOWN_FILES,
	MAX_ZIP_SINGLE_MD_SIZE,
	MAX_ZIP_TOTAL_ENTRIES,
	MAX_IMAGES_ZIP_ENTRIES,
	MAX_ILLUSTRATION_COUNT
} from '$lib/constants';
import { getZipEntryUncompressedSize } from '../src/lib/utils/zip';
import { Logger } from '../src/lib/utils/logger';
import {
	TxtValidationError,
	parseTxtToChapters
} from '../src/lib/epub-packer/parser/epub-source-parser';

describe('EPUB Packer Lifecycle & Robustness (P1 & P2 fixes)', () => {
	describe('1. P1: EpubSourceState Generation Token & Race Condition', () => {
		it('should not allow slow TXT read to overwrite a newer TXT file', async () => {
			const source = new EpubSourceState({
				getTitle: () => 'Sách Mới',
				onFileLoaded: vi.fn(),
				onTxtParsed: vi.fn()
			});

			let resolveFileA: (text: string) => void = () => {};
			const fileAPromise = new Promise<string>((resolve) => {
				resolveFileA = resolve;
			});

			const fileA = {
				name: 'book-a.txt',
				size: 1000,
				type: 'text/plain',
				text: () => fileAPromise
			} as unknown as File;

			const fileB = {
				name: 'book-b.txt',
				size: 2000,
				type: 'text/plain',
				text: async () => '@@ Chương 1 Sách B\nNội dung B'
			} as unknown as File;

			// 1. Start loading A
			const loadAPromise = source.handleFile(fileA);
			expect(source.fileLoadGeneration).toBe(1);

			// 2. Quickly load B before A resolves
			await source.handleFile(fileB);
			expect(source.fileLoadGeneration).toBe(2);
			expect(source.rawTxtText).toContain('Nội dung B');
			expect(source.epubChapters[0].title).toContain('Chương 1 Sách B');

			// 3. Now file A finishes late
			resolveFileA('@@ Chương 1 Sách A\nNội dung A');
			await loadAPromise;

			// 4. Verify A was discarded and did not overwrite B
			expect(source.rawTxtText).toContain('Nội dung B');
			expect(source.rawTxtText).not.toContain('Nội dung A');
			expect(source.epubChapters[0].title).toContain('Chương 1 Sách B');
		});

		it('should cancel TXT parsing immediately when a new ZIP file is selected', async () => {
			const onFileLoaded = vi.fn();
			const source = new EpubSourceState({
				getTitle: () => 'Test',
				onFileLoaded
			});

			const cancelSpy = vi.spyOn(source, 'cancelParseTask');

			const mockZip = {
				files: {
					'chap1.md': {
						dir: false,
						async: async () => '# Chương 1 MD\nNội dung MD'
					}
				}
			};
			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const zipFile = new File(['mock-zip-bytes'], 'book.zip', { type: 'application/zip' });
			await source.handleFile(zipFile);

			expect(cancelSpy).toHaveBeenCalled();
			expect(source.fileType).toBe('zip');
			expect(source.epubRawFiles.length).toBe(1);
			expect(source.epubChapters.length).toBe(1);
		});
	});

	describe('2. P2: ZIP Extraction Limits (Zip-bomb & Memory Exhaustion)', () => {
		it('should reject ZIP containing more than MAX_ZIP_MARKDOWN_FILES', async () => {
			const source = new EpubSourceState({
				getTitle: () => 'Test'
			});

			const mockZip = {
				files: {} as Record<string, { dir: boolean; async: () => Promise<string> }>
			};

			// Create 1001 .md files
			for (let i = 0; i <= MAX_ZIP_MARKDOWN_FILES; i++) {
				mockZip.files[`chap_${i}.md`] = {
					dir: false,
					async: async () => 'content'
				};
			}

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'too-many-files.zip', { type: 'application/zip' });
			await source.loadZipContent(file);

			expect(source.parseIsError).toBe(true);
			expect(source.parseStatus).toContain(
				`File .ZIP chứa quá nhiều file Markdown (${MAX_ZIP_MARKDOWN_FILES + 1} file`
			);
			expect(source.epubRawFiles).toEqual([]);
		});

		it('should reject ZIP when a single markdown file exceeds MAX_ZIP_SINGLE_MD_SIZE', async () => {
			const source = new EpubSourceState({
				getTitle: () => 'Test'
			});

			const hugeText = 'a'.repeat(MAX_ZIP_SINGLE_MD_SIZE + 100);
			const mockZip = {
				files: {
					'giant.md': {
						dir: false,
						async: async () => hugeText
					}
				}
			};

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'giant-file.zip', { type: 'application/zip' });
			await source.loadZipContent(file);

			expect(source.parseIsError).toBe(true);
			expect(source.parseStatus).toContain('có kích thước vượt quá giới hạn');
			expect(source.epubRawFiles).toEqual([]);
		});

		it('should reject ZIP when cumulative uncompressed text exceeds MAX_ZIP_TOTAL_UNCOMPRESSED_SIZE', async () => {
			const source = new EpubSourceState({
				getTitle: () => 'Test'
			});

			const chunkSize = 10 * 1024 * 1024; // 10MB (< 15MB single limit)
			const chunkText = 'b'.repeat(chunkSize);

			// 7 files * 10MB = 70MB > 60MB limit
			const mockZip = {
				files: {
					'part1.md': { dir: false, async: async () => chunkText },
					'part2.md': { dir: false, async: async () => chunkText },
					'part3.md': { dir: false, async: async () => chunkText },
					'part4.md': { dir: false, async: async () => chunkText },
					'part5.md': { dir: false, async: async () => chunkText },
					'part6.md': { dir: false, async: async () => chunkText },
					'part7.md': { dir: false, async: async () => chunkText }
				}
			};

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'cumulative-huge.zip', { type: 'application/zip' });
			await source.loadZipContent(file);

			expect(source.parseIsError).toBe(true);
			expect(source.parseStatus).toContain(
				'Tổng dung lượng văn bản giải nén từ file .ZIP vượt quá giới hạn an toàn'
			);
			expect(source.epubRawFiles).toEqual([]);
		});

		it('should reject ZIP containing more than MAX_ZIP_TOTAL_ENTRIES entries', async () => {
			const source = new EpubSourceState({
				getTitle: () => 'Test'
			});

			const mockZip = {
				files: {} as Record<string, { dir: boolean; async: () => Promise<string> }>
			};

			for (let i = 0; i <= MAX_ZIP_TOTAL_ENTRIES; i++) {
				mockZip.files[`entry_${i}.txt`] = {
					dir: false,
					async: async () => 'some text'
				};
			}

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'too-many-entries.zip', { type: 'application/zip' });
			await source.loadZipContent(file);

			expect(source.parseIsError).toBe(true);
			expect(source.parseStatus).toContain(
				`File .ZIP chứa quá nhiều tệp hoặc thư mục (${MAX_ZIP_TOTAL_ENTRIES + 1} mục`
			);
			expect(source.epubRawFiles).toEqual([]);
		});

		it('should allow TXT files up to 150MB and reject TXT files over 150MB', async () => {
			expect(MAX_TXT_FILE_SIZE).toBe(150 * 1024 * 1024);

			const source = new EpubSourceState({
				getTitle: () => 'Test',
				onFileLoaded: vi.fn(),
				onTxtParsed: vi.fn()
			});

			// 100MB TXT (> old 50MB limit, <= 150MB) should be accepted
			const encoded = new TextEncoder().encode('@@ Chương 1\nNội dung hợp lệ.');
			const largeAllowedTxt = {
				name: 'tien-hiep-100mb.txt',
				size: 100 * 1024 * 1024,
				type: 'text/plain',
				arrayBuffer: async () => encoded.buffer
			} as unknown as File;

			await source.handleFile(largeAllowedTxt);
			expect(source.parseIsError).toBe(false);
			expect(source.epubChapters.length).toBeGreaterThanOrEqual(1);

			// 151MB TXT (> 150MB) should be rejected cleanly
			const oversizedTxt = {
				name: 'too-large-151mb.txt',
				size: 151 * 1024 * 1024,
				type: 'text/plain'
			} as unknown as File;

			await source.handleFile(oversizedTxt);
			expect(source.parseIsError).toBe(true);
			expect(source.parseStatus).toBe(
				'Dung lượng file .TXT vượt quá giới hạn cho phép (tối đa 150MB).'
			);
		});

		it('should set default EPUB download filename by stripping Vietnamese diacritics from TXT filename', async () => {
			const state = new EpubState();
			const txtFile = new File(['@@ Chương 1\nNội dung.'], 'Đấu Phá Thương Khung.txt', {
				type: 'text/plain'
			});

			await state.source.handleFile(txtFile);

			expect(state.metadata.epubOutName).toBe('dau-pha-thuong-khung');
			expect(state.metadata.epubOutNamePreview).toBe('dau-pha-thuong-khung.epub');
		});

		it('should reject single huge markdown file based on _data.uncompressedSize before calling async', async () => {
			const source = new EpubSourceState({
				getTitle: () => 'Test'
			});

			const asyncSpy = vi.fn();
			const mockZip = {
				files: {
					'giant_precheck.md': {
						dir: false,
						_data: { uncompressedSize: 20 * 1024 * 1024 }, // 20MB > 15MB
						async: asyncSpy
					}
				}
			};

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'bomb.zip', { type: 'application/zip' });
			await source.loadZipContent(file);

			expect(source.parseIsError).toBe(true);
			expect(source.parseStatus).toContain('có kích thước vượt quá giới hạn');
			expect(asyncSpy).not.toHaveBeenCalled();
			expect(source.epubRawFiles).toEqual([]);
		});

		it('should reject cumulative size based on _data.uncompressedSize before decompressing exceeding entry', async () => {
			const source = new EpubSourceState({
				getTitle: () => 'Test'
			});

			const asyncSpy1 = vi.fn().mockResolvedValue('# Part 1 text');
			const asyncSpy2 = vi.fn().mockResolvedValue('# Part 2 text');
			const asyncSpy3 = vi.fn().mockResolvedValue('# Part 3 text');
			const asyncSpy4 = vi.fn().mockResolvedValue('# Part 4 text');
			const asyncSpy5 = vi.fn().mockResolvedValue('# Part 5 text');
			const asyncSpy6 = vi.fn().mockResolvedValue('# Part 6 text');

			const mockZip = {
				files: {
					'part1.md': {
						dir: false,
						_data: { uncompressedSize: 12 * 1024 * 1024 }, // 12MB <= 15MB
						async: asyncSpy1
					},
					'part2.md': {
						dir: false,
						_data: { uncompressedSize: 12 * 1024 * 1024 }, // 24MB
						async: asyncSpy2
					},
					'part3.md': {
						dir: false,
						_data: { uncompressedSize: 12 * 1024 * 1024 }, // 36MB
						async: asyncSpy3
					},
					'part4.md': {
						dir: false,
						_data: { uncompressedSize: 12 * 1024 * 1024 }, // 48MB
						async: asyncSpy4
					},
					'part5.md': {
						dir: false,
						_data: { uncompressedSize: 12 * 1024 * 1024 }, // 60MB
						async: asyncSpy5
					},
					'part6.md': {
						dir: false,
						_data: { uncompressedSize: 5 * 1024 * 1024 }, // 60 + 5 = 65MB > 60MB
						async: asyncSpy6
					}
				}
			};

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'cumulative-precheck.zip', { type: 'application/zip' });
			await source.loadZipContent(file);

			expect(source.parseIsError).toBe(true);
			expect(source.parseStatus).toContain(
				'Tổng dung lượng văn bản giải nén từ file .ZIP vượt quá giới hạn an toàn'
			);
			expect(asyncSpy1).toHaveBeenCalled();
			expect(asyncSpy5).toHaveBeenCalled();
			expect(asyncSpy6).not.toHaveBeenCalled();
			expect(source.epubRawFiles).toEqual([]);
		});
	});

	describe('3. P2: Illustration ZIP Extraction Limits & Quotas', () => {
		beforeEach(() => {
			vi.restoreAllMocks();
		});

		it('should set illustrationError if images ZIP contains more than MAX_IMAGES_ZIP_ENTRIES', async () => {
			const imagesState = new EpubImagesState();
			const mockZip = {
				files: {} as Record<string, { dir: boolean; async: () => Promise<Blob> }>
			};
			for (let i = 0; i <= MAX_IMAGES_ZIP_ENTRIES; i++) {
				mockZip.files[`img_${i}.jpg`] = {
					dir: false,
					async: vi.fn()
				};
			}

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'too-many-images.zip', { type: 'application/zip' });
			await imagesState.handleIllustrationFiles(file);

			expect(imagesState.illustrationError).toContain(
				`File ZIP ảnh chứa quá nhiều tệp (${MAX_IMAGES_ZIP_ENTRIES + 1} mục`
			);
			expect(imagesState.illustrationFiles).toEqual([]);
		});

		it('should skip image exceeding MAX_IMAGE_FILE_SIZE based on _data.uncompressedSize without calling async', async () => {
			const imagesState = new EpubImagesState();
			const asyncSpy = vi.fn();
			const mockZip = {
				files: {
					'giant.jpg': {
						dir: false,
						_data: { uncompressedSize: 35 * 1024 * 1024 }, // 35MB > 30MB
						async: asyncSpy
					}
				}
			};

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'giant-image.zip', { type: 'application/zip' });
			await imagesState.handleIllustrationFiles(file);

			expect(asyncSpy).not.toHaveBeenCalled();
			expect(imagesState.illustrationFiles.length).toBe(0);
		});

		it('should stop reading images when cumulative uncompressed size exceeds MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE', async () => {
			const imagesState = new EpubImagesState();
			const asyncSpy1 = vi.fn().mockResolvedValue(new Blob(['a'], { type: 'image/jpeg' }));
			const asyncSpy2 = vi.fn().mockResolvedValue(new Blob(['b'], { type: 'image/jpeg' }));
			const asyncSpy3 = vi.fn().mockResolvedValue(new Blob(['c'], { type: 'image/jpeg' }));
			const asyncSpy4 = vi.fn().mockResolvedValue(new Blob(['d'], { type: 'image/jpeg' }));
			const asyncSpy5 = vi.fn().mockResolvedValue(new Blob(['e'], { type: 'image/jpeg' }));
			const asyncSpy6 = vi.fn().mockResolvedValue(new Blob(['f'], { type: 'image/jpeg' }));
			const asyncSpy7 = vi.fn().mockResolvedValue(new Blob(['g'], { type: 'image/jpeg' }));

			const mockZip = {
				files: {
					'img1.jpg': {
						dir: false,
						_data: { uncompressedSize: 25 * 1024 * 1024 },
						async: asyncSpy1
					},
					'img2.jpg': {
						dir: false,
						_data: { uncompressedSize: 25 * 1024 * 1024 },
						async: asyncSpy2
					},
					'img3.jpg': {
						dir: false,
						_data: { uncompressedSize: 25 * 1024 * 1024 },
						async: asyncSpy3
					},
					'img4.jpg': {
						dir: false,
						_data: { uncompressedSize: 25 * 1024 * 1024 },
						async: asyncSpy4
					},
					'img5.jpg': {
						dir: false,
						_data: { uncompressedSize: 25 * 1024 * 1024 },
						async: asyncSpy5
					},
					'img6.jpg': {
						dir: false,
						_data: { uncompressedSize: 25 * 1024 * 1024 },
						async: asyncSpy6
					},
					'img7.jpg': {
						dir: false,
						_data: { uncompressedSize: 25 * 1024 * 1024 },
						async: asyncSpy7
					}
				}
			};

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'cumulative-images.zip', { type: 'application/zip' });
			await imagesState.handleIllustrationFiles(file);

			expect(imagesState.illustrationError).toContain(
				'Tổng dung lượng giải nén ảnh từ ZIP vượt quá giới hạn an toàn (150MB).'
			);
			expect(asyncSpy1).toHaveBeenCalled();
			expect(asyncSpy6).toHaveBeenCalled();
			expect(asyncSpy7).not.toHaveBeenCalled();
			expect(imagesState.illustrationFiles.length).toBe(6);
		});

		it('should not exceed MAX_ILLUSTRATION_COUNT when loading illustrations from ZIP', async () => {
			const imagesState = new EpubImagesState();
			const mockZip = {
				files: {} as Record<
					string,
					{ dir: boolean; _data: { uncompressedSize: number }; async: () => Promise<Blob> }
				>
			};
			for (let i = 0; i < 210; i++) {
				mockZip.files[`img_${i}.jpg`] = {
					dir: false,
					_data: { uncompressedSize: 100 },
					async: vi.fn().mockResolvedValue(new Blob(['img'], { type: 'image/jpeg' }))
				};
			}

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'many-illustrations.zip', { type: 'application/zip' });
			await imagesState.handleIllustrationFiles(file);

			expect(imagesState.illustrationFiles.length).toBe(MAX_ILLUSTRATION_COUNT);
		});

		it('should skip PDF files inside illustration ZIP that exceed size limits based on _data.uncompressedSize', async () => {
			const imagesState = new EpubImagesState();
			const asyncSpy = vi.fn();
			const mockZip = {
				files: {
					'giant.pdf': {
						dir: false,
						_data: { uncompressedSize: 400 * 1024 * 1024 }, // 400MB > MAX_PDF_FILE_SIZE
						async: asyncSpy
					},
					'photo.jpg': {
						dir: false,
						_data: { uncompressedSize: 1000 },
						async: vi.fn().mockResolvedValue(new Blob(['jpg-data'], { type: 'image/jpeg' }))
					}
				}
			};
			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['mock-zip'], 'images-with-pdf.zip', { type: 'application/zip' });
			await imagesState.handleIllustrationFiles(file);

			expect(asyncSpy).not.toHaveBeenCalled();
			expect(imagesState.illustrationFiles.length).toBe(1);
			expect(imagesState.illustrationFiles[0].fileName).toBe('photo.jpg');
		});

		it('should discard results of slower illustration import if user initiates a new import', async () => {
			const imagesState = new EpubImagesState();

			let resolveZipA: (zip: unknown) => void = () => {};
			const zipAPromise = new Promise((resolve) => {
				resolveZipA = resolve;
			});

			const mockZipA = {
				files: {
					'photoA.jpg': {
						dir: false,
						_data: { uncompressedSize: 500 },
						async: vi.fn().mockResolvedValue(new Blob(['photoA'], { type: 'image/jpeg' }))
					}
				}
			};

			const mockZipB = {
				files: {
					'photoB.jpg': {
						dir: false,
						_data: { uncompressedSize: 500 },
						async: vi.fn().mockResolvedValue(new Blob(['photoB'], { type: 'image/jpeg' }))
					}
				}
			};

			const fileA = new File(['zipA'], 'imagesA.zip', { type: 'application/zip' });
			const fileB = new File(['zipB-content-different'], 'imagesB.zip', {
				type: 'application/zip'
			});

			vi.spyOn(JSZip, 'loadAsync').mockImplementation(async (data: unknown) => {
				if (data instanceof ArrayBuffer && data.byteLength === fileA.size) {
					return (await zipAPromise) as JSZip;
				}
				return mockZipB as unknown as JSZip;
			});

			// 1. Start loading A
			const pA = imagesState.handleIllustrationFiles(fileA);
			expect(imagesState.illustrationGeneration).toBe(1);

			// 2. Quickly load B before A resolves
			await imagesState.handleIllustrationFiles(fileB);
			expect(imagesState.illustrationGeneration).toBe(2);
			expect(imagesState.illustrationFiles.map((f) => f.fileName)).toEqual(['photoB.jpg']);

			// 3. Now A resolves late
			resolveZipA(mockZipA);
			await pA;

			// 4. Verify A was discarded and did not overwrite or append to B
			expect(imagesState.illustrationFiles.map((f) => f.fileName)).toEqual(['photoB.jpg']);
		});
	});

	describe('3. P1: EpubState Generation Token & Snapshot Isolation', () => {
		beforeEach(() => {
			vi.restoreAllMocks();
		});

		it('should discard packing result if user changes source book while packing is in-flight', async () => {
			const state = new EpubState();
			state.source.epubChapters = [
				{
					id: '1',
					xmlId: 'item-0',
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<p>Nội dung 1</p>'
				}
			];
			state.metadata.title = 'Sách Cũ';

			// Simulate async font fetch that takes time
			let resolveFetch: (res: Response) => void = () => {};
			const fetchPromise = new Promise<Response>((resolve) => {
				resolveFetch = resolve;
			});
			state.fonts.h1Font = 'boris-regular';
			vi.stubGlobal('fetch', vi.fn().mockReturnValue(fetchPromise));

			// Start packing Sách Cũ
			const processPromise = state.processEpub();
			expect(state.processing).toBe(true);
			expect(state.packGeneration).toBe(1);

			// While packing, user loads Sách Mới
			state.source.deps.onFileLoaded?.('sach-moi', 'sach-moi.txt');
			expect(state.packGeneration).toBe(2);
			expect(state.processing).toBe(false);
			expect(state.status).toContain('Đã hủy đóng gói do nguồn sách thay đổi');

			// Now the async fetch for Sách Cũ finishes
			resolveFetch(new Response(new Blob(['font-bytes'])));
			await processPromise;

			// Packing result of Sách Cũ must NOT be recorded as epubBlob
			expect(state.epubBlob).toBeNull();
			expect(state.status).not.toContain('Đã đóng gói thành công');
		});

		it('should snapshot metadata and chapters at invocation time and not mutate during packing', async () => {
			const state = new EpubState();
			state.source.epubChapters = [
				{
					id: '1',
					xmlId: 'item-0',
					title: 'Chương 1 Gốc',
					fileName: 'chap_01',
					html: '<p>Nội dung gốc</p>'
				}
			];
			state.metadata.title = 'Tiêu Đề Gốc';
			state.metadata.author = 'Tác Giả Gốc';

			// Mock font fetch
			vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(new Blob(['font-bytes']))));

			const processPromise = state.processEpub();

			// Mutate state while processEpub is running
			state.metadata.title = 'Tiêu Đề Bị Đổi';
			state.source.epubChapters[0].title = 'Chương Bị Đổi';

			await processPromise;

			expect(state.epubBlob).toBeInstanceOf(Blob);
			expect(state.status).toBe('');
			expect(state.hasStaleOutput).toBe(true);
		});

		it('should use cover crop snapshot parameters rather than mutating instance state', async () => {
			const imagesState = new EpubImagesState();
			imagesState.coverOriginalUrl = 'data:image/png;base64,original';
			imagesState.coverCropTop = 10;
			imagesState.coverCropBottom = 20;
			imagesState.coverCropLeft = 30;
			imagesState.coverCropRight = 40;

			let triggerOnload: (() => void) | null = null;
			class MockImage {
				naturalWidth = 200;
				naturalHeight = 300;
				set onload(fn: () => void) {
					triggerOnload = fn;
				}
				set src(_: string) {}
			}
			vi.stubGlobal('Image', MockImage);

			const drawImageSpy = vi.fn();
			const mockCanvas = {
				width: 0,
				height: 0,
				getContext: vi.fn().mockReturnValue({ drawImage: drawImageSpy }),
				toBlob: vi.fn().mockImplementation((cb: (b: Blob) => void) => {
					cb(new Blob(['fake-blob'], { type: 'image/jpeg' }));
				})
			};
			vi.stubGlobal('document', {
				createElement: vi.fn().mockReturnValue(mockCanvas)
			});

			const promise = imagesState.getOptimizedCoverBlob({
				coverOriginalUrl: 'data:image/png;base64,snapshot',
				coverCropTop: 5,
				coverCropBottom: 6,
				coverCropLeft: 7,
				coverCropRight: 8
			});

			// Mutate state while async image load is in progress
			imagesState.coverCropTop = 80;
			imagesState.coverCropBottom = 80;
			imagesState.coverCropLeft = 80;
			imagesState.coverCropRight = 80;

			triggerOnload!();
			const res = await promise;
			expect(res).not.toBeNull();
			// safeTop = 5, safeBottom = 6, safeLeft = 7, safeRight = 8
			// croppedW = 200 - 7 - 8 = 185
			// croppedH = 300 - 5 - 6 = 289
			expect(drawImageSpy).toHaveBeenCalledWith(
				expect.any(Object),
				7, // sx
				5, // sy
				185, // sWidth
				289, // sHeight
				0,
				0,
				expect.any(Number),
				expect.any(Number)
			);
		});

		it('should cancel in-flight packaging via AbortSignal and abort JSZip generateAsync', async () => {
			const ac = new AbortController();
			const chapters: EpubChapterItem[] = [
				{ id: '1', xmlId: 'item-0', title: 'Chap 1', fileName: 'chap_01', html: '<p>Content</p>' }
			];
			const meta: EpubMetadata = {
				title: 'Aborted Book',
				author: 'Author',
				language: 'vi',
				identifier: 'test-abort'
			};

			// Abort immediately before call
			ac.abort();
			await expect(
				buildEpubBlob(meta, chapters, undefined, false, null, null, null, null, [], ac.signal)
			).rejects.toThrow('Packing aborted');
		});

		it('should abort packAbortController and reset activePackagingPromise when source book changes', async () => {
			const state = new EpubState();
			state.source.epubChapters = [
				{
					id: '1',
					xmlId: 'item-0',
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<p>Nội dung 1</p>'
				}
			];
			state.metadata.title = 'Sách Đang Đóng Gói';

			let resolveFetch: (res: Response) => void = () => {};
			const fetchPromise = new Promise<Response>((resolve) => {
				resolveFetch = resolve;
			});
			state.fonts.h1Font = 'boris-regular';
			vi.stubGlobal('fetch', vi.fn().mockReturnValue(fetchPromise));

			const packPromise = state.processEpub();
			expect(state.processing).toBe(true);
			const ac = state.packAbortController;
			expect(ac).not.toBeNull();
			expect(ac?.signal.aborted).toBe(false);

			// User changes source
			state.source.deps.onFileLoaded?.('sach-moi', 'sach-moi.txt');
			expect(ac?.signal.aborted).toBe(true);
			expect(state.packAbortController).toBeNull();

			resolveFetch(new Response(new Blob(['font-bytes'])));
			await packPromise;
			expect(state.activePackagingPromise).toBeNull();
		});

		it('should ignore concurrent processEpub calls while packaging is active or locking', async () => {
			const state = new EpubState();
			state.source.epubChapters = [
				{
					id: '1',
					xmlId: 'item-0',
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<p>Nội dung 1</p>'
				}
			];
			state.metadata.title = 'Sách Test Mutex';

			let releaseGate: () => void = () => {};
			const fetchGatePromise = new Promise<void>((resolve) => {
				releaseGate = resolve;
			});
			state.fonts.h1Font = 'boris-regular';
			vi.stubGlobal(
				'fetch',
				vi.fn().mockImplementation(async () => {
					await fetchGatePromise;
					return new Response(new Blob(['font-bytes']));
				})
			);

			// Call 1 starts
			const p1 = state.processEpub();
			expect(state.processing).toBe(true);
			const firstGen = state.packGeneration;

			// Call 2 starts while p1 is in flight
			const p2 = state.processEpub();

			// Verify packGeneration did not increment again for p2
			expect(state.packGeneration).toBe(firstGen);

			releaseGate();
			await p1;
			await p2;

			expect(state.packGeneration).toBe(firstGen);
			expect(state.status).toBe('');
			expect(state.isDownloadReady).toBe(true);
		});

		it('should discard slower cover file result if a newer cover file is selected', async () => {
			const imagesState = new EpubImagesState();

			let resolveBlobA: (b: Blob) => void = () => {};
			const pdfBlobPromise = new Promise<Blob>((resolve) => {
				resolveBlobA = resolve;
			});

			vi.stubGlobal('window', { pdfjsLib: {} });
			const pdfUtil = await import('../src/lib/utils/pdf');
			vi.spyOn(pdfUtil, 'renderPdfPageToBlob').mockImplementationOnce(
				() => pdfBlobPromise as Promise<Blob>
			);

			const fileA = new File(['pdfA'], 'coverA.pdf', { type: 'application/pdf' });
			const fileB = new File(['jpgB'], 'coverB.jpg', { type: 'image/jpeg' });

			// 1. Start loading cover A (PDF)
			const pA = imagesState.handleCoverFile(fileA);
			expect(imagesState.coverGeneration).toBe(1);

			// 2. Mock FileReader for fileB
			let readerOnload: ((e: { target: { result: unknown } }) => void) | null = null;
			class MockFileReader {
				set onload(fn: (e: { target: { result: unknown } }) => void) {
					readerOnload = fn;
				}
				readAsDataURL() {
					setTimeout(() => {
						if (readerOnload) readerOnload({ target: { result: 'data:image/jpeg;base64,coverB' } });
					}, 0);
				}
				readAsArrayBuffer(blob: Blob) {
					blob.arrayBuffer().then((buf) => {
						if (readerOnload) readerOnload({ target: { result: buf } });
					});
				}
			}
			vi.stubGlobal('FileReader', MockFileReader);

			class MockCoverImage {
				naturalWidth = 100;
				naturalHeight = 150;
				onload: (() => void) | null = null;
				set src(_: string) {
					setTimeout(() => {
						if (this.onload) this.onload();
					}, 0);
				}
			}
			vi.stubGlobal('Image', MockCoverImage);

			try {
				// User loads cover B
				await imagesState.handleCoverFile(fileB);
				expect(imagesState.coverGeneration).toBe(2);

				await new Promise((r) => setTimeout(r, 20));
				expect(imagesState.coverOriginalUrl).toBe('data:image/jpeg;base64,coverB');

				// 3. Now cover A finishes late
				resolveBlobA(new Blob(['pdf-cover-bytes'], { type: 'image/jpeg' }));
				await pA;
				await new Promise((r) => setTimeout(r, 20));

				// Cover A must NOT have overwritten cover B
				expect(imagesState.coverOriginalUrl).toBe('data:image/jpeg;base64,coverB');
			} finally {
				vi.unstubAllGlobals();
			}
		});

		it('should clear existing cover data when selecting an invalid or oversized cover file', async () => {
			const imagesState = new EpubImagesState();

			// 1. Set a valid initial cover
			imagesState.coverOriginalUrl = 'data:image/jpeg;base64,validCoverA';
			imagesState.coverWidth = 400;
			imagesState.coverHeight = 600;
			imagesState.coverCropTop = 10;

			// 2. User selects an oversized cover file (> 30MB)
			const oversizedFile = new File(['a'.repeat(100)], 'huge-cover.jpg', {
				type: 'image/jpeg'
			});
			Object.defineProperty(oversizedFile, 'size', { value: 35 * 1024 * 1024 });

			await imagesState.handleCoverFile(oversizedFile);

			// Must be marked error AND cover data must be completely wiped to prevent stale packing
			expect(imagesState.coverIsError).toBe(true);
			expect(imagesState.coverStatus).toContain('Dung lượng ảnh bìa vượt quá giới hạn');
			expect(imagesState.coverOriginalUrl).toBeNull();
			expect(imagesState.coverFile).toBeNull();
			expect(imagesState.coverWidth).toBe(0);
			expect(imagesState.coverHeight).toBe(0);
			expect(imagesState.coverCropTop).toBe(0);
		});

		it('should track cumulative image size and abort when metadata is missing (preUncompressedSize === null)', async () => {
			const imagesState = new EpubImagesState();
			// Mock ZIP with 7 images, each 25MB (7 * 25 = 175MB > 150MB), with NO _data metadata
			const mockZip = {
				files: {} as Record<string, { dir: boolean; async: () => Promise<Blob> }>
			};

			for (let i = 1; i <= 7; i++) {
				const blob = new Blob([new Uint8Array(100)], { type: 'image/jpeg' });
				Object.defineProperty(blob, 'size', { value: 25 * 1024 * 1024 });
				mockZip.files[`img_${i}.jpg`] = {
					dir: false,
					async: vi.fn().mockResolvedValue(blob)
				};
			}

			vi.spyOn(JSZip, 'loadAsync').mockResolvedValueOnce(mockZip as unknown as JSZip);

			const file = new File(['zip-bytes'], 'no-meta-images.zip', { type: 'application/zip' });
			await imagesState.handleIllustrationFiles(file);

			expect(imagesState.illustrationError).toContain(
				'Tổng dung lượng giải nén ảnh từ ZIP vượt quá giới hạn an toàn (150MB).'
			);
			// 6 images * 25MB = 150MB allowed, 7th image pushes to 175MB and gets stopped
			expect(imagesState.illustrationFiles.length).toBe(6);
		});

		it('getZipEntryUncompressedSize should safely extract size or return null', () => {
			expect(getZipEntryUncompressedSize(null)).toBeNull();
			expect(getZipEntryUncompressedSize(undefined)).toBeNull();
			expect(getZipEntryUncompressedSize({} as never)).toBeNull();
			expect(getZipEntryUncompressedSize({ _data: null } as never)).toBeNull();
			expect(
				getZipEntryUncompressedSize({ _data: { uncompressedSize: '123' } } as never)
			).toBeNull();
			expect(getZipEntryUncompressedSize({ _data: { uncompressedSize: -5 } } as never)).toBeNull();
			expect(getZipEntryUncompressedSize({ _data: { uncompressedSize: 1048576 } } as never)).toBe(
				1048576
			);
		});

		it('should abort generateAsync mid-compression when signal is aborted during progress callback', async () => {
			const ac = new AbortController();
			const chapters: EpubChapterItem[] = [
				{
					id: '1',
					xmlId: 'item-0',
					title: 'Chap 1',
					fileName: 'chap_01',
					html: '<p>Content for chapter</p>'
				},
				{
					id: '2',
					xmlId: 'item-1',
					title: 'Chap 2',
					fileName: 'chap_02',
					html: '<p>Content for chapter 2</p>'
				}
			];
			const meta: EpubMetadata = {
				title: 'Mid Abort Book',
				author: 'Author',
				language: 'vi',
				identifier: 'test-mid-abort'
			};

			const origGenerateAsync = JSZip.prototype.generateAsync;
			let updateCallCount = 0;
			vi.spyOn(JSZip.prototype, 'generateAsync').mockImplementation(function (
				this: JSZip,
				options: unknown,
				onUpdate?: (metadata: { percent: number; currentFile: string | null }) => void
			) {
				// Wrap onUpdate to abort the controller during active compression when JSZip emits progress
				const wrappedUpdate = (metadata: { percent: number; currentFile: string | null }) => {
					updateCallCount++;
					if (updateCallCount === 1) {
						ac.abort();
					}
					if (onUpdate) {
						onUpdate(metadata);
					}
				};
				return origGenerateAsync.call(this, options as never, wrappedUpdate as never);
			});

			await expect(
				buildEpubBlob(meta, chapters, undefined, false, null, null, null, null, [], ac.signal)
			).rejects.toThrow('Packing aborted during compression');
			expect(updateCallCount).toBeGreaterThanOrEqual(1);
		});
	});

	describe('4. P2: Asset Namespacing & Duplicate Manifest ID Prevention', () => {
		it('should prevent duplicate IDs in buildContentOpf when image fileNames produce identical raw IDs', () => {
			const meta: EpubMetadata = {
				title: 'Test Unique IDs',
				author: 'Author',
				language: 'vi',
				identifier: 'test-uuid'
			};
			const chapters: EpubChapterItem[] = [
				{ id: '1', xmlId: 'item-0', title: 'Chap 1', fileName: 'chap_01', html: '<p>Hi</p>' }
			];
			const images: IllustrationImageItem[] = [
				{ name: 'img1', fileName: 'photo@1.jpg', mimeType: 'image/jpeg' },
				{ name: 'img2', fileName: 'photo#1.jpg', mimeType: 'image/jpeg' }
			];

			const opf = buildContentOpf(meta, chapters, false, [], null, images);

			// Both files normalize to "img-photo_1_jpg"
			// opf-builder must disambiguate: the second gets "img-photo_1_jpg_1"
			expect(opf).toContain('id="img-photo_1_jpg"');
			expect(opf).toContain('id="img-photo_1_jpg_1"');

			// Extract all manifest IDs and ensure 0 duplicates
			const idMatches = Array.from(opf.matchAll(/<item id="([^"]+)"/g)).map((m) => m[1]);
			const idSet = new Set(idMatches);
			expect(idSet.size).toBe(idMatches.length);
		});

		it('should safely rename illustrations named cover.jpg or pre-chap.png to avoid overwriting assets', async () => {
			const zip = new JSZip();
			const meta: EpubMetadata = {
				title: 'Safe Assets',
				author: 'Author',
				language: 'vi',
				identifier: 'test-safe-assets'
			};
			const chapters: EpubChapterItem[] = [
				{ id: '1', xmlId: 'item-0', title: 'Chap 1', fileName: 'chap_01', html: '<p>Hi</p>' }
			];

			const coverBlob = new Blob(['real-cover-content'], { type: 'image/jpeg' });
			const fakeCoverIllustration: IllustrationImageItem = {
				name: 'cover',
				fileName: 'cover.jpg',
				mimeType: 'image/jpeg',
				blob: new Blob(['fake-illustration-content'], { type: 'image/jpeg' })
			};

			await assembleEpubZip(
				zip,
				meta,
				chapters,
				'/* css */',
				[],
				null,
				coverBlob,
				null,
				null,
				[fakeCoverIllustration],
				false
			);

			// Check that OEBPS/images/cover.jpg exists and holds the REAL cover content
			const coverFile = zip.file('OEBPS/images/cover.jpg');
			expect(coverFile).toBeDefined();
			const coverText = await coverFile?.async('string');
			expect(coverText).toBe('real-cover-content');

			// Check that the illustration was renamed to illus_cover.jpg and holds the illustration content
			const illusFile = zip.file('OEBPS/images/illus_cover.jpg');
			expect(illusFile).toBeDefined();
			const illusText = await illusFile?.async('string');
			expect(illusText).toBe('fake-illustration-content');

			// Check content.opf manifest entries
			const opfFile = zip.file('OEBPS/content.opf');
			const opfContent = await opfFile?.async('string');
			expect(opfContent).toContain('<item id="cover-image" href="images/cover.jpg"');
			expect(opfContent).toContain('href="images/illus_cover.jpg"');
		});

		it('should declare properties="svg" on XHTML manifest items containing inline SVG (line-breaker & jacket)', async () => {
			const zip = new JSZip();
			const meta: EpubMetadata = {
				title: 'SVG Property Book',
				author: 'Author',
				language: 'vi',
				identifier: 'test-svg-prop'
			};
			const chapters: EpubChapterItem[] = [
				{
					xmlId: 'ch1',
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1 class="main-chap center">Chương 1</h1><div class="line-breaker-1" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 28"></svg></div><p>Đoạn tiếp</p>'
				},
				{
					xmlId: 'ch2',
					title: 'Chương 2',
					fileName: 'chap_02',
					html: '<h1 class="main-chap center">Chương 2</h1><p>Không có SVG.</p>'
				}
			];

			await assembleEpubZip(
				zip,
				meta,
				chapters,
				'/* css */',
				[],
				{
					enabled: true,
					templateId: 12,
					title: 'SVG Property Book',
					author: 'Author',
					originalTitle: '',
					publisher: '',
					distributor: '',
					translator: ''
				},
				null,
				null,
				null,
				[],
				false
			);

			const opf = await zip.file('OEBPS/content.opf')?.async('string');
			expect(opf).toContain(
				'<item id="ch1" href="text/chap_01.xhtml" media-type="application/xhtml+xml" properties="svg"/>'
			);
			expect(opf).toContain(
				'<item id="ch2" href="text/chap_02.xhtml" media-type="application/xhtml+xml"/>'
			);
			expect(opf).not.toContain(
				'href="text/chap_02.xhtml" media-type="application/xhtml+xml" properties="svg"'
			);

			// Also verify jacket 12..17 built via buildEpubBlob declares properties="svg" on jacket.xhtml
			const jacketBlob = await buildEpubBlob(meta, chapters, undefined, false, {
				enabled: true,
				templateId: 12,
				title: 'SVG Property Book',
				author: 'Author',
				originalTitle: '',
				publisher: '',
				distributor: '',
				translator: ''
			});
			const jacketZip = await JSZip.loadAsync(await jacketBlob.arrayBuffer());
			const jacketOpf = await jacketZip.file('OEBPS/content.opf')?.async('string');
			expect(jacketOpf).toContain(
				'href="text/jacket.xhtml" media-type="application/xhtml+xml" properties="svg"'
			);
		});

		it('should update status cleanly when invalidateOutput cancels an initial in-progress pack', () => {
			const state = new EpubState();
			state.processing = true;
			state.epubBlob = null;
			state.status = 'Đang tải font chữ Bookerly...';

			state.images.onIllustrationsChanged?.();

			expect(state.processing).toBe(false);
			expect(state.status).toContain('Đã hủy đóng gói');
			expect(state.status).not.toContain('Đang tải font chữ');
		});

		it('should not duplicate bookerly-regular.ttf in content.opf or fetch twice when Bookerly is explicitly selected in UI slots', async () => {
			const state = new EpubState();
			state.source.epubChapters = [
				{
					id: '1',
					xmlId: 'item-0',
					title: 'Chương 1',
					fileName: 'chap_01',
					html: '<h1>Chương 1</h1><p class="has-dropcap"><span class="dropcap">N</span>ội dung</p>'
				}
			];
			state.metadata.title = 'Bookerly Dedup Test';
			state.fonts.h1Font = 'bookerly-regular';
			state.fonts.jacketTitleFont = 'bookerly-regular';
			state.fonts.dropcapFont = 'bookerly-regular';
			state.fonts.quoteFont = 'bookerly-regular';

			const fetchMock = vi.fn().mockResolvedValue(new Response(new Blob(['bookerly-bytes'])));
			vi.stubGlobal('fetch', fetchMock);

			await state.processEpub();

			expect(fetchMock).toHaveBeenCalledTimes(1);
			expect(state.epubBlob).toBeInstanceOf(Blob);

			const zip = await JSZip.loadAsync(await state.epubBlob!.arrayBuffer());
			const opf = await zip.file('OEBPS/content.opf')?.async('string');
			expect(opf).toBeDefined();
			const bookerlyItems = opf!.match(/href="fonts\/bookerly-regular\.ttf"/g) ?? [];
			expect(bookerlyItems).toHaveLength(1);
		});

		it('should keep console silent in non-debug mode when TXT has syntax errors while displaying error in UI state', async () => {
			const invalidTxt = '@@ Chương 1\nĐoạn văn có chú thích {1} nhưng thiếu mục cuối sách.';
			expect(() => parseTxtToChapters(invalidTxt, {}, 'Test')).toThrow(TxtValidationError);

			const prevDebug = Logger.isDebug();
			Logger.setDebug(false);
			const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

			try {
				const source = new EpubSourceState({
					getTitle: () => 'Test Book'
				});
				const file = new File([invalidTxt], 'invalid-footnote.txt', { type: 'text/plain' });
				await source.handleFile(file);

				expect(source.parseIsError).toBe(true);
				expect(source.parseStatus).toContain("Tìm thấy '{1}'");
				expect(source.epubChapters).toHaveLength(0);
				expect(consoleErrorSpy).not.toHaveBeenCalled();
				expect(consoleWarnSpy).not.toHaveBeenCalled();
				expect(consoleLogSpy).not.toHaveBeenCalled();
			} finally {
				consoleErrorSpy.mockRestore();
				consoleWarnSpy.mockRestore();
				consoleLogSpy.mockRestore();
				Logger.setDebug(prevDebug);
			}
		});
	});
});
