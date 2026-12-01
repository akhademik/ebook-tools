// scripts/generate-fonts-meta.js
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

// Nạp fontkit theo kiểu CJS tương thích hoàn toàn với ESM
const require = createRequire(import.meta.url);
const fontkit = require('fontkit');

const FONTS_DIR = path.resolve('src/assets/fonts');
const OUTPUT_FILE = path.resolve('src/assets/fonts-metadata.json');
const SHOULD_RENAME = process.argv.includes('--rename');
const IS_DRY_RUN = process.argv.includes('--dry-run');

const VARIATION_SUFFIX_RE =
	/\s+(Semi\s*Bold|Extra\s*Bold|Regular|Bold|Italic|Oblique|Light|Medium|Thin|Black)$/i;
const LOCALIZATION_SUBFAMILY_RE = /^(?:viet[\s_-]*hoa|vh|reduced)$/i;

function isMostlyLatin(str) {
	return /^[\u0020-\u024F\u1E00-\u1EFF\s_-]+$/.test(str);
}

function cleanDisplayWords(str) {
	let s = String(str || '').replace(/\[[^\]]*\]/g, '');
	s = s
		.replace(
			/^(?:iCielBC|iCiel|LNTH-[a-z]\s+|LNTH|NVN|FS|KKTT|1314|1FTV|DFVN|SVN|TP|UTM|VL|TLM|HP[\s_-]+DNS|MJ|Fz|Font)[\s_-]*/i,
			''
		)
		.replace(/^FZ(?=[A-Z])/i, 'FZ ')
		.replace(/[\s_-]+(?:Viet[\s_-]*Hoa|VH|Reduced)$/i, '')
		.replace(/[\s_-]+V$/i, '')
		.replace(/[_-]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

	return s
		.replace(/([a-z])([A-Z])/g, '$1 $2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
		.replace(/([a-zA-Z])(\d)/g, '$1 $2')
		.replace(/(\d)([a-zA-Z])/g, '$1 $2')
		.replace(/\bDe Borstel\b/g, 'DeBorstel')
		.replace(/\bGeo Slab\b/g, 'GeoSlab')
		.replace(/\bShi Tian Song S\b/g, 'ShiTianSong')
		.replace(/\s+/g, ' ')
		.trim();
}

function titleCaseWord(word) {
	if (!word) return '';
	if (/^[A-Z0-9]+$/.test(word) && word.length <= 3) return word;
	return word.charAt(0).toUpperCase() + word.slice(1);
}

function normalizeVariationLabel(rawVariation) {
	const v = String(rawVariation || '')
		.replace(/[_-]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();
	if (!v || v === 'normal' || v === 'regular') return 'Regular';
	if (v === 'semibold' || v === 'semi bold') return 'Semi Bold';
	if (v === 'extrabold' || v === 'extra bold') return 'Extra Bold';
	if (v === 'oblique' || v === 'italic') return 'Italic';
	return v
		.split(' ')
		.map((w) => w.charAt(0).toUpperCase() + w.slice(1))
		.join(' ');
}

function slugifyToken(str) {
	return String(str || '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

function deriveFontNames(font, fallbackBaseName) {
	const rawFamily = (
		font.familyName ||
		font.fullName ||
		font.postscriptName ||
		fallbackBaseName
	).trim();
	const rawSubfamily = (font.subfamilyName || 'Regular').trim();
	const nameRecords = font.name?.records || {};
	const prefFamily = (
		nameRecords.preferredFamily?.en ||
		Object.values(nameRecords.preferredFamily || {})[0] ||
		''
	).trim();
	const prefSubfamily = (
		nameRecords.preferredSubfamily?.en ||
		Object.values(nameRecords.preferredSubfamily || {})[0] ||
		''
	).trim();

	// Prefer preferredFamily when familyName was replaced by an unrelated alias (e.g. Hanom -> Luong Tuong),
	// unless preferredFamily is non-Latin (CJK) or dropped descriptive words from familyName (e.g. Brush).
	const rawClean = cleanDisplayWords(rawFamily);
	const prefClean = prefFamily && isMostlyLatin(prefFamily) ? cleanDisplayWords(prefFamily) : '';
	const chosenClean =
		prefClean && !rawClean.toLowerCase().startsWith(prefClean.toLowerCase()) ? prefClean : rawClean;

	const trailingMatch = chosenClean.match(VARIATION_SUFFIX_RE);
	let baseDisplay = chosenClean;
	const cleanPrefSubfamily =
		prefSubfamily && !LOCALIZATION_SUBFAMILY_RE.test(prefSubfamily) ? prefSubfamily : '';
	const cleanRawSubfamily =
		rawSubfamily && !LOCALIZATION_SUBFAMILY_RE.test(rawSubfamily) ? rawSubfamily : 'Regular';
	let variation = normalizeVariationLabel(
		cleanRawSubfamily.toLowerCase() === 'regular' && cleanPrefSubfamily
			? cleanPrefSubfamily
			: cleanRawSubfamily
	);

	if (trailingMatch) {
		baseDisplay = chosenClean.slice(0, trailingMatch.index).trim();
		variation = normalizeVariationLabel(trailingMatch[1]);
	} else if (
		variation !== 'Regular' &&
		baseDisplay.toLowerCase().endsWith(` ${variation.toLowerCase()}`)
	) {
		baseDisplay = baseDisplay.slice(0, baseDisplay.length - variation.length - 1).trim();
	}

	baseDisplay = baseDisplay.split(' ').map(titleCaseWord).join(' ').trim();

	const displayName = variation === 'Regular' ? baseDisplay : `${baseDisplay} ${variation}`;
	const slugBase = slugifyToken(baseDisplay) || slugifyToken(fallbackBaseName);
	const slugVariation = slugifyToken(variation) || 'regular';
	const canonicalBaseName = `${slugBase}-${slugVariation}`;

	return {
		family: rawFamily,
		displayName,
		canonicalBaseName
	};
}

let files = fs.readdirSync(FONTS_DIR).sort();
if (SHOULD_RENAME || IS_DRY_RUN) {
	const planned = [];
	const usedTargets = new Set();
	for (const file of files) {
		const ext = path.extname(file).toLowerCase();
		if (!['.ttf', '.otf', '.woff', '.woff2'].includes(ext)) continue;
		const filePath = path.join(FONTS_DIR, file);
		const font = fontkit.openSync(filePath);
		const { canonicalBaseName, displayName } = deriveFontNames(font, path.basename(file, ext));
		let targetFile = `${canonicalBaseName}${ext}`;
		let counter = 2;
		while (usedTargets.has(targetFile.toLowerCase())) {
			targetFile = `${canonicalBaseName}-${counter}${ext}`;
			counter++;
		}
		usedTargets.add(targetFile.toLowerCase());
		planned.push({ oldFile: file, newFile: targetFile, displayName });
	}
	if (IS_DRY_RUN) {
		for (const item of planned) {
			console.log(`[Dry-Run] ${item.oldFile} -> ${item.newFile} ("${item.displayName}")`);
		}
	} else {
		// Two-phase rename via temp name to avoid case-insensitive filesystem collisions
		for (const item of planned) {
			if (item.oldFile !== item.newFile) {
				fs.renameSync(
					path.join(FONTS_DIR, item.oldFile),
					path.join(FONTS_DIR, `${item.oldFile}.__tmp__`)
				);
			}
		}
		for (const item of planned) {
			if (item.oldFile !== item.newFile) {
				fs.renameSync(
					path.join(FONTS_DIR, `${item.oldFile}.__tmp__`),
					path.join(FONTS_DIR, item.newFile)
				);
				console.log(`↪ [Rename] ${item.oldFile} -> ${item.newFile}`);
			}
		}
		files = fs.readdirSync(FONTS_DIR).sort();
	}
}

const metadata = {};

for (const file of files) {
	const ext = path.extname(file).toLowerCase();
	if (!['.ttf', '.otf', '.woff', '.woff2'].includes(ext)) continue;

	const filePath = path.join(FONTS_DIR, file);

	try {
		const font = fontkit.openSync(filePath);
		const { family, displayName } = deriveFontNames(font, path.basename(file, ext));
		const subfamily = font.subfamilyName || '';
		const os2 = font['OS/2'];
		const isItalic = Boolean(os2?.fsSelection?.italic) || /\b(?:italic|oblique)\b/i.test(subfamily);
		const isBold = Boolean(os2?.fsSelection?.bold) || /\bbold\b/i.test(subfamily);

		if (family) {
			metadata[file] = {
				family,
				displayName,
				weight: isBold ? 'bold' : 'normal',
				style: isItalic ? 'italic' : 'normal'
			};
			console.log(
				`✓ [Font OK] ${file} -> "${metadata[file].displayName}" [CSS: "${metadata[file].family}", ${metadata[file].weight}, ${metadata[file].style}]`
			);
		} else {
			throw new Error('Không tìm thấy familyName');
		}
	} catch (err) {
		const fallbackName = path.basename(file, ext).replace(/[_-]+/g, ' ').trim();
		console.warn(`⚠️ [Font Parser Fallback] ${file}: ${err.message}`);
		metadata[file] = {
			family: fallbackName,
			displayName: fallbackName,
			weight: 'normal',
			style: 'normal'
		};
	}
}

if (!IS_DRY_RUN) {
	// Đảm bảo thư mục tồn tại và xuất JSON
	fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
	fs.writeFileSync(OUTPUT_FILE, JSON.stringify(metadata, null, '\t') + '\n', 'utf-8');

	console.log(`\n======================================================`);
	console.log(`✅ Đã xuất metadata cho ${Object.keys(metadata).length} font vào: ${OUTPUT_FILE}`);
	console.log(`======================================================\n`);
}
