import JSZip from 'jszip';
import type { CoverBlobItem, IllustrationImageItem, OrnamentAlign } from '$lib/types';
import {
	MAX_IMAGE_FILE_SIZE,
	MAX_IMAGES_ZIP_FILE_SIZE,
	MAX_PDF_FILE_SIZE,
	MAX_IMAGES_ZIP_ENTRIES,
	MAX_ILLUSTRATION_COUNT,
	MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE
} from '$lib/constants';
import {
	Logger,
	processOrnamentImage,
	renderPdfPageToBlob,
	getZipEntryUncompressedSize
} from '$lib/utils';

const RESERVED_ILLUSTRATION_FILENAMES = new Set([
	'cover.jpg',
	'cover.jpeg',
	'cover.png',
	'cover.webp',
	'pre-chap.png',
	'pre-small-chap.png'
]);

function sanitizeUploadedIllustrationFileName(fileName: string): string {
	if (RESERVED_ILLUSTRATION_FILENAMES.has(fileName.toLowerCase())) {
		return `illus_${fileName}`;
	}
	return fileName;
}

export class EpubImagesState {
	// Cover Image States
	coverFile = $state<File | null>(null);
	coverOriginalUrl = $state<string | null>(null);
	coverWidth = $state<number>(0);
	coverHeight = $state<number>(0);
	coverCropTop = $state<number>(0);
	coverCropBottom = $state<number>(0);
	coverCropLeft = $state<number>(0);
	coverCropRight = $state<number>(0);

	// Status states for cover operations
	coverStatus = $state<string>('');
	coverIsError = $state<boolean>(false);

	// Chapter Ornament States
	chapterOrnamentFile = $state<File | null>(null);
	chapterOrnamentBlob = $state<Blob | null>(null);
	chapterOrnamentPreviewUrl = $state<string | null>(null);
	chapterOrnamentStatus = $state<string>('');
	chapterOrnamentIsProcessing = $state<boolean>(false);
	chapterOrnamentError = $state<string | null>(null);
	chapterOrnamentAlign = $state<OrnamentAlign>('center');

	// Subchapter Ornament States
	subchapterOrnamentFile = $state<File | null>(null);
	subchapterOrnamentBlob = $state<Blob | null>(null);
	subchapterOrnamentPreviewUrl = $state<string | null>(null);
	subchapterOrnamentStatus = $state<string>('');
	subchapterOrnamentIsProcessing = $state<boolean>(false);
	subchapterOrnamentError = $state<string | null>(null);
	subchapterOrnamentAlign = $state<OrnamentAlign>('center');

	// Illustration Images States
	illustrationFiles = $state<IllustrationImageItem[]>([]);
	illustrationStatus = $state<string>('');
	illustrationIsProcessing = $state<boolean>(false);
	illustrationError = $state<string | null>(null);

	illustrationGeneration = 0;
	coverGeneration = 0;

	// Callback for when illustrations change (e.g. to re-trigger TXT grouping)
	onIllustrationsChanged?: () => void;

	getImageMimeType(fileName?: string): string {
		const ext = (fileName || '').split('.').pop()?.toLowerCase();
		switch (ext) {
			case 'png':
				return 'image/png';
			case 'webp':
				return 'image/webp';
			case 'gif':
				return 'image/gif';
			case 'svg':
				return 'image/svg+xml';
			case 'jpg':
			case 'jpeg':
			default:
				return 'image/jpeg';
		}
	}

