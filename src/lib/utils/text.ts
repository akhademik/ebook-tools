import { Logger } from './logger';

/**
 * Decodes raw bytes of a TXT file strictly:
 * - Supports UTF-8 BOM, UTF-16 LE BOM, and UTF-16 BE BOM.
 * - Rejects files with invalid UTF-8 byte sequences (fatal: true) or raw NUL bytes (UTF-16 without BOM).
 * - Normalizes CRLF and lone CR (classic Mac) line endings to LF.
 */
export function decodeStrictTxtBuffer(buffer: ArrayBuffer): string {
	const bytes = new Uint8Array(buffer);

	let decoded: string;
	if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
		try {
			decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(3));
		} catch {
			throw new Error(
				'File TXT có BOM UTF-8 nhưng chứa byte không hợp lệ. Vui lòng lưu lại file theo chuẩn UTF-8.'
			);
		}
	} else if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
		try {
			decoded = new TextDecoder('utf-16le', { fatal: true }).decode(bytes.subarray(2));
		} catch {
			throw new Error(
				'File TXT có BOM UTF-16 LE nhưng chứa dữ liệu không hợp lệ. Vui lòng lưu lại file theo chuẩn UTF-8.'
			);
		}
	} else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
		try {
			decoded = new TextDecoder('utf-16be', { fatal: true }).decode(bytes.subarray(2));
		} catch {
			throw new Error(
				'File TXT có BOM UTF-16 BE nhưng chứa dữ liệu không hợp lệ. Vui lòng lưu lại file theo chuẩn UTF-8.'
			);
		}
	} else {
		if (bytes.includes(0x00)) {
			throw new Error(
				'File TXT chứa byte NUL (có thể đang ở định dạng UTF-16 không có BOM hoặc file nhị phân). Vui lòng lưu file dạng UTF-8.'
			);
		}
		try {
			decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
		} catch {
			throw new Error(
				'File TXT không đúng bảng mã UTF-8 hợp lệ (phát hiện ký tự lỗi bảng mã). Vui lòng chuyển file sang UTF-8 trước khi tải lên.'
			);
		}
	}

	return decoded.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n');
}

/**
 * Converts a string into a clean, URL-safe slug filename.
 * @param name - The raw file or title string.
 * @returns Cleaned slug name or 'untitled' if empty.
 */
export function slugify(name: unknown): string {
	Logger.debug('[text-utils]', 'slugify called with:', name);
	if (typeof name !== 'string') return 'untitled';
	const result =
		name
			.trim()
			.replace(/\.[^.]+$/, '')
			.replace(/\s+/g, '-') || 'untitled';
	Logger.debug('[text-utils]', 'slugify result:', result);
	return result;
}

/**
 * Strips Vietnamese diacritics (including `đ`/`Đ`) and normalizes a string
 * into a lowercase ASCII hyphenated filename base without modifying existing extensions.
 */
export function toAsciiSlug(name: unknown, fallback = 'untitled'): string {
	if (typeof name !== 'string') return fallback;
	const slug = name
		.trim()
		.replace(/đ/g, 'd')
		.replace(/Đ/g, 'D')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return slug || fallback;
}

/**
 * Format bytes into human-readable string (B, KB, MB).
 */
export function formatByteSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Ensures the given filename ends with a '.zip' extension.
 * @param name - The target filename string.
 * @returns Normalized filename ending in '.zip'.
 */
export function ensureZipExt(name: unknown): string {
	Logger.debug('[text-utils]', 'ensureZipExt called with:', name);
	if (typeof name !== 'string') return 'output.zip';
	const trimmed = name.trim();
	if (!trimmed) return 'output.zip';
	const result = /\.zip$/i.test(trimmed) ? trimmed : trimmed + '.zip';
	Logger.debug('[text-utils]', 'ensureZipExt result:', result);
	return result;
}

/**
 * Ensures the given filename ends with an '.epub' extension.
 * @param name - The target filename string.
 * @returns Normalized filename ending in '.epub'.
 */
