// tests-e2e/epub-workflow.spec.ts
import { test, expect } from '@playwright/test';
import * as path from 'node:path';
import * as fs from 'node:fs';
import JSZip from 'jszip';

test.describe('Ebook Tools End-to-End Browser Workflows', () => {
	const fixtureTxtPath = path.resolve('tests/fixtures/comprehensive-syntax.txt');
	const fixtureEpubPath = path.resolve('tests/fixtures/sample-test-book.epub');

	async function ensureEpubFixture(): Promise<void> {
		if (fs.existsSync(fixtureEpubPath)) return;
		const zip = new JSZip();
		zip.file('mimetype', 'application/epub+zip');
		zip.file(
			'META-INF/container.xml',
			'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
		);
		zip.file(
			'OEBPS/content.opf',
			`<?xml version="1.0" encoding="utf-8"?>
			<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id">
				<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
					<dc:identifier id="pub-id">urn:uuid:e2e-test-12345</dc:identifier>
					<dc:title>Sách Thử Nghiệm E2E</dc:title>
					<dc:creator>Tác Giả E2E</dc:creator>
					<dc:language>vi</dc:language>
				</metadata>
				<manifest>
					<item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/>
					<item id="c2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/>
					<item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/>
					<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
					<item id="css" href="styles/main.css" media-type="text/css"/>
					<item id="img1" href="images/cover.jpg" properties="cover-image" media-type="image/jpeg"/>
					<item id="unused_img" href="images/orphan.png" media-type="image/png"/>
				</manifest>
				<spine toc="ncx">
					<itemref idref="c1"/>
					<itemref idref="c2"/>
				</spine>
			</package>`
		);
		zip.file(
			'OEBPS/nav.xhtml',
			'<html xmlns="http://www.w3.org/1999/xhtml"><nav epub:type="toc"><ol><li><a href="text/ch1.xhtml">Chương 1</a></li></ol></nav></html>'
		);
		zip.file(
			'OEBPS/toc.ncx',
			'<ncx><navMap><navPoint id="p1"><navLabel><text>Chương 1</text></navLabel><content src="text/ch1.xhtml"/></navPoint></navMap></ncx>'
		);
		zip.file(
			'OEBPS/text/ch1.xhtml',
			'<html xmlns="http://www.w3.org/1999/xhtml"><head><link rel="stylesheet" href="../styles/main.css"/></head><body><h1>Chương 1: Mở Đầu</h1><p>Nội dung thử nghiệm 1.</p>' +
				Array.from(
					{ length: 30 },
					(_, i) => `<p>Nội dung thử nghiệm đoạn ${i + 2} để kiểm tra cuộn trang.</p>`
				).join('') +
				'</body></html>'
		);
		zip.file(
			'OEBPS/text/ch2.xhtml',
			'<html xmlns="http://www.w3.org/1999/xhtml"><head><link rel="stylesheet" href="../styles/main.css"/></head><body><h1>Chương 2: Diễn Biến</h1><p>Nội dung thử nghiệm 2.</p></body></html>'
		);
		zip.file('OEBPS/styles/main.css', 'body { margin: 0; font-family: sans-serif; }');
		zip.file('OEBPS/images/cover.jpg', new Uint8Array(2048));
		zip.file('OEBPS/images/orphan.png', new Uint8Array(4096)); // Unused image to test cleaner UI

		const buffer = await zip.generateAsync({ type: 'nodebuffer' });
		fs.writeFileSync(fixtureEpubPath, buffer);
	}

	test.beforeAll(async () => {
		await ensureEpubFixture();
	});

	test.afterAll(() => {
		if (fs.existsSync(fixtureEpubPath)) {
			fs.unlinkSync(fixtureEpubPath);
		}
	});

	test('should load Home and display navigation links', async ({ page }) => {
		await page.goto('/');

		await expect(page.getByRole('heading', { level: 1, name: 'Ebook Forge' })).toBeVisible();

		// Check navigation links
		const epubLink = page.getByRole('link', { name: /Đóng gói EPUB/i }).first();
		await expect(epubLink).toBeVisible();

		const editorLink = page.getByRole('link', { name: /EPUB Editor/i }).first();
		await expect(editorLink).toBeVisible();

		const guideLink = page.getByRole('link', { name: /Bảng tra cứu cú pháp TXT → EPUB/i });
		await expect(guideLink).toBeVisible();
		await expect(guideLink).toHaveAttribute('href', '/txt-syntax-guide');

		// Verify /txt-syntax-guide serves full HTML guide directly
		const guideRes = await page.request.get('/txt-syntax-guide');
		expect(guideRes.ok()).toBe(true);
		const guideHtml = await guideRes.text();
		expect(guideHtml).toContain('Bảng Tra Cứu Cú Pháp TXT → EPUB');
	});

	test('should redirect /epub to /epub-packer', async ({ page }) => {
		await page.goto('/epub');
		await expect(page).toHaveURL(/.*\/epub-packer/);
		await expect(page.getByRole('heading', { name: 'Đóng gói EPUB' })).toBeVisible();
	});

	test('should upload .txt fixture, customize metadata & jacket, and trigger packing in EPUB Packer', async ({
		page
	}) => {
		await page.goto('/epub-packer');
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('heading', { name: 'Đóng gói EPUB' })).toBeVisible();

		// Before uploading file: Step 1 Next button must be hidden and Step 2..5 nav tabs must be disabled
		const nextToMetaBtn = page.getByRole('button', { name: /Tiếp: Thông tin sách/i });
		await expect(nextToMetaBtn).toBeHidden();
		await expect(page.getByRole('button', { name: /Đóng gói/i }).first()).toBeDisabled();

		// 1. Upload .txt file
		const fileInput = page.locator('input[type="file"]').first();
		await expect(fileInput).toBeAttached();
		await fileInput.setInputFiles(fixtureTxtPath);

		// 2. Verify chapters recognized and parsed
		await expect(page.getByText(/Đã xử lý file \.TXT thành công/i).first()).toBeVisible({
			timeout: 25000
		});
		await expect(nextToMetaBtn).toBeVisible();
		await expect(nextToMetaBtn).toBeEnabled();

		// Switch to Step 2: Thông tin (Metadata & Jacket)
		await page
			.getByRole('button', { name: /Thông tin/i })
			.first()
			.click();

		// 3. Test Jacket Carousel & font selection
		const previewWrap = page.locator('.preview-wrap');
		await expect(previewWrap).toBeVisible();

		// Select font inside carousel using FontSelect (Title & Original font)
		const fontTrigger = page.locator('#jacket-font-title-btn');
		await expect(fontTrigger).toBeVisible();
		await fontTrigger.click();

		const listbox = page.locator('[role="listbox"]');
		await expect(listbox).toBeVisible();
		const bookerlyOption = listbox.locator('button[data-font-id="bookerly-regular"]');
		await expect(bookerlyOption).toBeVisible();
		await bookerlyOption.click();
		await expect(listbox).not.toBeVisible();
		await expect(fontTrigger).toContainText('Bookerly');

		// Verify preview wrap is visible, centered vertically & horizontally, and has dynamic style
		const previewLayout = await previewWrap.evaluate((el) => {
			const s = window.getComputedStyle(el);
			return {
				display: s.display,
				justifyContent: s.justifyContent,
				alignItems: s.alignItems
			};
		});
		expect(previewLayout).toEqual({
			display: 'flex',
			justifyContent: 'center',
			alignItems: 'center'
		});

		const boxM1 = await previewWrap.boundingBox();
		expect(boxM1).not.toBeNull();

		const titleFont = await page
			.locator('.preview-wrap .title')
			.evaluate((el) => window.getComputedStyle(el).fontFamily);
		expect(titleFont).toContain('Bookerly');

		// Click "Tiếp" to navigate to Mẫu 2
		await page.locator('button[aria-label="Mẫu tiếp theo"]').first().click();
		await page.waitForTimeout(200);
		const boxM2 = await previewWrap.boundingBox();
		expect(boxM2).not.toBeNull();
		expect(Math.abs(boxM2!.height - boxM1!.height)).toBeLessThan(1);

		// Also verify tallest template (Mẫu 5, 4th carousel dot) shares the exact same preview height
		await page.locator('button[aria-label="Chuyển tới mẫu 4"]').click();
		await page.waitForTimeout(100);
		const boxM5 = await previewWrap.boundingBox();
		expect(boxM5).not.toBeNull();
		expect(Math.abs(boxM5!.height - boxM1!.height)).toBeLessThan(1);
		await page.locator('button[aria-label="Chuyển tới mẫu 2"]').click();
		await page.waitForTimeout(100);
		const titleFontM2 = await page
			.locator('.preview-wrap .title')
			.evaluate((el) => window.getComputedStyle(el).fontFamily);
		expect(titleFontM2).toContain('Bookerly');

		// While on Mẫu 2, change font to Akashi
		await fontTrigger.click();
		const listbox2 = page.locator('[role="listbox"]');
		await expect(listbox2).toBeVisible();
		await listbox2.locator('button[data-font-id="akashi-regular"]').first().click();
		await page.waitForTimeout(200);
		const titleFontM2Akashi = await page
			.locator('.preview-wrap .title')
			.evaluate((el) => window.getComputedStyle(el).fontFamily);
		expect(titleFontM2Akashi).toContain('Akashi');

		// Click "Tiếp" to navigate to Mẫu 3
		await page.locator('button[aria-label="Mẫu tiếp theo"]').first().click();
		await page.waitForTimeout(200);
		const titleFontM3 = await page
			.locator('.preview-wrap .title')
			.evaluate((el) => window.getComputedStyle(el).fontFamily);
		expect(titleFontM3).toContain('Akashi');

		// Click "Trước" back to Mẫu 2
		await page.locator('button[aria-label="Mẫu trước"]').first().click();
		await page.waitForTimeout(200);

		// Change font back to Bookerly for consistency
		await fontTrigger.click();
		const listbox3 = page.locator('[role="listbox"]');
		await expect(listbox3).toBeVisible();
		await listbox3.locator('button[data-font-id="bookerly-regular"]').click();
		await page.waitForTimeout(200);

		// Verify template counter and font badge in carousel
		await expect(page.getByText('(2/14)')).toBeVisible();
		await expect(page.locator('#jacket-font-title-btn')).toContainText('Bookerly');
		await expect(page.locator('#jacket-font-title')).toHaveValue('bookerly-regular');

		// 4. Test FontSelect live preview dropdown for H1 font and H2 Sub font
		// Switch to Step 4: Font chữ
		await page
			.getByRole('button', { name: /Font chữ/i })
			.first()
			.click();

		const h1Trigger = page
			.locator('label[for="h1-font-select"]')
			.locator('..')
			.locator('button[aria-haspopup="listbox"]');
		await expect(h1Trigger).toBeVisible();
		await h1Trigger.click();

		const listbox4 = page.locator('[role="listbox"]');
		await expect(listbox4).toBeVisible();
		const h1BookerlyOption = listbox4.locator('button[data-font-id="bookerly-regular"]');
		await expect(h1BookerlyOption).toBeVisible();
		await h1BookerlyOption.click();
		await expect(listbox4).not.toBeVisible();
		await expect(h1Trigger).toContainText('Bookerly');
		await expect(page.locator('#h1-font-select')).toHaveValue('bookerly-regular');

		// Re-open H1 font dropdown to verify auto-scroll retains position at selected font
		await h1Trigger.click();
		const reOpenedListbox = page.locator('[role="listbox"]');
		await expect(reOpenedListbox).toBeVisible();
		const activeOption = reOpenedListbox.locator('[aria-selected="true"]');
		await expect(activeOption).toContainText('Bookerly');
		await expect(activeOption).toBeInViewport();
		// Close dropdown by pressing Escape
		await page.keyboard.press('Escape');
		await expect(reOpenedListbox).not.toBeVisible();

		// Select H2 Sub font
		const h2SubTrigger = page
			.locator('label[for="h2-sub-font-select"]')
			.locator('..')
			.locator('button[aria-haspopup="listbox"]');
		await expect(h2SubTrigger).toBeVisible();
		await h2SubTrigger.click();
		const listboxSub = page.locator('[role="listbox"]');
		await expect(listboxSub).toBeVisible();
		const akashiOption = listboxSub.locator('button[data-font-id="akashi-regular"]').first();
		await expect(akashiOption).toBeVisible();
		await akashiOption.click();
		await expect(listboxSub).not.toBeVisible();
		await expect(h2SubTrigger).toContainText('Akashi');
		await expect(page.locator('#h2-sub-font-select')).toHaveValue('akashi-regular');

		// 5. Navigate to Step 5: missing [hinh-1] keeps Pack button disabled until illustration is added
		await page.getByRole('button', { name: /Tiếp: Đóng gói/i }).click();
		const packBtn = page.getByRole('button', { name: /Đóng gói file EPUB/i }).first();
		const downloadBtnBeforePack = page.getByRole('button', { name: /Tải file \.EPUB/i }).first();
		await expect(packBtn).toBeVisible();
		await expect(packBtn).toBeDisabled();
		await expect(downloadBtnBeforePack).toBeDisabled();

		// Upload missing [hinh-1] illustration in Step 3 -> Pack button becomes enabled
		await page
			.getByRole('button', { name: /Bìa và hoa văn/i })
			.first()
			.click();
		const illustInput = page.locator('input[type="file"][accept*=".zip"]').last();
		await illustInput.setInputFiles({
			name: 'hinh-1.jpg',
			mimeType: 'image/jpeg',
			buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])
		});
		await expect(page.getByText(/Đã khớp đủ 1 ảnh minh họa/i).first()).toBeVisible({
			timeout: 10000
		});

		await page
			.getByRole('button', { name: /Đóng gói/i })
			.first()
			.click();
		await expect(packBtn).toBeEnabled();
		await expect(downloadBtnBeforePack).toBeDisabled();
	});

	test('should display ornaments section and support ornament image upload in EPUB Packer', async ({
		page
	}) => {
		await page.goto('/epub-packer');
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('heading', { name: 'Đóng gói EPUB' })).toBeVisible();

		// 1. Upload .txt file to populate chapters
		const fileInput = page.locator('input[type="file"]').first();
		await expect(fileInput).toBeAttached();
		await fileInput.setInputFiles(fixtureTxtPath);

		// 2. Verify chapters parsed
		await expect(page.getByText(/Đã xử lý file \.TXT thành công/i).first()).toBeVisible({
			timeout: 25000
		});

		// Switch to Step 3: Bìa và hoa văn
		await page
			.getByRole('button', { name: /Bìa và hoa văn/i })
			.first()
			.click();

		// 3. Verify Ornaments section is visible
		await expect(page.getByText('Ảnh trang trí (Ornaments)')).toBeVisible();

		// 4. Check Chapter ornament (H1) and Subchapter ornament (H2) dropzones & alignment radios
		const chapDropzone = page.locator('text=Trang trí chương lớn').locator('xpath=..');
		await expect(chapDropzone).toBeVisible();

		const subchapDropzone = page.locator('text=Trang trí chương phụ').locator('xpath=..');
		await expect(subchapDropzone).toBeVisible();

		const h1AlignGroup = page.getByRole('group', { name: 'Căn lề trang trí H1' });
		const h2AlignGroup = page.getByRole('group', { name: 'Căn lề trang trí H2' });
		await expect(h1AlignGroup.getByRole('radio', { name: 'Giữa' })).toBeChecked();
		await expect(h2AlignGroup.getByRole('radio', { name: 'Giữa' })).toBeChecked();

		await h1AlignGroup.getByRole('radio', { name: 'Trái' }).check();
		await h2AlignGroup.getByRole('radio', { name: 'Phải' }).check();
		await expect(h1AlignGroup.getByRole('radio', { name: 'Trái' })).toBeChecked();
		await expect(h2AlignGroup.getByRole('radio', { name: 'Phải' })).toBeChecked();
	});

	test('should load EPUB into EPUB Editor, interact with Metadata, Validator, Cleaner, and open Editor Modal', async ({
		page
	}) => {
		test.setTimeout(60000);
		await ensureEpubFixture();
		await page.goto('/epub-editor');
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('heading', { name: 'EPUB Editor' })).toBeVisible();

		// 1. Upload EPUB fixture
		const fileInput = page.locator('input[type="file"]').first();
		await expect(fileInput).toBeAttached();
		await fileInput.setInputFiles(fixtureEpubPath);

		// 2. Verify files loaded and action buttons appear
		await expect(page.getByRole('button', { name: /Mở trình chỉnh sửa/i })).toBeVisible({
			timeout: 25000
		});
		await expect(page.getByRole('button', { name: /Thông tin/i })).toBeVisible();
		await expect(page.getByRole('button', { name: /Kiểm định/i })).toBeVisible();
		await expect(page.getByRole('button', { name: /Dọn rác/i })).toBeVisible();

		// 3. Test Metadata Modal
		await page.getByRole('button', { name: /Thông tin/i }).click();
		await expect(page.locator('text=Thông tin sách')).toBeVisible();
		// Close modal
		await page
			.getByRole('button', { name: /Đóng|✕/i })
			.first()
			.click();

		// 4. Test Validator Modal
		await page.getByRole('button', { name: /Kiểm định/i }).click();
		await expect(page.locator('text=Kiểm định EPUB & Kobo')).toBeVisible();
		// Verify profile tabs or validation result
		await expect(page.getByRole('button', { name: /Kobo Compatibility/i })).toBeVisible();
		// Close validator modal
		await page
			.getByRole('button', { name: /Đóng modal|✕/i })
			.first()
			.click();

		// 5. Test Cleaner / Optimizer Modal
		await page.getByRole('button', { name: /Dọn rác/i }).click();
		await expect(page.locator('text=Dọn rác & Tối ưu EPUB')).toBeVisible();
		// Verify cleaning options or analysis results appear
		await expect(page.getByText('Tổng dung lượng')).toBeVisible({ timeout: 25000 });
		await expect(page.getByText('Tùy chọn dọn dẹp')).toBeVisible();
		// Close cleaner modal
		await page
			.getByRole('button', { name: /Đóng modal|✕/i })
			.first()
			.click();

		// 6. Test opening the Full Editor Modal
		const openEditorBtn = page.getByRole('button', { name: /Mở trình chỉnh sửa/i });
		await expect(openEditorBtn).toBeVisible();
		await openEditorBtn.click();

		// Verify Editor modal elements (File structure sidebar, view switcher, export button)
		await expect(page.getByText('Cấu trúc file')).toBeVisible({ timeout: 10000 });
		await expect(page.getByTitle('Xuất file .EPUB (Download)')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Code' })).toBeVisible();
	});

	test('should isolate Undo/Redo per file when switching tabs in Editor Modal (Open A -> Switch B -> Undo)', async ({
		page
	}) => {
		test.setTimeout(60000);
		await ensureEpubFixture();
		await page.goto('/epub-editor');
		await page.waitForLoadState('networkidle');

		// Upload EPUB
		const fileInput = page.locator('input[type="file"]').first();
		await expect(fileInput).toBeAttached();
		await fileInput.setInputFiles(fixtureEpubPath);

		// Open Editor Modal
		const openEditorBtn = page.getByRole('button', { name: /Mở trình chỉnh sửa/i });
		await expect(openEditorBtn).toBeVisible({ timeout: 25000 });
		await openEditorBtn.click();
		await expect(page.getByText('Cấu trúc file')).toBeVisible();

		// Click on Chapter 1
		const ch1Item = page.locator('[title*="text/ch1.xhtml"]').first();
		await expect(ch1Item).toBeVisible();
		await ch1Item.click();

		// Verify CodeMirror content contains Chapter 1
		const cmContent = page.locator('.cm-content');
		await expect(cmContent).toBeVisible();
		await expect(cmContent).toContainText('Chương 1: Mở Đầu');

		// Switch to Chapter 2
		const ch2Item = page.locator('[title*="text/ch2.xhtml"]').first();
		await expect(ch2Item).toBeVisible();
		await ch2Item.click();

		// Verify CodeMirror content now displays Chapter 2
		await expect(cmContent).toContainText('Chương 2: Diễn Biến');

		// Press Undo (Control+z) on Chapter 2
		await cmContent.focus();
		await page.keyboard.press('Control+z');

		// Chapter 2 MUST NOT be corrupted by Chapter 1
		await expect(cmContent).toContainText('Chương 2: Diễn Biến');
		await expect(cmContent).not.toContainText('Chương 1: Mở Đầu');
	});

	test('should not overwrite target file when switching file rapidly without blur', async ({
		page
	}) => {
		test.setTimeout(60000);
		await ensureEpubFixture();
		await page.goto('/epub-editor');
		await page.waitForLoadState('networkidle');

		// Upload EPUB
		const fileInput = page.locator('input[type="file"]').first();
		await expect(fileInput).toBeAttached();
		await fileInput.setInputFiles(fixtureEpubPath);

		// Open Editor Modal
		const openEditorBtn = page.getByRole('button', { name: /Mở trình chỉnh sửa/i });
		await expect(openEditorBtn).toBeVisible({ timeout: 25000 });
		await openEditorBtn.click();
		await expect(page.getByText('Cấu trúc file')).toBeVisible();

		// Click on Chapter 1
		const ch1Item = page.locator('[title*="text/ch1.xhtml"]').first();
		await expect(ch1Item).toBeVisible();
		await ch1Item.click();

		const cmContent = page.locator('.cm-content');
		await expect(cmContent).toBeVisible();
		await expect(cmContent).toContainText('Chương 1: Mở Đầu');

		// Type text into Chapter 1
		await cmContent.focus();
		await page.keyboard.press('End');
		await page.keyboard.type('\n<p>DÒNG_VỪA_GÕ_VÀO_CH1</p>');

		// Programmatically click Chapter 2 immediately in < 250ms without blur
		await page.evaluate(() => {
			const el = document.querySelector('[title*="text/ch2.xhtml"]') as HTMLElement | null;
			el?.click();
		});

		// Verify Chapter 2 was loaded and NOT corrupted with Chapter 1's content
		await expect(cmContent).toContainText('Chương 2: Diễn Biến');
		await expect(cmContent).not.toContainText('DÒNG_VỪA_GÕ_VÀO_CH1');

		// Switch back to Chapter 1
		await page.evaluate(() => {
			const el = document.querySelector('[title*="text/ch1.xhtml"]') as HTMLElement | null;
			el?.click();
		});

		// Verify Chapter 1 safely preserved its newly typed text
		await expect(cmContent).toContainText('Chương 1: Mở Đầu');
		await expect(cmContent).toContainText('DÒNG_VỪA_GÕ_VÀO_CH1');
	});

	test('should preserve preview scroll position when editing CSS of active page', async ({
		page
	}) => {
		test.setTimeout(60000);
		await ensureEpubFixture();
		await page.goto('/epub-editor');
		await page.waitForLoadState('networkidle');

		// Upload EPUB
		const fileInput = page.locator('input[type="file"]').first();
		await expect(fileInput).toBeAttached();
		await fileInput.setInputFiles(fixtureEpubPath);

		// Open Editor Modal
		const openEditorBtn = page.getByRole('button', { name: /Mở trình chỉnh sửa/i });
		await expect(openEditorBtn).toBeVisible({ timeout: 25000 });
		await openEditorBtn.click();
		await expect(page.getByText('Cấu trúc file')).toBeVisible();

		// Double-click on Chapter 1 to set it as previewTarget
		const ch1Item = page.locator('[title*="text/ch1.xhtml"]').first();
		await expect(ch1Item).toBeVisible();
		await ch1Item.dblclick();

		// Wait for preview iframe
		const iframeEl = page.locator('iframe[title="Trang xem trước EPUB"]');
		await expect(iframeEl).toBeVisible();

		// Scroll preview iframe programmatically
		await page.evaluate(() => {
			const iframe = document.querySelector(
				'iframe[title="Trang xem trước EPUB"]'
			) as HTMLIFrameElement;
			if (iframe?.contentWindow && iframe?.contentDocument) {
				const scrollEl =
					iframe.contentDocument.scrollingElement ||
					iframe.contentDocument.documentElement ||
					iframe.contentDocument.body;
				if (scrollEl) {
					scrollEl.scrollTop = 150;
				}
				iframe.contentWindow.scrollTo(0, 150);
				iframe.contentWindow.dispatchEvent(new Event('scroll'));
			}
		});

		// Switch editorTarget to CSS
		const cssItem = page.locator('[title*="styles/main.css"]').first();
		await expect(cssItem).toBeVisible();
		await cssItem.click();

		const cmContent = page.locator('.cm-content');
		await expect(cmContent).toBeVisible();
		await expect(cmContent).toContainText('body { margin: 0');

		// Edit CSS
		await cmContent.focus();
		await page.keyboard.press('End');
		await page.keyboard.type('\nbody { color: rgb(1, 2, 3); }');

		// Wait for debounced preview reload and scroll position restoration
		await page
			.waitForFunction(
				() => {
					const iframe = document.querySelector(
						'iframe[title="Trang xem trước EPUB"]'
					) as HTMLIFrameElement;
					const win = iframe?.contentWindow;
					const doc = iframe?.contentDocument;
					const scrollEl = doc?.scrollingElement || doc?.documentElement || doc?.body;
					const y = win?.scrollY ?? scrollEl?.scrollTop ?? 0;
					return y > 0;
				},
				{ timeout: 5000 }
			)
			.catch(() => {});

		// Scroll position should NOT be 0
		const scrollAfter = await page.evaluate(() => {
			const iframe = document.querySelector(
				'iframe[title="Trang xem trước EPUB"]'
			) as HTMLIFrameElement;
			const win = iframe?.contentWindow;
			const doc = iframe?.contentDocument;
			const scrollEl = doc?.scrollingElement || doc?.documentElement || doc?.body;
			return win?.scrollY || scrollEl?.scrollTop || 0;
		});

		expect(scrollAfter).toBeGreaterThan(0);
	});

	test('should open PDF Splitter and verify options interface', async ({ page }) => {
		await page.goto('/pdf');
		await expect(page.getByRole('heading', { name: /Tách trang PDF/i })).toBeVisible();
	});

	test('should open TXT to PDF CJK page and display features', async ({ page }) => {
		await page.goto('/txt-to-pdf');
		await expect(page.getByRole('heading', { name: /TXT → PDF CJK/i })).toBeVisible();
	});

	test('should open EPUB to TXT page and verify interface', async ({ page }) => {
		await page.goto('/epub-to-txt');
		await expect(page.getByRole('heading', { name: /EPUB → TXT/i })).toBeVisible();
		await expect(page.locator('text=Kéo thả hoặc click để chọn file .EPUB')).toBeVisible();
	});

	test('should allow selecting line breaker style, update font preview before the quote, and pack selected SVG into EPUB', async ({
		page
	}) => {
		await page.goto('/epub-packer');
		await page.waitForLoadState('networkidle');

		const txtContent = [
			'@@ Chương 1',
			'Đoạn mở đầu.',
			'___',
			'[letter]',
			'Nội dung thư.',
			'___',
			'[/letter]'
		].join('\n');

		const fileInput = page.locator('input[type="file"]').first();
		await expect(fileInput).toBeAttached();
		await fileInput.setInputFiles({
			name: 'line-breaker-test.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from(txtContent, 'utf-8')
		});

		await expect(page.getByText(/Đã xử lý file \.TXT thành công/i).first()).toBeVisible({
			timeout: 25000
		});

		// Navigate to Step 4: Font chữ
		await page
			.getByRole('button', { name: /Font chữ/i })
			.first()
			.click();

		const select = page.locator('#line-breaker-select');
		await expect(select).toBeVisible();
		await expect(select).toHaveValue('1');

		const optionLabels = await select.locator('option').allTextContents();
		expect(optionLabels).toEqual([
			'Mẫu 1',
			'Mẫu 2',
			'Mẫu 3',
			'Mẫu 4',
			'Mẫu 5',
			'Mẫu 6',
			'Mẫu 7',
			'Mẫu 8',
			'Mẫu 9',
			'Mẫu 10',
			'Mẫu 11',
			'Mẫu 12',
			'Mẫu 13',
			'Mẫu 14',
			'Mẫu 15'
		]);

		// Verify left-column selector order: h1, h2, h2-sub, line-breaker, dropcap, quote, quote-author, wrap-box
		const leftSelectIds = await page
			.locator(
				'#h1-font-select, #h2-font-select, #h2-sub-font-select, #line-breaker-select, #dropcap-font-select, #quote-font-select, #quote-author-font-select, #wrap-box-select'
			)
			.evaluateAll((els) => els.map((el) => el.id));
		expect(leftSelectIds).toEqual([
			'h1-font-select',
			'h2-font-select',
			'h2-sub-font-select',
			'line-breaker-select',
			'dropcap-font-select',
			'quote-font-select',
			'quote-author-font-select',
			'wrap-box-select'
		]);

		// Verify preview displays line-breaker-1 after H2 Sub and before the Dropcap paragraph & wrapped quote
		const previewBreaker = page.locator('.line-breaker-preview');
		await expect(previewBreaker).toHaveClass(/line-breaker-1/);
		await expect(previewBreaker.locator('svg')).toBeVisible();
		const previewOrderOk = await previewBreaker.evaluate((el) => {
			const prev = el.previousElementSibling;
			const next = el.nextElementSibling;
			const wrapOuter = next?.nextElementSibling;
			const quote = wrapOuter?.querySelector('blockquote');
			return Boolean(
				prev?.tagName === 'H2' &&
				next?.tagName === 'P' &&
				next.querySelector('.dropcap') &&
				wrapOuter?.classList.contains('wrap-box-outer') &&
				quote?.textContent?.includes('Sự giản dị')
			);
		});
		expect(previewOrderOk).toBe(true);

		// Switch to Mẫu 12 and verify preview updates immediately
		await select.selectOption('12');
		await expect(previewBreaker).toHaveClass(/line-breaker-12/);

		// Verify ArrowDown/ArrowUp on closed FontSelect trigger button updates value & preview live
		const h1TriggerBtn = page.locator('#h1-font-select-btn');
		await h1TriggerBtn.focus();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#h1-font-select')).not.toHaveValue('default');
		const firstSelectedH1 = await page.locator('#h1-font-select').inputValue();
		const triggerInlineFont = await h1TriggerBtn
			.locator('span')
			.first()
			.evaluate((el) => el.style.fontFamily);
		expect(triggerInlineFont).toBe('');
		const h1PreviewFont = await page
			.locator('h1', { hasText: 'PHẦN THỨ NHẤT' })
			.evaluate((el) => el.style.fontFamily);
		expect(h1PreviewFont).toContain(firstSelectedH1);

		await page.keyboard.press('ArrowDown');
		const secondSelectedH1 = await page.locator('#h1-font-select').inputValue();
		expect(secondSelectedH1).not.toBe(firstSelectedH1);

		await page.keyboard.press('ArrowUp');
		await expect(page.locator('#h1-font-select')).toHaveValue(firstSelectedH1);

		// Also verify ArrowDown/ArrowUp works while the FontSelect dropdown is open
		await h1TriggerBtn.click();
		await expect(page.locator('[role="listbox"]')).toBeVisible();
		await page.keyboard.press('ArrowDown');
		await expect(page.locator('#h1-font-select')).toHaveValue(secondSelectedH1);
		await page.keyboard.press('Escape');
		await expect(page.locator('[role="listbox"]')).not.toBeVisible();

		// Navigate to Step 5: Đóng gói & pack EPUB
		await page
			.getByRole('button', { name: /Đóng gói/i })
			.first()
			.click();

		const packBtn = page.getByRole('button', { name: /Đóng gói file EPUB/i });
		const downloadBtn = page.getByRole('button', { name: /Tải file \.EPUB/i });
		await expect(downloadBtn).toBeDisabled();
		await packBtn.click();
		await expect(downloadBtn).toBeEnabled({ timeout: 25000 });
		await expect(packBtn).toBeDisabled();

		const [download] = await Promise.all([page.waitForEvent('download'), downloadBtn.click()]);
		const downloadPath = await download.path();
		expect(downloadPath).toBeTruthy();

		const epubBuffer = fs.readFileSync(downloadPath!);
		const zip = await JSZip.loadAsync(epubBuffer);
		const chap1 = await zip.file('OEBPS/text/chap_01.xhtml')?.async('text');
		const styleCss = await zip.file('OEBPS/styles/style.css')?.async('text');
		const contentOpf = await zip.file('OEBPS/content.opf')?.async('text');
		expect(chap1).toBeDefined();
		expect((chap1!.match(/class="line-breaker-12"/g) || []).length).toBe(1);
		expect(chap1).toContain('<p>___</p>');
		expect(chap1).not.toContain('line-breaker-1"');
		expect(styleCss!.match(/\.line-breaker-\d+/g)).toEqual([
			'.line-breaker-12',
			'.line-breaker-12'
		]);
		expect(contentOpf).toContain(
			'href="text/chap_01.xhtml" media-type="application/xhtml+xml" properties="svg"'
		);
	});

	test('should show ignore-syntax checkbox above TXT error and allow packing when checked', async ({
		page
	}) => {
		await page.goto('/epub-packer');
		await page.waitForLoadState('networkidle');

		const brokenTxt = [
			'@@ Chương 1',
			'Đoạn văn dùng {1} để kiểm tra dàn trang mà chưa có mục Chú thích.'
		].join('\n');

		const fileInput = page.locator('input[type="file"]').first();
		await fileInput.setInputFiles({
			name: 'layout-draft.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from(brokenTxt, 'utf-8')
		});

		// Syntax error blocks chapters and shows ignore checkbox right above it
		await expect(page.getByText(/Tìm thấy '\{1\}'/i)).toBeVisible({ timeout: 25000 });
		const packStepBtn = page.getByRole('button', { name: /Đóng gói/i }).first();
		await expect(packStepBtn).toBeDisabled();

		const ignoreCheckbox = page.locator('#epub-ignore-txt-syntax-errors');
		await expect(ignoreCheckbox).toBeVisible();
		await expect(ignoreCheckbox).not.toBeChecked();

		// Tick ignore checkbox -> re-parses immediately, unlocks packing, and builds EPUB
		await ignoreCheckbox.check();
		await expect(page.getByText(/Đã xử lý file \.TXT thành công/i).first()).toBeVisible({
			timeout: 25000
		});
		await expect(packStepBtn).toBeEnabled();

		await packStepBtn.click();
		await page.getByRole('button', { name: /Đóng gói file EPUB/i }).click();
		await expect(page.getByRole('button', { name: /Tải file \.EPUB/i })).toBeEnabled({
			timeout: 25000
		});
	});

	test('should show ignore-syntax checkbox when [hinh-N] images are missing and allow packing when checked', async ({
		page
	}) => {
		await page.goto('/epub-packer');
		await page.waitForLoadState('networkidle');

		const txtWithMissingImage = [
			'@@ Chương 1',
			'[hinh-1]',
			'Đoạn văn có thẻ ảnh minh họa nhưng không tải ảnh kèm theo.'
		].join('\n');

		const fileInput = page.locator('input[type="file"]').first();
		await fileInput.setInputFiles({
			name: 'draft-missing-img.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from(txtWithMissingImage, 'utf-8')
		});

		await expect(page.getByText(/Đã xử lý file \.TXT thành công/i).first()).toBeVisible({
			timeout: 25000
		});

		const ignoreCheckbox = page.locator('#epub-ignore-txt-syntax-errors');
		await expect(ignoreCheckbox).toBeVisible();
		await expect(ignoreCheckbox).not.toBeChecked();

		await ignoreCheckbox.check();

		const packStepBtn = page.getByRole('button', { name: /Đóng gói/i }).first();
		await expect(packStepBtn).toBeEnabled();
		await packStepBtn.click();

		await page.getByRole('button', { name: /Đóng gói file EPUB/i }).click();
		await expect(page.getByRole('button', { name: /Tải file \.EPUB/i })).toBeEnabled({
			timeout: 25000
		});
	});

	test('should keep jacket counter compact without horizontal overflow on small mobile and allow left/right swipe', async ({
		page
	}) => {
		await page.setViewportSize({ width: 360, height: 740 });
		await page.goto('/epub-packer');
		await page.waitForLoadState('networkidle');

		const fileInput = page.locator('input[type="file"]').first();
		await fileInput.setInputFiles({
			name: 'mobile-jacket.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from('@@ Chương 1\nNội dung kiểm tra.', 'utf-8')
		});
		await expect(page.getByText(/Đã xử lý file \.TXT thành công/i).first()).toBeVisible({
			timeout: 25000
		});

		// Navigate to Step 2: Thông tin sách
		await page
			.getByRole('button', { name: /Thông tin/i })
			.first()
			.click();

		const counter = page.getByText('(1/14)');
		await expect(counter).toBeVisible();
		await expect(page.getByRole('group', { name: 'Kích thước xem trước' })).toBeHidden();
		await expect(page.locator('button[aria-label="Mẫu trước"]').first()).toBeHidden();
		await expect(page.locator('button[aria-label="Mẫu tiếp theo"]').first()).toBeHidden();

		// Verify no horizontal page overflow at 360px mobile width
		const hasOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth
		);
		expect(hasOverflow).toBe(false);

		// Swipe left on jacket preview stage -> switches to (2/14)
		const stage = page.getByRole('region', { name: 'Xem trước trang giới thiệu sách' });
		await stage.scrollIntoViewIfNeeded();
		const box = await stage.boundingBox();
		expect(box).not.toBeNull();
		const cy = box!.y + box!.height / 2;
		await page.mouse.move(box!.x + box!.width * 0.75, cy);
		await page.mouse.down();
		await page.mouse.move(box!.x + box!.width * 0.25, cy, { steps: 5 });
		await page.mouse.up();

		await expect(page.getByText('(2/14)')).toBeVisible();

		// Swipe right -> switches back to (1/14)
		await page.mouse.move(box!.x + box!.width * 0.25, cy);
		await page.mouse.down();
		await page.mouse.move(box!.x + box!.width * 0.75, cy, { steps: 5 });
		await page.mouse.up();

		await expect(page.getByText('(1/14)')).toBeVisible();
	});
});