	async handleIllustrationFiles(filesInput: FileList | File[] | File | null): Promise<void> {
		if (!filesInput) return;
		let filesList: File[];
		if (Array.isArray(filesInput)) {
			filesList = filesInput;
		} else if (typeof Symbol !== 'undefined' && Symbol.iterator in Object(filesInput)) {
			filesList = Array.from(filesInput as Iterable<File>);
		} else {
			filesList = [filesInput as File];
		}

		const currentGen = ++this.illustrationGeneration;
		this.illustrationIsProcessing = true;
		this.illustrationError = null;
		this.illustrationStatus = 'Đang nạp ảnh minh họa...';

		const workingList = [...this.illustrationFiles];

		try {
			for (const file of filesList) {
				if (this.illustrationGeneration !== currentGen) return;

				if (/\.zip$/i.test(file.name)) {
					if (file.size > MAX_IMAGES_ZIP_FILE_SIZE) {
						Logger.warn(
							'[EpubImagesState]',
							`Images zip exceeds limit: ${file.name} (${file.size} bytes)`
						);
						continue;
					}
					try {
						const zipData =
							typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : file;
						if (this.illustrationGeneration !== currentGen) return;

						const zip = await JSZip.loadAsync(zipData);
						if (this.illustrationGeneration !== currentGen) return;

						const zipEntries = Object.keys(zip.files);
						if (zipEntries.length > MAX_IMAGES_ZIP_ENTRIES) {
							Logger.warn(
								'[EpubImagesState]',
								`Images zip contains too many entries: ${zipEntries.length} (max ${MAX_IMAGES_ZIP_ENTRIES})`
							);
							this.illustrationError = `File ZIP ảnh chứa quá nhiều tệp (${zipEntries.length} mục, tối đa ${MAX_IMAGES_ZIP_ENTRIES}).`;
							continue;
						}

						let cumulativeZipImageBytes = 0;
						for (const name of zipEntries) {
							if (this.illustrationGeneration !== currentGen) return;
							if (zip.files[name].dir) continue;

							if (workingList.length >= MAX_ILLUSTRATION_COUNT) {
								Logger.warn(
									'[EpubImagesState]',
									`Reached maximum illustration count limit: ${MAX_ILLUSTRATION_COUNT}`
								);
								break;
							}

							const preUncompressedSize = getZipEntryUncompressedSize(zip.files[name]);

							if (/\.(jpg|jpeg|png|webp|gif|svg)$/i.test(name)) {
								if (preUncompressedSize !== null) {
									if (preUncompressedSize > MAX_IMAGE_FILE_SIZE) {
										Logger.warn(
											'[EpubImagesState]',
											`Skipping uncompressed image exceeding limit: ${name} (${preUncompressedSize} bytes)`
										);
										continue;
									}
									if (
										cumulativeZipImageBytes + preUncompressedSize >
										MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE
									) {
										Logger.warn(
											'[EpubImagesState]',
											'Cumulative image uncompressed size exceeded limit'
										);
										this.illustrationError =
											'Tổng dung lượng giải nén ảnh từ ZIP vượt quá giới hạn an toàn (150MB).';
										break;
									}
									cumulativeZipImageBytes += preUncompressedSize;
								}

								const blob = await zip.files[name].async('blob');
								if (this.illustrationGeneration !== currentGen) return;
								if (blob.size > MAX_IMAGE_FILE_SIZE) continue;

								if (preUncompressedSize === null) {
									if (
										cumulativeZipImageBytes + blob.size >
										MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE
									) {
										Logger.warn(
											'[EpubImagesState]',
											'Cumulative image uncompressed size exceeded limit without pre-check'
										);
										this.illustrationError =
											'Tổng dung lượng giải nén ảnh từ ZIP vượt quá giới hạn an toàn (150MB).';
										break;
									}
									cumulativeZipImageBytes += blob.size;
								}

								const rawFileName = sanitizeUploadedIllustrationFileName(
									name.split('/').pop() || name
								);
								const baseName = (name.split('/').pop() || name).replace(/\.[^.]+$/, '');
								const mimeType = this.getImageMimeType(rawFileName);

								const existingIdx = workingList.findIndex(
									(f) =>
										f.fileName.toLowerCase() === rawFileName.toLowerCase() ||
										(f.name && f.name.toLowerCase() === baseName.toLowerCase())
								);
								const item: IllustrationImageItem = {
									name: baseName,
									fileName: rawFileName,
									mimeType,
									blob,
									size: blob.size
								};
								if (existingIdx !== -1) {
									workingList[existingIdx] = item;
								} else {
									workingList.push(item);
								}
							} else if (/\.pdf$/i.test(name)) {
								if (preUncompressedSize !== null) {
									if (preUncompressedSize > MAX_IMAGE_FILE_SIZE) {
										Logger.warn(
											'[EpubImagesState]',
											`Skipping uncompressed PDF exceeding limit: ${name} (${preUncompressedSize} bytes)`
										);
										continue;
									}
									if (
										cumulativeZipImageBytes + preUncompressedSize >
										MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE
									) {
										Logger.warn(
											'[EpubImagesState]',
											'Cumulative image/PDF uncompressed size exceeded limit'
										);
										this.illustrationError =
											'Tổng dung lượng giải nén ảnh và PDF từ ZIP vượt quá giới hạn an toàn (150MB).';
										break;
									}
									cumulativeZipImageBytes += preUncompressedSize;
								}

								try {
									this.illustrationStatus = `Đang xử lý PDF: ${name}...`;
									const pdfBlob = await zip.files[name].async('blob');
									if (this.illustrationGeneration !== currentGen) return;

									if (pdfBlob.size > MAX_IMAGE_FILE_SIZE) continue;
									if (preUncompressedSize === null) {
										if (
											cumulativeZipImageBytes + pdfBlob.size >
											MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE
										) {
											this.illustrationError =
												'Tổng dung lượng giải nén ảnh và PDF từ ZIP vượt quá giới hạn an toàn (150MB).';
											break;
										}
										cumulativeZipImageBytes += pdfBlob.size;
									}

									const blob = await renderPdfPageToBlob(pdfBlob, 1, 2.0, 0.9);
									if (this.illustrationGeneration !== currentGen) return;
									if (!blob) continue;

									const rawFileName = name.split('/').pop() || name;
									const baseName = rawFileName.replace(/\.pdf$/i, '');
									const outputFileName = sanitizeUploadedIllustrationFileName(`${baseName}.jpg`);

									const existingIdx = workingList.findIndex(
										(f) =>
											f.fileName.toLowerCase() === outputFileName.toLowerCase() ||
											(f.name && f.name.toLowerCase() === baseName.toLowerCase())
									);
									const item: IllustrationImageItem = {
										name: baseName,
										fileName: outputFileName,
										mimeType: 'image/jpeg',
										blob,
										size: blob.size
									};
									if (existingIdx !== -1) {
										workingList[existingIdx] = item;
									} else {
										workingList.push(item);
									}
								} catch (pdfErr) {
									if (this.illustrationGeneration === currentGen) {
										Logger.error(
											'[EpubImagesState]',
											`Error extracting PDF ${name} inside zip:`,
											pdfErr
										);
									}
								}
							}
						}
					} catch (err) {
						if (this.illustrationGeneration === currentGen) {
							Logger.error('[EpubImagesState]', 'Error extracting images zip', err);
						}
					}
				} else if (/\.pdf$/i.test(file.name)) {
					if (file.size > MAX_PDF_FILE_SIZE) {
						Logger.warn(
							'[EpubImagesState]',
							`PDF illustration exceeds limit: ${file.name} (${file.size} bytes)`
						);
						continue;
					}
					try {
						this.illustrationStatus = `Đang chuyển đổi PDF: ${file.name}...`;
						const blob = await renderPdfPageToBlob(file, 1, 2.0, 0.9);
						if (this.illustrationGeneration !== currentGen) return;
						if (!blob) continue;
						const baseName = file.name.replace(/\.pdf$/i, '');
						const outputFileName = `${baseName}.jpg`;

						const existingIdx = workingList.findIndex(
							(f) =>
								f.fileName.toLowerCase() === outputFileName.toLowerCase() ||
								(f.name && f.name.toLowerCase() === baseName.toLowerCase())
						);
						const item: IllustrationImageItem = {
							name: baseName,
							fileName: outputFileName,
							mimeType: 'image/jpeg',
							blob,
							size: blob.size
						};
						if (existingIdx !== -1) {
							workingList[existingIdx] = item;
						} else {
							workingList.push(item);
						}
					} catch (pdfErr: unknown) {
						if (this.illustrationGeneration === currentGen) {
							Logger.error('[EpubImagesState]', `Error processing PDF file ${file.name}:`, pdfErr);
							this.illustrationError = pdfErr instanceof Error ? pdfErr.message : String(pdfErr);
						}
					}
				} else if (/\.(jpg|jpeg|png|webp|gif|svg)$/i.test(file.name)) {
					if (file.size > MAX_IMAGE_FILE_SIZE) {
						Logger.warn(
							'[EpubImagesState]',
							`Image file exceeds limit: ${file.name} (${file.size} bytes)`
						);
						continue;
					}
					const fileName = sanitizeUploadedIllustrationFileName(file.name);
					const baseName = file.name.replace(/\.[^.]+$/, '');
					const mimeType = file.type || this.getImageMimeType(fileName);

					const existingIdx = workingList.findIndex(
						(f) =>
							f.fileName.toLowerCase() === fileName.toLowerCase() ||
							(f.name && f.name.toLowerCase() === baseName.toLowerCase())
					);
					const item: IllustrationImageItem = {
						name: baseName,
						fileName,
						mimeType,
						blob: file,
						size: file.size
					};
					if (existingIdx !== -1) {
						workingList[existingIdx] = item;
					} else {
						workingList.push(item);
					}
				}
			}

			if (this.illustrationGeneration === currentGen) {
				this.illustrationFiles = workingList;
				this.onIllustrationsChanged?.();
			}
		} finally {
			if (this.illustrationGeneration === currentGen) {
				this.illustrationIsProcessing = false;
				this.illustrationStatus = '';
			}
		}
	}

