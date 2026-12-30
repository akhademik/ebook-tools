// src/lib/epub-packer/epub-state.svelte.ts
import { buildEpubBlob, EPUB_CSS } from './epub-packer';
import type {
	EpubFontsConfig,
	EpubJacketConfig,
	CoverBlobItem,
	OrnamentsConfig,
	EpubChapterItem,
	IllustrationImageItem,
	TxtIllustrationValidationResult
} from '$lib/types';
import {
	Logger,
	cleanTitleFromFileName,
	extractMetadataFromTxt,
	hasVietnameseDiacritics
} from '$lib/utils';
import { findFont } from './templates/fonts';
import { extractTxtIllustrationTags, reconcileTxtIllustrations } from './parser/epub-source-parser';
import {
	EpubMetadataState,
	EpubJacketState,
	EpubFontsState,
	EpubImagesState,
	EpubSourceState
} from './state';

export class EpubState {
	metadata: EpubMetadataState;
	jacket: EpubJacketState;
	fonts: EpubFontsState;
	images: EpubImagesState;
	source: EpubSourceState;

	epubBlob = $state<Blob | null>(null);
	packedInputSignature = $state<string | null>(null);
	status = $state<string>('');
	isError = $state<boolean>(false);
	processing = $state<boolean>(false);
	packGeneration = 0;
	packAbortController: AbortController | null = null;
	activePackagingPromise: Promise<void> | null = null;
	isLockingPack = false;

	computePackInputSignature(): string {
		return JSON.stringify({
			fileType: this.source.fileType,
			chapters: this.source.epubChapters.map((c) => [
				c.fileName,
				c.xmlId,
				c.title,
				c.html?.length ?? 0
			]),
			metadata: [
				this.metadata.title,
				this.metadata.author,
				this.metadata.lang,
				this.metadata.publisher
			],
			jacket: [
				this.jacket.jacketTemplateId,
				this.jacket.originalTitle,
				this.jacket.distributor,
				this.jacket.translator
			],
			fonts: [
				this.fonts.jacketFont,
				this.fonts.jacketTitleFont,
				this.fonts.jacketAuthorFont,
				this.fonts.jacketMetaFont,
				this.fonts.h1Font,
				this.fonts.h2Font,
				this.fonts.h2SubFont,
				this.fonts.dropcapFont,
				this.fonts.quoteFont,
				this.fonts.quoteAuthorFont,
				this.fonts.lineBreakerId,
				this.fonts.wrapBoxId
			],
			cover: [
				this.images.coverOriginalUrl,
				this.images.coverCropTop,
				this.images.coverCropBottom,
				this.images.coverCropLeft,
				this.images.coverCropRight
			],
			ornaments: [
				this.images.chapterOrnamentFile?.name ?? '',
				this.images.chapterOrnamentBlob?.size ?? 0,
				this.images.chapterOrnamentAlign,
				this.images.subchapterOrnamentFile?.name ?? '',
				this.images.subchapterOrnamentBlob?.size ?? 0,
				this.images.subchapterOrnamentAlign
			],
			illustrations: this.images.illustrationFiles.map((f) => [
				f.name ?? '',
				f.fileName,
				f.size ?? 0
			])
		});
	}

	illustrationValidation = $derived.by<TxtIllustrationValidationResult>(() => {
		return this.getIllustrationValidation();
	});

	currentPackSignature = $derived.by(() => this.computePackInputSignature());

	hasStaleOutput = $derived.by(() =>
		Boolean(
			this.epubBlob &&
			this.packedInputSignature !== null &&
			this.packedInputSignature !== this.currentPackSignature
		)
	);

	isDownloadReady = $derived.by(() =>
		Boolean(
			this.epubBlob &&
			!this.hasStaleOutput &&
			(this.source.fileType !== 'txt' || this.illustrationValidation.isValid)
		)
	);

	invalidateOutput(
		reason = 'Dữ liệu sách đã thay đổi, vui lòng bấm "Đóng gói file EPUB" để tạo bản mới.'
	): void {
		const hadOutput = Boolean(this.epubBlob);
		const wasProcessing = this.processing;
		this.packGeneration++;
		if (this.packAbortController) {
			this.packAbortController.abort();
			this.packAbortController = null;
		}
		if (this.processing) {
			this.processing = false;
		}
		this.epubBlob = null;
		this.packedInputSignature = null;
		if ((hadOutput || wasProcessing) && !this.isError) {
			this.status = wasProcessing
				? `Đã hủy đóng gói: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`
				: reason;
		}
	}