export function ensureEpubExt(name: unknown): string {
	Logger.debug('[text-utils]', 'ensureEpubExt called with:', name);
	if (typeof name !== 'string') return 'output.epub';
	const trimmed = name.trim();
	if (!trimmed) return 'output.epub';
	const result = /\.epub$/i.test(trimmed) ? trimmed : trimmed + '.epub';
	Logger.debug('[text-utils]', 'ensureEpubExt result:', result);
	return result;
}

/**
 * Normalizes characters by stripping Vietnamese diacritics but preserving string length.
 * Safely handles non-BMP / surrogate pairs (e.g. CJK Extension B+, Nom).
 * @param text - Input text.
 * @returns Normalized lowercased string.
 */
export function normalizeCharPreserveLength(text: unknown): string {
	let out = '';
	for (const ch of String(text || '')) {
		if (ch === 'đ' || ch === 'Đ') {
			out += 'd';
			continue;
		}
		out += Array.from(ch.normalize('NFD'))[0].toLowerCase();
	}
	return out;
}

/**
 * Checks if a string contains Vietnamese diacritics (tone marks, special letters like đ, ê, ô, ư, ơ, etc.).
 * Automatically handles Unicode NFC/NFD representations.
 * @param text - Input string to check.
 * @returns True if text contains Vietnamese diacritics.
 */
export function hasVietnameseDiacritics(text: unknown): boolean {
	if (typeof text !== 'string') return false;
	const norm = text.normalize('NFC');
	return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/.test(
		norm
	);
}

/**
 * Normalizes and extracts a clean human-readable book title from a filename.
 * Handles URL decoding, Unicode NFC normalization (fixing macOS NFD decomposed accents),
 * removes file extensions, strips bracketed tags (e.g. [Full], [Ebook], (Bản chuẩn)),
 * and cleans up separators (hyphens, underscores).
 * @param name - The raw filename or path string.
 * @returns Cleaned title string.
 */
export function cleanTitleFromFileName(name: unknown): string {
	if (typeof name !== 'string') return '';
	let title = name.trim();
	if (!title) return '';

	// Decode URL-encoded names if present (e.g. "Dac%20Nhan%20Tam.txt")
	if (/%[0-9A-Fa-f]{2}/.test(title)) {
		try {
			title = decodeURIComponent(title);
		} catch {
			// ignore malformed URI
		}
	}

	// Always normalize to Unicode NFC (fixes decomposed NFD accents from macOS/iOS)
	title = title.normalize('NFC');

	// Strip file extension (e.g. .txt, .zip, .epub, .md)
	title = title.replace(/\.[a-zA-Z0-9]+$/i, '');

	// Strip leading/trailing bracketed annotations like [Full], [Ebook], (Bản dịch), etc.
	let prev = '';
	while (prev !== title) {
		prev = title;
		title = title
			.replace(/^(\[[^\]]*\]|\([^)]*?\))\s*/, '')
			.replace(/\s*(\[[^\]]*\]|\([^)]*?\))$/, '')
			.trim();
	}

	// Replace underscores and hyphens with spaces
	title = title.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

	// If title is entirely lowercase, capitalize the first letter of each word
	if (title && title === title.toLowerCase()) {
		title = title
			.split(' ')
			.map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
			.join(' ');
	}

	return title;
}

export interface ExtractedMetadata {
	title?: string;
	originalTitle?: string;
	author?: string;
	translator?: string;
	publisher?: string;
	distributor?: string;
}

/**
 * Intelligently scans the header / frontmatter lines of a TXT file to extract metadata
 * such as Book Title, Author, Translator, and Publisher.
 * @param rawText - Raw text content from the file.
 * @returns Extracted metadata object.
 */