	removeIllustrationFile(idx: number): void {
		this.illustrationGeneration++;
		this.illustrationFiles.splice(idx, 1);
		this.onIllustrationsChanged?.();
	}

	clearIllustrationFiles(): void {
		this.illustrationGeneration++;
		this.illustrationFiles = [];
		this.onIllustrationsChanged?.();
	}

	private chapterOrnamentAbortController: AbortController | null = null;
	private subchapterOrnamentAbortController: AbortController | null = null;

	cancelChapterOrnamentProcessing(): void {
		if (this.chapterOrnamentAbortController) {
			this.chapterOrnamentAbortController.abort();
			this.chapterOrnamentAbortController = null;
			this.chapterOrnamentIsProcessing = false;
			this.chapterOrnamentStatus = 'Đã hủy xử lý';
		}
	}

	cancelSubchapterOrnamentProcessing(): void {
		if (this.subchapterOrnamentAbortController) {
			this.subchapterOrnamentAbortController.abort();
			this.subchapterOrnamentAbortController = null;
			this.subchapterOrnamentIsProcessing = false;
			this.subchapterOrnamentStatus = 'Đã hủy xử lý';
		}
	}

	async handleChapterOrnamentFile(file: File | null): Promise<void> {
		if (!file) return;
		this.cancelChapterOrnamentProcessing();
		if (file.size > MAX_IMAGE_FILE_SIZE) {
			this.chapterOrnamentError = 'Dung lượng file họa tiết vượt quá giới hạn (tối đa 30MB).';
			this.chapterOrnamentStatus = 'Lỗi file quá lớn';
			return;
		}
		this.chapterOrnamentFile = file;
		this.chapterOrnamentError = null;
		this.chapterOrnamentStatus = 'Đang xếp hàng chờ xử lý...';
		this.chapterOrnamentIsProcessing = true;

		if (this.chapterOrnamentPreviewUrl) {
			URL.revokeObjectURL(this.chapterOrnamentPreviewUrl);
			this.chapterOrnamentPreviewUrl = null;
		}

		const ac = new AbortController();
		this.chapterOrnamentAbortController = ac;

		try {
			const result = await processOrnamentImage(file, {
				onProgress: (statusText) => {
					this.chapterOrnamentStatus = statusText;
				},
				signal: ac.signal
			});
			this.chapterOrnamentBlob = result.blob;
			this.chapterOrnamentPreviewUrl = result.previewUrl;
			this.chapterOrnamentStatus = 'Đã hoàn tất tối ưu';
		} catch (err: unknown) {
			if (err instanceof DOMException && err.name === 'AbortError') {
				this.chapterOrnamentStatus = 'Đã hủy xử lý';
				return;
			}
			Logger.error('[EpubImagesState]', 'Error processing chapter ornament', err);
			this.chapterOrnamentError = err instanceof Error ? err.message : String(err);
			this.chapterOrnamentStatus = 'Lỗi xử lý ảnh';
		} finally {
			this.chapterOrnamentIsProcessing = false;
			if (this.chapterOrnamentAbortController === ac) {
				this.chapterOrnamentAbortController = null;
			}
		}
	}