	getIllustrationValidation(): TxtIllustrationValidationResult {
		if (
			this.source.fileType !== 'txt' ||
			!this.source.rawTxtText ||
			this.source.ignoreTxtSyntaxErrors
		) {
			return {
				isValid: true,
				requiredTags: [],
				missingTags: [],
				unmatchedFiles: [],
				duplicateBaseNames: [],
				errorMessage: ''
			};
		}
		const tags =
			this.source.txtIllustrationTags.length > 0
				? this.source.txtIllustrationTags
				: extractTxtIllustrationTags(this.source.rawTxtText);
		return reconcileTxtIllustrations(tags, this.images.illustrationFiles);
	}

	constructor() {
		this.metadata = new EpubMetadataState();
		this.jacket = new EpubJacketState();
		this.fonts = new EpubFontsState();
		this.images = new EpubImagesState();
		this.source = new EpubSourceState({
			getTitle: () => this.metadata.title,
			onFileLoaded: (baseName: string, originalFileName?: string) => {
				this.packGeneration++;
				if (this.packAbortController) {
					this.packAbortController.abort();
					this.packAbortController = null;
				}
				if (this.processing) {
					this.processing = false;
					this.status = 'Đã hủy đóng gói do nguồn sách thay đổi.';
					this.isError = false;
				}
				this.metadata.epubOutName = baseName;
				this.metadata.title = cleanTitleFromFileName(originalFileName || baseName);
				this.metadata.author = '';
				this.metadata.publisher = '';
				this.jacket.originalTitle = '';
				this.jacket.translator = '';
				this.jacket.distributor = '';
				this.epubBlob = null;
				this.packedInputSignature = null;
			},
			onTxtParsed: (rawText: string) => {
				const detected = extractMetadataFromTxt(rawText);
				const hasExplicitInfoBlock = /^\s*(?:\r?\n\s*)*\[info\]\s*(?:\r?\n|$)/i.test(
					rawText.slice(0, 1024)
				);
				if (
					detected.title &&
					(hasExplicitInfoBlock ||
						!hasVietnameseDiacritics(this.metadata.title) ||
						this.metadata.title === 'Không tên')
				) {
					this.metadata.title = detected.title;
				}
				if (detected.originalTitle) {
					this.jacket.originalTitle = detected.originalTitle;
				}
				if (detected.author) {
					this.metadata.author = detected.author;
				}
				if (detected.translator) {
					this.jacket.translator = detected.translator;
				}
				if (detected.publisher) {
					this.metadata.publisher = detected.publisher;
				}
				if (detected.distributor) {
					this.jacket.distributor = detected.distributor;
				}
			},
			onSourceContentChanged: () => {
				if (this.epubBlob || this.processing) {
					this.invalidateOutput('Nội dung nguồn sách đã thay đổi, vui lòng đóng gói lại EPUB.');
				} else if (this.isError) {
					this.isError = false;
					this.status = '';
				}
			},
			getIllustrationFiles: () => this.images.illustrationFiles,
			getLineBreakerId: () => this.fonts.lineBreakerId,
			getWrapBoxId: () => this.fonts.wrapBoxId
		});

		this.images.onIllustrationsChanged = () => {
			if (this.epubBlob || this.processing) {
				this.invalidateOutput('Ảnh minh họa đã thay đổi, vui lòng đóng gói lại EPUB.');
			}
			if (this.source.fileType === 'txt' && this.source.rawTxtText) {
				this.source.applyTxtGrouping();
			}
		};
	}