export function extractMetadataFromTxt(rawText: string): ExtractedMetadata {
	if (typeof rawText !== 'string' || !rawText.trim()) {
		return {};
	}

	const result: ExtractedMetadata = {};
	// Only inspect the top lines (header block up to 50 lines / 8000 chars)
	// Slice first before NFC normalizing to avoid unnecessary O(n) normalization across entire book
	const text = rawText.slice(0, 8000).normalize('NFC');
	const rawTopLines = text.split('\n');
	const firstNonEmptyIdx = rawTopLines.findIndex((l) => l.trim() !== '');
	const hasExplicitInfoBlock =
		firstNonEmptyIdx !== -1 && /^\[info\]$/i.test(rawTopLines[firstNonEmptyIdx].trim());

	let lines: string[];
	if (hasExplicitInfoBlock) {
		const endInfoIdx = rawTopLines.findIndex(
			(l, idx) => idx > firstNonEmptyIdx && /^\[\/info\]$/i.test(l.trim())
		);
		const sliceEnd = endInfoIdx !== -1 ? endInfoIdx : rawTopLines.length;
		lines = rawTopLines.slice(firstNonEmptyIdx + 1, sliceEnd).map((l) => l.trim());
	} else {
		lines = rawTopLines.slice(0, 50).map((l) => l.trim());
	}

	const titlePrefixes = /^(?:tên\s+sách|tựa\s+sách|nhan\s+đề|tiêu\s+đề|title)\s*[:：-]\s*(.+)$/i;
	const originalTitlePrefixes =
		/^(?:tên\s+gốc|nhan\s+đề\s+gốc|tựa\s+gốc|original\s+title)\s*[:：-]\s*(.+)$/i;
	const authorPrefixes = /^(?:tác\s+giả|nguyên\s+tác|tác\s+phẩm\s+của|author)\s*[:：-]\s*(.+)$/i;
	const translatorPrefixes =
		/^(?:dịch\s+giả|người\s+dịch|chuyển\s+ngữ|bản\s+dịch|translator)\s*[:：-]\s*(.+)$/i;
	const publisherPrefixes = /^(?:nhà\s+xuất\s+bản|nxb|publisher)\s*[:：-]\s*(.+)$/i;
	const distributorPrefixes =
		/^(?:nhà\s+phát\s+hành|đơn\s+vị\s+phát\s+hành|phát\s+hành|distributor)\s*[:：-]\s*(.+)$/i;

	const sanitizeValue = (val: string) => {
		if (hasExplicitInfoBlock) {
			return val.replace(/\s+/g, ' ').trim();
		}
		return val
			.replace(/^[#*_\-\s"']+|[#*_\-\s"']+$/g, '')
			.replace(/\s+/g, ' ')
			.trim();
	};

	const fieldSpecs: Array<{
		key: keyof ExtractedMetadata;
		pattern: RegExp;
		maxLen: number;
	}> = [
		{ key: 'title', pattern: titlePrefixes, maxLen: 120 },
		{ key: 'originalTitle', pattern: originalTitlePrefixes, maxLen: 120 },
		{ key: 'author', pattern: authorPrefixes, maxLen: 100 },
		{ key: 'translator', pattern: translatorPrefixes, maxLen: 100 },
		{ key: 'publisher', pattern: publisherPrefixes, maxLen: 100 },
		{ key: 'distributor', pattern: distributorPrefixes, maxLen: 100 }
	];

	let h1Title: string | undefined;
	let standaloneTitle: string | undefined;

	for (const line of lines) {
		if (!line || /^\[\/?info\]$/i.test(line)) continue;

		let matchedField = false;
		for (const spec of fieldSpecs) {
			const m = line.match(spec.pattern);
			if (m) {
				if (!result[spec.key]) {
					const cleaned = sanitizeValue(m[1]);
					if (cleaned && (hasExplicitInfoBlock || cleaned.length < spec.maxLen)) {
						result[spec.key] = cleaned;
					}
				}
				matchedField = true;
				break;
			}
		}
		if (matchedField) continue;

		// Markdown H1 `# Tiêu đề sách` (only used when not inside an explicit [info] block)
		if (!hasExplicitInfoBlock && /^#\s+[^#]/.test(line) && !h1Title) {
			const titleText = sanitizeValue(line.replace(/^#\s+/, ''));
			if (
				titleText &&
				titleText.length < 120 &&
				!/^(?:chương|hồi|phần|mục\s+lục|lời\s+mở\s+đầu|lời\s+nói\s+đầu|giới\s+thiệu|tiết|quyển)\b/i.test(
					titleText
				) &&
				!titleText.startsWith('[new]') &&
				!titleText.startsWith('@@')
			) {
				h1Title = titleText;
			}
			continue;
		}

		// First non-empty standalone line without colon (potential title in front of metadata block)
		if (!hasExplicitInfoBlock && !standaloneTitle && !line.includes(':') && line.length < 100) {
			const cleanLine = sanitizeValue(line);
			if (
				cleanLine &&
				!/^(?:chương|hồi|phần|mục\s+lục|lời\s+mở\s+đầu|lời\s+nói\s+đầu|giới\s+thiệu|tiết|quyển)\b/i.test(
					cleanLine
				) &&
				!cleanLine.startsWith('---') &&
				!cleanLine.startsWith('===') &&
				!cleanLine.startsWith('[new]') &&
				!cleanLine.startsWith('@@')
			) {
				standaloneTitle = cleanLine;
			}
		}
	}

	if (!result.title) {
		if (h1Title) {
			result.title = h1Title;
		} else if (standaloneTitle && (result.author || result.translator || result.publisher)) {
			// Only accept standalone title if accompanied by book metadata in the header block
			result.title = standaloneTitle;
		}
	}

	return result;
}

const ILLUSTRATION_TAG_KEY_REGEX = /^hinh-[a-zA-Z0-9._-]+$/;
const ILLUSTRATION_EXTENSION_SUFFIX_REGEX = /\.(?:jpe?g|png|webp|gif|svg|pdf)$/i;

/**
 * Validates an illustration tag key (`hinh-{anything}`) using safe ASCII filename characters
 * without leading/trailing dots, `..`, or accidental image extensions.
 */
export function isValidIllustrationTagKey(tagKey: string): boolean {
	if (!ILLUSTRATION_TAG_KEY_REGEX.test(tagKey)) return false;
	const suffix = tagKey.slice('hinh-'.length);
	if (!suffix || suffix.startsWith('.') || suffix.endsWith('.') || suffix.includes('..')) {
		return false;
	}
	if (ILLUSTRATION_EXTENSION_SUFFIX_REGEX.test(tagKey)) {
		return false;
	}
	return true;
}

/**
 * Extracts a valid `[hinh-{anything}]` tag key from a trimmed TXT line, or `null` if invalid.
 */
export function matchIllustrationTagLine(strippedLine: string): string | null {
	const match = strippedLine.match(/^\[(hinh-[a-zA-Z0-9._-]+)\]$/);
	if (!match) return null;
	return isValidIllustrationTagKey(match[1]) ? match[1] : null;
}

const MANUAL_ORNAMENT_TAG_RE = /^\[orn-(@{1,2})([tp])?\]$/i;

/**
 * Matches a standalone manual ornament tag (`[orn-@@]`, `[orn-@@t]`, `[orn-@@p]`, `[orn-@]`,
 * `[orn-@t]`, `[orn-@p]`) on a trimmed TXT line. Defaults to `'center'` when no suffix is given.
 */
export function matchManualOrnamentTagLine(
	strippedLine: string
): { kind: 'chapter' | 'subchapter'; align: 'left' | 'center' | 'right' } | null {
	const match = strippedLine.trim().match(MANUAL_ORNAMENT_TAG_RE);
	if (!match) return null;
	const kind = match[1] === '@@' ? 'chapter' : 'subchapter';
	const suffix = match[2]?.toLowerCase();
	const align = suffix === 't' ? 'left' : suffix === 'p' ? 'right' : 'center';
	return { kind, align };
}