	removeChapterOrnamentFile(): void {
		this.cancelChapterOrnamentProcessing();
		if (this.chapterOrnamentPreviewUrl) {
			URL.revokeObjectURL(this.chapterOrnamentPreviewUrl);
		}
		this.chapterOrnamentFile = null;
		this.chapterOrnamentBlob = null;
		this.chapterOrnamentPreviewUrl = null;
		this.chapterOrnamentStatus = '';
		this.chapterOrnamentIsProcessing = false;
		this.chapterOrnamentError = null;
	}

	async handleSubchapterOrnamentFile(file: File | null): Promise<void> {
		if (!file) return;
		this.cancelSubchapterOrnamentProcessing();
		if (file.size > MAX_IMAGE_FILE_SIZE) {
			this.subchapterOrnamentError = 'Dung lượng file họa tiết vượt quá giới hạn (tối đa 30MB).';
			this.subchapterOrnamentStatus = 'Lỗi file quá lớn';
			return;
		}
		this.subchapterOrnamentFile = file;
		this.subchapterOrnamentError = null;
		this.subchapterOrnamentStatus = 'Đang xếp hàng chờ xử lý...';
		this.subchapterOrnamentIsProcessing = true;

		if (this.subchapterOrnamentPreviewUrl) {
			URL.revokeObjectURL(this.subchapterOrnamentPreviewUrl);
			this.subchapterOrnamentPreviewUrl = null;
		}

		const ac = new AbortController();
		this.subchapterOrnamentAbortController = ac;

		try {
			const result = await processOrnamentImage(file, {
				onProgress: (statusText) => {
					this.subchapterOrnamentStatus = statusText;
				},
				signal: ac.signal
			});
			this.subchapterOrnamentBlob = result.blob;
			this.subchapterOrnamentPreviewUrl = result.previewUrl;
			this.subchapterOrnamentStatus = 'Đã hoàn tất tối ưu';
		} catch (err: unknown) {
			if (err instanceof DOMException && err.name === 'AbortError') {
				this.subchapterOrnamentStatus = 'Đã hủy xử lý';
				return;
			}
			Logger.error('[EpubImagesState]', 'Error processing subchapter ornament', err);
			this.subchapterOrnamentError = err instanceof Error ? err.message : String(err);
			this.subchapterOrnamentStatus = 'Lỗi xử lý ảnh';
		} finally {
			this.subchapterOrnamentIsProcessing = false;
			if (this.subchapterOrnamentAbortController === ac) {
				this.subchapterOrnamentAbortController = null;
			}
		}
	}