	async processEpub(): Promise<void> {
		Logger.debug(
			'[EpubState]',
			`processEpub invoked, chapters count: ${this.source.epubChapters.length}, fileType: ${this.source.fileType}`
		);

		// Ngăn chặn re-entrancy / race condition khi người dùng spam click hoặc có nhiều lệnh gọi cùng lúc
		if (this.processing || this.isLockingPack) {
			Logger.warn(
				'[EpubState]',
				'processEpub ignored: packaging is already in progress or acquiring lock'
			);
			return;
		}

		this.isLockingPack = true;
		let packTask: Promise<void> | undefined;

		try {
			// Nếu có tác vụ đóng gói cũ vẫn đang chạy ngầm, chờ nó dừng/giải phóng tài nguyên trước khi bắt đầu đợt mới
			if (this.activePackagingPromise) {
				this.status = 'Đang chờ tác vụ đóng gói trước giải phóng tài nguyên...';
				try {
					await this.activePackagingPromise;
				} catch {
					// Ignored
				}
			}

			if (this.source.epubChapters.length === 0) {
				Logger.warn('[EpubState]', 'processEpub aborted: epubChapters is empty');
				this.status = 'Không có chương nào để đóng gói. Vui lòng chọn file hợp lệ.';
				this.isError = true;
				return;
			}

			const illustCheck = this.getIllustrationValidation();
			if (!illustCheck.isValid) {
				Logger.warn(
					'[EpubState]',
					'processEpub aborted due to illustration mismatch:',
					illustCheck.errorMessage
				);
				this.epubBlob = null;
				this.packedInputSignature = null;
				this.status = illustCheck.errorMessage;
				this.isError = true;
				return;
			}

			const packStartSignature = this.computePackInputSignature();
			const currentGen = ++this.packGeneration;
			const ac = new AbortController();
			this.packAbortController = ac;
			this.processing = true;
			this.status = 'Đang đóng gói EPUB…';
			this.isError = false;

			// 1. Snapshot toàn bộ dữ liệu nguồn và cấu hình ngay tại thời điểm bấm đóng gói (kể cả ảnh bìa & crop)
			const coverSnapshot = {
				coverOriginalUrl: this.images.coverOriginalUrl,
				coverCropTop: this.images.coverCropTop,
				coverCropBottom: this.images.coverCropBottom,
				coverCropLeft: this.images.coverCropLeft,
				coverCropRight: this.images.coverCropRight
			};

			const chaptersSnapshot: EpubChapterItem[] = this.source.epubChapters.map((c) => ({ ...c }));
			const metadataSnapshot = {
				title: this.metadata.title.trim() || 'Không tên',
				author: this.metadata.author.trim() || 'Khuyết danh',
				language: 'vi',
				publisher: this.metadata.publisher.trim()
			};
			const isTxtMode = this.source.fileType === 'txt';
			const jacketSnapshot: EpubJacketConfig = {
				enabled: true,
				templateId: this.jacket.jacketTemplateId,
				title: metadataSnapshot.title,
				author: metadataSnapshot.author,
				originalTitle: this.jacket.originalTitle.trim(),
				publisher: metadataSnapshot.publisher,
				distributor: this.jacket.distributor.trim(),
				translator: this.jacket.translator.trim()
			};
			const fontsSnapshot: EpubFontsConfig = {
				jacketFont: this.fonts.jacketFont,
				jacketTitleFont: this.fonts.jacketTitleFont,
				jacketAuthorFont: this.fonts.jacketAuthorFont,
				jacketMetaFont: this.fonts.jacketMetaFont,
				h1Font: this.fonts.h1Font,
				h2Font: this.fonts.h2Font,
				h2SubFont: this.fonts.h2SubFont,
				dropcapFont: this.fonts.dropcapFont,
				quoteFont: this.fonts.quoteFont,
				quoteAuthorFont: this.fonts.quoteAuthorFont,
				lineBreakerId: this.fonts.lineBreakerId,
				wrapBoxId: this.fonts.wrapBoxId
			};
			const illustrationsSnapshot: IllustrationImageItem[] = this.images.illustrationFiles.map(
				(img) => ({
					...img
				})
			);

			const ornamentsConfigSnapshot: OrnamentsConfig = {};
			if (this.images.chapterOrnamentBlob || this.images.chapterOrnamentFile) {
				const blob = this.images.chapterOrnamentBlob || this.images.chapterOrnamentFile!;
				ornamentsConfigSnapshot.chapterOrnament = {
					blob,
					fileName: 'pre-chap.png',
					mimeType: 'image/png',
					align: this.images.chapterOrnamentAlign
				};
			}
			if (this.images.subchapterOrnamentBlob || this.images.subchapterOrnamentFile) {
				const blob = this.images.subchapterOrnamentBlob || this.images.subchapterOrnamentFile!;
				ornamentsConfigSnapshot.subchapterOrnament = {
					blob,
					fileName: 'pre-small-chap.png',
					mimeType: 'image/png',
					align: this.images.subchapterOrnamentAlign
				};
			}

			packTask = (async () => {
				try {
					// Extract and optimize cover using snapshot
					let coverBlob: CoverBlobItem | null = null;
					if (coverSnapshot.coverOriginalUrl) {
						this.status = 'Đang tối ưu hóa ảnh bìa...';
						coverBlob = await this.images.getOptimizedCoverBlob(coverSnapshot);
						if (this.packGeneration !== currentGen || ac.signal.aborted) {
							Logger.debug(
								'[EpubState]',
								'processEpub aborted: superseded after cover optimization'
							);
							return;
						}
					}

					const fontBlobs: Record<string, Blob> = {};
					const neededFonts: string[] = [];
					const fontKeys: (keyof EpubFontsConfig)[] = [
						'jacketFont',
						'jacketTitleFont',
						'jacketAuthorFont',
						'jacketMetaFont',
						'h1Font',
						'h2Font',
						'h2SubFont',
						'dropcapFont',
						'quoteFont',
						'quoteAuthorFont'
					];
					for (const k of fontKeys) {
						const fontName = fontsSnapshot[k];
						if (typeof fontName === 'string' && fontName !== 'default') {
							const canonicalId = findFont(fontName)?.id ?? fontName;
							if (!neededFonts.some((n) => (findFont(n)?.id ?? n) === canonicalId)) {
								neededFonts.push(fontName);
							}
						}
					}
					// Always embed Bookerly font if available (avoid duplicate if already selected via id/alias)
					const bookerlyFont = findFont('Bookerly');
					if (
						bookerlyFont &&
						!neededFonts.some((n) => (findFont(n)?.id ?? n) === bookerlyFont.id)
					) {
						neededFonts.push('Bookerly');
					}

					for (const fontName of neededFonts) {
						if (this.packGeneration !== currentGen || ac.signal.aborted) {
							Logger.debug('[EpubState]', 'processEpub aborted: superseded during font fetching');
							return;
						}
						const font = findFont(fontName);
						if (font && font.url) {
							this.status = `Đang tải font chữ ${font.name}...`;
							const res = await fetch(font.url, { signal: ac.signal });
							if (this.packGeneration !== currentGen || ac.signal.aborted) return;
							if (!res.ok) {
								throw new Error(`Không thể tải file font chữ cho ${font.name}`);
							}
							const fontBlob = await res.blob();
							if (this.packGeneration !== currentGen || ac.signal.aborted) return;
							fontBlobs[fontName] = fontBlob;
						}
					}

					if (this.packGeneration !== currentGen || ac.signal.aborted) return;

					const fontsConfig: EpubFontsConfig = {
						...fontsSnapshot,
						blobs: fontBlobs
					};

					Logger.debug('[EpubState]', 'Calling buildEpubBlob with immutable snapshot');
					this.status = 'Đang đóng gói cấu trúc EPUB...';
					const blob = await buildEpubBlob(
						metadataSnapshot,
						chaptersSnapshot,
						EPUB_CSS,
						isTxtMode,
						jacketSnapshot,
						coverBlob,
						fontsConfig,
						ornamentsConfigSnapshot,
						illustrationsSnapshot,
						ac.signal
					);

					if (this.packGeneration !== currentGen || ac.signal.aborted) {
						Logger.debug('[EpubState]', 'processEpub aborted: superseded after buildEpubBlob');
						return;
					}

					Logger.info('[EpubState]', 'buildEpubBlob returned blob successfully');
					this.epubBlob = blob;
					this.packedInputSignature = packStartSignature;
					this.status = '';
				} catch (err: unknown) {
					if (ac.signal.aborted || this.packGeneration !== currentGen) return;
					const errorMsg = err instanceof Error ? err.message : String(err);
					Logger.error('[EpubState]', 'ERROR in processEpub', err);
					this.status = 'Có lỗi khi đóng gói: ' + errorMsg;
					this.isError = true;
				} finally {
					if (this.packGeneration === currentGen) {
						this.processing = false;
					}
					if (this.packAbortController === ac) {
						this.packAbortController = null;
					}
					Logger.debug('[EpubState]', 'processEpub finished, status:', this.status);
				}
			})();

			this.activePackagingPromise = packTask;
		} finally {
			this.isLockingPack = false;
		}

		if (packTask) {
			await packTask;
			if (this.activePackagingPromise === packTask) {
				this.activePackagingPromise = null;
			}
		}
	}
}