	removeSubchapterOrnamentFile(): void {
		this.cancelSubchapterOrnamentProcessing();
		if (this.subchapterOrnamentPreviewUrl) {
			URL.revokeObjectURL(this.subchapterOrnamentPreviewUrl);
		}
		this.subchapterOrnamentFile = null;
		this.subchapterOrnamentBlob = null;
		this.subchapterOrnamentPreviewUrl = null;
		this.subchapterOrnamentStatus = '';
		this.subchapterOrnamentIsProcessing = false;
		this.subchapterOrnamentError = null;
	}

	adjustCoverCrop(side: 'top' | 'bottom' | 'left' | 'right', value: number): void {
		if (side === 'top') this.coverCropTop = Math.max(0, this.coverCropTop + value);
		if (side === 'bottom') this.coverCropBottom = Math.max(0, this.coverCropBottom + value);
		if (side === 'left') this.coverCropLeft = Math.max(0, this.coverCropLeft + value);
		if (side === 'right') this.coverCropRight = Math.max(0, this.coverCropRight + value);
	}

	resetCoverCrop(): void {
		this.coverCropTop = 0;
		this.coverCropBottom = 0;
		this.coverCropLeft = 0;
		this.coverCropRight = 0;
	}

	clearCoverData(): void {
		if (this.coverOriginalUrl && this.coverOriginalUrl.startsWith('blob:')) {
			URL.revokeObjectURL(this.coverOriginalUrl);
		}
		this.coverFile = null;
		this.coverOriginalUrl = null;
		this.coverWidth = 0;
		this.coverHeight = 0;
		this.resetCoverCrop();
	}

	async handleCoverFile(file: File | null): Promise<void> {
		if (!file) return;
		const currentGen = ++this.coverGeneration;

		const isPdf = /\.pdf$/i.test(file.name);
		const maxAllowed = isPdf ? MAX_PDF_FILE_SIZE : MAX_IMAGE_FILE_SIZE;
		if (file.size > maxAllowed) {
			this.clearCoverData();
			this.coverStatus = isPdf
				? 'Dung lượng file PDF bìa vượt quá giới hạn (tối đa 300MB).'
				: 'Dung lượng ảnh bìa vượt quá giới hạn (tối đa 30MB).';
			this.coverIsError = true;
			return;
		}

		// Dọn dẹp ảnh bìa cũ trước khi xử lý ảnh mới để đảm bảo dữ liệu đồng nhất
		this.clearCoverData();
		this.coverFile = file;

		if (isPdf) {
			const globalPdfjs = typeof window !== 'undefined' ? window.pdfjsLib : null;
			if (!globalPdfjs) {
				Logger.error('[EpubImagesState]', 'pdfjsLib is missing');
				this.clearCoverData();
				this.coverStatus = 'Không thể tải ảnh bìa từ PDF do thiếu thư viện PDF.js';
				this.coverIsError = true;
				return;
			}
			try {
				this.coverStatus = 'Đang trích xuất trang bìa từ file PDF...';
				const blob = await renderPdfPageToBlob(file, 1, 2.0, 0.9);
				if (this.coverGeneration !== currentGen) return;
				if (!blob) {
					throw new Error('Không thể tạo ảnh từ trang đầu của file PDF.');
				}
				const objectUrl = URL.createObjectURL(blob);

				await new Promise<void>((resolve, reject) => {
					const img = new Image();
					img.onload = () => {
						if (this.coverGeneration !== currentGen) {
							URL.revokeObjectURL(objectUrl);
							resolve();
							return;
						}
						if (this.coverOriginalUrl && this.coverOriginalUrl.startsWith('blob:')) {
							URL.revokeObjectURL(this.coverOriginalUrl);
						}
						this.coverOriginalUrl = objectUrl;
						this.coverWidth = img.naturalWidth;
						this.coverHeight = img.naturalHeight;
						resolve();
					};
					img.onerror = () => {
						URL.revokeObjectURL(objectUrl);
						reject(new Error('Không thể tải ảnh bìa sau khi trích xuất.'));
					};
					img.src = objectUrl;
				});

				if (this.coverGeneration !== currentGen) return;
				this.coverStatus = '';
				this.coverIsError = false;
			} catch (err: unknown) {
				if (this.coverGeneration !== currentGen) return;
				this.clearCoverData();
				const errorMsg = err instanceof Error ? err.message : String(err);
				Logger.error('[EpubImagesState]', 'Error extracting PDF page 1', err);
				this.coverStatus = 'Lỗi trích xuất PDF: ' + errorMsg;
				this.coverIsError = true;
			}
		} else {
			const reader = new FileReader();
			reader.onload = (e) => {
				if (this.coverGeneration !== currentGen) return;
				const dataUrl = (e.target?.result as string) || null;
				if (!dataUrl) {
					this.clearCoverData();
					this.coverStatus = 'Không thể nạp file ảnh bìa.';
					this.coverIsError = true;
					return;
				}
				const img = new Image();
				img.onload = () => {
					if (this.coverGeneration !== currentGen) return;
					if (this.coverOriginalUrl && this.coverOriginalUrl.startsWith('blob:')) {
						URL.revokeObjectURL(this.coverOriginalUrl);
					}
					this.coverOriginalUrl = dataUrl;
					this.coverWidth = img.naturalWidth;
					this.coverHeight = img.naturalHeight;
					this.coverStatus = '';
					this.coverIsError = false;
				};
				img.onerror = () => {
					if (this.coverGeneration !== currentGen) return;
					this.clearCoverData();
					this.coverStatus = 'Không thể nạp file ảnh bìa.';
					this.coverIsError = true;
				};
				img.src = dataUrl;
			};
			reader.onerror = () => {
				if (this.coverGeneration !== currentGen) return;
				this.clearCoverData();
				this.coverStatus = 'Không thể đọc file ảnh bìa.';
				this.coverIsError = true;
			};
			reader.readAsDataURL(file);
		}
	}

	removeCoverFile(): void {
		this.coverGeneration++;
		this.clearCoverData();
	}

	async getOptimizedCoverBlob(params?: {
		coverOriginalUrl?: string | null;
		coverCropTop?: number;
		coverCropBottom?: number;
		coverCropLeft?: number;
		coverCropRight?: number;
	}): Promise<CoverBlobItem | null> {
		const originalUrl =
			params?.coverOriginalUrl !== undefined ? params.coverOriginalUrl : this.coverOriginalUrl;
		if (!originalUrl) return null;
		const cropTop = params?.coverCropTop !== undefined ? params.coverCropTop : this.coverCropTop;
		const cropBottom =
			params?.coverCropBottom !== undefined ? params.coverCropBottom : this.coverCropBottom;
		const cropLeft =
			params?.coverCropLeft !== undefined ? params.coverCropLeft : this.coverCropLeft;
		const cropRight =
			params?.coverCropRight !== undefined ? params.coverCropRight : this.coverCropRight;

		return new Promise((resolve, reject) => {
			const img = new Image();
			img.onload = () => {
				const w = img.naturalWidth;
				const h = img.naturalHeight;
				const safeTop = Math.max(0, Math.min(cropTop, h - 1));
				const safeBottom = Math.max(0, Math.min(cropBottom, h - 1 - safeTop));
				const safeLeft = Math.max(0, Math.min(cropLeft, w - 1));
				const safeRight = Math.max(0, Math.min(cropRight, w - 1 - safeLeft));

				const croppedW = w - safeLeft - safeRight;
				const croppedH = h - safeTop - safeBottom;

				const canvas = document.createElement('canvas');
				const maxDim = 1400;
				let scale = 1.0;
				if (croppedW > maxDim || croppedH > maxDim) {
					scale = maxDim / Math.max(croppedW, croppedH);
				}
				canvas.width = Math.round(croppedW * scale);
				canvas.height = Math.round(croppedH * scale);

				const ctx = canvas.getContext('2d');
				if (ctx) {
					ctx.drawImage(
						img,
						safeLeft,
						safeTop,
						croppedW,
						croppedH,
						0,
						0,
						canvas.width,
						canvas.height
					);
				}
				canvas.toBlob(
					(blob) => {
						if (blob) {
							const coverBlob = blob as CoverBlobItem;
							coverBlob.width = canvas.width;
							coverBlob.height = canvas.height;
							resolve(coverBlob);
						} else {
							resolve(null);
						}
					},
					'image/jpeg',
					0.82
				);
			};
			img.onerror = (err) => reject(new Error('Lỗi tải ảnh bìa: ' + err));
			img.src = originalUrl;
		});
	}
}
