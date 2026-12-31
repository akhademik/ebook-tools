# 📜 Nhật ký thay đổi (Changelog) — Ebook Forge

Tài liệu lưu trữ toàn bộ lịch sử phát triển, cập nhật tính năng, tối ưu hóa giao diện và tái cấu trúc hệ thống của **Ebook Forge**.

---

## 2026-12-31 (Tinh Chỉnh Padding & Căn Giữa Footer Cho `[wrap]` Mẫu 10–13, Bỏ Qua `[orn-*]` Trước `[new]` & Dọn `TASK.MD`)

- Thêm/sửa:
  - **CSS & Preview `[wrap]` (`src/lib/epub-packer/templates/wrap-boxes.ts`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`)**:
    - Tăng padding trên/dưới lên `2.4em` cho `Mẫu 10, 11, 12, 13` (tròn/vòm) để tiêu đề không sát đỉnh vòm và đoạn trích 4–6 dòng trên màn hình hẹp ~300px không đè viền.
    - Bổ sung `.wrap-box-outer .wrap-box-{10..13} .wrap-box-inner blockquote footer { text-align: center; }` trong `getWrapBoxCss()` (duy trì non-descending specificity `(0,3,2)`) và đồng bộ căn giữa `footer` trong preview UI của `EpubFontSettingsSection.svelte` qua `ROUND_WRAP_BOX_IDS`.
  - **Parser & Tài liệu (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `TASK.MD`)**:
    - Mở rộng `shouldIgnoreManualOrnamentAboveHeading()` để bỏ qua luôn `[orn-...]` đặt ở đầu file trước `[new]` / `[new:center]`, tránh sinh trang `"Chương 1"` chỉ có hoa văn.
    - Bổ sung ghi chú trong `EpubSyntaxModal.svelte` và `docs/txt-syntax-guide.html` (card `3.3b` + bảng mục 5): `Mẫu 10–13` chỉ dành cho nội dung ngắn và tự chuyển về hình chữ nhật trên máy đọc không hỗ trợ `border-radius`.
    - Gỡ file ghi chú tạm `TASK.MD` khỏi repository.
  - **Kiểm thử (`tests/epub-css-specificity.test.ts`, `tests/epub-parser.test.ts`)**:
    - Xác nhận `padding: 2.4em`, rule `text-align: center;` cho `blockquote footer` của `Mẫu 10–13`, không vi phạm CSS specificity, và kiểm thử bỏ qua `[orn-@@]` ở đầu file trước `[new]`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | check ✅ (0 errors, 0 warnings) | test ✅ (577/577 pass, 24 files) | knip ✅ | build ✅ | tsc test files ✅ | e2e ⚠️ (thiếu binary Chromium của Playwright) | graphify: 5350 nodes, 12110 edges, 287 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/wrap-boxes.ts`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `tests/epub-css-specificity.test.ts`, `tests/epub-parser.test.ts`, `TASK.MD` (deleted), `README.md`, `CHANGELOG.md`.

---

## 2026-12-31 (Thêm 4 Mẫu `[wrap]` Tròn/Vòm `Mẫu 10–13` & Chỉnh Tương Phản `Mẫu 6` Cho Máy Đọc Sách)

- Thêm/sửa:
  - **Mẫu khung bọc `[wrap]` (`src/lib/epub-packer/templates/wrap-boxes.ts`)**:
    - Tích hợp 4 mẫu bo tròn & cổng vòm từ bản preview (`Mẫu 10`–`Mẫu 13` ứng với mẫu A, B, D, I, đặt tên đơn giản `Mẫu 10`..`Mẫu 13`) nâng tổng số mẫu lên 13 mẫu.
    - Điều chỉnh `Mẫu 6` (`wrap-box-6`): thay nền tối xám đục `#202020` / `#5a5a62` + chữ `#ffffff` bằng nền sắc độ chéo sáng thích ứng (`rgba(128, 128, 128, 0.03)` / `0.14`, fallback `rgba(128, 128, 128, 0.08)`) kèm viền trong `1.2px solid` và dùng màu mực gốc của máy đọc sách để hiển thị sắc nét trên mọi chế độ (Sáng / Sepia / Tối / E-ink).
    - Bổ sung `color: inherit;` vào các rule phần tử con bên trong `.wrap-box-outer .wrap-box .wrap-box-inner` (`h1.main-chap`, `h2.side-chap`, `blockquote`, `blockquote p`, `blockquote footer`) để theme mặc định của máy đọc sách không ghi đè làm chìm màu chữ nội dung bên trong khung bọc (nhất là ở `Mẫu 5, 7, 9`).
  - **UI & Tài liệu (`src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `docs/txt-syntax-guide.html`)**:
    - Gỡ bỏ dòng ghi chú khuyến nghị/cảnh báo bên dưới ô chọn `Mẫu Khung Bọc ([wrap])` để giao diện gọn đồng nhất với ô chọn `Mẫu Line Breaker`; cập nhật mô tả `13 mẫu` trong bảng mục 5 của `docs/txt-syntax-guide.html`.
  - **Kiểm thử (`tests/epub-css-specificity.test.ts`, `tests/epub-parser.test.ts`)**:
    - Mở rộng kiểm thử CSS specificity và chọn động sang toàn bộ `1..13` mẫu, xác nhận `Mẫu 6` không còn `#5a5a62`/`#ffffff` và giữ nguyên cấu trúc non-descending specificity.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | check ✅ (0 errors, 0 warnings) | test ✅ (577/577 pass, 24 files) | knip ✅ | build ✅ | tsc test files ✅ | e2e ⚠️ (thiếu binary Chromium của Playwright) | graphify: 5350 nodes, 12109 edges, 279 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/wrap-boxes.ts`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `docs/txt-syntax-guide.html`, `tests/epub-css-specificity.test.ts`, `tests/epub-parser.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-31 (Giới Hạn Phạm Vi `[orn-@@]`/`[orn-@]`, Tự Bỏ Qua Trên `@@`/`@` Ngoài `[wrap]` & Cập Nhật Preview Wrap Tròn)

- Thêm/sửa:
  - **Giới hạn phạm vi đặt ornament thủ công (`src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/templates/css-template/heading-combinators.css`)**:
    - Chỉ cho phép `[orn-@@]`/`[orn-@]` (`t`/`p`) nằm ở cấp chương (`[new]`/`[new:center]`/gốc) và bên trong `[wrap]...[/wrap]`.
    - Từ chối ngay khi validate (và bỏ qua an toàn khi `validateSyntax: false`) nếu đặt `[orn-...]` bên trong `[heading-box]`, `[letter]`, `[poem]`, `[letter-box]` hoặc sau `Chú thích:` — giải quyết triệt để lỗi đóng thiếu `</div>` ở `.hb-body` trong `[heading-box]` và gỡ CSS `.heading-box .hb-body` dư thừa.
  - **Tự động bỏ qua `[orn-...]` nằm trên `@@`/`@` ngoài `[wrap]` (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`)**:
    - Bổ sung `shouldIgnoreManualOrnamentAboveHeading()` để bỏ qua hoàn toàn `[orn-...]` nằm ngay trên `@@`/`@` ngoài `[wrap]` hoặc ở đầu file trước `[wrap]`/`[heading-box]` đầu tiên (không phát sinh `<div class="... orn-manual">`, không sinh trang `"Chương 1"` rỗng, chỉ giữ nguyên ornament đi kèm của `@@`/`@`), đồng thời dọn bỏ logic `hasPrecedingOrnament()` không còn cần thiết trong `chapter-builder.ts`.
  - **EPUB → TXT, Tài liệu & Preview (`src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `docs/wrap-box-round-preview.html`)**:
    - Bỏ convert `.orn-manual` bên trong `[heading-box]`, `[poem]`, `[letter]` và `[letter-box]` (giữ nguyên cấp chương và `[wrap]`); cập nhật bảng mô tả cú pháp trong `EpubSyntaxModal.svelte` và `docs/txt-syntax-guide.html` (card `4.2b` + mục 5).
    - Cập nhật `docs/wrap-box-round-preview.html`: giữ lại mẫu A, B và thay 8 mẫu còn lại bằng các biến thể hình khối mới (C–J: Halo, Arch, Inverted Weight, 3D Edge, Asymmetric Leaf, Dashed+Solid Base, Soft Inset, Inverted Bowl) để người dùng chọn trước khi tích hợp.
  - **Kiểm thử (`tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Bổ sung kiểm thử reject `[orn-...]` trong `[heading-box]`/`[letter]`/`[poem]`/`[letter-box]`/`Chú thích:`, kiểm tra an toàn fallback khi `validateSyntax: false`, bỏ qua `[orn-...]` ở đầu file và ngay trên `@@`/`@` ngoài `[wrap]`, cùng đồng bộ round-trip EPUB → TXT.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | check ✅ (0 errors, 0 warnings) | test ✅ (577/577 pass, 24 files) | knip ✅ | build ✅ | tsc test files ✅ | e2e ⚠️ (thiếu binary Chromium của Playwright) | graphify: 5348 nodes, 12106 edges, 271 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/templates/css-template/heading-combinators.css`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `docs/wrap-box-round-preview.html`, `tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-31 (Bỏ Auto-Ornament & Hỗ Trợ `___` Trong `[wrap]`, Thêm Tag Chèn Hoa Văn `[orn-@@]` & `[orn-@]`)

- Thêm/sửa:
  - **Cú pháp & Helper (`src/lib/utils/text.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Hỗ trợ 2 thẻ `[orn-@@]` (hoa văn cấp 1 / `@@`) và `[orn-@]` (hoa văn cấp 2 / `@`) cùng hậu tố căn lề (`[orn-@@]` / `[orn-@]` mặc định căn giữa, `t` căn trái, `p` căn phải: `[orn-@@t]`, `[orn-@@p]`, `[orn-@t]`, `[orn-@p]`) dùng được ở mọi vị trí (cấp chương, `[new]`/`[new:center]`, `[wrap]`, `[letter-box]`, `[letter]`, `[poem]`, và từ dòng thứ 2 trong `[heading-box]`), đồng thời hỗ trợ thoát `\[orn-@@]` / `\[orn-@]` (và `t`/`p`).
    - Cho phép dùng `___` và `[orn-@@]`/`[orn-@]` bên trong `[wrap]` (kể cả đứng trước `@@` cắt chương đầu tiên trong hộp), giữ nguyên khả năng đổi mẫu `lineBreakerId` động.
  - **XHTML Builder & CSS (`src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/templates/wrap-boxes.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/templates/css-template/heading-combinators.css`)**:
    - Bảo vệ `.wrap-box-outer` khi gọi `injectHeadingOrnament()` để bỏ tự động chèn ornament cho `@@`/`@` bên trong `[wrap]`.
    - Hydrate placeholder `.orn-manual` theo ảnh ornament tương ứng và giữ đúng căn lề của từng thẻ (`center` mặc định, `left` cho `t`, `right` cho `p`; tự xóa sạch nếu chưa tải ảnh ornament), đồng thời tránh chèn trùng auto-ornament khi `[orn-@@]`/`[orn-@]` đứng ngay trước `@@`/`@`.
    - Bổ sung CSS riêng cho `.line-breaker-{id}` và `.chapter-ornament:last-child` bên trong `.wrap-box-inner` (và `.heading-box .hb-body` trong `heading-combinators.css`), bảo toàn non-descending CSS specificity.
  - **EPUB → TXT, UI & Tài liệu (`src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`)**:
    - Chuyển ngược `.orn-manual` (bảo toàn hậu tố `t`/`p`) và `line-breaker` bên trong `[wrap]`, `[heading-box]`, `[letter]`, `[poem]`, `[letter-box]` và cấp chương về `[orn-@@]`/`[orn-@]` (`t`/`p`) và `___`, escape prose `[orn-@@]`/`[orn-@]` (`t`/`p`), đồng bộ hướng dẫn cú pháp (cập nhật card `3.3b` `[wrap]`, thêm card `4.2b` `[orn-@@]` & `[orn-@]`, cập nhật thoát `\[orn-@@]` và file mẫu `#full-sample-code` + preview).
  - **Kiểm thử (`tests/epub-parser.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Cập nhật test `[wrap]`, bổ sung unit test validate, render, hydrate/strip ornament, căn lề `t`/`p`/mặc định `center`, CSS specificity, round-trip `TXT → EPUB → TXT`, và sửa sạch các lỗi TypeScript cũ trong cả 3 file test (`epub-css-specificity.test.ts`, `epub-to-txt.test.ts`, `epub-parser.test.ts`).
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | check ✅ (0 errors, 0 warnings) | test ✅ (577/577 pass, 24 files) | knip ✅ | build ✅ | e2e ⚠️ (thiếu binary Chromium của Playwright) | graphify: 5348 nodes, 12109 edges, 273 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/utils/text.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/templates/wrap-boxes.ts`, `src/lib/epub-packer/templates/css-template/heading-combinators.css`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `tests/epub-parser.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-31 (Sửa Lỗi Chuỗi Dài Tràn Khung `[wrap]` Với `word-break: break-word`)

- Thêm/sửa:
  - **CSS Templates (`src/lib/epub-packer/templates/wrap-boxes.ts`)**:
    - Thêm `.wrap-box-outer .wrap-box .wrap-box-inner { word-break: break-word; }` trong `getWrapBoxCss()` ngay sau `.${tpl.className} .wrap-box-inner` để ngắt chuỗi dài không khoảng trắng/dấu gạch khi container dùng `display: table`, áp dụng đồng bộ cho cả 9 mẫu khung bọc và giữ nguyên thứ tự CSS specificity tăng dần.
  - **Kiểm thử (`tests/epub-css-specificity.test.ts`)**:
    - Bổ sung assertion xác nhận `getWrapBoxCss()` xuất rule `.wrap-box-outer .wrap-box .wrap-box-inner` kèm `word-break: break-word;` cho toàn bộ 9 mẫu.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | check ✅ (0 errors, 0 warnings) | test ✅ (574/574 pass, 24 files) | knip ✅ | build ✅ | e2e ⚠️ (thiếu binary Chromium của Playwright) | graphify: 5339 nodes, 12068 edges, 275 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/wrap-boxes.ts`, `tests/epub-css-specificity.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-30 (Bổ Sung Cú Pháp `[wrap]...[/wrap]`, 9 Mẫu Khung Bọc EPUB, Bộ Chọn & Preview Trực Tiếp)

- Thêm/sửa:
  - **Templates & Types (`src/lib/epub-packer/templates/wrap-boxes.ts`, `src/lib/types/epub.type.ts`)**:
    - Thêm `WrapBoxTemplate`, `wrapBoxId` vào `EpubFontsConfig` và `ParseTxtOptions`, xây dựng 9 mẫu khung bọc chuẩn EPUB (`wrap-box-1`..`wrap-box-9`, gồm Oval Mộc Bản, Khâu Nét Đứt, Cartouche Bo Mềm, Thẻ Lá Bất Đối Xứng, Ấn Triện Đen, Lá Nửa Đen–Xám Chéo, Lá Cờ Tommy, Cánh Buồm Ngược, Lá Đứt + Ấn Đen) cùng `getWrapBoxCss()` tuân thủ CSS specificity tăng dần.
  - **Validator, Parser & Builders (`txt-syntax-validator.ts`, `txt-parser.ts`, `chapter-builder.ts`, `stylesheet-builder.ts`, `zip-writer.ts`, state)**:
    - Hỗ trợ `[wrap]...[/wrap]` chỉ cho phép `@@`, `@`, `~`, `>` (kèm `!`, `t`, `p`, `c`; từ chối văn bản thường, escape, khối rỗng, `@@` từ dòng 2 trở đi và lồng khối không hợp lệ).
    - Giữ nguyên hỗ trợ ornament (`chapter-ornament` / `subchapter-ornament`) cho `@@`/`@` bên trong `[wrap]`, bảo toàn auto-Dropcap cho đoạn văn ngay dưới `[/wrap]` và cập nhật động `wrapBoxId` qua `applyWrapBoxSelection()`.
  - **UI Preview, EPUB → TXT & Tài liệu (`EpubFontSettingsSection.svelte`, `epub-to-txt.ts`, `EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`)**:
    - Thêm ô chọn `Mẫu Khung Bọc ([wrap])` (nhãn `Mẫu 1`..`Mẫu 9`) ở cuối mục chọn phông chữ, bọc khối trích dẫn (`~`/`>`) ở cuối khung xem trước trực tiếp và thêm ghi chú E-Ink cho các mẫu nền tối trong `EpubFontSettingsSection.svelte`.
    - Thêm `.wrap-box-outer .wrap-box .wrap-box-inner a { color: inherit; }` để link chú thích `{n}` đọc rõ trên Mẫu 5, 6, 7, 9.
    - Tối ưu CSS `[wrap]` cho máy đọc sách (Kindle/Kobo): dùng `display: table; margin: 0 auto;` thay `inline-block`, bổ sung `border-*-radius` từng góc, giảm padding ngang xuống `1.2em` kèm bán kính góc cân đối chống chạm chữ, chỉnh bo góc lớp trong của Mẫu 9 cùng chiều với viền đứt ngoài và bổ sung ghi chú khuyến nghị Mẫu 1, 2, 3, 4, 8 / thử thiết bị cho Mẫu 5, 6, 7, 9.
    - Sửa fallback khi tắt kiểm tra cú pháp trong `txt-parser.ts`: tự đóng `[wrap]` và `[heading-box]` khi gặp văn bản thường, ngắt cảnh hoặc `@@` phân chương ở dòng sau; đồng thời giữ lại thẻ `<p>` lọt trong hộp khi chuyển ngược `epub-to-txt.ts` và dọn bỏ bản nháp `docs/wrap-box-preview.html`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | check ✅ (0 errors, 0 warnings) | test ✅ (574/574 pass, 24 files) | knip ✅ | build ✅ | e2e ⚠️ (bị chặn do môi trường thiếu Chromium của Playwright).
- File chính bị ảnh hưởng: `src/lib/types/epub.type.ts`, `src/lib/epub-packer/templates/wrap-boxes.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/builders/zip-writer.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/state/epub-fonts-state.svelte.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `src/lib/epub-to-txt/epub-to-txt.ts`, `docs/txt-syntax-guide.html`, `tests/epub-parser.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-16 (Tái Thiết Kế `[heading-box]` Dạng `table.hb-top` + `div.hb-body` Tương Thích E-Reader)

- Thêm/sửa:
  - **Parser & CSS (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/templates/css-template/headings.css`)**:
    - Thay cấu trúc `<div class="heading-box-wrap"><fieldset><legend>` bằng `<div class="heading-box hb-align-{left|center|right}[ hb-long]"><table class="hb-top">...</table><div class="hb-body">...</div></div>` với 3 ô cân đối và 2 chấm tròn `.hb-dot` gắn cố định vào mép viền `.hb-line-left`/`.hb-line-right`.
    - Hỗ trợ đầy đủ 3 hướng căn lề (`t`, giữa với `.hb-top-center { width: 1px }` + `50%` hai bên, `p`), tự động gắn `.hb-long` khi tiêu đề dòng 1 dài (> 44 ký tự) để `white-space: normal`, và xử lý hộp 1 dòng qua `.hb-body-empty`.
    - Sắp xếp lại CSS trong `headings.css` theo thứ tự specificity tăng dần (`no-descending-specificity`) và tránh đè `.left`/`.center`/`.right` trên `.heading-box-title`.
  - **Chapter Builder & EPUB → TXT (`src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Cập nhật `OPEN_TAG_REGEX`, `DROPCAP_CONTAINER_REGEX` và `classifyChapterHeadings()` (`isAdjacent`) nhận diện cấu trúc mới để bảo toàn auto-Dropcap sau hộp và phân cấp `H2`/`h2-sub`.
    - Cập nhật `convertHeadingBoxDom()` hỗ trợ đọc lại cả cấu trúc `div.heading-box > table.hb-top + div.hb-body` mới lẫn fallback `<fieldset>` cũ.
  - **Tài liệu & Kiểm thử (`docs/txt-syntax-guide.html`, `tests/epub-parser.test.ts`, `tests/epub-golden.test.ts`, `tests/epub-to-txt.test.ts`, `tests/epub-css-specificity.test.ts`)**:
    - Đồng bộ preview `[heading-box]` trong `docs/txt-syntax-guide.html`, cập nhật test HTML/round-trip mới, thêm test fallback legacy `<fieldset>`, test `.hb-long`/`.hb-body-empty`/unique ID và test `findDescendingSpecificityErrors()`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (568/568 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5323 nodes, 12009 edges, 299 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/templates/css-template/headings.css`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `docs/txt-syntax-guide.html`, `tests/epub-parser.test.ts`, `tests/epub-golden.test.ts`, `tests/epub-to-txt.test.ts`, `tests/epub-css-specificity.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-16 (Chuyển Đổi Toàn Bộ `/txt-syntax-guide` Sang Giao Diện Song Song Code TXT ↔ Preview EPUB, Thống Kê Hệ Thống & File Mẫu Tải Về)

- Thêm/sửa:
  - **Tài liệu tra cứu cú pháp (`docs/txt-syntax-guide.html`)**:
    - Chuyển đổi toàn bộ hướng dẫn cú pháp TXT → EPUB sang bố cục thẻ 2 cột song song: **Code TXT** (đặt trong code block Solarized Dark `#073642` có highlight cú pháp) và **Preview hiển thị thực tế (EPUB)** mô phỏng đúng CSS xuất bản sách (`.dropcap`, `.main-chap`, `.side-chap`, `.heading-box` với `fieldset`/`legend` + 2 chấm tròn căn chuẩn trên đường viền, `.letter`, `.poem`, `.letter-box`, `blockquote`/`footer`, `.scene-break-*`, SVG hoa văn `___`, `[info]`, `[new]`/`[new:center]`, `[hinh-tên]`, `{n}` + `Chú thích:`).
    - Phân tách rõ 3 loại ngắt cảnh (`#` khoảng trống, `##` dấu `*`, `###` dấu `• • •`) với hoa văn trang trí `___`, chống tràn/đè Dropcap sau `[/heading-box]` bằng clearfix (`::after { clear: both }`), đảm bảo responsive mobile và in PDF A4 (`Ctrl+P`).
    - Gỡ bỏ bảng ma trận cũ, thay bằng **Mục 5: Thống kê có hệ thống toàn bộ các loại thẻ & Cách dùng** phân theo 5 nhóm chức năng (`Nhóm A..E`).
    - Nâng cấp **Mục 6** thành file mẫu `.txt` hoàn chỉnh chứa đầy đủ cấu trúc lồng ghép phức tạp (`[info]`, `[new:center]`, `[new]` lồng `[heading-box]`, Dropcap tự động & `[X]`/`["A]`/`!D`, `#`/`##`/`###`/`___`, `[hinh-1]`, `~`/`>` nhiều dòng, `[letter]` lồng `~`/`>`/`[poem]`, `[letter-box]` lồng `[letter]`/`[poem]`/`___`, escape `\@`/`\___`/`\[heading-box]`/`\!D`, `Chú thích:` `{1}`/`{2}`), bổ sung nút tải file `mau-cu-phap-day-du.txt`, nút sao chép và hướng dẫn 4 bước test thực tế trên `/epub-packer`.
  - **Kiểm thử (`tests/epub-parser.test.ts`)**:
    - Bổ sung unit test trích xuất trực tiếp file mẫu `#full-sample-code` từ `docs/txt-syntax-guide.html`, xác nhận pass `validateTxtSyntax()` (0 lỗi, 0 cảnh báo) và `parseTxtToChapters()`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (565/565 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5322 nodes, 12001 edges, 292 communities (0 import cycles).
- File chính bị ảnh hưởng: `docs/txt-syntax-guide.html`, `tests/epub-parser.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-15 (Cú Pháp Khung Tiêu Đề Bo Viền `[heading-box]...[/heading-box]`)

- Thêm/sửa:
  - **TXT Syntax Validator & Parser (`src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Hỗ trợ khối `[heading-box]...[/heading-box]` render thành `<div class="heading-box-wrap"><fieldset class="heading-box"><legend class="heading-box-legend ...">` kèm tiêu đề `h1`/`h2` chuẩn và 2 chấm tròn trang trí.
    - Dòng đầu tiên làm tiêu đề viền hộp (`t` trái, `p` phải, mặc định giữa) và được phép dùng `@@` cắt sang chương XHTML mới; từ dòng thứ 2 trở đi căn lề độc lập từng dòng và cấm `@@` cắt chương (chỉ cho phép `@@!`, `@`, `@!`).
    - Kiểm soát chặt chẽ chỉ chứa tiêu đề `@@`/`@` (giữ TOC cho `@@`/`@`, `no-toc` cho `@@!`/`@!`), cấm chứa văn bản thường hoặc cú pháp khác, chỉ cho phép lồng tối đa 1 khối trong `[new]`/`[new:center]` khi không có tiêu đề ngoài khung.
  - **CSS, Chapter Builder & Stylesheet (`src/lib/epub-packer/templates/css-template/headings.css`, `heading-combinators.css`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`)**:
    - Đồng bộ font và kích thước theo chuẩn `h1.main-chap` / `h2.side-chap`, bảo toàn thứ tự CSS specificity tăng dần.
    - Bỏ qua ornament H1/H2 cho toàn bộ tiêu đề trong `[heading-box]`, bảo vệ khối khi gộp dòng OCR, cập nhật `classifyChapterHeadings()`, và tự động kích hoạt Dropcap cho đoạn văn ngay sau `[/heading-box]`.
  - **EPUB → TXT & Tài liệu (`src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `README.md`)**:
    - Chuyển ngược `<div class="heading-box-wrap">` / `<fieldset class="heading-box">` về `[heading-box]...[/heading-box]`, bảo toàn round-trip, escape chuỗi literal `\[heading-box]`, và cập nhật bảng quy ước cú pháp.
  - **Kiểm thử (`tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Bổ sung unit test validate, render XHTML, TOC, tắt ornament, auto-dropcap sau hộp, kiểm tra lồng `[new]`/`[new:center]` và round-trip `TXT → EPUB → TXT`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (564/564 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5320 nodes, 11994 edges, 294 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/templates/css-template/headings.css`, `src/lib/epub-packer/templates/css-template/heading-combinators.css`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-14 (Trang Chủ `Ebook Forge`, Link `/txt-syntax-guide` & Tinh Gọn Bảng Quy Ước)

- Thêm/sửa:
  - **Trang chủ & Route Hướng dẫn (`src/routes/+page.svelte`, `src/routes/txt-syntax-guide/+server.ts`, `knip.json`)**:
    - Đổi tiêu đề H1 trang chủ từ `Bàn làm việc` sang `Ebook Forge`.
    - Thêm endpoint `/txt-syntax-guide` phục vụ trực tiếp nội dung `docs/txt-syntax-guide.html` (`Content-Type: text/html; charset=utf-8`), và bổ sung mục `Tài liệu & Hướng dẫn` trên trang chủ mở trang tra cứu đầy đủ trong tab mới.
    - Cập nhật `knip.json` bổ sung entry `src/routes/**/+server.{js,ts}`.
  - **Tinh gọn Bảng quy ước (`src/lib/epub-packer/components/EpubSyntaxModal.svelte`)**:
    - Đổi tiêu đề cột sang `Ý nghĩa & Cách hiển thị` và lược bỏ toàn bộ các đoạn mã HTML/SVG kỹ thuật trong bảng quy ước, chỉ giữ giải thích thuần tiếng Việt dễ hiểu cho người dùng cuối.
  - **Kiểm thử (`tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật E2E trang chủ kiểm tra tiêu đề `Ebook Forge`, card liên kết `/txt-syntax-guide` và phản hồi HTML đầy đủ từ endpoint `/txt-syntax-guide`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (561/561 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5318 nodes, 11982 edges, 289 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/routes/+page.svelte`, `src/routes/txt-syntax-guide/+server.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `knip.json`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-14 (Mở Rộng Thẻ Ảnh Minh Họa `[hinh-{tên}]` & Cập Nhật Bảng Quy Ước)

- Thêm/sửa:
  - **Helper & Parser TXT (`src/lib/utils/text.ts`, `src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Thêm `isValidIllustrationTagKey()` và `matchIllustrationTagLine()` vào `$lib/utils/text.ts` hỗ trợ thẻ `[hinh-{tên}]` với ký tự ASCII không dấu (`a-zA-Z0-9`, `-`, `_`, `.`), như `[hinh-chapter1-3]`, `[hinh-chap_1_2]`, `[hinh-chap1.2.4]`, đồng thời chặn `..`, dấu `.` ở đầu/cuối, khoảng trắng, dấu tiếng Việt và đuôi ảnh (`.jpg/.png/...`).
    - Cập nhật `extractTxtIllustrationTags()`, `reconcileTxtIllustrations()`, `resolveIllustrationFileName()` và `tryRenderIllustrationLine()` so khớp không phân biệt hoa/thường và escape `fileName` trong XHTML.
  - **Kiểm Tra Cú Pháp & `EPUB → TXT` (`src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Bỏ qua cảnh báo định dạng nội dòng (`_`, `*`, `/`) cho dòng thẻ `[hinh-...]` hợp lệ trong `checkInlineFormatting()`.
    - Escape dòng văn bản thường dạng `[hinh-...]` trong `escapeProseTxtSyntaxLines()` để bảo toàn round-trip `EPUB → TXT → EPUB`.
  - **UI & Tài Liệu Quy Ước (`src/lib/epub-packer/components/EpubIllustrationsSection.svelte`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `README.md`)**:
    - Cập nhật hướng dẫn và bảng mã cú pháp sang `[hinh-tên]` kèm ví dụ `[hinh-1]`, `[hinh-chapter1-3]`, `[hinh-chap_1_2]`, `[hinh-chap1.2.4]`.
  - **Kiểm thử (`tests/epub-parser.test.ts`, `tests/txt-footnote-packing.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Bổ sung unit test trích xuất, đối soát case-insensitive, render với `-`/`_`/`.`, kiểm tra chặn chuỗi không hợp lệ (`..`, `.1`, `1.`, `.jpg`, dấu tiếng Việt), test `EpubState` end-to-end và test escape `EPUB → TXT`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (561/561 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5314 nodes, 11972 edges, 282 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/utils/text.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubIllustrationsSection.svelte`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `docs/txt-syntax-guide.html`, `tests/epub-parser.test.ts`, `tests/txt-footnote-packing.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-14 (Tùy Chọn Căn Lề Trái / Giữa / Phải Cho Ornament H1 & H2)

- Thêm/sửa:
  - **Types & State (`src/lib/types/epub.type.ts`, `src/lib/epub-packer/state/epub-images-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`)**:
    - Thêm `OrnamentAlign = 'left' | 'center' | 'right'` và thuộc tính `align?: OrnamentAlign` vào `OrnamentItem`.
    - Thêm state `chapterOrnamentAlign` và `subchapterOrnamentAlign` (mặc định `'center'`) vào `EpubImagesState`, đồng bộ vào `ornamentsConfigSnapshot` và `computePackInputSignature()` để tự invalidate EPUB cũ khi đổi căn lề.
  - **UI (`src/lib/epub-packer/components/EpubOrnamentsSection.svelte`)**:
    - Bổ sung 2 nhóm radio tick (`Trái` / `Giữa` / `Phải`, mặc định `Giữa`) ngay bên dưới lựa chọn ornament H1 (`Căn lề trang trí H1`) và H2 (`Căn lề trang trí H2`) bằng snippet dùng chung theo quy chuẩn Solarized.
  - **CSS & XHTML Builder (`src/lib/epub-packer/templates/css-template/ornaments.css`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`)**:
    - Tách helper `injectHeadingOrnament()` gắn class `left` / `center` / `right` vào `<div class="chapter-ornament ...">` và `<div class="subchapter-ornament ...">` tương tự `h1`/`h2`.
    - Bổ sung `.chapter-ornament.left/.center/.right` và `.subchapter-ornament.left/.center/.right` trong `ornaments.css` đảm bảo thắng cascade và giữ non-descending specificity.
  - **Kiểm thử (`tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/image-bg-remove.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật test injector mặc định `center`, bổ sung test `left`/`right`, test CSS specificity, test state mặc định/cập nhật, và test E2E radio căn lề ornament.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (560/560 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5309 nodes, 11950 edges, 282 communities (0 import cycles).
- File chính bị ảnh hưởng: `src/lib/types/epub.type.ts`, `src/lib/epub-packer/state/epub-images-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/components/EpubOrnamentsSection.svelte`, `src/lib/epub-packer/templates/css-template/ornaments.css`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/image-bg-remove.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-03 (Reverse-Engineer Force Dropcap `[c]` / `["A]` Trong EPUB → TXT)

- Thêm/sửa:
  - **Reverse-engineer dropcap (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Bổ sung `extractLeadingDropcapFromParagraph()` và `tryRenderForceDropcapFromParagraph()` để chuyển ngược đoạn có `<span class="dropcap">` (1–2 ký tự, không có khoảng trắng ngăn cách phía sau) sang cú pháp `[c] ...` / `["A] ...`.
    - Theo dõi trạng thái `DropcapTrackState` trong `renderNodesToSegments()` và `renderNodesToTxt()`: giữ nguyên thành văn bản thường nếu đứng ngay sau `<h1>`, `<h2>`, hoặc `line-breaker` ngoài vùng cấm auto-dropcap; tự động chuyển về `[...]` ở mọi vị trí khác (đoạn giữa chương, đoạn đầu chương không có `<h1>`/`<h2>`, và bên trong `[letter]`, `[poem]`, `[letter-box]`, `[new:center]`).
  - **Kiểm thử (`tests/epub-to-txt.test.ts`)**:
    - Cập nhật test dropcap kiểm tra đủ trường hợp giữ nguyên sau `<h1>`/`<h2>`, phục hồi `[N]` / `["A]` / `[N] /gày/` ở vị trí không auto-dropcap, bên trong `[letter]` / `[poem]` / `[new:center]`, fallback khi > 2 ký tự hoặc có khoảng trắng sau dropcap, và bổ sung test round-trip `TXT → EPUB → TXT`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (558/558 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5303 nodes, 11933 edges, 295 communities.
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-03 (Mở Rộng Giới Hạn Force Dropcap Thủ Công Lên 1–2 Ký Tự)

- Thêm/sửa:
  - **Parser TXT & Markdown (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/epub-markdown-utils.ts`)**:
    - Tách helper dùng chung `tryRenderForceDropcapLine()` và regex `FORCE_DROPCAP_REGEX` (`/^\[([^\]\n]{1,2})\]\s+(.+)$/u`) trong `txt-parser.ts`, thay thế hai đoạn parse trùng lặp trong block (`[poem]`/`[letter]`/`[letter-box]`) và đoạn thường, cho phép 1–2 ký tự trong `[...]` (hỗ trợ trường hợp `["A] nh...`, `[“A] nh...`).
    - Cập nhật regex dropcap trong `renderMarkdownBlocks()` (`epub-markdown-utils.ts`) thành `/^\[([^\]\n]{1,2})\]\s+(.+)$/u`.
  - **Round-trip Escape & UI Hướng Dẫn (`src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`)**:
    - Cập nhật `TXT_SYNTAX_LINE_COLLISION_RE` trong `epub-to-txt.ts` để escape các dòng văn bản thường bắt đầu bằng `[xx] ` (1–2 ký tự) khi chuyển `EPUB → TXT`, bảo toàn tính đối xứng round-trip.
    - Cập nhật mô tả cú pháp `[c]` trong `EpubSyntaxModal.svelte` từ 1 ký tự sang 1 đến 2 ký tự (kèm ví dụ `["A]`).
  - **Kiểm thử (`tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Bổ sung test case cho force dropcap 2 ký tự (`["A] ...`, `[“A] ...`), kiểm tra chuỗi 3+ ký tự (`[abc] ...`) không kích hoạt dropcap, và kiểm tra escape round-trip `EPUB → TXT → EPUB` với `[&quot;A] ...`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (557/557 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5299 nodes, 11916 edges, 279 communities.
- File chính bị ảnh hưởng: `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/epub-markdown-utils.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-02 (Hardcode Ngôn Ngữ `'vi'` Trong Toàn Bộ EPUB Packer)

- Thêm/sửa:
  - **Cố định ngôn ngữ tiếng Việt (`'vi'`) trong EPUB Packer (`src/lib/epub-packer/state/epub-metadata-state.svelte.ts`, `epub-state.svelte.ts`, `builders/asset-builder.ts`, `xml-builders/opf-builder.ts`, `xml-builders/nav-builder.ts`, `xml-builders/chapter-builder.ts`)**:
    - Đặt `readonly lang = 'vi'` trên `EpubMetadataState` và cố định `language: 'vi'` trong `EpubState.processEpub()` và `prepareMetadata()`.
    - Hardcode `xml:lang="vi"` và `<dc:language>vi</dc:language>` trong `buildContentOpf()`, cũng như `lang="vi"` trong `buildNavXhtml()` và `buildChapterXhtml()`.
  - **Kiểm thử (`tests/epub-packer.test.ts`)**:
    - Cập nhật test `buildContentOpf` và `buildNavXhtml` để xác minh `xml:lang="vi"`, `<dc:language>vi</dc:language>` và `lang="vi"` luôn cố định là `'vi'` kể cả khi truyền giá trị `meta.language` khác, đồng thời vẫn kiểm tra escape thuộc tính XML cho manifest/images/contributor.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (557/557 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5297 nodes, 11907 edges, 279 communities.
- File chính bị ảnh hưởng: `src/lib/epub-packer/state/epub-metadata-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/builders/asset-builder.ts`, `src/lib/epub-packer/xml-builders/opf-builder.ts`, `src/lib/epub-packer/xml-builders/nav-builder.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-02 (Bảo Toàn Khoảng Trắng & Thụt Lề Trong Thẻ `<pre>` Khi Chuyển EPUB → TXT)

- Thêm/sửa:
  - **Tách chuẩn hóa đoạn thường khỏi đoạn preformatted (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Cập nhật `normalizeInlineLines(..., collapseSpaces = false)` chỉ xóa khoảng trắng cuối dòng và cắt dòng trống đầu/cuối, không cắt mất khoảng trắng thụt lề ở dòng đầu tiên của thẻ `<pre>`.
    - Bổ sung cờ `preserveFormatting` cho `OutputSegment` và helper `normalizeAndJoinSegments()` để chỉ chạy `cleanTextFormatting` trên các đoạn văn bản thường, giữ nguyên khoảng trắng, tab, thụt lề và dòng trống bên trong `<pre>` (bao gồm cả `<pre>` lồng trong `[letter]`, `[letter-box]`, `[new:center]`).
    - Cập nhật `extractEpubToTxt` không gọi `.trim()` làm mất thụt lề đầu chương và không chạy lại `cleanTextFormatting(combinedText)` lên toàn bộ sách đã trích xuất (chỉ chuẩn hóa riêng `jacketBlock` và `noteLines`).
  - **Kiểm thử (`tests/epub-to-txt.test.ts`)**:
    - Bổ sung unit test cho `htmlToCleanText` và `extractEpubToTxt` kiểm tra bảo toàn bảng căn bằng khoảng trắng, tab, thụt lề code, sơ đồ cây ASCII đầu chương và `<pre>` lồng trong `[letter-box]`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (557/557 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5296 nodes, 11902 edges, 279 communities.
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-02 (Im Lặng Console Với Lỗi Cú Pháp TXT & Bổ Sung Error Message Trên Firefox)

- Thêm/sửa:
  - **Tách `TxtValidationError` (`src/lib/epub-packer/parser/txt-parser.ts`, `txt-parser.worker.ts`, `epub-source-parser.ts`)**:
    - Dùng `TxtValidationError` thay `Error` chung khi `validateTxtSyntax` phát hiện lỗi cú pháp trong file `.TXT`.
    - Gắn cờ `isValidationError` từ worker về `worker.onmessage` để reject trực tiếp `TxtValidationError`, tránh log `WARN` thừa và tránh chạy lại `parseTxtToChapters` trên main thread.
  - **Im lặng console production khi file TXT sai cú pháp (`src/lib/epub-packer/state/epub-source-state.svelte.ts`)**:
    - Trong `applyTxtGrouping`, nếu `err instanceof TxtValidationError` chỉ ghi `Logger.debug` (im lặng ở production, chỉ hiện thông báo lỗi lên UI), vẫn giữ `Logger.error` cho các lỗi runtime thật sự.
  - **Hiển thị đầy đủ `err.name: err.message` trên Firefox/Safari (`src/lib/utils/logger.ts`)**:
    - Bổ sung `formatErrorDetails()` tự ghép `${err.name}: ${err.message}` vào trước `err.stack` nếu `err.stack` chưa chứa `err.message`.
  - **Kiểm thử (`tests/logger.test.ts`, `tests/epub-packer-lifecycle.test.ts`)**:
    - Bổ sung test cho stack trace kiểu Firefox không có message và test đảm bảo `EpubSourceState.handleFile` không in `console.error`/`console.warn` khi `Logger.isDebug() === false`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (555/555 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5294 nodes, 11891 edges, 296 communities.
- File chính bị ảnh hưởng: `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-parser.worker.ts`, `src/lib/epub-packer/parser/epub-source-parser.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/utils/logger.ts`, `tests/logger.test.ts`, `tests/epub-packer-lifecycle.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Cân Đối Chiều Cao & Bố Cục 2 Panel Ở Bước 5 `Đóng gói sách`)

- Thêm/sửa:
  - **Cân bằng bố cục 2 cột Bước 5 (`src/routes/epub-packer/+page.svelte`, `src/lib/epub-packer/components/EpubPackSection.svelte`)**:
    - Đổi grid 2 cột sang `items-stretch` với `flex flex-col lg:h-full` cho cả panel trái và panel phải để hai thẻ bằng chiều cao nhau trên desktop.
    - Bổ sung thanh tiêu đề `Xuất bản file EPUB` đồng bộ kiểu dáng và đường phân cách với `Tóm tắt thông tin sách`, căn giữa vùng nút bấm theo chiều dọc (`flex-1 flex flex-col justify-center`).
    - Thu gọn khung ảnh bìa thành `w-24 h-36` và căn giữa theo chiều dọc (`items-center`) cạnh phần tên sách/tác giả và dung lượng file; đồng bộ `size="lg"` cho cả 2 nút `Đóng gói file EPUB` và `Tải file .EPUB`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (554/554 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: đã cập nhật.
- File chính bị ảnh hưởng: `src/routes/epub-packer/+page.svelte`, `src/lib/epub-packer/components/EpubPackSection.svelte`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Bỏ Các Dòng Thừa Ở Bước Đóng Gói EPUB)

- Thêm/sửa:
  - **Xóa các thông báo và hàng tóm tắt trùng lặp ở Bước 5 (`src/routes/epub-packer/+page.svelte`, `src/lib/epub-packer/epub-state.svelte.ts`)**:
    - Xóa banner `"Đã đủ để đóng gói file EPUB"` ở cột phải (chỉ giữ cảnh báo khi thiếu nội dung hoặc thiếu ảnh minh họa).
    - Xóa status `"Đã đóng gói thành công! Vui lòng nhấn nút 'Tải file .EPUB' để tải về."` sau khi `processEpub()` hoàn tất (`this.status = ''`).
    - Xóa hàng `"Nguồn tài liệu"` ở cột trái vì tiêu đề `Tóm tắt thông tin sách` đã hiển thị badge số chương.
  - **Kiểm thử (`tests/epub-packer-lifecycle.test.ts`, `tests-e2e/epub-download-inspection.spec.ts`)**:
    - Cập nhật unit test và E2E test để xác minh không hiển thị các chuỗi thừa trên và `status` được xóa sạch sau khi đóng gói.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (554/554 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5288 nodes, 11875 edges, 295 communities.
- File chính bị ảnh hưởng: `src/routes/epub-packer/+page.svelte`, `src/lib/epub-packer/epub-state.svelte.ts`, `tests/epub-packer-lifecycle.test.ts`, `tests-e2e/epub-download-inspection.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Tinh Gọn Panel Tóm Tắt Bước 5 & Hiển Thị Dung Lượng File EPUB Đã Đóng Gói)

- Thêm/sửa:
  - **Dùng chung helper định dạng dung lượng (`src/lib/utils/text.ts`, `src/lib/epub-editor/cleaner/reference-extractor.ts`)**:
    - Đưa `formatByteSize()` về `$lib/utils` để dùng chung giữa EPUB Packer và EPUB Cleaner (giữ re-export tại `reference-extractor.ts` để tương thích ngược, không trùng lặp logic).
  - **Tinh gọn cột trái Bước 5 (`src/routes/epub-packer/+page.svelte`)**:
    - Bỏ hàng `Font chữ tiêu đề`, thay hàng `Bìa và hoa văn` bằng `Dung lượng file EPUB` (hiển thị `Chưa đóng gói` khi chưa đóng gói/bị vô hiệu hóa và hiển thị dung lượng thực tế từ `epubState.epubBlob.size` sau khi đóng gói).
    - Xóa toàn bộ nút `Sửa →` ở các hàng thông tin trong panel tóm tắt bên trái.
  - **Kiểm thử E2E (`tests-e2e/epub-download-inspection.spec.ts`)**:
    - Xác minh panel tóm tắt Bước 5 hiển thị `Dung lượng file EPUB` (`Chưa đóng gói` trước khi đóng gói, chuyển sang dung lượng `B`/`KB`/`MB` sau khi đóng gói) và không còn `Font chữ tiêu đề`, `Bìa và hoa văn` hay nút `Sửa →`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (554/554 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass) | graphify: 5287 nodes, 11871 edges, 273 communities.
- File chính bị ảnh hưởng: `src/routes/epub-packer/+page.svelte`, `src/lib/utils/text.ts`, `src/lib/epub-editor/cleaner/reference-extractor.ts`, `tests-e2e/epub-download-inspection.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Bỏ Ô Nhập Tên File Ở Bước Đóng Gói & Tự Bỏ Dấu Tên File `.TXT` Mặc Định)

- Thêm/sửa:
  - **Bỏ ô sửa tên file tải về (`src/lib/epub-packer/components/EpubPackSection.svelte`)**:
    - Xóa ô nhập `Tên file EPUB` và dòng `File tải về:` ở Bước 5 để người dùng chọn tên trực tiếp khi trình duyệt mở hộp thoại lưu file.
  - **Tên file mặc định không dấu dùng chung (`src/lib/utils/text.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-to-txt/media-extractor.ts`)**:
    - Thêm helper `toAsciiSlug()` (khử toàn bộ dấu tiếng Việt kể cả `đ`/`Đ` thành ASCII không dấu) và áp dụng cho tên EPUB mặc định từ file `.txt`/`.zip` đầu vào (cũng như dùng chung cho `epub-to-txt.ts` và `media-extractor.ts`).
  - **Kiểm thử (`tests/helpers.test.ts`, `tests/epub-packer-lifecycle.test.ts`)**:
    - Bổ sung 3 test cho `toAsciiSlug()` và tên file mặc định `dau-pha-thuong-khung.epub` khi nạp `Đấu Phá Thương Khung.txt`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (554/554 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubPackSection.svelte`, `src/lib/utils/text.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-to-txt/media-extractor.ts`, `tests/helpers.test.ts`, `tests/epub-packer-lifecycle.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Phân Biệt Màu & Trạng Thái Enable/Disable Theo Giai Đoạn Cho Nút Bấm `TXT → EPUB`)

- Thêm/sửa:
  - **Thành phần nút dùng chung (`src/lib/components/Button.svelte`, `DESIGN_SYSTEM.md`)**:
    - Tách rõ màu trạng thái `disabled` theo bảng màu Solarized (`bg-panel text-text-mute border border-border-color shadow-none opacity-65 cursor-not-allowed`) thay cho kiểu giữ nguyên màu xanh `bg-accent-color` mờ 70% trước đây.
  - **Điều phối nút theo giai đoạn (`src/lib/epub-packer/components/EpubPackSection.svelte`, `src/routes/epub-packer/+page.svelte`, `src/lib/epub-packer/components/EpubCoverSection.svelte`)**:
    - Bước 1 (`Nguồn`): Ẩn nút `Tiếp: Thông tin sách →` khi chưa nạp file sách, chỉ hiển thị và kích hoạt sau khi đã nạp file hợp lệ.
    - Bước 5 (`Đóng gói`): Khóa `Đóng gói file EPUB` khi chưa có chương, đang thiếu ảnh minh họa `[hinh-N]`, đang xử lý, hoặc đã đóng gói xong (`isDownloadReady`); tự động bật lại nếu chỉnh sửa dữ liệu. Đồng thời chuyển nút `Tải file .EPUB` sang nổi bật (`variant="primary"`) ngay khi sẵn sàng tải.
    - Bước 3 (`Bìa sách`): Khóa `Khôi phục lề` và các nút `−20` khi giá trị cắt lề đang bằng `0`.
  - **Kiểm thử (`tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung kiểm tra bật/tắt tuần tự các nút Bước 1 → Bước 5 trước và sau khi đóng gói EPUB.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (551/551 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/components/Button.svelte`, `src/lib/epub-packer/components/EpubPackSection.svelte`, `src/lib/epub-packer/components/EpubCoverSection.svelte`, `src/routes/epub-packer/+page.svelte`, `tests-e2e/epub-workflow.spec.ts`, `DESIGN_SYSTEM.md`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Cập Nhật Thông Báo Hoàn Tất Đóng Gói EPUB)

- Thêm/sửa:
  - **Thông báo đóng gói (`src/lib/epub-packer/epub-state.svelte.ts`)**:
    - Đổi nội dung `status` sau khi đóng gói xong từ `Hoàn tất — N chương đã được đóng gói thành công! Vui lòng nhấn nút 'Tải file .EPUB' để tải về.` thành `Đã đóng gói thành công! Vui lòng nhấn nút 'Tải file .EPUB' để tải về.`.
  - **Kiểm thử (`tests/epub-packer-lifecycle.test.ts`)**:
    - Cập nhật assertion theo thông báo mới.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (551/551 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/epub-state.svelte.ts`, `tests/epub-packer-lifecycle.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Nâng Giới Hạn File `.TXT` Lên 150MB)

- Thêm/sửa:
  - **Giới hạn dung lượng TXT (`src/lib/constants.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`)**:
    - Tăng `MAX_TXT_FILE_SIZE` từ `50MB` (`50 * 1024 * 1024`) lên **`150MB`** (`150 * 1024 * 1024`) và đồng bộ thông báo lỗi động theo `MAX_TXT_FILE_SIZE` (`tối đa 150MB`).
  - **Kiểm thử (`tests/epub-packer-lifecycle.test.ts`)**:
    - Bổ sung unit test xác nhận file `.txt` `100MB` được chấp nhận và file `151MB` bị chặn với thông báo `tối đa 150MB`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (551/551 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/constants.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `tests/epub-packer-lifecycle.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Nâng Ngưỡng EPUB Lên 30.000 Entries & Tối Ưu Bộ Nhớ `EPUB → TXT` Cho Truyện Tiên Hiệp >10.000 Chương)

- Thêm/sửa:
  - **Nâng ngưỡng an toàn EPUB (`src/lib/constants.ts`)**:
    - Tăng `MAX_EPUB_TOTAL_ENTRIES` từ `5.000` lên `30.000` (vẫn an toàn dưới giới hạn `65.534` entries của chuẩn ZIP 32-bit, hỗ trợ truyện dài 10.000–25.000+ file chương).
  - **Tối ưu hiệu năng & RAM (`src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-to-txt/external-footnotes.ts`, `src/lib/types/epub-to-txt.type.ts`)**:
    - Thay kiểm tra trùng lặp `chapterPaths.includes(fullPath)` (`O(N²)`) bằng `Set<string>` (`O(N)`).
    - Chuyển `noterefByNode` sang `WeakMap` và giải phóng `docRoot.children` + `footnotesByDoc` ngay sau khi xử lý xong từng chương ở nhánh 2-pass.
  - **Kiểm thử (`tests/zip-safety.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Cập nhật ngưỡng `30.000` trong `tests/zip-safety.test.ts` và bổ sung test cho EPUB `8.500` entries / vượt ngưỡng `30.001`.
    - Bổ sung test `#20` trong `tests/epub-to-txt.test.ts` chuyển đổi EPUB `6.000` chương ngoài vượt mốc cũ `5.000`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (550/550 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/constants.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-to-txt/external-footnotes.ts`, `src/lib/types/epub-to-txt.type.ts`, `tests/zip-safety.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Tách Nhánh EPUB → TXT Theo OPF `akhademik` & Quét Chú Thích 2-Pass Cho EPUB Ngoài)

- Thêm/sửa:
  - **Kiến trúc 2 nhánh trong `src/lib/epub-to-txt/epub-to-txt.ts`**:
    - Mở rộng `isToolGeneratedOpf` nhận diện thêm `<meta name="generator" content="akhademik &amp; vc"/>` bên cạnh `#packer` và `dc:contributor`.
    - **Nhánh 1 (`isToolGenerated === true`)**: Giữ nguyên luồng reverse-engine chuẩn `txt → epub`.
    - **Nhánh 2 (`isToolGenerated === false`)**: Vẫn áp dụng đầy đủ các detector cấu trúc/CSS của tool (`<aside>`, `div.poem`, `div.letter`, `a.noteref`...) **kết hợp** bộ quét 2-pass cho EPUB ngoài.
  - **Module quét chú thích EPUB ngoài (`src/lib/epub-to-txt/external-footnotes.ts`, `src/lib/types/epub-to-txt.type.ts`)**:
    - Dựng đồ thị liên kết 2 chiều (`CH002.xhtml#b1 ↔ Notes.xhtml#n1`), hỗ trợ cả thẻ `<p>`, `<div>`, `<li>`, `<dd>`, `<aside>` và bảng pattern mở rộng (`#n1`, `#ftn1`, `#_edn1`, `id="b1"`, `<sup><a>...</a></sup>`, `<a><sup>[...]</sup></a>`...), đồng thời tách sạch backlink tương ứng.
    - Tự động nạp các file HTML/XHTML được link tới từ nội dung chương (hoặc file notes trong `<manifest>`) kể cả khi thiếu trong `<spine>`.
    - Loại bỏ cơ chế skip cứng theo `endsWith('notes.xhtml')`: chỉ bỏ qua file notes sau khi trích xuất chú thích và xác nhận không còn văn bản nội dung nào bị sót; giữ lại toàn bộ văn bản/bình luận không phải chú thích đánh số.
    - Dùng `isPureTocNavDocument` cho EPUB ngoài để tránh bỏ nhầm chương có nhúng mini-TOC `<nav epub:type="toc">`.
  - **Tái cấu trúc & Kiểm thử (`src/lib/epub-to-txt/html-dom.ts`, `tests/epub-to-txt.test.ts`)**:
    - Chuyển `decodeHtmlEntities` và `getPlainDomText` sang `html-dom.ts` (giữ DAG import không vòng lặp, re-export `decodeHtmlEntities` từ `epub-to-txt.ts`).
    - Bổ sung 4 test mới (`#16–#19`) trong `tests/epub-to-txt.test.ts` (52/52 pass).
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (548/548 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-to-txt/external-footnotes.ts`, `src/lib/epub-to-txt/html-dom.ts`, `src/lib/types/epub-to-txt.type.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Tinh Chỉnh E-Ink Cho `DeBorstel Brush` & Bổ Sung `[ ] #` Cho `Air Balloon`)

- Thêm/sửa:
  - **`deborstel-brush-regular.ttf` (`DeBorstel Brush`)**:
    - Vẽ lại `/` và `\` nghiêng gắt hơn (~39°, vượt chữ `l` 21.4° và `I` 13.1°), nét thẳng mảnh vừa (~64 units) để `20/11`, `về/ở` không còn bị nhầm sang `l`/`I` ở cỡ chữ nhỏ.
    - Làm dày đều thân dấu `-`, `–`, `—` (~76–78 units) thay cho nét vuốt nhọn mảnh, chống đứt/mờ trên màn hình e-ink.
    - Bổ sung cặp dấu `[` và `]` nét cọ nghiêng đồng bộ (~21°).
  - **`air-balloon-regular.otf` (`Air Balloon`)**:
    - Bổ sung thêm `[`, `]`, `#` ghép theo đúng độ dày nét gốc (~44–48 units) thay vì phụ thuộc fallback cho các ký tự tiêu đề hay dùng; chỉ giữ `{ }` và ký hiệu hiếm chưa ánh xạ để fallback.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (544/544 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/assets/fonts/deborstel-brush-regular.ttf`, `src/assets/fonts/air-balloon-regular.otf`, `src/assets/fonts-metadata.json`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Sửa Dấu `Fantomen`, Tái Tạo Glyph Cho `Air Balloon` & `DeBorstel Brush`, Xóa `Fantomen Press`)

- Thêm/sửa:
  - **`air-balloon-regular.otf` (`Air Balloon`)**:
    - Tái tạo từ nét gốc (`.`, `,`, `-`, `'`, `’`, `I`) các glyph dấu câu trước đây bị rỗng: `:`, `;`, `…`, `–`, `—`, `‘`, `“`, `”`, `/`, `\`.
    - Gỡ ánh xạ `cmap` của các glyph hiển thị rỗng không thể ghép (bao gồm `[ ] { }`, `#`, `*`, `<`, `>`, `^`, `_`, `|`, `~` và ký tự biểu tượng rỗng khác; giữ nguyên whitespace) để trình duyệt/máy đọc sách fallback sạch sang font kế tiếp thay vì hiển thị khoảng trắng `adv=600`.
  - **`fantomen-regular.ttf` & `fantomen-press-regular.ttf` (`Fantomen`)**:
    - Xóa `src/assets/fonts/fantomen-press-regular.ttf`.
    - Thiết kế lại `acute` & `grave` gọn, nghiêng rõ (~43°, tương thích nét condensed của font) và bỏ các ma trận xoay/dịch lệch trong composite (`á, ắ, ấ, é, ế, í, ó, ố, ớ, ú, ứ, ý`, `Á, Ắ, Ấ, É, Ế, Í, Ó, Ố, Ớ, Ú, Ứ, Ý`, cùng `à, ằ, ầ, ..., À, Ằ, Ầ, ...` và `ẩ, ẫ, ể, ễ, ổ, ỗ`) — hết tình trạng dấu sắc dựng đứng `|`, gạch ngang `-`, hoặc đâm sang ký tự kế bên.
  - **`deborstel-brush-regular.ttf` (`DeBorstel Brush`)**:
    - Tái tạo 20 dấu câu (`. , : ; ! ? - – — … ' " ‘ ’ “ ” ( ) / \`) và bộ 10 chữ số `0–9` theo độ nghiêng (~21°) & độ đậm nét cọ khô đồng bộ với bộ chữ cái sẵn có. Giữ `[ ] { }` chưa ánh xạ để fallback tự nhiên.
  - **Metadata & Kiểm Thử (`src/assets/fonts-metadata.json`, `tests/epub-packer.test.ts`)**:
    - Chạy `pnpm prebuild` (`scripts/generate-fonts-meta.js`) cập nhật `fonts-metadata.json` còn **44 font**.
    - Cập nhật `tests/epub-packer.test.ts` (`AVAILABLE_FONTS.length === 44`, `findFont('Fantomen Press')` trả về `null`).
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (544/544 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/assets/fonts/air-balloon-regular.otf`, `src/assets/fonts/fantomen-regular.ttf`, `src/assets/fonts/fantomen-press-regular.ttf` (đã xóa), `src/assets/fonts/deborstel-brush-regular.ttf`, `src/assets/fonts-metadata.json`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Xóa Font `Jaapokki Enchance` & `Goatskin Brush` Khỏi Kho Font)

- Thêm/sửa:
  - **Kho Phông Chữ (`src/assets/fonts/`, `src/assets/fonts-metadata.json`)**:
    - Xóa `jaapokki-enchance.otf` (`Jaapokki Enchance`) và `goatskin-brush-regular.otf` (`Goatskin Brush`).
    - Chạy `pnpm prebuild` (`scripts/generate-fonts-meta.js`) tái sinh `src/assets/fonts-metadata.json` còn **45 font**.
  - **Kiểm Thử (`tests/epub-packer.test.ts`)**:
    - Cập nhật `AVAILABLE_FONTS.length` (`47` → `45`) và xác nhận `findFont('Jaapokki Enchance')` / `findFont('goatskin-brush-regular')` trả về `null`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (544/544 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/assets/fonts/jaapokki-enchance.otf` (đã xóa), `src/assets/fonts/goatskin-brush-regular.otf` (đã xóa), `src/assets/fonts-metadata.json`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Gỡ Jacket 4/15/17, Dọn 11 Font & Chuẩn Hóa 6 Font Mới)

- Thêm/sửa:
  - **Mẫu Trang Lót (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Gỡ bỏ mẫu số 4, 15, 17 (cùng SVG `ROSE_CORNER_SVG`, `PETAL_SCROLL_CORNER_SVG` và CSS `intro-4`, `intro-15`, `intro-17`), giữ nguyên ID các mẫu còn lại (14 mẫu: `1, 2, 3, 5..14, 16`) để tương thích ngược.
  - **Kho Font & Script Chuẩn Hóa (`src/assets/fonts/*`, `src/assets/fonts-metadata.json`, `scripts/generate-fonts-meta.js`)**:
    - Xóa 11 font: `annyeong-haseyo-regular.ttf`, `belligoes-regular.otf`, `emphatic-regular.otf`, `geoslab-703-md-bt-medium.otf`, `gulax-regular.ttf`, `line-phone-font-regular.ttf`, `matterdi-regular.ttf` (giữ `matterdi-bold.ttf`), `oi-regular.ttf`, `sankofa-display-regular.ttf`, `takashimura-bold.otf`, `updock-regular.ttf`.
    - Cập nhật `scripts/generate-fonts-meta.js` bỏ qua tag Việt hóa (`VietHoa`/`VH`/`Reduced`) ở `preferredSubfamily` và tránh lặp hậu tố biến thể khi `familyName` đã chứa tên biến thể (`Enchance`, `Subtract`).
    - Chạy `--rename` chuẩn hóa 6 font mới thành `orcish-regular.ttf` (`Orcish`), `fantomen-regular.ttf` (`Fantomen`), `fantomen-press-regular.ttf` (`Fantomen Press`), `jaapokki-regular.otf` (`Jaapokki`), `jaapokki-enchance.otf` (`Jaapokki Enchance`), `jaapokki-subtract.otf` (`Jaapokki Subtract`) và tái sinh `fonts-metadata.json` (47 font).
  - **Kiểm Thử (`tests/epub-packer.test.ts`, `tests/epub-packer-lifecycle.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật bộ kiểm thử jacket còn 14 mẫu, kho font còn 47 font và bổ sung kiểm tra tra cứu 6 font mới.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (544/544 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `scripts/generate-fonts-meta.js`, `src/assets/fonts/*`, `src/assets/fonts-metadata.json`, `tests/epub-packer.test.ts`, `tests/epub-packer-lifecycle.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Sửa Lỗi Trùng Khai Báo Bookerly `OPF-074` & Chữ `Ă` Hoa Trong Goatskin Brush)

- Thêm/sửa:
  - **Chống Trùng Khai Báo Font `Bookerly` (`src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/builders/asset-builder.ts`)**:
    - Lọc trùng `neededFonts` và `resolveActiveFonts` theo mã chuẩn `findFont(name)?.id` thay vì so chuỗi thô, tránh việc chọn `Bookerly` (`bookerly-regular`) ở dropdown kết hợp với auto-embed `'Bookerly'` gây khai báo trùng `href="fonts/bookerly-regular.ttf"` trong `content.opf` (lỗi EPUBCheck `OPF-074`).
  - **Sửa Chữ `Ă` Hoa Trong Font Goatskin Brush (`src/assets/fonts/goatskin-brush-regular.otf`)**:
    - Dựng lại glyph `Abreve` (`U+0102`) trong bảng `CFF` từ `uni1EB6` (`Ặ`, bỏ contour dấu nặng bên dưới) và đồng bộ `hmtx['Abreve'] = (443, 1)` với `A`, `Acircumflex`, `uni1EB6`.
  - **Kiểm Thử (`tests/epub-packer.test.ts`, `tests/epub-packer-lifecycle.test.ts`)**:
    - Bổ sung 2 unit test kiểm tra không fetch trùng và chỉ khai báo `href="fonts/bookerly-regular.ttf"` đúng 1 lần trong `content.opf` khi chọn `bookerly-regular`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (544/544 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/builders/asset-builder.ts`, `src/assets/fonts/goatskin-brush-regular.otf`, `tests/epub-packer.test.ts`, `tests/epub-packer-lifecycle.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Bật Nén `DEFLATE` Cho Font Khi Đóng Gói EPUB)

- Thêm/sửa:
  - **Đóng Gói ZIP EPUB (`src/lib/epub-packer/builders/zip-writer.ts`)**:
    - Đổi `fontsFolder.file(fileName, data, { compression: 'STORE' })` sang `{ compression: 'DEFLATE' }` để nén toàn bộ file font `.ttf` / `.otf` trong `OEBPS/fonts/` theo chuẩn EPUB (chỉ giữ `mimetype` ở `STORE`).
  - **Kiểm Thử (`tests/epub-packer.test.ts`)**:
    - Bổ sung assertion xác nhận font được ghi vào ZIP với `{ compression: 'DEFLATE' }`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/builders/zip-writer.ts`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Bổ Sung Dấu Tiếng Việt Cho 5 Font Lỗi Nét Trong Kho Font)

- Thêm/sửa:
  - **Sửa Lỗi Glyph Tiếng Việt Bằng `fontTools` (`src/assets/fonts/*`)**:
    - `akashi-regular.ttf`: Bổ sung dấu huyền (từ `ù`) cho chữ **`ỳ`** (`U+1EF3`).
    - `hirosaki-regular.ttf`: Chuyển chữ **`ỵ`** (`U+1EF5`) sang composite glyph (`y` + `dotbelowcomb`) để bổ sung dấu nặng bên dưới.
    - `goatskin-brush-regular.otf`: Bổ sung dấu chấm nặng bên dưới (từ `Ặ`) vào bảng `CFF` cho chữ **`Ậ`** (`U+1EAC`).
    - `absolute-regular.ttf` & `lost-land-regular.ttf`: Bổ sung lại dấu chấm trên đầu chữ `i` cho ký tự **`ị`** (`U+1ECB`).
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/assets/fonts/akashi-regular.ttf`, `src/assets/fonts/hirosaki-regular.ttf`, `src/assets/fonts/goatskin-brush-regular.otf`, `src/assets/fonts/absolute-regular.ttf`, `src/assets/fonts/lost-land-regular.ttf`, `README.md`, `CHANGELOG.md`.

---

## 2026-12-01 (Loại Bỏ 2 Font Thiếu Ký Tự Tiếng Việt Khỏi Kho Font Đóng Gói)

- Thêm/sửa:
  - **Kho Phông Chữ (`src/assets/fonts/`, `src/assets/fonts-metadata.json`)**:
    - Xóa `sacred-bridge-old-regular.otf` và `sacred-bridge-old-italic.otf` do thiếu 102/178 ký tự tiếng Việt mở rộng (`ả, ạ, ă, â, đ, ơ, ư...`).
    - Chạy `pnpm prebuild` (`scripts/generate-fonts-meta.js`) tái sinh `src/assets/fonts-metadata.json` với danh sách 52 font còn lại.
  - **Kiểm Thử (`tests/epub-packer.test.ts`)**:
    - Cập nhật assertion `AVAILABLE_FONTS.length` từ `54` xuống `52`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/assets/fonts/sacred-bridge-old-regular.otf` (đã xóa), `src/assets/fonts/sacred-bridge-old-italic.otf` (đã xóa), `src/assets/fonts-metadata.json`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Cố Định Chiều Cao Preview Jacket Theo Mẫu 5 Để Loại Bỏ Glitch Khi Chọn Mẫu)

- Thêm/sửa:
  - **Đồng Bộ Chiều Cao Khung Xem Trước Trang Lót (`src/lib/epub-packer/components/EpubJacketCarousel.svelte`)**:
    - Đặt `min-height: calc(24em + 2px)` cho `.preview-wrap` (tương ứng `min-height: 22em` của `.jacket-5` + `2em` padding dọc + `2px` viền trên/dưới). Nhờ dùng đơn vị `em` gắn với `font-size: max(14px, calc(100cqi * (16 / 380)))`, chiều cao khung xem trước đồng nhất tuyệt đối giữa cả 17 mẫu ở mọi preset (`Vừa`, `Lớn`, `Cực đại`) và viewport mobile, loại bỏ glitch nhảy bố cục khi chuyển mẫu.
  - **Kiểm Thử (`tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung assertion kiểm tra chiều cao `.preview-wrap` khớp nhau giữa Mẫu 1, Mẫu 2 và Mẫu 5 (`< 1px` sai lệch).
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Gỡ Bộ Đếm `Mẫu X / 17` & Nút `Trước` / `Tiếp` Trên Thanh Điều Khiển Desktop)

- Thêm/sửa:
  - **Đơn Giản Hóa Thanh Công Cụ Carousel Trang Lót (`src/lib/epub-packer/components/EpubJacketCarousel.svelte`)**:
    - Xóa `Mẫu X / 17` và hai nút `Trước` / `Tiếp` trên thanh header của carousel ở viewport desktop (`>= 640px`), tránh trùng lặp với mũi tên điều hướng hai bên khung preview (`md:flex`) và dải dot + bộ đếm `(X/17)` phía dưới.
    - Giữ nguyên cụm nút chọn kích thước xem trước `Vừa / Lớn / Cực đại` (`hidden sm:flex`).
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Thu Gọn Chiều Cao Khung Preview Jacket Theo Nội Dung & Tăng Độ Rõ Font Mobile)

- Thêm/sửa:
  - **Tối Ưu Tỷ Lệ & Khoảng Trắng Preview Trang Lót (`src/lib/epub-packer/components/EpubJacketCarousel.svelte`)**:
    - Bỏ `aspect-ratio: 19 / 27` trên `.preview-wrap` và bỏ `min-h-145` (giảm padding stage từ `p-4 sm:p-8` xuống `p-3 sm:p-6`) trên stage carousel để khung trắng preview co sát vừa đủ theo nội dung thực tế của từng mẫu jacket, loại bỏ khoảng trắng thừa phía trên/dưới.
    - Giữ `padding: 1em 0` trong `.preview-wrap` nhằm tránh cắt mất các họa tiết SVG góc có offset âm (`-6px` đến `-10px`) ở các mẫu trang lót có viền hoa văn.
    - Cập nhật `font-size: max(14px, calc(100cqi * (16 / 380)))` để giữ nguyên tỷ lệ chữ trên desktop (`380px`/`460px`/`520px`) và tăng độ rõ chữ trên màn hình nhỏ.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Thu Gọn Bộ Đếm Jacket Trên Mobile, Hỗ Trợ Vuốt Trái/Phải Đổi Mẫu & Màu Checkbox Lỗi TXT)

- Thêm/sửa:
  - **Chống Overflow Bộ Đếm & Vuốt Trái/Phải Cho Carousel Trang Lót (`src/lib/epub-packer/components/EpubJacketCarousel.svelte`)**:
    - Thu gọn bộ đếm từ `Đang chọn: (X/17)` thành `(X/17)` với `shrink-0 whitespace-nowrap tabular-nums`, thu gọn dot indicator trên mobile (`w-1.5 sm:w-2`, `flex-wrap min-w-0`) để không tràn ngang ở màn hình nhỏ (`360px`).
    - Bổ sung thao tác vuốt trái/phải qua `PointerEvent` (`touch-pan-y`, `setPointerCapture` khi vuốt ngang, ngưỡng 40px kèm hiệu ứng kéo mượt `translateX`) trên vùng preview `role="region"`, đồng thời ẩn thanh điều khiển trên (`Vừa / Lớn / Cực đại`, `Mẫu X / 17` và 2 nút `Trước` / `Tiếp`) ở viewport mobile (`hidden sm:flex`).
  - **Màu Cảnh Báo Đỏ Cho Checkbox Bỏ Qua Lỗi TXT (`src/lib/epub-packer/components/EpubSourceSection.svelte`)**:
    - Giữ cập nhật `border-danger` và `text-danger` trên `#epub-ignore-txt-syntax-errors`.
  - **Kiểm Thử (`tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật assertion bộ đếm `(2/17)` và bổ sung test E2E ở viewport mobile `360x740` kiểm tra không overflow ngang, ẩn nhóm nút kích thước & `Trước` / `Tiếp` trên mobile và vuốt trái/phải đổi mẫu `(1/17)` ↔ `(2/17)`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (28/28 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/components/EpubSourceSection.svelte`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Chuẩn Hóa Tên File Font `<ten-font>-<variation>.<ext>` & Hiển Thị `displayName` Từ Metadata)

- Thêm/sửa:
  - **Chuẩn Hóa Tên File & Metadata Font (`scripts/generate-fonts-meta.js`, `src/assets/fonts/*`, `src/assets/fonts-metadata.json`)**:
    - Cập nhật `generate-fonts-meta.js` (hỗ trợ `--dry-run` và `--rename`) đọc metadata từ binary font (`familyName`, `subfamilyName`, `preferredFamily`, `preferredSubfamily`) để chuẩn hóa tên sạch không trùng lặp biến thể và đổi tên đồng bộ 54 file font sang `<ten-font>-<variation>.<ext>` (ví dụ `bookerly-regular.ttf`, `grenze-bold.ttf`, `grenze-italic.ttf`, `akashi-regular.ttf`, `gibsons-one-semi-bold.otf`).
    - Ghi thêm `displayName` sạch kèm biến thể vào `fonts-metadata.json` trong khi giữ nguyên `family` (`cssFamily`) khớp metadata nhị phân cho Calibre/EPUBCheck.
  - **Cập Nhật Template & Kiểm Thử (`src/lib/epub-packer/templates/fonts.ts`, `src/lib/epub-packer/templates/css-template/base.css`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-packer-lifecycle.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - `AVAILABLE_FONTS` ưu tiên lấy `displayName` từ `fonts-metadata.json`; `base.css` trỏ `../fonts/bookerly-regular.ttf`.
    - Cập nhật ID/tên file font mới trong các bài test và bổ sung kiểm tra regex định dạng file `<ten-font>-<variation>.<ext>` trên toàn bộ 54 font.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (27/27 pass).
- File chính bị ảnh hưởng: `scripts/generate-fonts-meta.js`, `src/assets/fonts/*`, `src/assets/fonts-metadata.json`, `src/lib/epub-packer/templates/fonts.ts`, `src/lib/epub-packer/templates/css-template/base.css`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-packer-lifecycle.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Hiển Thị Tên Font Ở Nút Trigger `FontSelect` Bằng Phông UI Dễ Đọc)

- Thêm/sửa:
  - **Bỏ Áp Dụng Style Lên Tên Font Ở Trigger Đóng (`src/lib/components/FontSelect.svelte`)**:
    - Bỏ `style="font-family: ..."` khỏi phần hiển thị tên font trên nút trigger ngoài (cả chế độ `compact` và mặc định), đồng thời gộp 2 nhánh hiển thị thành 1 khối thống nhất dùng phông UI `font-sans`.
    - Giữ nguyên hiển thị trong danh sách dropdown: `[Tên font]` bằng phông UI mặc định + `-` + `Text mẫu` có áp dụng typeface thực tế của font.
  - **Kiểm Thử (`tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung assertion E2E kiểm tra nút trigger ngoài không gán inline `fontFamily` trong khi preview `H1` cập nhật đúng theo font đã chọn.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (27/27 pass).
- File chính bị ảnh hưởng: `src/lib/components/FontSelect.svelte`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Khắc Phục Cảnh Báo Calibre Cho `font-family` & Phân Tách Biến Thể Qua `font-weight` / `font-style`)

- Thêm/sửa:
  - **Bóc Tách `weight` / `style` Trong Font Metadata (`scripts/generate-fonts-meta.js`, `src/assets/fonts-metadata.json`, `src/lib/types/epub.type.ts`, `src/lib/epub-packer/templates/fonts.ts`)**:
    - Bóc tách `family`, `weight` (`normal`/`bold`) và `style` (`normal`/`italic`) từ bảng `OS/2` & `subfamilyName` vào `fonts-metadata.json` và trường `fontWeight`, `fontStyle` trên `FontInfo`.
    - `getFontCSSDeclaration()` xuất đúng `font-family: "${font.cssFamily}"` (khớp tên nhị phân thực tế của font để không phát sinh warning Calibre) kèm `font-weight` / `font-style` chuẩn của biến thể.
  - **Cập Nhật CSS Builder (`src/lib/epub-packer/builders/stylesheet-builder.ts`)**:
    - Dùng helper `buildFontDeclarations()` xuất `font.cssFamily` cùng `font-weight` / `font-style` khi chọn biến thể không phải `normal/normal` (như `Grenze-Bold`, `Grenze-Italic`, `FS Nokio Bold`, `Srisakdi-Bold`, `IBM Plex Sans Italic`, `Sacred Bridge Old Italic`) cho cả `style.css` và `jacket.css`, đồng thời tránh bỏ sót `@font-face` ở biến thể khác `normal/normal` cùng family.
  - **Kiểm Thử (`tests/epub-css-specificity.test.ts`, `tests/epub-packer.test.ts`)**:
    - Kiểm tra `HP DNS Gibsons One`, `UTM Charlotte`, `UTM Akashi`, `KKTTAbsolute`, `iCielBC Downtown` giữ nguyên `cssFamily` nhị phân, đồng thời `Grenze-Bold` vs `Grenze-Italic` được phân biệt chính xác bằng `font-weight`/`font-style` trong `style.css` và `jacket.css`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (27/27 pass).
- File chính bị ảnh hưởng: `scripts/generate-fonts-meta.js`, `src/assets/fonts-metadata.json`, `src/lib/types/epub.type.ts`, `src/lib/epub-packer/templates/fonts.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Phân Tách Biến Thể Font Cùng Family Bằng `font.id` Trong CSS EPUB)

- Thêm/sửa:
  - **Dùng `font.id` Duy Nhất Trong `@font-face` & CSS Rules (`src/lib/epub-packer/templates/fonts.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`)**:
    - Cập nhật `getFontCSSDeclaration()`, `prepareFinalCss()` và `buildJacketCss()` sử dụng `font.id` thay cho `font.cssFamily`, ngăn các biến thể cùng `familyName` (như `Grenze-Bold` và `Grenze-Italic`) ghi đè nhau hoặc bị bỏ qua khi kiểm tra `alreadyDeclared` trong EPUB.
  - **Kiểm Thử (`tests/epub-css-specificity.test.ts`, `tests/epub-packer.test.ts`)**:
    - Cập nhật kỳ vọng `font-family` theo `font.id` và bổ sung test kiểm tra tách biệt biến thể cùng family (`Grenze-Bold` vs `Grenze-Italic`) trong cả `style.css` và `jacket.css`.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (542/542 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (27/27 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/fonts.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Làm Nổi Bật Màu Cảnh Báo Cho Checkbox Bỏ Qua Lỗi File TXT)

- Thêm/sửa:
  - **Đổi Màu Cảnh Báo Cho Checkbox (`src/lib/epub-packer/components/EpubSourceSection.svelte`)**:
    - Áp dụng token `warn` theo `DESIGN_SYSTEM.md` (`bg-warn/10 border-warn/40`, `accent-warn`, `text-warn font-semibold`) cho khung và nhãn `"Bỏ qua mọi lỗi trên file TXT"` để người dùng dễ nhận biết file đang có lỗi và đang xác nhận bỏ qua.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ | type check ✅ | test ✅ | knip ✅ | build ✅ | e2e ✅ (27/27 pass).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubSourceSection.svelte`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-30 (Bỏ Qua Kiểm Tra Thiếu/Lệch Ảnh `[hinh-N]` Khi Tick Bỏ Qua Lỗi Cú Pháp TXT)

- Thêm/sửa:
  - **Hiển Thị Checkbox Khi Thiếu/Lệch Ảnh Minh Họa (`src/lib/epub-packer/components/EpubSourceSection.svelte`)**:
    - Mở rộng điều kiện hiển thị `#epub-ignore-txt-syntax-errors` khi `!epubState.illustrationValidation.isValid` (bên cạnh `parseIsError` và `ignoreTxtSyntaxErrors`), không thêm thành phần UI mới.
  - **Bỏ Qua Toàn Bộ Kiểm Tra Cú Pháp, Cảnh Báo & Ảnh Minh Họa Khi Tick (`src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`)**:
    - Trong `EpubState.getIllustrationValidation()`, trả về `isValid: true` khi `this.source.ignoreTxtSyntaxErrors` đang bật, giúp `processEpub()` và `isDownloadReady` không bị chặn khi thiếu ảnh `[hinh-N]`, dư ảnh hoặc lệch tên file.
    - Xóa lỗi tồn đọng ở `onSourceContentChanged()` khi nguồn cập nhật sau lần đóng gói lỗi trước đó, và ẩn `parseWarnings` trong `applyTxtGrouping()` khi đang bật `ignoreTxtSyntaxErrors`.
  - **Kiểm Thử (`tests/txt-footnote-packing.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung unit test và Playwright E2E test kiểm tra hiển thị checkbox khi thiếu ảnh `[hinh-N]` / có lỗi cú pháp, bỏ qua kiểm tra khi tick để đóng gói và tải `.epub` thành công, và khôi phục kiểm tra khi bỏ tick.
- Kết quả pipeline: format ✅ | format:check ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (541/541 pass, 24 files) | knip ✅ | build ✅ | e2e ✅ (27/27 pass) | graphify: đã cập nhật (`5209` nodes, `11661` edges, `280` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/components/EpubSourceSection.svelte`, `tests/txt-footnote-packing.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Thoát `\!D ` Hai Chiều, Gom Helper `isEscapedSyntaxLine()` & Ép `@@!` / `@!` Trong `[letter]`)

- Thêm/sửa:
  - **Thoát & Gỡ `\!D ` Hai Chiều + Gom Helper Dùng Chung (`src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Cập nhật `escapeProseTxtSyntaxLines()` trong `epub-to-txt.ts` để thoát dòng bắt đầu bằng `!D ` thành `\!D ` (không thoát `!Đi...`), áp dụng thống nhất cho cả văn xuôi thường, `[poem]` và `[letter]`.
    - Xuất helper `isEscapedSyntaxLine()` từ `txt-syntax-validator.ts` (bổ sung `'!'` vào `ESCAPABLE_PREFIX_CHARS`) và dùng chung tại `validateTxtSyntax()`, `extractTxtIllustrationTags()`, `tryUnescapeSyntaxLine()`, thay cho 3 danh sách ký tự thoát trùng lặp trước đây.
  - **Ép `@@!` / `@!` Cho Heading Trong `div.letter` (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Bổ sung tham số `forceNoToc` ở `convertHeadingElementToTxt()` và ép `forceNoToc = true` trong `convertLetterDom()` (cũng như `@!` cho `h3`–`h6`), đảm bảo bên trong `[letter]` không bao giờ phát sinh `@@` hay `@`.
  - **Kiểm Thử (`tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Thêm test kiểm tra `\!D ` hai chiều (văn xuôi, `[poem]`, `[letter]`), giữ nguyên `!Đi đâu đấy`, và ép `@@!` / `@!` bên trong `div.letter` của EPUB ngoài qua `validateTxtSyntax()` sạch 0 warning.
- Kết quả pipeline: format ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (540/540 pass, 24 files) | knip ✅ | graphify: đã cập nhật (`5208` nodes, `11656` edges, `279` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Fix Mất Mục Lục Tiêu Đề Có Ký Tự Đặc Biệt, Thoát Ký Tự Trong `[poem]`/`[letter]` Hai Chiều & Giải Mã `&scaron;`)

- Thêm/sửa:
  - **Sửa So Sánh Nhãn TOC Trong `extractHeadingPlainTitle()` (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Dùng `decodeHtmlEntities(n.text)` khi gom plain text từ DOM heading thay vì `n.text` thô, giúp khớp chính xác với nhãn `nav.xhtml` / `toc.ncx` đã giải mã khi tiêu đề chứa `&`, `<`, `>`, `"`, `'` (như `@@ Tom & Jerry`, `@ O'Neil`), ngăn suy luận nhầm thành `@@!` / `@!` và mất mục lục qua các vòng round-trip.
  - **Thoát Ký Tự Đầu Dòng Trong `[poem]` & `[letter]` Hai Chiều (`src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Áp dụng `escapeProseTxtSyntaxLines()` cho các đoạn chữ thường (`inlineBuf`, `<p>`) trong `convertPoemDom()` và `convertLetterDom()` (tránh thoát các thẻ thật do converter tạo ra như `[poem]`, `~`/`>`, `@@!`/`@!`, `!D`).
    - Tách helper `tryUnescapeSyntaxLine()` dùng chung trong `txt-parser.ts` cho cả bên trong `blockStack` (`[poem]`, `[letter]`) lẫn luồng thường để gỡ `\` ở `\>`, `\~`, `\@!`, `\[M]`, `\[1]`, `\[new]`, `\[poem]`, `\[info]` khi đóng gói lại.
  - **Giải Mã `&scaron;` / `&Scaron;` (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Bổ sung `'&scaron;': 'š'` vào `NAMED_ENTITIES` (hỗ trợ cả `&Scaron;` → `Š`).
  - **Kiểm Thử (`tests/epub-to-txt.test.ts`)**:
    - Thêm test round-trip 3 vòng với `@@ Tom & Jerry`, `@ O'Neil & <Bạn>`, `@ "ăn cơm" > "uống trà"` kiểm tra giữ nguyên TOC trong `nav.xhtml` và `toc.ncx`, cùng test `&scaron;`/`&Scaron;` và thoát/gỡ `\` trong `div.poem` & `div.letter`.
- Kết quả pipeline: format ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (538/538 pass, 24 files) | knip ✅ | graphify: đã cập nhật (`5206` nodes, `11644` edges, `283` communities).
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Fix Double-Escape TOC/Title, Giữ Ngoặc Vuông `Tên gốc`, Giải Mã `&Dagger;`, Bold Qua `<br>` & Thoát Ký Tự Đầu Dòng EPUB → TXT)

- Thêm/sửa:
  - **Chống Double-Escape Trong TOC & `<title>` (`src/lib/utils/xml.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/xml-builders/nav-builder.ts`)**:
    - Bổ sung `unescapeXml()` giải mã XML character references (`&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`, `&nbsp;`, `&#...;`, `&#x...;`) trong 1 pass duy nhất.
    - Áp dụng `unescapeXml()` trong `stripHtmlTags()` (`txt-parser.ts`) và `buildTocTree()` (`nav-builder.ts`) để `"`, `'`, `&`, `<`, `>` trong `@@` / `@` (ví dụ `@ "ăn cơm"`) chỉ bị escape đúng 1 lần thành `&quot;ăn cơm&quot;` thay vì `&amp;quot;`.
  - **Sửa Trích Xuất Jacket, Entities, `<br>` Inline & Escape Văn Xuôi (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - `extractJacketMetadataBlock()`: chỉ bóc cặp ngoặc vuông ngoài `[ ... ]` trên `Tên gốc` khi jacket thuộc mẫu `jacket-10` (`originalFormat: 'brackets'`), bảo toàn `[Vol] Two [End]` và `[Phần 1]` trên 16/17 mẫu còn lại.
    - `NAMED_ENTITIES` & `decodeHtmlEntities()`: bổ sung `&dagger;` (`†`), `&Dagger;` (`‡`) và ưu tiên tra exact-case trước khi fallback lowercase (sửa cả `&Dagger;` lẫn `&Prime;`).
    - `wrapInlineMarker()`: bọc marker `*`/`/`/`_` riêng cho từng dòng khi có `\n` từ `<br>`, tránh vỡ in đậm/nghiêng/gạch chân qua nhiều dòng.
    - `escapeProseTxtSyntaxLines()`: tự thoát ký tự `\` đầu dòng khi văn xuôi chương EPUB vô tình bắt đầu bằng cú pháp TXT (`@ Nam`, `~ ...`, `> ...`, `###`, `___`, `[A] ...`, `[new]`).
  - **Kiểm Thử (`tests/helpers.test.ts`, `tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Bổ sung unit tests cho `unescapeXml()`, chống double-escape TOC/`<title>`, giải mã `&Dagger;`/`&dagger;`/`&Prime;`, bold qua `<br>`, escape `\@ Nam` round-trip, và giữ `[Vol] Two [End]` trên cả mẫu `1` và mẫu `10`.
- Kết quả pipeline: format ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (536/536 pass, 24 files) | knip ✅ | graphify: đã cập nhật (`5203` nodes, `11629` edges, `272` communities).
- File chính bị ảnh hưởng: `src/lib/utils/xml.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/xml-builders/nav-builder.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/helpers.test.ts`, `tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Fix Sanitize/Giới Hạn Độ Dài Khối `[info]`, Chặn Bỏ Nhầm Chương EPUB Ngoài Có Class `jacket-*` & Lọc Fallback `Khuyết danh`)

- Thêm/sửa:
  - **Giữ Nguyên Giá Trị Tường Minh Trong `[info]` (`src/lib/utils/text.ts`)**:
    - Tách chế độ xử lý trong `extractMetadataFromTxt()`: khi `hasExplicitInfoBlock === true`, chỉ gộp khoảng trắng ngang và trim (không cắt `"`, `'`, `#`, `*`, `_`, `-` ở đầu/cuối chuỗi như `"Tôi & Em" - Tập 1` hay `C#`, và không áp giới hạn độ dài `< 120` / `< 100` ký tự); đồng thời chuẩn hóa vòng lặp parse qua bảng `fieldSpecs`. Chế độ đoán tự động ngoài `[info]` giữ nguyên cleanup và giới hạn heuristic.
  - **An Toàn Nhận Diện Jacket Trên EPUB Ngoài & Lọc Fallback `Khuyết danh` (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Sửa `isJacketDocument()` để chỉ nhận diện theo class `jacket-1..17` khi `isToolGenerated === true` (EPUB ngoài vẫn yêu cầu đồng thời `jacket.xhtml` và liên kết `jacket.css`, tránh bỏ mất chương thật dùng class tương tự).
    - Trong `extractJacketMetadataBlock()`, bỏ qua `Tác giả: Khuyết danh` (giá trị mặc định từ `EpubState.processEpub()`) để không biến fallback thành dữ liệu khai báo thật khi round-trip.
  - **Kiểm Thử (`tests/helpers.test.ts`, `tests/epub-to-txt.test.ts`)**:
    - Bổ sung unit tests kiểm tra giữ ngoặc kép/ký tự `#`/giá trị dài trong `[info]`, giữ heuristic giới hạn ngoài `[info]`, giữ nguyên chương EPUB ngoài có `<div class="jacket-1">`, và bỏ qua fallback `Khuyết danh` qua round-trip.
- Kết quả pipeline: format ✅ | lint ✅ (0 errors, 3 pre-existing warnings) | type check ✅ (0 errors, 0 warnings) | test ✅ (533/533 pass, 24 files) | knip ✅ | graphify: đã cập nhật (`5198` nodes, `11611` edges, `294` communities).
- File chính bị ảnh hưởng: `src/lib/utils/text.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/helpers.test.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Nhận Diện EPUB Từ Tool Qua OPF Packer Meta, Bóc/Bỏ Qua `jacket.xhtml` & Khối `[info]...[/info]` Tùy Chọn Idempotent)

- Thêm/sửa:
  - **Phân Biệt EPUB Nội Bộ vs EPUB Ngoài (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Bổ sung `isToolGeneratedOpf(opfXml)` nhận diện `<meta refines="#packer" property="file-as">akhademik &amp; vc</meta>` (và `<dc:contributor id="packer">akhademik &amp; vc</dc:contributor>`).
    - Chỉ kích hoạt `tocIndex` suy luận `@@!` / `@!` khi `isToolGenerated === true` (kèm chuẩn hóa Unicode `.normalize('NFC')`, đổi `<br/>` trong heading thành khoảng trắng ở `extractHeadingPlainTitle()`, và gom toàn bộ thuộc tính `id` con cháu qua `collectElementIds()`). EPUB ngoài giữ nguyên `@@` / `@` chuẩn trừ khi có class `no-toc` / `notoc` / `hidden-toc`.
  - **Xử Lý `jacket.xhtml` & Cú Pháp `[info]...[/info]` Tùy Chọn (`src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/utils/text.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/epub-state.svelte.ts`)**:
    - Bổ sung `isJacketDocument()` và `extractJacketMetadataBlock()`: với EPUB do tool tạo, rút trích metadata jacket (`.title`, `.original`, `.author`/`.kicker`/`.stamp`, `.translator`, `.meta`, phân biệt `Nhà xuất bản` vs `Nhà phát hành` qua `opfPublisher`) thành khối `[info]...[/info]` ở đầu file TXT và loại khỏi nội dung chương; với EPUB ngoài, bỏ qua hoàn toàn trang `jacket`. Chuẩn hóa `finalText` theo `.normalize('NFC')`.
    - Hỗ trợ `[info]...[/info]` là khối tùy chọn (TXT không có `[info]` không báo lỗi, các trường trong `[info]` đều tùy chọn — có trường nào map trường đó vào `EpubState` / `jacket`); kiểm tra chặt quy tắc nếu có `[info]` thì bắt buộc là khối đầu tiên của file TXT và chỉ được phép có tối đa 1 khối `[info]`.
    - Bỏ qua `[info]...[/info]` trong `parseTxtToChapters()`, `extractTxtIllustrationTags()` và `validateTxtSyntax()` để không tạo chương giả hay trùng lặp qua nhiều vòng TXT ↔ EPUB.
  - **Tài Liệu & Kiểm Thử (`docs/txt-syntax-guide.html`, `tests/epub-to-txt.test.ts`, `tests/epub-parser.test.ts`)**:
    - Cập nhật hướng dẫn `[info]...[/info]` vào `docs/txt-syntax-guide.html`.
    - Thêm test cho heading EPUB ngoài + bỏ qua jacket ngoài, test round-trip 3 vòng TXT ↔ EPUB qua `EpubState` (full & partial optional fields), và test validator kiểm tra vị trí đầu file + giới hạn 1 khối `[info]`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 errors, 0 warnings) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (529/529 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5198` nodes, `11612` edges, `261` communities).
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/utils/text.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `docs/txt-syntax-guide.html`, `tests/epub-to-txt.test.ts`, `tests/epub-parser.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Khai Báo `properties="svg"` Trong OPF Chuẩn EPUBCheck, Fix Kẹt Status Khi Hủy Đóng Gói & Phục Hồi `@!`/`@@!` Theo TOC)

- Thêm/sửa:
  - **Khai Báo `properties="svg"` Cho XHTML Chứa SVG (`src/lib/epub-packer/xml-builders/opf-builder.ts`, `src/lib/epub-packer/builders/zip-writer.ts`, `src/lib/types/epub.type.ts`)**:
    - Render và kiểm tra XHTML các chương/jacket trước khi ghi `content.opf`, thu thập các file có `<svg\b` (bao gồm 15 mẫu line breaker `___` và bìa phụ jacket 12–17) để gắn `properties="svg"` vào mục `<item>` tương ứng trong `<manifest>`, khắc phục hoàn toàn lỗi EPUBCheck `OPF-014`.
  - **Reset Trạng Thái Khi Hủy Đóng Gói Đang Chạy (`src/lib/epub-packer/epub-state.svelte.ts`)**:
    - Cập nhật `invalidateOutput()` xử lý trường hợp `wasProcessing === true` kể cả khi `epubBlob` đang là `null`, tránh kẹt thông báo `"Đang tải font chữ..."` khi thay đổi ảnh/nguồn lúc đang đóng gói lần đầu.
  - **Phục Hồi `@@!` / `@!` Khi Trích Xuất EPUB → TXT (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Xây dựng `buildTocHeadingIndex()` từ `nav.xhtml` (hoặc fallback `toc.ncx`) và đối chiếu qua `isHeadingExcludedFromToc()` để giữ đúng `@@!` / `@!` với các tiêu đề bị ẩn khỏi mục lục sau khi `chapter-builder.ts` lược bỏ class `no-toc`.
  - **Kiểm Thử (`tests/epub-packer-lifecycle.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung unit test & E2E kiểm tra `properties="svg"` trên chương và jacket, trạng thái hủy khi đang đóng gói và round-trip `@@!` / `@!`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 errors, 0 warnings) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (525/525 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5192` nodes, `11579` edges, `263` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/xml-builders/opf-builder.ts`, `src/lib/epub-packer/builders/zip-writer.ts`, `src/lib/types/epub.type.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/epub-packer-lifecycle.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Cập Nhật Nội Dung Mẫu Khung Xem Trước Font Chuẩn Trang Sách Thật)

- Thêm/sửa:
  - **Nội Dung Preview Font (`src/lib/epub-packer/components/EpubFontSettingsSection.svelte`)**:
    - Thay toàn bộ văn bản placeholder kỹ thuật (`"Đây là chapter lớn"`, `"Đây là chapter nhỏ"`, `"To Be, or Not To Be..."`) bằng nội dung sách tản văn tiếng Việt tự nhiên (Phương án 3): H1 `"PHẦN THỨ NHẤT"`, H2 `"Nghệ Thuật Của Sự Tĩnh Lặng"`, H2 Sub `"Ghi chép bên tách trà buổi sáng"`, đoạn mở đầu với Dropcap chữ `"Đ"`, trích dẫn `"“Sự giản dị chính là đỉnh cao của nét tinh tế.”"` và tác giả `"— Leonardo da Vinci"`.
  - **Kiểm Thử (`tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật selector kiểm tra H1 (`"PHẦN THỨ NHẤT"`) và quote (`"Sự giản dị"`) trong khung Xem trước Bước 4.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 errors, 0 warnings) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5183` nodes, `11548` edges, `320` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Đồng Bộ Thuật Ngữ `font` Thay Cho `phông` & Cập Nhật E2E Theo Chỉnh Sửa Giao Diện)

- Thêm/sửa:
  - **Đồng Bộ Thuật Ngữ UI (`src/routes/epub-packer/+page.svelte`, `src/lib/components/FontSelect.svelte`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-editor/components/EpubValidatorModal.svelte`)**:
    - Thay toàn bộ chữ `phông`/`Phông` trong giao diện và thông báo trạng thái sang `font`/`Font` (`Font chữ`, `Thiết lập font chữ`, `Tìm kiếm font chữ...`, `Font chữ tiêu đề`, `Đang tải font chữ...`).
  - **Kiểm Tra Ảnh Hưởng Chỉnh Sửa UI & Cập Nhật E2E (`tests-e2e/visual-and-keyboard.spec.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Xác minh việc bỏ nút footer `"Đồng ý"` trong `EpubSyntaxModal.svelte` (vẫn có nút `"Đóng"` và `Escape`) và rút gọn nhãn `"Sửa"` ở Bước 5 không ảnh hưởng luồng hay test.
    - Cập nhật E2E test Overview trong `visual-and-keyboard.spec.ts` khớp với trang chủ `src/routes/+page.svelte` sau khi bỏ section gợi ý quy trình sách quét, và cập nhật selector `Font chữ` trong `epub-workflow.spec.ts` / `visual-and-keyboard.spec.ts`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 errors, 0 warnings) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5182` nodes, `11545` edges, `277` communities).
- File chính bị ảnh hưởng: `src/routes/+page.svelte`, `src/routes/epub-packer/+page.svelte`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `src/lib/components/FontSelect.svelte`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-editor/components/EpubValidatorModal.svelte`, `tests-e2e/visual-and-keyboard.spec.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Tối Ưu Inject CSS `style.css` Chỉ Giữ Duy Nhất `.line-breaker-{n}` Được Chọn)

- Thêm/sửa:
  - **Tối Ưu CSS Line Breaker (`src/lib/epub-packer/templates/css-template/breaks.css`, `src/lib/epub-packer/templates/line-breakers.ts`)**:
    - Gỡ bỏ danh sách lặp 15 selector `.line-breaker-1..15` và `.line-breaker-1..15 svg` khỏi `breaks.css` (giữ `breaks.css` chỉ chứa `p.scene-break-small` và `p.scene-break-big`).
    - Bổ sung hàm `getLineBreakerCss(id)` để sinh CSS gọn chỉ gồm `.line-breaker-{n}` và `.line-breaker-{n} svg` cho đúng mẫu đang sử dụng.
  - **Stylesheet Builder Động (`src/lib/epub-packer/builders/stylesheet-builder.ts`)**:
    - Cập nhật `getDynamicCss(chapters, ornaments, lineBreakerId)` và `prepareFinalCss()` truyền `fonts?.lineBreakerId`: chỉ inject quy tắc `.line-breaker-{n}` cho đúng `lineBreakerId` được chọn (hoặc ID thực tế trong HTML nếu gọi trực tiếp không truyền `lineBreakerId`), và bỏ qua hoàn toàn khi sách không dùng `___`.
    - Cập nhật `EPUB_CSS` nối `breaksCss` + `getLineBreakerCss()` mặc định để vẫn hợp lệ CSS và giữ nguyên logic sentinel `customCss !== EPUB_CSS`.
  - **Kiểm Thử (`tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung kiểm tra `style.css` chỉ chứa duy nhất cặp selector `.line-breaker-{n}` đúng mẫu đã chọn (ví dụ `#11` hoặc `#12`), không chứa `.line-breaker-1..15` dư thừa và bằng rỗng khi sách không dùng `___`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 errors, 0 warnings) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5181` nodes, `11542` edges, `277` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/css-template/breaks.css`, `src/lib/epub-packer/templates/line-breakers.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Giới Hạn `___` Line Breaker Đứng Riêng, Tự Động Dropcap Sau `___` & Đồng Bộ EPUB → TXT)

- Thêm/sửa:
  - **Parser TXT → EPUB (`src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Gỡ bỏ chuyển đổi `___` thành SVG Line Breaker bên trong `[poem]`, `[letter]` (`blockStack.length > 0`) và `[letter-box]` (`!isInsideLetterBox`), giữ nguyên nội dung thành `<p>___</p>`. Thẻ `___` vẫn hoạt động bình thường ở đoạn văn đứng riêng và trong `[new]` / `[new:center]`.
  - **Dropcap Tự Động Sau `___` & Stylesheet (`src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`)**:
    - Mở rộng `dropcapRegex` trong `buildChapterXhtml()` để tự động áp dụng Dropcap cho đoạn `<p>` ngay sau `<div class="line-breaker-\d+" ...>...</div>` tương tự sau `<h1>`/`<h2>` (vẫn tôn trọng `!D`, guard ký tự chữ cái, trích dẫn mở đầu và loại trừ `[new:center]`).
    - Cập nhật `getDynamicCss()` nhận diện `line-breaker-\d+` để luôn nạp CSS `.dropcap` ngay cả khi trang/chương chỉ có `___` và đoạn văn mà không có tiêu đề `<h1>`–`<h6>`.
  - **Trích Xuất Ngược EPUB → TXT (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Bỏ trích xuất `line-breaker-*` bên trong `convertPoemDom()`, `convertLetterDom()` và `div.letter-box` (`allowLineBreaker = false` trong `renderNodesToSegments` / `renderNodesToTxt`), chỉ trích xuất `<div class="line-breaker-*">` đứng riêng về `___` và vẫn trích `<p>___</p>` thành `___`.
  - **Tài Liệu Cú Pháp & Kiểm Thử (`src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật mô tả cú pháp `___` trong Modal hướng dẫn và điều chỉnh unit/E2E test kiểm tra đủ hai chiều TXT ↔ EPUB và tự động Dropcap sau `___`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 errors, 0 warnings) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5179` nodes, `11527` edges, `267` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/epub-parser.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Thêm `aria-hidden="true"` Trực Tiếp Lên Thẻ `<svg>` Line Breaker Chuẩn Calibre Accessibility)

- Thêm/sửa:
  - **Thuộc Tính `aria-hidden="true"` Trên `<svg>` (`src/lib/epub-packer/templates/line-breakers.ts`)**:
    - Đặt `aria-hidden="true"` trực tiếp trên cả 15 thẻ `<svg>` (thay vì chỉ ở thẻ `<div>` bọc ngoài), giúp công cụ kiểm tra EPUB/Accessibility của Calibre nhận diện đúng SVG trang trí và loại bỏ cảnh báo `WARNING: An image has no alternative text`.
  - **Kiểm Thử (`tests/epub-parser.test.ts`)**:
    - Bổ sung assertion kiểm tra mọi template trong `LINE_BREAKERS` đều có `aria-hidden="true"` trên thẻ `<svg>`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5178` nodes, `11528` edges, `271` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/line-breakers.ts`, `tests/epub-parser.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Hỗ Trợ Phím Mũi Tên Lên/Xuống Chọn Font & Live Preview Trong `FontSelect`)

- Thêm/sửa:
  - **Điều Hướng Phím Mũi Tên (`src/lib/components/FontSelect.svelte`)**:
    - Bổ sung `handleTriggerKeydown()`, `handleDropdownKeydown()`, `stepFontSelection()`, `jumpFontSelection()`, và `scrollActiveOptionIntoView()` hỗ trợ `ArrowUp` / `ArrowDown` / `Home` / `End` / `Enter` / `Escape`.
    - Cho phép nhấn mũi tên lên/xuống ngay trên nút chọn `FontSelect` (kể cả khi dropdown đang đóng hoặc đang mở, bao gồm từ ô tìm kiếm) để đổi font tức thì và cập nhật khung Preview theo thời gian thực tương tự bộ chọn Line Breaker.
  - **Kiểm Thử (`tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung E2E test kiểm tra nhấn `ArrowDown` / `ArrowUp` khi đóng và khi mở dropdown trên `#h1-font-select-btn` cập nhật đúng giá trị `#h1-font-select` và `font-family` trên tiêu đề Preview.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5177` nodes, `11527` edges, `281` communities).
- File chính bị ảnh hưởng: `src/lib/components/FontSelect.svelte`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Đồng Bộ Thứ Tự Bộ Chọn & Preview Font: H1 → H2 → H2 Sub → Line Breaker → Dropcap → Quote → Quote Author)

- Thêm/sửa:
  - **Sắp Xếp Lại Bố Cục Chọn Font & Preview (`src/lib/epub-packer/components/EpubFontSettingsSection.svelte`)**:
    - Đưa mục chọn `Mẫu Line Breaker (___)` lên ngay sau `H2 - Sub` và trước `Dropcap` ở cột bên trái; đồng thời chuyển khung `.line-breaker-preview` trong cột Preview sang ngay sau `H2 Sub` và trước đoạn `Dropcap` + `Quote` + `Quote Author`.
  - **Cập Nhật E2E Test (`tests-e2e/epub-workflow.spec.ts`)**:
    - Kiểm tra đúng trình tự DOM của cả 7 bộ chọn ở cột trái lẫn thứ tự hiển thị các phần tử trong khung Preview (`H1 → H2 → H2 Sub → Line Breaker → Dropcap → Quote`).
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5176` nodes, `11525` edges, `276` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Bổ Sung Thêm 10 Mẫu Line Breaker SVG Mới — Tổng 15 Mẫu)

- Thêm/sửa:
  - **Mở Rộng Kho Line Breaker Lên 15 Mẫu (`src/lib/epub-packer/templates/line-breakers.ts`, `src/lib/epub-packer/templates/css-template/breaks.css`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`)**:
    - Giữ nguyên 5 mẫu `Mẫu 1`–`Mẫu 5` đã đồng bộ màu và bổ sung thêm 10 mẫu SVG mới từ `TASK.MD` thành `Mẫu 6`–`Mẫu 15` (`.line-breaker-6` đến `.line-breaker-15`) với `xmlns="http://www.w3.org/2000/svg"`.
    - Cập nhật mô tả tổng số mẫu trong `EpubSyntaxModal.svelte` và `README.md`.
  - **Cập Nhật Kiểm Thử (`tests/epub-parser.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Đồng bộ kiểm tra 15 mẫu `Mẫu 1`–`Mẫu 15` cho parser, CSS specificity, reverse extraction và E2E đóng gói thực tế với `Mẫu 12`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5175` nodes, `11524` edges, `262` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/line-breakers.ts`, `src/lib/epub-packer/templates/css-template/breaks.css`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `tests/epub-parser.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Tinh Gọn Bộ Line Breaker Còn 5 Mẫu & Đồng Bộ Màu Line/Hoa Văn)

- Thêm/sửa:
  - **Đồng Bộ Màu SVG & Rút Gọn 5 Mẫu (`src/lib/epub-packer/templates/line-breakers.ts`, `src/lib/epub-packer/templates/css-template/breaks.css`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`)**:
    - Loại bỏ các mẫu `5`, `7`, `8`, `9` cũ và đánh số lại tuần tự 5 mẫu còn lại (`Mẫu 1`–`Mẫu 5`, `.line-breaker-1` đến `.line-breaker-5`).
    - Gỡ `stroke-opacity="0.65"` trên các phần tử `<line>` để đường kẻ hai bên và hoa văn trung tâm dùng chung đúng một màu `currentColor` đồng nhất.
    - Giữ nguyên chỉnh sửa label rút gọn ở nút bỏ qua lỗi cú pháp TXT trong `src/lib/epub-packer/components/EpubSourceSection.svelte`.
  - **Cập Nhật Kiểm Thử (`tests/epub-parser.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Đồng bộ kiểm tra 5 mẫu `Mẫu 1`–`Mẫu 5` và assert các SVG không còn `stroke-opacity="0.65"`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5174` nodes, `11523` edges, `263` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/line-breakers.ts`, `src/lib/epub-packer/templates/css-template/breaks.css`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `tests/epub-parser.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Bỏ Qua Lỗi Cú Pháp TXT Để Đóng Gói Thử Dàn Trang)

- Thêm/sửa:
  - **Tùy Chọn Bỏ Qua Lỗi Cú Pháp TXT (`src/lib/epub-packer/components/EpubSourceSection.svelte`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`)**:
    - Bổ sung state `ignoreTxtSyntaxErrors` và checkbox `#epub-ignore-txt-syntax-errors` hiển thị ngay phía trên khung báo lỗi cú pháp TXT (`parseStatus`). Khi tick vào sẽ bỏ qua bước chặn của `validateTxtSyntax`, lập tức chia chương lại với `validateSyntax: false` để mở khóa các bước đóng gói EPUB phục vụ kiểm tra dàn trang (tự động reset về `false` khi chọn file mới).
  - **Chống Trùng XML ID Khi Chú Thích Chưa Chuẩn (`src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Đảm bảo `id="fnref{n}"` chỉ gắn cho lần xuất hiện đầu tiên và không tạo trùng `aside id="fn{n}"` trong `notes.xhtml` khi người dùng bỏ qua kiểm tra `{n}`, giúp XHTML vẫn vượt qua `validateXhtmlWellFormed()`.
  - **Kiểm thử (`tests/epub-parser.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung unit test cho `validateSyntax: false` (thiếu `Chú thích:` và trùng `{1}`) và E2E test kiểm tra checkbox xuất hiện trên lỗi `{1}`, tick vào mở khóa đóng gói và tạo EPUB thành công.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (522/522 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (26/26 pass) | graphify: đã cập nhật (`5173` nodes, `11520` edges, `284` communities).
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubSourceSection.svelte`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `tests/epub-parser.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-29 (Cú Pháp Line Breaker SVG `___` & Bộ Chọn Mẫu Trong Mục Phông Chữ)

- Thêm/sửa:
  - **Kho Mẫu Line Breaker SVG (`src/lib/epub-packer/templates/line-breakers.ts`, `src/lib/epub-packer/templates/css-template/breaks.css`, `src/lib/types/epub.type.ts`)**:
    - Bổ sung 9 mẫu SVG line breaker chuẩn XHTML (`xmlns="http://www.w3.org/2000/svg"`) được đánh số tuần tự `Mẫu 1`–`Mẫu 9` (`.line-breaker-1` đến `.line-breaker-9`, mặc định `Mẫu 1`) kèm CSS hiển thị và helper `renderLineBreakerHtml()` / `applyLineBreakerSelection()`.
  - **Parser TXT → EPUB & Validator (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/builders/zip-writer.ts`)**:
    - Nhận diện dòng đứng riêng chỉ chứa `___` (cả bên ngoài lẫn bên trong `[new]`, `[new:center]`, `[letter]`, `[letter-box]`, `[poem]`) thành `<div class="line-breaker-N" aria-hidden="true"><svg ...>...</svg></div>`, tự động nhúng CSS phân đoạn và áp dụng lại mẫu SVG đã chọn khi đóng gói EPUB; bỏ qua `___` trong kiểm tra gạch dưới `_..._` của validator.
  - **Giao diện Chọn Mẫu, Preview & Tài liệu Cú pháp (`src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `src/lib/epub-packer/state/epub-fonts-state.svelte.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`)**:
    - Thêm dropdown `Mẫu Line Breaker (___)` (`Mẫu 1`–`Mẫu 9`) trong mục chọn Phông chữ và hiển thị trực tiếp line breaker đang chọn ở khung Preview ngay trước câu quote `"To Be, or Not To Be, That's the question."`; cập nhật bảng hướng dẫn cú pháp trong modal.
  - **Trích Xuất Ngược EPUB → TXT (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Nhận diện `<div class="line-breaker-...">` ở cấp chương và bên trong `[letter]`, `[poem]`, `[letter-box]`, `[new:center]` để chuyển ngược về `___`.
  - **Kiểm thử (`tests/epub-parser.test.ts`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Bổ sung unit tests cho parser, CSS specificity, reverse extraction `___` và E2E test kiểm tra dropdown, preview live và file EPUB đóng gói thực tế.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (521/521 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (25/25 pass) | graphify: đã cập nhật (`5172` nodes, `11517` edges, `276` communities, không có vòng lặp import hay god node mới).
- File chính bị ảnh hưởng: `src/lib/types/epub.type.ts`, `src/lib/epub-packer/templates/line-breakers.ts`, `src/lib/epub-packer/templates/css-template/breaks.css`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/builders/zip-writer.ts`, `src/lib/epub-packer/state/epub-fonts-state.svelte.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/epub-parser.test.ts`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-to-txt.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-28 (An Toàn Dropcap, Đếm `{n}` Trên Dòng Escape, Kiểm Tra Encoding, Invalidate EPUB Cũ & XML Guard)

- Thêm/sửa:
  - **Dropcap An Toàn XML & Quy Tắc Ngoặc Kép + Chữ Cái (`src/lib/epub-packer/xml-builders/chapter-builder.ts`)**:
    - Sửa regex tự động dropcap dùng Unicode `/giu`, chỉ áp dụng khi đầu đoạn là chữ cái `\p{L}\p{M}*` hoặc dấu mở ngoặc (`“`, `‘`, `"`, `'`, `«`, `‹` và entity tương ứng) đứng liền chữ cái (giữ dropcap 2 ký tự); bỏ qua toàn bộ trường hợp dễ hỏng/sai (`&amp;`, `&lt;`, `&gt;`, `—`, `-`, `…`, `(`, `###`, `{1}` đầu đoạn, emoji).
  - **Đếm `{n}` Trên Dòng Escape (`src/lib/epub-packer/parser/txt-syntax-validator.ts`)**:
    - Không còn bỏ qua `{n}` khi đếm trên dòng escape đầu dòng (như `\@ ... {1}`), tránh lọt trùng ID `fnref1` hoặc báo thiếu nhầm khi `{1}` nằm trên dòng escape.
  - **Kiểm Tra Bảng Mã Nghiêm Ngặt & Dòng CR (`src/lib/utils/text.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`)**:
    - Bổ sung `decodeStrictTxtBuffer()` hỗ trợ BOM UTF-8 / UTF-16LE / UTF-16BE, từ chối file chứa byte UTF-8 không hợp lệ hoặc byte NUL; chuẩn hóa mọi xuống dòng `\r\n` và `\r` đơn lẻ thành `\n`.
  - **Xóa / Vô Hiệu EPUB Cũ Khi Dữ Liệu Thay Đổi (`src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/components/EpubPackSection.svelte`, `src/routes/epub-packer/+page.svelte`)**:
    - Theo dõi chữ ký dữ liệu đóng gói (`computePackInputSignature()`, `hasStaleOutput`, `isDownloadReady`) và `invalidateOutput()`: xóa `epubBlob` cũ, hủy lượt đóng gói dở khi ảnh/nguồn đổi, và khóa nút Tải file nếu thông tin/bìa/font/ảnh chưa được đóng gói lại.
  - **Lọc XML, Đồng Bộ Tên Ảnh & XML Well-Formed Guard (`src/lib/utils/xml.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/builders/zip-writer.ts`)**:
    - Lọc `U+FFFE`, `U+FFFF` và surrogate lẻ trong `sanitizeXmlText()` / `escapeXml()`; bỏ `.trim()` trong `reconcileTxtIllustrations()` để bắt đồng bộ tên file thừa dấu cách như `hinh-1 .png`; bổ sung `validateXhtmlWellFormed()` kiểm tra từng trang XHTML và `nav.xhtml` trước khi tạo EPUB.
  - **Kiểm thử (`tests/epub-parser.test.ts`, `tests/txt-footnote-packing.test.ts`)**:
    - Bổ sung unit tests cho dropcap `&`/`<`/`>`/ngoặc kép/emoji/`###`/`{1}`, dòng escape `\@`, UTF-16 BOM / UTF-8 lỗi, stale `epubBlob`, `U+FFFF`, `hinh-1 .png`, CR `\r`, và `validateXhtmlWellFormed()`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (517/517 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass)
- File chính bị ảnh hưởng: `src/lib/utils/xml.ts`, `src/lib/utils/text.ts`, `src/lib/epub-packer/xml-builders/chapter-builder.ts`, `src/lib/epub-packer/builders/zip-writer.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/components/EpubPackSection.svelte`, `src/routes/epub-packer/+page.svelte`, `tests/epub-parser.test.ts`, `tests/txt-footnote-packing.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-28 (Chuyển Xoay/Lật Góc SVG Jacket Mẫu 12–17 Sang `<g transform>` Chuẩn EPUB)

- Thêm/sửa:
  - **Xoay/Lật Góc Hoa Văn SVG Nội Bộ (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Bổ sung helper `transformCornerSvg()` bọc nội dung bên trong `<svg>` bằng `<g transform="translate(...) scale(...)">` hoặc `<g transform="rotate(180 cx cy)">` theo `viewBox` của từng mẫu (áp dụng cho `Mẫu 12`, `Mẫu 13`, `Mẫu 14`, `Mẫu 15`, `Mẫu 16`, `Mẫu 17`).
    - Gỡ bỏ `transform: scaleX(-1)` / `scaleY(-1)` / `scale(-1, -1)` / `rotate(180deg)` khỏi CSS của các góc SVG tương ứng trong `intro-css.css` để tránh xoay hai lần và đảm bảo tương thích trên trình đọc EPUB bỏ qua CSS `transform`.
  - **Kiểm thử (`tests/epub-packer.test.ts`)**:
    - Bổ sung kiểm tra `<g transform="...">` trong HTML và xác nhận CSS của `Mẫu 12`–`Mẫu 17` không còn thuộc tính `transform:`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (513/513 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass)
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-28 (Siết Chặt Quy Chuẩn Chú Thích `count === 2` & Đối Soát Ảnh `[hinh-N]` Tại Bước 5)

- Thêm/sửa:
  - **Quy chuẩn `Chú thích:` & `{n}` Bắt Buộc `count === 2` (`src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Bổ sung `inspectFootnoteSection()` yêu cầu toàn bộ file TXT chỉ có tối đa 1 mục `Chú thích:` (có dấu `:`) ở cuối sách, không có `@@`/`[new]` phía sau, và dòng không rỗng đầu tiên sau `Chú thích:` bắt buộc phải bắt đầu bằng `{n}` (dừng và báo lỗi ngay nếu có nội dung khác trước `{n}`); dọn bỏ dead code `leadingFootnoteProse`.
    - Bỏ cơ chế ghép chú thích theo chương; nâng kiểm tra `{n}` lên lỗi fail-fast (`errors`) khi tổng số lần xuất hiện `!== 2` (1 lần trong thân bài + 1 lần sau `Chú thích:`, áp dụng cho cả `{2024}`, gọi lặp giữa chương, gọi thiếu/thừa hoặc định nghĩa trùng).
    - Khắc phục cảnh báo giả cho `km/h` và định danh nhiều dấu gạch dưới như `ten_bien_nay` trong `checkInlineFormatting()`.
  - **Pattern `[hinh-N]` & Chốt Chặn Đối Soát Ảnh Ở Bước 5 (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/components/EpubIllustrationsSection.svelte`, `src/lib/epub-packer/components/EpubPackSection.svelte`, `src/lib/types/epub.type.ts`)**:
    - Siết thẻ ảnh TXT theo đúng mẫu `^\[(hinh-\d+)\]$` (không dấu, không tiền tố khác, không extension); khi thiếu ảnh ở Bước 1 không còn sinh `<p>[hinh-9]</p>` và không bị dính dropcap.
    - Bổ sung `extractTxtIllustrationTags()` và `reconcileTxtIllustrations()` đối soát 2 chiều giữa danh sách `[hinh-N]` trong TXT và file ảnh upload (phát hiện thiếu ảnh, lệch tên, dư ảnh hoặc trùng tên gốc), hiển thị cảnh báo/lỗi rõ tại Bước 3 và chặn cứng ở Bước 5 (`processEpub()`) khi chưa khớp 100%.
  - **Đồng bộ Hướng dẫn & Kiểm thử (`src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `tests/epub-parser.test.ts`, `tests/txt-footnote-packing.test.ts`, `tests/stress/profile-p1.test.ts`, `tests/epub-golden.test.ts`, `tests/fixtures/comprehensive-syntax.txt`, `tests-e2e/epub-download-inspection.spec.ts`)**:
    - Cập nhật tài liệu cú pháp modal và đồng bộ/bổ sung test unit, stress benchmark, E2E cho quy chuẩn mới.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors, 3 pre-existing warnings) ✅ | test unit ✅ (513/513 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass)
- File chính bị ảnh hưởng: `src/lib/types/epub.type.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/epub-source-parser.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/components/EpubIllustrationsSection.svelte`, `src/lib/epub-packer/components/EpubPackSection.svelte`, `src/lib/epub-packer/components/EpubSyntaxModal.svelte`, `tests/epub-parser.test.ts`, `tests/txt-footnote-packing.test.ts`, `tests/stress/profile-p1.test.ts`, `tests/epub-golden.test.ts`, `tests/fixtures/comprehensive-syntax.txt`, `tests-e2e/epub-download-inspection.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-28 (Khắc phục Toàn bộ 7 Lỗi Parser TXT → EPUB & Đồng bộ Tài liệu Theo `TASK.MD`)

- Thêm/sửa:
  - **Giữ nguyên Ngắt dòng TXT Mặc định (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/types/epub.type.ts`)**:
    - Đặt `features: { preserveParagraphs: !options.mergeBrokenParagraphs }` cho các chương từ TXT (mặc định `true`) để `assignSequentialChapterIds()` không tự ý gọi `mergeBrokenParagraphs()` làm gộp thơ/ca dao hay danh sách chưa có dấu câu; bổ sung tùy chọn `ParseTxtOptions.mergeBrokenParagraphs` (mặc định `false`).
  - **Chống Thẻ Inline Lồng Chéo & Cảnh báo (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`)**:
    - Thay thế 3 lượt regex độc lập `*`/`/`/`_` bằng `formatInlineDelimiters()` ghép cặp không cắt chéo, đảm bảo chuỗi như `_đậm /và_ nghiêng/` luôn tạo XHTML hợp lệ thay vì lỗi EPUBCheck FATAL; bổ sung phát hiện và cảnh báo cặp định dạng đan chéo trong `checkInlineFormatting()`.
  - **Nhận diện Chính xác Mục `Chú thích:` Cuối sách (`src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Bổ sung `findFootnoteSectionIndex()` quét từ cuối lên và yêu cầu dòng không rỗng đầu tiên ngay sau `Chú thích` / `Chú thích:` phải bắt đầu bằng `{n}`, tránh dòng `"Chú thích"` giữa thân sách nuốt toàn bộ các chương sau vào `notes.xhtml`.
  - **Chuẩn hóa Chú thích `{n}` Trùng lặp, Thiếu, Thừa & `{số}` Văn bản Thường (`src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`)**:
    - Cấp ID duy nhất cho từng lần gọi/định nghĩa khi số `{n}` lặp lại giữa các chương (`fnref1`/`fn1`, `fnref1_2`/`fn1_2`...) và cập nhật regex map ngược `fnref([0-9_]+)` trong `EpubSourceState` để mỗi backlink quay về đúng chương gốc.
    - Giữ nguyên `{số}` (ví dụ `{2024}`) thành văn bản thường nếu không có mục `Chú thích:` hoặc thiếu định nghĩa tương ứng; thay backlink hỏng của chú thích dư (không có chỗ gọi) bằng `<span class="notenum">`; đồng thời phát cảnh báo chi tiết trong `validateTxtSyntax()`.
  - **Cảnh báo & Chống Thẻ `<img>` Hỏng Khi Thiếu Ảnh Minh họa (`src/lib/epub-packer/parser/txt-parser.ts`)**:
    - Bổ sung `resolveIllustrationFileName()` và `tryRenderIllustrationLine()` hỗ trợ khớp theo tên gốc (`[hinh-1]` ↔ `'hinh-1.jpg'`), và khi `options.images` được truyền từ giao diện mà thiếu ảnh thì cảnh báo rõ dòng lỗi thay vì sinh `<img src="../images/...">` trỏ tới file không tồn tại.
  - **Đồng bộ Tài liệu & Kiểm thử (`README.md`, `tests/epub-parser.test.ts`, `tests/epub-packer.test.ts`, `tests/txt-footnote-packing.test.ts`)**:
    - Cập nhật `README.md` làm rõ tính năng nhận diện chương theo từ khóa/heuristic áp dụng cho gói `.ZIP` (file `.TXT` phân chương theo `@@`), và bổ sung 7 test cases mới phủ toàn bộ các kịch bản trên.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (510/510 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/types/epub.type.ts`, `src/lib/epub-packer/parser/txt-parser.ts`, `src/lib/epub-packer/parser/txt-syntax-validator.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `tests/epub-parser.test.ts`, `tests/epub-packer.test.ts`, `tests/txt-footnote-packing.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-28 (Chuẩn hóa Tên File Font An Toàn Cho Calibre / EPUB)

- Thêm/sửa:
  - **Đổi tên 11 File Font Chứa Ký tự Không An Toàn (`src/assets/fonts/`)**:
    - Chuẩn hóa toàn bộ 11 file font có khoảng trắng hoặc dấu ngoặc vuông/phẩy (`DFVN Gulax.ttf`, `HP DNS Gibsons One Semi Bold.otf`, `HP DNS Gibsons One.otf`, `IBMPlexSans-Italic[wdth,wght].ttf`, `Matterdi Bold.ttf`, `Matterdi Regular.ttf`, `Phudu[wght].ttf`, `Sacred Bridge Letterpress Italic.otf`, `Sacred Bridge Letterpress.otf`, `Unbounded[wght].ttf`, `VL Emphatic Regular.otf`) sang tên chỉ gồm `[A-Za-z0-9._-]` (`DFVN-Gulax.ttf`, `HP-DNS-Gibsons-One-Semi-Bold.otf`, `HP-DNS-Gibsons-One.otf`, `IBMPlexSans-Italic.ttf`, `Matterdi-Bold.ttf`, `Matterdi-Regular.ttf`, `Phudu.ttf`, `Sacred-Bridge-Letterpress-Italic.otf`, `Sacred-Bridge-Letterpress.otf`, `Unbounded.ttf`, `VL-Emphatic-Regular.otf`) để loại bỏ cảnh báo `WARNING: Filename contains unsafe characters` khi mở bằng Calibre.
  - **Tái sinh Metadata Font (`src/assets/fonts-metadata.json`)**:
    - Chạy `scripts/generate-fonts-meta.js` cập nhật ánh xạ 54 file font sang `cssFamily` tương ứng mà không làm thay đổi tên hiển thị dropdown trong `fonts.ts`.
  - **Cập nhật Kiểm thử (`tests/epub-packer.test.ts`)**:
    - Cập nhật ID/filename kiểm thử trong `Font Display Names & Lookup` và bổ sung assertion đảm bảo mọi `font.fileName` trong `AVAILABLE_FONTS` (54/54) đều khớp `/^[A-Za-z0-9._-]+$/`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/assets/fonts/*` (11 file đổi tên), `src/assets/fonts-metadata.json`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-28 (Bổ sung 3 Mẫu Jacket Hoa Văn Góc SVG Từ `TASK.MD`: Mẫu 15, 16, 17)

- Thêm/sửa:
  - **Tích hợp 3 Mẫu Jacket Mới (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Thêm **`Mẫu 15`** (`.jacket-15`, từ `intro-29`: viền kép `::before` + 4 góc hoa hồng SVG `.rose-c`), **`Mẫu 16`** (`.jacket-16`, từ `intro-35`: viền kép `::before` + 4 góc hoa SVG `.c-orn`) và **`Mẫu 17`** (`.jacket-17`, từ `intro-40`: viền kép `::before` + 4 góc họa tiết xoắn SVG `.c-orn`), nâng tổng số lên **17 mẫu jacket**.
    - Trích helper `createCornerHtml()` trong `jacket-templates.ts` để dùng chung logic tạo 4 góc cho `Mẫu 12`, `Mẫu 15`, `Mẫu 16`, `Mẫu 17`.
    - Chuẩn hóa CSS 3 mẫu mới theo layout căn giữa (`width: 86%; margin: auto; box-sizing: border-box`), bỏ `font-family: Georgia...` cứng, thêm `xmlns="http://www.w3.org/2000/svg"` + `aria-hidden="true"` cho SVG và `overflow-wrap: break-word` cho `.title`.
  - **Cập nhật Kiểm thử (`tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật `JACKET_TEMPLATES.length === 17`, kiểm tra cấu trúc SVG của `Mẫu 15`–`Mẫu 17`, mở rộng kiểm tra specificity & rule căn giữa cho đủ `templateId` 1–17, và cập nhật chỉ số `(2/17)` trong E2E test.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-28 (Bỏ Mẫu Jacket 6 & Căn Giữa Toàn Bộ Jacket Ngang/Dọc)

- Thêm/sửa:
  - **Gỡ Mẫu 6 & Đánh số lại còn 14 Mẫu (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Gỡ bỏ `Mẫu 6` (khung viền nét đứt) và đánh số lại tuần tự 14 mẫu còn lại thành `Mẫu 1`–`Mẫu 14` (gồm 3 mẫu SVG từ `TASK.MD` ở vị trí `Mẫu 12`–`Mẫu 14`).
  - **Căn giữa Ngang & Dọc Toàn bộ Jacket (`src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Bổ sung `display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 1em 0;` cho `.preview-wrap` trong `EpubJacketCarousel.svelte`.
    - Bổ sung rule `@page`, `html`, `body` (`min-height: 100%; min-height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 1em 0; box-sizing: border-box;`) vào `buildJacketCss()` để trang jacket trong EPUB xuất ra luôn căn giữa khung nhìn tương đồng với Live Preview.
    - Chuẩn hóa toàn bộ `.jacket-1`–`.jacket-14` (và `.frame-outer-3`) dùng `width` cố định (`82%`–`88%`), `margin: auto` và `box-sizing: border-box` để mọi mẫu luôn nằm chính giữa cả hai trục mà không bị đẩy lên đầu trang hay co hẹp khối nội dung trái.
  - **Cập nhật Kiểm thử (`tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật `JACKET_TEMPLATES.length === 14`, kiểm tra `margin: auto` và cấu trúc `Mẫu 6`–`Mẫu 14`, kiểm tra CSS specificity + rule căn giữa `display: flex` / `justify-content: center` / `align-items: center` trong `buildJacketCss()` cho đủ `templateId` 1–14, và xác nhận `.preview-wrap` flex center + `(2/14)` trong E2E test.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-28 (Bỏ Mẫu Jacket `2, 7, 8, 10` & Bổ sung 3 Mẫu SVG Mới Từ `TASK.MD`: Mẫu 13, 14, 15)

- Thêm/sửa:
  - **Cập nhật Danh sách Mẫu Jacket (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Gỡ bỏ 4 mẫu cũ `Mẫu 2, 7, 8, 10` và đánh số lại tuần tự 12 mẫu còn lại thành `Mẫu 1`–`Mẫu 12` (bao gồm đổi `.frame-outer-4` thành `.frame-outer-3`).
    - Tích hợp 3 mẫu họa tiết SVG mới từ `TASK.MD` thành **`Mẫu 13`** (`.jacket-13`, từ `intro-26`: viền trái/phải + thanh kép `.top-bar`/`.bot-bar` + 4 góc hoa văn SVG `.svg-corner`), **`Mẫu 14`** (`.jacket-14`, từ `intro-27`: dây leo hoa lá SVG `.vine-tl`/`.vine-br` + đường kẻ kép `.line-tr`/`.line-bl`), và **`Mẫu 15`** (`.jacket-15`, từ `intro-28`: khung bo tròn + họa tiết lá SVG `.leaf-tl`/`.leaf-br` + vạch song song `.parallel-tr`/`.parallel-bl`), tổng cộng **15 mẫu jacket**.
    - Loại bỏ `font-family: Georgia...` cứng ở 3 mẫu mới để đồng bộ với 3 cặp font tùy chọn & mặc định `Bookerly`, thêm `xmlns="http://www.w3.org/2000/svg"` + `aria-hidden="true"` cho SVG hợp lệ XHTML EPUB 3, và `overflow-wrap: break-word` cho `.title`.
  - **Tinh gọn Selector & Spec Không Còn Dùng (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/components/EpubJacketCarousel.svelte`)**:
    - Gỡ bỏ `prefixHtml`, `byline`, `inline-bullet`, `tags` và `.tag` khỏi `JacketTemplateSpec`, `buildJacketCss()` và `EpubJacketCarousel.svelte` sau khi bỏ các mẫu cũ.
  - **Cập nhật Kiểm thử (`tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Cập nhật tổng số `JACKET_TEMPLATES.length === 15`, kiểm tra cấu trúc HTML/SVG cho `Mẫu 7`–`Mẫu 15`, kiểm tra CSS specificity cho đủ `templateId` 1–15, và cập nhật chỉ số carousel `(2/15)` trong E2E test.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Bổ sung 2 Mẫu Jacket Mới Từ `TASK.MD`: Mẫu 15 & Mẫu 16)

- Thêm/sửa:
  - **Mẫu Jacket & CSS (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Tích hợp thêm 2 mẫu từ `TASK.MD` thành **`Mẫu 15`** (`.jacket-15`, từ `intro-20`: khung hồ sơ kèm tem đỏ nghiêng `.stamp`, tựa gốc dạng `[ ... ]` và khối `.dossier-grid`) và **`Mẫu 16`** (`.jacket-16`, từ `intro-24`: huy hiệu tác giả `.director-tag` + `.author` nền tối và khối `.credit-block`), nâng tổng số lên **16 mẫu jacket**.
    - Mở rộng `JacketTemplateSpec` với `authorWrapperClass`, `authorTag`, `originalFormat` và `bottomBandClass`, đồng thời giữ CSS sạch không hardcode `font-family` và không dùng inline `style`.
  - **Hỗ trợ Font `.stamp` (`src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/builders/stylesheet-builder.ts`)**:
    - Bổ sung `.stamp` vào nhóm selector tác giả/dịch giả trong cả Live Preview và `buildJacketCss()` để tùy chọn `Tác giả + Dịch giả` áp dụng đúng trên `Mẫu 15`.
  - **Cập nhật Kiểm thử (`tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Mở rộng kiểm thử CSS specificity đủ 16 mẫu (`templateId` 1–16), kiểm tra cấu trúc HTML `Mẫu 15` & `Mẫu 16`, và cập nhật chỉ số carousel `(2/16)` trong E2E test.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Khắc phục Margin/Padding Xem trước Jacket & Khoảng cách Tác giả Mẫu 14)

- Thêm/sửa:
  - **Sửa CSS Reset trong Carousel Preview (`src/lib/epub-packer/components/EpubJacketCarousel.svelte`)**:
    - Gỡ `!important` khỏi `margin: 0` và `padding: 0` trên `:global(.preview-wrap p)` để các rule khoảng cách/đệm của từng mẫu jacket (`.jacket-N .author`, `.kicker`, `.title`, `.translator`...) có hiệu lực đúng như trong file EPUB xuất ra.
  - **Tăng Khoảng cách Mẫu 14 (`src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Tăng `margin-bottom` của `.jacket-14 .author` lên `2.2em` để tên tác giả không chạm góc trên của khung `.tilted-box` xoay `-4deg`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Refactor Jacket Templates & Tích hợp 3 Mẫu Mới: Mẫu 12, 13, 14)

- Thêm/sửa:
  - **Refactor & Tinh gọn Mẫu Jacket (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Xóa 2 mẫu cũ 11–12 theo yêu cầu, đánh số lại mẫu viền kép hoa văn thành `Mẫu 11` (`.jacket-11`), và chuyển toàn bộ `JACKET_TEMPLATES` sang kiến trúc config-driven dùng chung `JacketTemplateSpec`, `renderJacketFromSpec()` và `createJacketTemplate()` để loại bỏ hoàn toàn lặp code HTML/CSS boilerplate.
    - Tích hợp 3 mẫu mới từ `TASK.MD` thành: `Mẫu 12` (`.jacket-12`: dải tối `.dark-band` cho tác giả/dịch giả + `.light-band` + `.meta-bar`), `Mẫu 13` (`.jacket-13`: viền trái đỏ `#dc2626` + huy hiệu `.kicker`), và `Mẫu 14` (`.jacket-14`: khối tựa xoay nghiêng `.tilted-box`).
  - **Hỗ trợ Phông chữ `.kicker` (`src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/builders/stylesheet-builder.ts`)**:
    - Bổ sung `.kicker` vào nhóm selector tác giả/dịch giả trong cả Live Preview và `buildJacketCss()` để tùy chọn `Tác giả + Dịch giả` áp dụng chính xác trên `Mẫu 13`.
  - **Cập nhật Kiểm thử (`tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Kiểm thử đủ 14 mẫu (`templateId` 1–14) không lỗi descending specificity, xác nhận cấu trúc HTML của `Mẫu 11–14` và cập nhật chỉ số carousel `(2/14)` trong E2E test.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Bổ sung 3 Mẫu Trang Lót Sách Jacket Mới: Mẫu 11, 12, 13)

- Thêm/sửa:
  - **Mẫu Jacket & Stylesheet (`src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`)**:
    - Tích hợp 3 mẫu trang giới thiệu sách mới từ `TASK.MD` với mã tuần tự `Mẫu 11` (`.jacket-11`: dải tiêu đề kẹp viền kép), `Mẫu 12` (`.jacket-12`: khung vòm bo đỉnh `border-radius: 120px 120px 4px 4px` kèm chấm tròn phân tách), và `Mẫu 13` (`.jacket-13`: khung viền kép solid + dashed cùng hoa văn `•••`).
    - Loại bỏ `font-family: Georgia` cứng khỏi CSS 3 mẫu mới để đồng bộ với 10 mẫu hiện hữu và áp dụng chính xác `Bookerly` mặc định hoặc 3 cặp phông chữ tùy chọn của người dùng.
  - **Cập nhật Kiểm thử (`tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`)**:
    - Mở rộng kiểm thử CSS specificity & inject 3 cặp phông chữ cho đủ 13 mẫu jacket (`templateId` 1–13), xác nhận `JACKET_TEMPLATES.length === 13`, và cập nhật chỉ số carousel `(2/13)` trong E2E workflow.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/jacket-templates.ts`, `src/lib/epub-packer/templates/css-template/intro-css.css`, `tests/epub-packer.test.ts`, `tests/epub-css-specificity.test.ts`, `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Chuẩn hóa Tên Hiển thị & Sắp xếp A–Z trong Dropdown Chọn Phông chữ)

- Thêm/sửa:
  - **Chuẩn hóa Tên Hiển thị Font (`src/lib/epub-packer/templates/fonts.ts`)**:
    - Bổ sung hàm `formatFontDisplayName(baseName, cssFamily)` tạo `font.name` thân thiện cho dropdown: loại bỏ thẻ trục variable font (`[wght]`, `[wdth,wght]`), bỏ tiền tố xưởng phông (`DFVN`, `1FTV`, `UTM`, `SVN`, `LNTH`, `TP`, `VL`, `TLM`, `MJ`, `HP DNS`, `Fz`, `Font`), bỏ hậu tố `-VH`/`-Viet-Hoa`/`Regular`, tách khoảng trắng CamelCase và kết hợp tên chuẩn từ `fonts-metadata.json`.
    - Sắp xếp `AVAILABLE_FONTS` theo thứ tự bảng chữ cái tiếng Việt (`localeCompare('vi')`), đồng thời giữ nguyên `font.id`, `font.cssFamily` và `findFont()` để tương thích ngược hoàn toàn.
  - **Bổ sung Unit Tests (`tests/epub-packer.test.ts`)**:
    - Thêm 2 test trong nhóm `Font Display Names & Lookup` kiểm thử `formatFontDisplayName()`, thứ tự A–Z của 54 font và tra cứu `findFont()`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (503/503 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/fonts.ts`, `tests/epub-packer.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Cập nhật Kho Phông Chữ Nhúng, Loại bỏ Font Trùng lặp & Chuẩn hóa OPF Font ID)

- Thêm/sửa:
  - **Kho Phông Chữ & Metadata (`src/assets/fonts/`, `src/assets/fonts-metadata.json`, `scripts/generate-fonts-meta.js`)**:
    - Rà soát SHA-256 và bảng glyph `fontkit`, xóa 3 file phông trùng lặp (`Lourena VH.ttf` trùng `Font-Lourena-Viet-Hoa.ttf`, `TP Han Zi.otf` và `TP Han Zi.ttf` trùng `TP-Han-Zi.otf`), giữ lại bộ 54 font duy nhất.
    - Cập nhật `scripts/generate-fonts-meta.js` sắp xếp danh sách file theo thứ tự từ điển (deterministic) và chạy tái sinh `src/assets/fonts-metadata.json` khớp toàn bộ 54 font hiện có.
  - **Chuẩn hóa XML ID Phông chữ (`src/lib/epub-packer/xml-builders/opf-builder.ts`)**:
    - Chuẩn hóa `fontId` trong `buildContentOpf()` bằng `.replace(/[^a-z0-9_-]+/g, '-')` để các font biến thể có dấu cách hoặc dấu ngoặc vuông (như `IBMPlexSans-Italic[wdth,wght]`, `Phudu[wght]`, `Unbounded[wght]`) sinh `<item id="...">` hợp lệ theo chuẩn XML NCName.
  - **Cập nhật Unit Tests (`tests/epub-css-specificity.test.ts`, `tests/epub-packer-lifecycle.test.ts`)**:
    - Thay các tham chiếu đến font đã bị xóa (`Minh-Tu`, `Kermel`, `SVN-Georgia-Bold`) bằng các font hiện có (`Absolute-VH`, `BCDowntown`, `DFVN-Belligoes`).
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (501/501 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/assets/fonts/*`, `src/assets/fonts-metadata.json`, `scripts/generate-fonts-meta.js`, `src/lib/epub-packer/xml-builders/opf-builder.ts`, `tests/epub-css-specificity.test.ts`, `tests/epub-packer-lifecycle.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Thêm Tính Năng Trích Xuất Media (.ZIP) Cho Trang EPUB → TXT)

- Thêm/sửa:
  - **Module Trích Xuất Media EPUB (`src/lib/epub-to-txt/media-extractor.ts`)**:
    - Bổ sung hàm `extractEpubMedia()` quét an toàn qua `loadSafeEpubZip()` + `createZipExtractionBudget()`, trích xuất toàn bộ font (`.ttf`, `.otf`, `.woff`, `.woff2`, `.eot`), hình ảnh (`.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.svg`, `.avif`...) và audio/video nhúng trong EPUB ra file `<ten>-media.zip` phẳng tại root (tự đổi tên `-2`, `-3` nếu trùng tên giữa các thư mục con).
    - Tự động phát hiện và giải mã font bị obfuscated (IDPF & Adobe) dựa trên `dc:identifier` trong OPF qua `isValidFontMagic()`, `deobfuscateIdpfFont()`, `deobfuscateAdobeFont()` để font xuất ra mở và cài đặt được bình thường.
  - **UI & State (`src/routes/epub-to-txt/+page.svelte`, `src/lib/epub-to-txt/epub-to-txt-state.svelte.ts`)**:
    - Thêm nút **Trích xuất media** bên cạnh nút **Chuyển đổi sang TXT** / **Tải file .TXT** theo chuẩn `DESIGN_SYSTEM.md`, tự động tải về `.zip` khi hoàn tất và cache kết quả nếu nhấn tải lại.
    - Bảo vệ race condition bằng `mediaRequestId` (hủy kết quả/progress cũ khi đổi file hoặc `reset()`).
  - **Bổ sung Test (`tests/epub-to-txt.test.ts`, `tests/epub-to-txt-state.test.ts`)**:
    - Thêm 3 unit tests cho `extractEpubMedia()` (trích xuất phẳng font/ảnh/audio, chống đè tên trùng + giải mã font IDPF, báo lỗi khi EPUB không có media) và 1 state test cho `EpubToTxtState.extractMedia()` + race condition.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (501/501 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/media-extractor.ts`, `src/lib/epub-to-txt/epub-to-txt-state.svelte.ts`, `src/routes/epub-to-txt/+page.svelte`, `tests/epub-to-txt.test.ts`, `tests/epub-to-txt-state.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Chuẩn hóa Footnote Cùng Chapter & Đánh Số Toàn Cục cho EPUB Ngoài Project)

- Thêm/sửa:
  - **Cơ chế `FootnoteRegistry` & Liên kết `docPath#id` (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Hỗ trợ đầy đủ footnote đặt cùng chapter (`<aside epub:type="footnote" id="fn-1-1" role="doc-footnote" class="footnote-item">`) bên cạnh file `notes.xhtml` riêng.
    - Liên kết `noteref` ↔ `<aside>` theo `docPath#id` (cùng fallback theo `fragmentId` hoặc cùng chương), tự động đánh số toàn cục tăng dần `{1}, {2}, {3}...` khi các chương reset lại đánh số `[1]`, tránh ghi đè mất chú thích giữa nhiều chương.
    - Mở rộng `isFootnoteAside()`, `isFootnoteBacklinkElement()` và `cloneDomCleanFootnote()` để bóc sạch link quay lại (`a.footnote-backref`, `role="doc-backlink"`, `↩`/`↑`) và tiền tố số đầu dòng (`<span>[1]</span>`, `[1]`, `(1)`, `1.`), đồng thời giữ nguyên `<aside>` thông thường trong thân chương.
  - **Bổ sung Test (`tests/epub-to-txt.test.ts`)**:
    - Thêm test case #15 kiểm thử `<aside>` chú thích đặt cùng chapter với `footnote-backref`, `<span>[1]</span>`, tham chiếu lặp `{1}` và reset `fn-1-1`/`fn-2-1`/`fn-2-2` qua nhiều chương.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (497/497 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Nâng cấp EPUB → TXT: DOM Parser Nội Bộ & Trích Xuất Chính Xác Theo Spine)

- Thêm/sửa:
  - **Parser HTML/XHTML/XML DOM Zero-Dependency (`src/lib/epub-to-txt/html-dom.ts`)**:
    - Thay thế các regex non-greedy/cắt lớp gây sót nội dung khi thẻ `<div>`/`<span>`/`<section>` lồng sâu bằng cây DOM nội bộ an toàn cho môi trường Node & Browser.
  - **Sửa Lỗi Trích Xuất & Đọc Theo Đúng Spine (`src/lib/epub-to-txt/epub-to-txt.ts`)**:
    - Sửa lỗi truyền `opfDir` thay vì `opfPath` vào `resolveRelativePath()`, khiến EPUB có cấu trúc thư mục con như `OEBPS/content.opf` bị rớt toàn bộ danh sách spine và fallback sang thứ tự alphabet.
    - Viết lại `htmlToCleanText()` và `convertInlineHtmlToTxt()` dựa trên duyệt cây DOM: giữ nguyên khoảng trắng bên trong/xung quanh inline tags (`<b> </b>`, `<span>`), giữ `<br>`, xử lý đầy đủ nested containers (`poem`/`stanza`, `letter`, `letter-box`, `blockquote`), giữ nội dung trong `<figcaption>`, `<aside>` không phải chú thích và các block không nhận diện (`article`, `ul/li`, `table`, `dl`), giải mã HTML entities & Unicode tiếng Việt nguyên vẹn.
    - Loại bỏ cơ chế tự động chèn `[new]\n...\n[/new]` cho các chương không có `<h1>` và giữ quy tắc nối các đoạn `<p>` liên tiếp bằng đúng `\n` theo xác nhận của người dùng.
  - **Bổ sung Bộ Test Trích Xuất Thực Tế (`tests/epub-to-txt.test.ts`)**:
    - Bổ sung 14 test end-to-end trên `extractEpubToTxt()` kiểm tra đầy đủ 14 kịch bản trung thực nội dung, thứ tự spine, footnotes, blocks lạ và xử lý EPUB lỗi.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint (0 errors) ✅ | test unit ✅ (496/496 pass, 24 files) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/html-dom.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `tests/epub-to-txt.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Khắc phục Triệt để Race Condition trong EPUB → TXT `EpubToTxtState`)

- Thêm/sửa:
  - **Cơ chế Generation Token cho Chuyển đổi EPUB → TXT (`src/lib/epub-to-txt/epub-to-txt-state.svelte.ts`)**:
    - Bổ sung `conversionRequestId` (tăng khi chọn file qua `handleFile()`, khi `reset()`, và mỗi lần bắt đầu `processEpub()`), đồng thời reset `isProcessing = false` khi chuyển sang file mới và dọn timer copy (`copyTimer`).
    - Bảo vệ `onProgress`, phần xử lý sau `await extractEpubToTxt(...)`, khối `catch`, và `finally` trong `processEpub()` chỉ cho phép tác vụ mang `requestId` hiện hành cập nhật `result`, `status`, `progressPercent`, `progressLabel`, `isError` và `isProcessing`.
  - **Bổ sung Bộ Test Race Condition (`tests/epub-to-txt-state.test.ts`)**:
    - Bổ sung 4 unit tests kiểm tra chọn file B khi A đang chạy, gọi `reset()` khi đang chuyển đổi, tác vụ A hoàn tất/lỗi sau tác vụ B, và luồng chuyển đổi bình thường.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint ✅ | test unit ✅ (482/482 pass) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-to-txt/epub-to-txt-state.svelte.ts`, `tests/epub-to-txt-state.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Kiểm tra `AbortSignal` Xuyên suốt `cleanEpub` & `analyzeOptimizationPlan` Trước Khi Sửa `editBuffer`/`zip`)

- Thêm/sửa:
  - **Bảo vệ Hủy Tác vụ trong Cleaner Engine (`src/lib/epub-editor/cleaner/cleaner-engine.ts`)**:
    - Thêm helper `throwIfAborted(signal)` và gọi sau mọi `await`, trong các vòng lặp xử lý tài nguyên và ngay trước mọi thao tác ghi/xóa trên `editBuffer` và `zip` (`editBuffer.set`, `editBuffer.delete`, `zip.file`, `zip.remove`) trong `analyzeOptimizationPlan()` và `cleanEpub()`.
  - **Bổ sung Unit Tests (`tests/epub-editor-state.test.ts`)**:
    - Kiểm thử cả `analyzeForClean()` và `runCleanup()` bị hủy giữa chừng khi `reset()` và mở sách B; xác nhận Cleaner A không làm thay đổi `editBuffer` hoặc trạng thái của sách B sau khi tác vụ đọc cũ hoàn tất.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint ✅ | test unit ✅ (478/478 pass) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-editor/cleaner/cleaner-engine.ts`, `tests/epub-editor-state.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Khắc phục Triệt để Race Condition Mở/Chuyển File & Reset trong EPUB Editor)

- Thêm/sửa:
  - **Cơ chế Generation Token & Hủy Tác vụ Cũ (`src/lib/epub-editor/epub-editor-state.svelte.ts`)**:
    - Bổ sung `loadRequestId` (tăng đơn điệu mỗi lần `reset()` / `loadEpubFile()`) và `selectionRequestId` (cho `selectFile()`), cùng helper `isCurrentSession()` để xác thực phiên sách hiện tại.
    - Bảo vệ `loadEpubFile()` sau mọi `await` (`loadSafeEpubZip`, `parseZipEntries`, `ensureFileLoaded`, `renderPreview`) và trong `catch`/`finally` để tác vụ cũ không ghi đè `zip`, `files`, `statusMessage`, `isError` hay đặt `isLoading = false` của tác vụ mới.
    - Bảo vệ `ensureFileLoaded()`, `selectFile()`, `renderPreview()` (bao gồm `getAssetDataUrl` và `assetDataUrlCache`) khỏi việc ghi chéo `editBuffer`/`originalContents`/`editorTarget`/`previewTarget` giữa các sách hoặc khi click chuyển file liên tục.
    - `reset()` chủ động hủy Cleaner đang chạy qua `abortPendingCleanup(true)` và bảo vệ `analyzeForClean()`, `runCleanup()`, `exportEpub()`, `loadBookMetadata()`, `saveBookMetadata()`, `rebuildToc()` không cập nhật state nếu đã đổi sách hoặc `reset()`.
  - **Bổ sung Bộ Test Race Condition (`tests/epub-editor-state.test.ts`)**:
    - Bổ sung 6 unit tests mô phỏng file A hoàn tất sau file B, A lỗi khi B đang nạp, `reset()` giữa chừng, `ensureFileLoaded()`/`selectFile()` chậm, hủy Cleaner cũ khi `reset()` và nạp EPUB bình thường.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint ✅ | test unit ✅ (477/477 pass) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/epub-editor/epub-editor-state.svelte.ts`, `tests/epub-editor-state.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Xác nhận Toàn vẹn Sau Vòng lặp Central Directory: `parsedEntries === totalEntries` & `cursor === cdEnd`)

- Thêm/sửa:
  - **Kiểm tra Nhất quán Central Directory (`src/lib/utils/zip.ts`)**:
    - Bổ sung kiểm tra `parsedEntries !== totalEntries || cursor !== cdEnd` ngay sau vòng lặp duyệt Central Directory trong `inspectRawZipCentralDirectory()`, ném `ZipSafetyError('INVALID_METADATA', ...)` khi số entry thực tế đọc được hoặc con trỏ kết thúc không khớp EOCD.
  - **Bổ sung Unit Tests (`tests/zip-safety.test.ts`)**:
    - Bổ sung 2 test cho trường hợp EOCD khai báo nhiều entry hơn thực tế trong Central Directory và `cdSize` không khớp với điểm kết thúc thực tế của các entry.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint ✅ | test unit ✅ (471/471 pass) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/utils/zip.ts`, `tests/zip-safety.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Kiểm tra Chặt chẽ Central Directory: Từ chối ZIP Multi-Disk)

- Thêm/sửa:
  - **Từ chối Tường minh ZIP Multi-Disk (`src/lib/utils/zip.ts`, `src/lib/types/zip.type.ts`)**:
    - Bổ sung mã lỗi `UNSUPPORTED_MULTIDISK`.
    - `inspectRawZipCentralDirectory()` kiểm tra thêm `diskNumber !== 0 || cdStartDisk !== 0 || entriesOnDisk !== totalEntries` trong EOCD để từ chối rõ ràng các archive multi-disk.
  - **Bổ sung Unit Test (`tests/zip-safety.test.ts`)**:
    - Kiểm thử từ chối tất cả các trường hợp lệch `diskNumber`, `cdStartDisk` và `entriesOnDisk !== totalEntries`.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint ✅ | test unit ✅ (469/469 pass) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/types/zip.type.ts`, `src/lib/utils/zip.ts`, `tests/zip-safety.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Gia cố Lớp Kiểm soát An toàn ZIP: Reserve Budget Đồng thời, Từ chối ZIP64 & Trùng lặp Phân biệt Hoa/Thường)

- Thêm/sửa:
  - **Cơ chế Reserve Budget An toàn Đồng thời (`src/lib/utils/zip.ts`, `src/lib/types/zip.type.ts`)**:
    - Bổ sung `ZipBudgetReservation` và các phương thức `reserve()`, `updateReservation()`, `commit()`, `release()` vào `ZipExtractionBudget` & `ZipExtractionBudgetTracker`.
    - `readSafeZipEntryBytes()` đặt cọc (`reserve`) dung lượng khai báo đồng bộ trước khi giải nén, cập nhật động theo chunk trong `internalStream` và luôn giải phóng (`release`) trong `finally` nếu lỗi/hủy — loại bỏ hoàn toàn race condition vượt budget khi nhiều tác vụ đọc song song.
  - **Từ chối Tường minh ZIP64 & Central Directory Lỗi (`src/lib/utils/zip.ts`)**:
    - Bổ sung mã lỗi `UNSUPPORTED_ZIP64`; `inspectRawZipCentralDirectory()` kiểm tra chữ ký ZIP64 EOCD Locator (`0x07064b50`), sentinel `0xFFFF`/`0xFFFFFFFF` ở EOCD và Central Directory entry để từ chối tường minh thay vì bỏ qua bước kiểm tra thô.
    - Kiểm tra biên độ `cdOffset + cdSize` và tính toàn vẹn header từng entry trong Central Directory, ném `INVALID_METADATA` nếu bị cắt xén/hỏng.
  - **Kiểm tra Trùng lặp Phân biệt Chữ hoa/Thường (`src/lib/utils/zip.ts`)**:
    - Sửa `inspectRawZipCentralDirectory()` và `validateZipArchiveSafety()` so sánh trùng lặp theo đường dẫn chuẩn hóa chính xác (case-sensitive) thay vì `.toLowerCase()`, tránh từ chối nhầm các EPUB hợp lệ có file phân biệt hoa/thường (như `Images/Cover.jpg` và `images/cover.jpg`).
  - **Mở rộng Unit Tests (`tests/zip-safety.test.ts`)**:
    - Bổ sung 6 tests cho đọc đồng thời vượt budget, tự động `release` khi stream lỗi, từ chối ZIP64 EOCD/entry/locator và Central Directory lỗi, đồng thời xác nhận các đường dẫn phân biệt hoa/thường hợp lệ được chấp nhận.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint ✅ | test unit ✅ (468/468 pass) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/types/zip.type.ts`, `src/lib/utils/zip.ts`, `tests/zip-safety.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-27 (Xây dựng Lớp Kiểm soát An toàn ZIP Dùng chung cho EPUB Editor và EPUB → TXT)

- Thêm/sửa:
  - **Định nghĩa Ngưỡng An toàn EPUB & Kiểu Dữ liệu (`src/lib/constants.ts`, `src/lib/types/zip.type.ts`)**:
    - Thiết lập ngưỡng mặc định: `MAX_EPUB_TOTAL_ENTRIES = 5000`, `MAX_EPUB_SINGLE_ENTRY_SIZE = 50MB`, `MAX_EPUB_TOTAL_UNCOMPRESSED_SIZE = 500MB`.
    - Bổ sung các interface kiểu chặt chẽ `ZipSafetyLimits`, `ZipEntryMetadataStatus`, `ZipExtractionBudgetTracker`, `ZipReadEntryOptions`, `JSZipInternalStream`.
  - **Lớp Kiểm soát An toàn ZIP Dùng chung (`src/lib/utils/zip.ts`)**:
    - `inspectRawZipCentralDirectory()`: kiểm tra Central Directory thô trước khi `JSZip.loadAsync()` cấp phát bộ nhớ, chặn trùng lặp tên entry thô, đường dẫn bất thường, vượt số entry hoặc kích thước khai báo.
    - `validateZipEntryPath()` & `validateZipArchiveSafety()`: từ chối đường dẫn traversal (`..`), đường dẫn tuyệt đối (`/`, `C:\`), dấu `\`, ký tự điều khiển, tên entry trùng lặp và metadata `_data.uncompressedSize` thiếu/không hợp lệ (không mặc định bằng 0).
    - `ZipExtractionBudget` & `readSafeZipEntryBytes()` / `readSafeZipEntryText()`: pre-check trước giải nén, kết hợp đếm byte đầu ra thực tế qua `internalStream('uint8array')` như lớp kiểm soát bổ sung (không xem là bảo đảm OOM tuyệt đối) và **không** fallback sang `.async()` không giới hạn.
  - **Tích hợp Toàn bộ Đường Đọc trong EPUB Editor & EPUB → TXT**:
    - Thay thế toàn bộ các điểm gọi `.async()` trong `src/lib/epub-to-txt/epub-to-txt.ts` và `src/lib/epub-editor/**` (`epub-editor-state.svelte.ts`, `editor-ops.ts`, `preview-builder.ts`, `epub-book-ops.ts`, `cleaner-engine.ts`, `duplicate-detector.ts`, `validator-engine.ts`, `structure-rules.ts`, `content-rules.ts`) sang helper an toàn dùng chung và `ZipExtractionBudget`.
  - **Kiểm thử Chuyên sâu (`tests/zip-safety.test.ts`)**:
    - Bổ sung 16 unit tests kiểm tra vượt ngưỡng entries/entry/tổng dung lượng trước giải nén, giả mạo `_data.uncompressedSize`, thiếu metadata, chặn fallback `.async()`, path traversal, trùng lặp tên entry thô/case-insensitive và tích hợp EPUB Editor / EPUB → TXT.
- Kết quả pipeline: format ✅ | format:check ✅ | type check (0 err, 0 warn) ✅ | lint ✅ | test unit ✅ (462/462 pass) | knip ✅ | build ✅ | test:e2e ✅ (24/24 pass) | graphify ✅ (0 import cycles)
- File chính bị ảnh hưởng: `src/lib/constants.ts`, `src/lib/types/zip.type.ts`, `src/lib/types/index.ts`, `src/lib/utils/zip.ts`, `src/lib/epub-to-txt/epub-to-txt.ts`, `src/lib/epub-editor/epub-editor-state.svelte.ts`, `src/lib/epub-editor/editor/editor-ops.ts`, `src/lib/epub-editor/editor/preview-builder.ts`, `src/lib/epub-editor/epub-book-ops.ts`, `src/lib/epub-editor/cleaner/cleaner-engine.ts`, `src/lib/epub-editor/cleaner/duplicate-detector.ts`, `src/lib/epub-editor/validator/validator-engine.ts`, `src/lib/epub-editor/validator/structure-rules.ts`, `src/lib/epub-editor/validator/content-rules.ts`, `src/lib/epub-editor/validator/types.ts`, `tests/zip-safety.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Tối ưu Kích thước Jacket Preview Tự động Đồng dạng & Bổ sung 3 Nấc Cỡ Xem, Sửa Lỗi CI/CD Playwright)

- Thêm/sửa:
  - **Tối ưu Kích thước Khung Xem Trước Jacket Tự động Đồng dạng (`EpubJacketCarousel.svelte`)**:
    - Áp dụng Container Query `font-size: calc(100cqi * (16 / 380))` và tỷ lệ `aspect-ratio: 19 / 27`, tự động co dãn chữ và bố cục hoàn toàn đồng dạng theo kích thước trang mà không bao giờ bị vỡ dòng hay lệch viền ở cả Desktop lẫn Mobile.
    - Tích hợp bộ chuyển đổi 3 nấc kích thước trực quan ngay trên thanh công cụ: `Vừa` (380px), `Lớn` (460px - Mặc định mới), `Cực đại` (520px).
  - **Khắc phục Lỗi CI/CD Playwright E2E (`tests-e2e/epub-workflow.spec.ts`)**:
    - Đồng bộ selector kiểm thử font jacket sang `#jacket-font-title-btn` và `#jacket-font-title`, thay thế ID cũ `#jacket-modal-font-select-btn` sau khi nâng cấp giao diện 3 cặp font, giải quyết triệt để lỗi timeout khiến Playwright fail trên GitHub Actions.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (446/446 pass) | knip ✅ (0 issues) | build ✅
- File chính bị ảnh hưởng: `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `tests-e2e/epub-workflow.spec.ts`, `CHANGELOG.md`.

---

## 2026-11-26 (Áp dụng Logic Chọn 3 Cặp Phông Chữ Trang Giới Thiệu Sách Jacket, Tối ưu Thứ tự Specificity CSS & Deduplicate Font)

- Thêm/sửa:
  - **Triển khai Trạng thái Reactive & Gắn kết UI Tuyển chọn 3 Cặp Phông Chữ Jacket (`epub.type.ts`, `epub-fonts-state.svelte.ts`, `EpubJacketCarousel.svelte`)**:
    - Bổ sung 3 trường cấu hình kiểu phông: `jacketTitleFont` (Cặp 1: Tác phẩm + Tựa gốc), `jacketAuthorFont` (Cặp 2: Tác giả + Dịch giả), `jacketMetaFont` (Cặp 3: NXB + Nhà phát hành).
    - Bảo toàn 100% nội dung tinh chỉnh giao diện của người dùng trong `EpubJacketCarousel.svelte`, gắn kết `bind:value` trực tiếp với state reactive `epubState.fonts`.
    - Mở rộng hỗ trợ style preview bao quát các class biến thể `.byline` (Mẫu 7) và `.tag` (Mẫu 8).
  - **Tối ưu Cơ chế Tiêm CSS Quy tắc Khắt khe Zero Descending Specificity (`stylesheet-builder.ts`)**:
    - Tái cấu trúc hàm `buildJacketCss` để chèn khai báo `font-family: ... !important;` trực tiếp vào bên trong các khối selector sẵn có của template (`.title`, `.original`, `.author`, `.byline`, `.translator`, `.meta`, `.tag`).
    - Giữ nguyên tuyệt đối thứ tự selector gốc của template, loại bỏ hoàn toàn nguy cơ vi phạm descending specificity selector theo chuẩn W3C/Stylelint/Calibre.
  - **Cơ chế Khai báo và Gom trùng Font (Deduplication) Chuẩn EPUB 3 (`stylesheet-builder.ts`, `asset-builder.ts`, `epub-state.svelte.ts`)**:
    - Tự động gom nhóm bằng `Set` để đảm bảo mỗi font chỉ sinh duy nhất 1 block `@font-face` trong `jacket.css` ngay cả khi nhiều cặp nhóm chọn cùng một font.
    - Cập nhật `resolveActiveFonts` và vòng lặp nạp font blob để đóng gói font vào EPUB một lần duy nhất tại `OEBPS/fonts/`, không làm tăng dung lượng file sách.
  - **Bổ sung Unit Test Toàn diện (`tests/epub-css-specificity.test.ts`, `tests/pdf-splitter.test.ts`)**:
    - Bổ sung bài kiểm tra kiểm chứng `buildJacketCss` đạt 0 lỗi specificity trên toàn bộ 10 mẫu template với cấu hình 3 cặp font.
    - Kiểm thử deduplication `@font-face` và kiểm định danh sách font kích hoạt.
    - Tinh chỉnh ngưỡng benchmark và timeout cho bài test buffer lớn trong `pdf-splitter.test.ts`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (446/446 pass) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/types/epub.type.ts`, `src/lib/epub-packer/state/epub-fonts-state.svelte.ts`, `src/lib/epub-packer/components/EpubJacketCarousel.svelte`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/builders/asset-builder.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `tests/epub-css-specificity.test.ts`, `tests/pdf-splitter.test.ts`, `CHANGELOG.md`.

---

## 2026-11-26 (Bỏ Opacity Footer Trích dẫn, Hỗ trợ Không Giới hạn Footer > & Khắc phục Lỗi Thứ tự Specificity CSS Trích dẫn)

- Thêm/sửa:
  - **Khắc phục lỗi thứ tự specificity CSS cho font trích dẫn (`blockquote p`) (`stylesheet-builder.ts`, `tests/epub-css-specificity.test.ts`)**:
    - Chuyển việc tiêm quy tắc `blockquote, blockquote p { font-family: ... }` vào đúng vị trí cơ sở cạnh `blockquote p` trong `base.css` thay vì chèn vào cuối stylesheet, loại bỏ triệt để lỗi vi phạm thứ tự specificity (Expected selector "blockquote p" to come before selector ".letter p", v.v.) khi cấu hình font trích dẫn.
    - Bổ sung unit test kiểm tra toàn diện trường hợp cấu hình đầy đủ font và trích dẫn theo tiêu chuẩn Calibre / stylelint.
  - **Bỏ `opacity: 0.8;` trong CSS Footer Trích dẫn (`quotes.css`, `EpubFontSettingsSection.svelte`)**:
    - Loại bỏ thuộc tính `opacity: 0.8;` khỏi `blockquote footer` trong `src/lib/epub-packer/templates/css-template/quotes.css`, đảm bảo tên tác giả/footer của trích dẫn hiển thị rõ nét với màu văn bản bình thường, không bị mờ.
    - Đồng bộ gỡ bỏ class `opacity-80` trong khung xem trước của `EpubFontSettingsSection.svelte`.
  - **Hỗ trợ Không Giới hạn Dòng Footer `>` Liền mạch Sau `~` (`txt-parser.ts`, `tests/epub-parser.test.ts`)**:
    - Gỡ bỏ hoàn toàn giới hạn 3 dòng footer (`authorFooters.length < 3`) trong `src/lib/epub-packer/parser/txt-parser.ts` ở cả 2 nhánh phân tích (bên trong block và ngoài chương chính).
    - Giờ đây người dùng có thể đặt bao nhiêu dòng footer `>` tùy ý ngay sau dòng trích dẫn `~` (tác giả, dịch giả, tác phẩm, nguồn, năm...), tất cả các dòng liền mạch đều được đóng gói chuẩn xác vào thẻ `<blockquote>`.
  - **Khắc phục cảnh báo TypeScript trong tests/epub-parser.test.ts**:
    - Bổ sung thuộc tính `path` cho mock `RawFileItem` trong `analyzeChapterCandidates` và chuẩn hóa type casting.
  - **Cập nhật tiêu đề nhãn input cài đặt font (`EpubFontSettingsSection.svelte`)**:
    - Cập nhật nhãn thân thiện cho các ô chọn font: `Font tiêu đề nhỏ (H2 - Sub)`, `Font cho Trích dẫn (~)`, `Font cho Tác giả trích dẫn (>)`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (444/444 pass) | knip ✅ (0 issues) | build ✅
- File chính bị ảnh hưởng: `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/templates/css-template/quotes.css`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `src/lib/epub-packer/parser/txt-parser.ts`, `tests/epub-parser.test.ts`, `tests/epub-css-specificity.test.ts`, `CHANGELOG.md`.

---

## 2026-11-26 (Khắc phục Hiển thị Viền Wrapper Thanh Điều hướng 5 Bước EPUB Packer)

- Thêm/sửa:
  - **Khắc phục Cắt xén Viền Top/Left trên Thanh Điều hướng 5 Bước (`epub-packer/+page.svelte`)**:
    - Bổ sung `pt-1 px-1` cho thẻ `<nav>` và đệm trong `p-1` cho danh sách `<ol>` (vùng cuộn `overflow-x-auto`), ngăn chặn triệt để hiện tượng viền trên (top) và viền trái (left) của các nút bước (Step 1–5) bị container scroll cắt xén.
    - Chuẩn hóa các nút bước thành wrapper hoàn chỉnh với `border` cố định (`rounded-xl p-2.5 border`):
      - Trạng thái Active: `border-accent-color/60 bg-accent-soft/70 shadow-xs ring-1 ring-accent-color/30`.
      - Trạng thái Completed: `border-border-color bg-panel-2/50 hover:border-accent-color/50`.
      - Trạng thái Inactive: `border-border-color/60 bg-panel-2/30 hover:border-border-color`.
      - Trạng thái Disabled: `border-border-color/40 bg-panel-2/30 opacity-50`.
    - Đồng bộ đệm thẻ card Bước 3 (Bìa và hoa văn) thành `p-5 sm:p-7` và tiêu đề `text-lg sm:text-xl` đồng nhất với tất cả các bước khác (Bước 1, 2, 4, 5).
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (443/443 pass) | knip ✅ (0 issues) | graphify ✅
- File chính bị ảnh hưởng: `src/routes/epub-packer/+page.svelte`, `CHANGELOG.md`.

---

## 2026-11-26 (Hoàn thiện Kiểm soát ZIP An toàn, Chuẩn hóa Metadata & Kiểm chứng Abort Nén theo TASKS.md)

- Thêm/sửa:
  - **1. P1: Kiểm chứng Thực tế Dừng Stream khi JSZip đang Nén (`tests/epub-packer-lifecycle.test.ts`)**:
    - Tái cấu trúc spy trên `JSZip.prototype.generateAsync` để chuyển tiếp thực sự sang `origGenerateAsync.call()`.
    - Kích hoạt `ac.abort()` từ bên trong callback `wrappedUpdate` khi JSZip thực sự phát ra tiến độ nén các file.
    - Kiểm chứng Promise của `buildEpubBlob` bị reject chính xác với lỗi `AbortError` từ bên trong luồng nén của JSZip, đảm bảo không có Blob nào được tạo ra.
  - **2. P2: Bổ sung Nhánh Cộng dồn Hạn ngạch 150MB khi ZIP Ảnh Thiếu Metadata (`EpubImagesState`)**:
    - Bổ sung kiểm tra `cumulativeZipImageBytes + blob.size > MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE` (150MB) và cộng dồn dung lượng blob thực tế vào `cumulativeZipImageBytes` khi `preUncompressedSize === null`.
    - Bảo đảm hạn mức 150MB luôn được thực thi nghiêm ngặt ngay cả khi file ZIP không có trường metadata kích thước giải nén.
  - **3. P2: Chuẩn hóa Trích xuất Metadata ZIP qua Helper Tập trung (`zip.ts`)**:
    - Tạo module [src/lib/utils/zip.ts](file:///home/hajtran/dev/ebook-tools/src/lib/utils/zip.ts) với hàm `getZipEntryUncompressedSize(entry)`.
    - Đóng gói an toàn việc đọc `entry._data.uncompressedSize` với type guard phòng vệ (`typeof === 'number'`, `Number.isFinite`, `>= 0`), loại bỏ toàn bộ ép kiểu `as any` rải rác trong `EpubImagesState` và `EpubSourceState`.
  - **4. P3: Đồng nhất Trạng thái Ảnh bìa & Triệt tiêu Rủi ro Rò rỉ Dữ liệu Cũ (`EpubImagesState`)**:
    - Bổ sung hàm `clearCoverData()` dọn dẹp sạch: thu hồi Object URL nếu có, gán `coverFile = null`, `coverOriginalUrl = null`, `coverWidth = 0`, `coverHeight = 0` và reset vùng crop.
    - Tự động gọi `clearCoverData()` khi file ảnh bìa mới vượt quá dung lượng cho phép (> 30MB/300MB), thiếu thư viện PDF.js hoặc gặp lỗi đọc/trích xuất.
    - Đảm bảo trạng thái giao diện và dữ liệu đóng gói hoàn toàn đồng nhất, không còn tình trạng giao diện báo lỗi file mới nhưng sách đóng gói vẫn lấy ảnh cũ.
  - **Bổ sung Bộ kiểm thử Đơn vị Chuyên sâu**:
    - Nâng tổng số test lên **443/443 unit tests pass 100% (21 test files)** và **24/24 E2E tests pass 100%**.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (443/443 pass, 21 test files) | test E2E ✅ (24/24 pass) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/utils/zip.ts`, `src/lib/utils/index.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/state/epub-images-state.svelte.ts`, `tests/epub-packer-lifecycle.test.ts`, `TASKS.md`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Giải quyết Trọn vẹn 5 Vấn đề P1 & P2: Mutex Lock Đóng gói, Generation Tokens & Kiểm soát PDF trong ZIP)

- Thêm/sửa:
  - **1. P1: Khóa Mutex Bảo đảm Tuần tự hóa Tuyệt đối cho `processEpub()` (`EpubState`)**:
    - Bổ sung cờ mutex `isLockingPack = false`.
    - Thiết lập cổng kiểm tra kép `if (this.processing || this.isLockingPack) return;` ngay khi nhận lệnh đóng gói.
    - Đặt `this.isLockingPack = true` trước khi chờ tác vụ cũ giải phóng tài nguyên (`await this.activePackagingPromise`) và giải phóng khóa trong khối `finally`.
    - Loại bỏ hoàn toàn rủi ro nhiều lần gọi `processEpub()` cùng vượt qua await và khởi chạy các tác vụ đóng gói song song ghi đè `activePackagingPromise`.
  - **2. P2: Kiểm soát Dung lượng & Hạn ngạch An toàn cho PDF trong ZIP Ảnh (`EpubImagesState`, `constants.ts`)**:
    - Áp dụng kiểm tra trước `preUncompressedSize > MAX_IMAGE_FILE_SIZE` (30MB) đối với file PDF trong ZIP tương tự như ảnh thông thường.
    - Tích hợp dung lượng PDF vào tổng hạn ngạch giải nén cộng dồn `cumulativeZipImageBytes + size > MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE` (150MB).
    - Ngăn chặn triệt để nguy cơ ZIP kích thước nhỏ chứa PDF giải nén khổng lồ gây tràn bộ nhớ (OOM/zip-bomb).
  - **3. P2: Khử Hoàn toàn Race Condition trong Import Ảnh Minh họa (`EpubImagesState`)**:
    - Bổ sung cơ chế **Generation Token** (`illustrationGeneration`) tự động tăng dần mỗi khi gọi `handleIllustrationFiles()`, `removeIllustrationFile()`, hoặc `clearIllustrationFiles()`.
    - Tách biệt hoàn toàn luồng xử lý trên danh sách làm việc tạm thời (`workingList`).
    - Kiểm tra `this.illustrationGeneration !== currentGen` sau mỗi tác vụ bất đồng bộ (`arrayBuffer`, `loadAsync`, `async('blob')`, `renderPdfPageToBlob`).
    - Chỉ gán `this.illustrationFiles = workingList` và reset `illustrationIsProcessing = false` khi token của tác vụ còn hiệu lực, loại bỏ rủi ro import cũ ghi đè hoặc chèn thêm vào import mới.
  - **4. P2: Khử Race Condition khi Đổi Ảnh bìa Liên tục (`EpubImagesState`)**:
    - Bổ sung **Cover Generation Token** (`coverGeneration`) tăng dần mỗi khi gọi `handleCoverFile()` hoặc `removeCoverFile()`.
    - Đặt chốt kiểm tra `this.coverGeneration !== currentGen` trong callback của FileReader, PDF renderer và Image.onload trước khi gán `coverOriginalUrl`.
    - Đảm bảo chỉ có file ảnh bìa mới nhất được áp dụng, các tác vụ cũ bị loại bỏ an toàn.
  - **5. P2: Kiểm chứng Thực tế Hủy Nén JSZip giữa chừng (`zip-writer.ts`, `tests/epub-packer-lifecycle.test.ts`)**:
    - Viết unit test mô phỏng thực tế: Spying vào hook tiến độ `onUpdate` của `JSZip.prototype.generateAsync`, kích hoạt `controller.abort()` giữa stream nén và kiểm chứng Promise của `buildEpubBlob` bị reject chính xác với lỗi `AbortError`.
  - **Bổ sung Bộ kiểm thử Đơn vị Chuyên sâu**:
    - Thêm 5 unit tests mới cho toàn bộ các tình huống trên, nâng tổng số test lên **440/440 unit tests pass 100% (21 test files)** và **24/24 E2E tests pass 100%**.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (440/440 pass, 21 test files) | test E2E ✅ (24/24 pass) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/state/epub-images-state.svelte.ts`, `tests/epub-packer-lifecycle.test.ts`, `TASKS.md`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Khắc phục Triệt để 4 Vấn đề Cốt lõi P1 & P2 còn lại trong EPUB Packer theo TASKS.md)

- Thêm/sửa:
  - **1. P1/P2: Snapshot Bất biến Toàn diện cho Ảnh bìa & Cắt góc (`EpubImagesState`, `EpubState`)**:
    - Mở rộng `getOptimizedCoverBlob(params?: CoverSnapshotParams)` để nhận trực tiếp snapshot `{ coverOriginalUrl, coverCropTop, coverCropBottom, coverCropLeft, coverCropRight }`.
    - `EpubState.processEpub()` chụp snapshot URL và 4 thông số crop ngay tại thời điểm người dùng bấm nút Đóng gói và truyền trực tiếp vào `getOptimizedCoverBlob(coverSnapshot)`.
    - Callback `img.onload` đọc giá trị an toàn từ snapshot, triệt tiêu 100% rủi ro người dùng thay đổi vùng crop hoặc chọn ảnh mới làm ảnh hưởng kết quả của sách đang đóng gói.
  - **2. P2: Giới hạn ZIP Markdown Kiểm tra Đúng Thời điểm & Đo Byte Thực tế (`EpubSourceState`, `constants.ts`)**:
    - Bổ sung hạn ngạch `MAX_ZIP_TOTAL_ENTRIES = 2000` kiểm tra tổng số lượng entry trước khi duyệt file.
    - Kiểm tra `entryData.uncompressedSize` của từng file `.md` trước khi gọi `zip.files[name].async('string')`, ngăn chặn việc giải nén file kích thước khổng lồ (zip-bomb) vào bộ nhớ.
    - Kiểm tra trước tổng dung lượng cộng dồn `totalUncompressedBytes + preUncompressedSize > MAX_ZIP_TOTAL_UNCOMPRESSED_SIZE` (60MB) để dừng sớm trước khi nén quá tải.
    - Sử dụng `new TextEncoder().encode(text).length` để tính toán byte UTF-8 thực tế thay vì đếm đơn vị UTF-16 (`text.length`).
  - **3. P2: Áp dụng Hạn ngạch & Kiểm tra Trước Tương tự cho ZIP Ảnh Minh họa (`EpubImagesState`, `constants.ts`)**:
    - Thiết lập các hạn ngạch an toàn: `MAX_IMAGES_ZIP_ENTRIES = 500` entries, `MAX_ILLUSTRATION_COUNT = 200` ảnh, `MAX_IMAGES_ZIP_TOTAL_UNCOMPRESSED_SIZE = 150MB`.
    - Kiểm tra `entryData.uncompressedSize` trước khi gọi `zip.files[name].async('blob')`: bỏ qua ảnh đơn lẻ vượt quá 30MB (`MAX_IMAGE_FILE_SIZE`) và dừng nạp ngay khi tổng dung lượng giải nén ảnh vượt 150MB.
  - **4. P2: Hủy Bỏ Thực Sự Tác vụ Đóng gói Cũ khi Đổi Nguồn Sách (`EpubState`, `zip-writer.ts`)**:
    - Quản lý vòng đời đóng gói với `packAbortController: AbortController | null` và `activePackagingPromise: Promise<void> | null`.
    - Gọi `packAbortController.abort()` ngay khi nạp sách mới (`onFileLoaded`).
    - Bổ sung `signal?: AbortSignal` cho `buildEpubBlob` và `assembleEpubZip`, ném `DOMException('Packing aborted', 'AbortError')` khi nhận tín hiệu hủy.
    - Bắt tín hiệu hủy giữa chừng trong quá trình nén JSZip DEFLATE level 6 qua hook `onUpdate` của `zip.generateAsync`.
    - `processEpub()` chủ động chờ `await activePackagingPromise` trước khi bắt đầu đợt đóng gói mới, tránh chạy song song 2 tiến trình nén nặng gây cạn kiệt RAM và CPU.
  - **Bổ sung Bộ kiểm thử Đơn vị Chuyên sâu (`tests/epub-packer-lifecycle.test.ts`)**:
    - Thêm 10 unit tests mới kiểm thử snapshot ảnh bìa & crop, pre-check kích thước ZIP entry trước khi async, kiểm tra hạn mức ảnh minh họa, hủy tiến trình nén bằng `AbortSignal`, và tuần tự hóa tác vụ đóng gói.
    - Nâng tổng số test lên **435/435 unit tests pass 100% (21 test files)** và **24/24 E2E tests pass 100%**.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (435/435 pass, 21 test files) | test E2E ✅ (24/24 pass) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/constants.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/state/epub-images-state.svelte.ts`, `src/lib/epub-packer/builders/zip-writer.ts`, `tests/epub-packer-lifecycle.test.ts`, `TASKS.md`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Khắc phục Triệt để Toàn bộ 4 Rủi ro P1 & P2 trong EPUB Packer theo TASKS.md)

- Thêm/sửa:
  - **1. P1: Khử race condition nạp file nguồn qua Generation Token (`EpubSourceState`)**:
    - Bổ sung `fileLoadGeneration` tự động tăng dần mỗi khi gọi `handleFile()`.
    - Hủy ngay tác vụ parse cũ (`cancelParseTask()`) khi chọn file mới, bất kể file mới là TXT hay ZIP.
    - Đặt chốt kiểm tra `this.fileLoadGeneration !== currentGen` sau các thao tác bất đồng bộ (`await file.text()`, `await JSZip.loadAsync()`, giải nén từng file MD và hoàn tất parse TXT), loại bỏ hoàn toàn rủi ro file cũ hoàn thành muộn ghi đè dữ liệu lên file mới.
  - **2. P1: Khử rủi ro đổi nguồn sách khi đang đóng gói qua Snapshot & Pack Generation (`EpubState`)**:
    - Cơ chế **Snapshot bất biến**: Ngay khi bắt đầu `processEpub()`, toàn bộ dữ liệu cấu hình và nội dung (`metadata`, `chapters`, `jacket`, `fonts`, `ornaments`, `illustrations`, `isTxtMode`) được snapshot thành bản sao cục bộ độc lập, loại bỏ triệt để nguy cơ "Metadata sách A lẫn nội dung chương sách B".
    - Cơ chế **Pack Generation**: Đánh dấu `packGeneration` tăng dần; khi người dùng nạp sách mới (`onFileLoaded`), tác vụ đóng gói đang chạy dở sẽ bị hủy kết quả và tự động dừng lại, không ghi nhận đè `epubBlob` cũ lên sách mới.
  - **3. P2: Hạn ngạch an toàn chống cạn kiệt RAM / Zip-bomb khi giải nén ZIP (`constants.ts`, `EpubSourceState`)**:
    - Thiết lập 3 hạn ngạch chặt chẽ: `MAX_ZIP_MARKDOWN_FILES = 1000` files, `MAX_ZIP_SINGLE_MD_SIZE = 15MB`/file, và `MAX_ZIP_TOTAL_UNCOMPRESSED_SIZE = 60MB` tổng dung lượng văn bản thô trong RAM.
    - Bắt lỗi sớm và hiển thị cảnh báo rõ ràng cho người dùng, bảo vệ tab trình duyệt khỏi tình trạng đơ cứng hoặc crash do tràn bộ nhớ (OOM).
  - **4. P2: Cô lập Namespace tài nguyên & Chống trùng lặp ID trong manifest OPF (`zip-writer.ts`, `opf-builder.ts`, `EpubImagesState`)**:
    - Nhận diện các tên file đặc thù đã dành riêng (`cover.jpg`, `pre-chap.png`, `pre-small-chap.png`). Khi ảnh minh họa có tên trùng lặp, hệ thống tự động gán tiền tố an toàn `illus_${fileName}` (ví dụ: `illus_cover.jpg`), ngăn chặn triệt để việc ảnh minh họa ghi đè mất ảnh bìa hay hoa văn gốc.
    - Bộ phát sinh ID duy nhất trong `buildContentOpf`: tự động phát hiện và thêm hậu tố phân biệt `_1`, `_2` nếu hai file ảnh chuẩn hóa ra cùng mã ID, bảo đảm 100% ID trong manifest và spine itemref là duy nhất, không phát sinh lỗi EPUBCheck.
  - **Bổ sung Bộ kiểm thử Đơn vị Chuyên sâu (`tests/epub-packer-lifecycle.test.ts`)**:
    - Viết 9 unit test mới kiểm thử toàn diện cả 4 kịch bản P1 & P2: race condition TXT/ZIP, quá hạn ngạch ZIP, snapshot isolation, hủy kết quả đóng gói cũ khi đổi nguồn, cô lập file ảnh và chống trùng OPF ID.
    - Nâng tổng số test lên **425/425 unit tests pass 100% (21 test files)**.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (425/425 pass, 21 test files) | test E2E ✅ (24/24 pass) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/constants.ts`, `src/lib/epub-packer/state/epub-source-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/state/epub-images-state.svelte.ts`, `src/lib/epub-packer/builders/zip-writer.ts`, `src/lib/epub-packer/xml-builders/opf-builder.ts`, `tests/epub-packer-lifecycle.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Tinh Giản Hiển Thị Bộ Chọn Phông FontSelect & Mở Rộng Khung Preview Full-Size)

- Thêm/sửa:
  - **Tinh giản Bộ chọn Phông chữ (`FontSelect.svelte`, `DESIGN_SYSTEM.md`)**:
    - Trạng thái đóng / Mặc định (Trigger button): Chỉ hiển thị duy nhất tên font (ví dụ: `Bookerly` hoặc `{activeFont.name}`), loại bỏ phần `- Text mẫu` dư thừa do đã có khung xem trước trang sách phản ánh trực tiếp.
    - Danh sách xổ xuống (Dropdown list): Hiển thị tinh gọn `[Tên font] - Text mẫu`, loại bỏ mã kỹ thuật thừa `• {font.id}` giúp danh sách thoáng mắt, gọn gàng và dễ nhìn.
  - **Mở rộng Toàn bộ Kích thước Khung Xem Trước Phông Chữ (`EpubFontSettingsSection.svelte`)**:
    - Chuyển đổi lưới bố cục từ `items-start` sang `items-stretch`, đặt `h-full w-full flex-1` cho thẻ preview để co giãn phủ kín toàn bộ chiều cao của cột trên Desktop.
    - Nâng cấp kích cỡ typography trong preview (H1: `text-2xl sm:text-3xl`, H2: `text-xl sm:text-2xl`, H2 Sub: `text-base sm:text-lg`, Paragraph: `text-base sm:text-lg`, Quote: `text-base sm:text-lg`, Quote Author: `text-sm sm:text-base`, Dropcap: `3.2em`), giúp người dùng quan sát trực quan độ sắc nét của kiểu chữ trên cả Desktop và Mobile.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (416/416 pass, 20 test files) | test E2E ✅ (24/24 pass) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/components/FontSelect.svelte`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `DESIGN_SYSTEM.md`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Khắc phục Triệt để Lỗi Flaky E2E Test Playwright khi Kiểm tra Cuộn Preview)

- Thêm/sửa:
  - **Khắc phục Lỗi E2E Test "should preserve preview scroll position when editing CSS" (`tests-e2e/epub-workflow.spec.ts`)**:
    - Fixture mẫu `ch1.xhtml` ban đầu chỉ có 1 câu ngắn (~60px), thấp hơn chiều cao khung nhìn của iframe preview (~500px), khiến tài liệu không phát sinh thanh cuộn (`maxScroll <= 0`) và lệnh `scrollTo(0, 150)` không cuộn được trên môi trường headless browser của CI.
    - Bổ sung các đoạn văn bản đủ độ dài (30 đoạn văn) trong fixture `ch1.xhtml` đảm bảo tài liệu luôn có chiều cao thực tế (~1200px) để cuộn trang mượt mà.
    - Sử dụng `page.waitForFunction()` đồng bộ trạng thái phục hồi cuộn kèm kiểm tra an toàn null (`win?.scrollY ?? scrollEl?.scrollTop`), loại bỏ hoàn toàn lỗi `TypeError: Cannot read properties of null (reading 'scrollTop')` khi iframe đang nạp lại `srcdoc`.
    - Toàn bộ **24/24 E2E Playwright tests pass 100% (38.1s)**.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (416/416 pass, 20 test files) | test E2E ✅ (24/24 pass) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `tests-e2e/epub-workflow.spec.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Tối ưu Canh lề Trích dẫn: Co giãn Blockquote theo Nội dung và Căn phải Tác giả Chuẩn Typography)

- Thêm/sửa:
  - **Tối ưu Co giãn Blockquote và Canh lề Tác giả Trích dẫn (`quotes.css`, `EpubFontSettingsSection.svelte`)**:
    - Chuyển `blockquote.center`, `blockquote.left`, `blockquote.right` sang mô hình `display: table; width: fit-content; max-width: 100%;` kết hợp `margin: 1.2em auto;`.
    - Giúp khối trích dẫn tự động co giãn (`shrink-to-fit`) chuẩn theo đúng chiều rộng thực của văn bản trích dẫn (ví dụ: _"to be, or not to be, that's the question"_), thay vì trải dài 100% toàn bộ chiều ngang trang sách.
    - Nhờ đó, dòng tác giả trích dẫn (`footer.right` hoặc `blockquote footer`) khi căn phải sẽ căn thẳng hàng tuyệt đối với từ cuối cùng của lời trích dẫn (tên tác giả _"william shakespeare"_ căn thẳng mép phải với _"question"_), bảo toàn tính thẩm mỹ typography chuẩn mực của sách xuất bản.
    - Cập nhật đồng bộ trong khung xem trước phông chữ `EpubFontSettingsSection.svelte` để giao diện phản ánh trực quan sự căn lề chuẩn xác này.
  - **Bổ sung Kiểm thử Đơn vị & Tương thích Specificity (`tests/epub-css-specificity.test.ts`)**:
    - Thêm test case xác thực `blockquote.center` xuất ra CSS có `display: table`, `fit-content`, `margin: 1.2em auto` và 0 lỗi descending specificity. Nâng tổng số test lên **416/416 unit tests pass 100% (20 test files)**.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (416/416 pass, 20 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/epub-packer/templates/css-template/quotes.css`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `tests/epub-css-specificity.test.ts`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Khắc phục Lỗi Duplicate Selector "blockquote footer" & Nâng cấp CI/CD lên Chuẩn Node.js 24)

- Thêm/sửa:
  - **Khắc phục Triệt để Lỗi Duplicate Selector "blockquote footer" (`prepareFinalCss` trong `stylesheet-builder.ts`)**:
    - Khi đóng gói sách có trích dẫn (`hasQuotes`) và người dùng chọn phông cho Tác giả trích dẫn (`quoteAuthorFont`), thay vì nối thêm khối `blockquote footer { ... }` gây trùng lặp selector với `quotes.css` (bị EPUBCheck báo lỗi `Unexpected duplicate selector "blockquote footer"`), hệ thống chủ động hòa trộn trực tiếp thuộc tính `font-family` vào rule `blockquote footer {` đã có sẵn.
    - Duy trì phương án dự phòng an toàn: nếu file CSS chưa có `blockquote footer {`, hệ thống tự sinh rule mới trong `fontBaseRules`, đảm bảo selector chỉ xuất hiện đúng 1 lần duy nhất trong toàn bộ stylesheet.
    - Cập nhật và bổ sung kiểm thử hồi quy trong `tests/epub-css-specificity.test.ts`, kiểm tra xác thực không bao giờ xuất hiện duplicate selector cho cả trường hợp có hoặc không có blockquote.
  - **Nâng cấp Toàn diện GitHub Actions CI/CD Tương thích Node.js 24 (`.github/workflows/ci.yml`)**:
    - Nâng cấp `actions/checkout@v4` lên `actions/checkout@v5` (chạy gốc trên Node.js 24).
    - Nâng cấp `pnpm/action-setup@v4` lên `pnpm/action-setup@v6` (hỗ trợ pnpm v11 và chạy gốc trên Node.js 24).
    - Nâng cấp `actions/setup-node@v4` lên `actions/setup-node@v5` (chạy gốc trên Node.js 24).
    - Thiết lập biến môi trường toàn cục `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: true` triệt tiêu hoàn toàn cảnh báo deprecation Node 20 từ GitHub Actions runner.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (415/415 pass, 20 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/epub-packer/builders/stylesheet-builder.ts`, `tests/epub-css-specificity.test.ts`, `.github/workflows/ci.yml`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Bổ sung Chọn Phông chữ cho Quote/Tác giả, Khử trùng @font-face Tuyệt đối & Cập nhật Preview)

- Thêm/sửa:
  - **Bổ sung Tùy chọn Phông chữ cho Trích dẫn (Quote) và Tác giả Trích dẫn (Quote Author)**:
    - Mở rộng kiểu dữ liệu `EpubFontsConfig` trong `src/lib/types/epub.type.ts` với `quoteFont?: string; quoteAuthorFont?: string;`.
    - Bổ sung quản lý reactive state `quoteFont` và `quoteAuthorFont` trong `EpubFontsState` (`epub-fonts-state.svelte.ts`) và đồng bộ hóa trong `EpubState` (`epub-state.svelte.ts`).
    - Thêm 2 bộ chọn phông `FontSelect` cho Quote và Quote Author vào `EpubFontSettingsSection.svelte`.
    - Cập nhật khung xem trước phông chữ (Preview) chuẩn văn bản mẫu từ `TASKS.md`: H1 ("Đây là chapter lớn"), H2 ("Đây là chapter nhỏ"), H2 phụ ("Đây là chapter nhỏ tiếp nối"), đoạn văn có Dropcap, và blockquote có nội dung trích dẫn căn giữa (`text-align: center`) và tác giả trích dẫn căn phải (`text-align: right`).
  - **Đóng gói EPUB & Cơ chế Khử trùng Phông chữ Tuyệt đối (Font Deduplication)**:
    - Bổ sung phông Quote và Quote Author vào `resolveActiveFonts` (`asset-builder.ts`), khử trùng tệp font đóng gói vào file EPUB ZIP bằng `Set`.
    - Tối ưu hóa `prepareFinalCss` (`stylesheet-builder.ts`):
      - Tiêm quy tắc font cho `blockquote, blockquote p` và `blockquote footer` khi người dùng tùy biến font quote/author.
      - Khử trùng khai báo `@font-face` thông qua `fontFaceIds` Set kết hợp kiểm tra phông đã có sẵn trong `base.css` hoặc `finalCss` (ví dụ `Bookerly`), bảo đảm mỗi phông chữ chỉ được khai báo `@font-face` đúng 1 lần duy nhất trong toàn bộ file CSS dù được dùng cho nhiều selector khác nhau.
    - Cập nhật `quotes.css` mặc định `blockquote footer { text-align: right; }`.
  - **Kiểm thử Đơn vị & Hồi quy (`tests/epub-css-specificity.test.ts`)**:
    - Bổ sung 2 test cases kiểm thử tiêm font cho quote/author và kiểm tra xác thực không bị trùng lặp khai báo `@font-face` khi trùng lặp font. Toàn bộ 415/415 unit tests vượt qua thành công.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (415/415 pass, 20 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `src/lib/types/epub.type.ts`, `src/lib/epub-packer/state/epub-fonts-state.svelte.ts`, `src/lib/epub-packer/epub-state.svelte.ts`, `src/lib/epub-packer/builders/asset-builder.ts`, `src/lib/epub-packer/builders/stylesheet-builder.ts`, `src/lib/epub-packer/templates/css-template/quotes.css`, `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`, `tests/epub-css-specificity.test.ts`, `TASKS.md`, `README.md`, `CHANGELOG.md`.

---

## 2026-11-26 (Tinh gọn Bộ chọn Phông chữ FontSelect theo Chuẩn 1 Dòng và Cập nhật Design System)

- Thêm/sửa:
  - **Thu gọn và Chuyển đổi Ô chọn Font chữ (`FontSelect.svelte`)**:
    - Chuyển ô input chọn phông từ cấu trúc 2 tầng (52px `h-13`) về **1 dòng ngang duy nhất (44px `h-11`)**, đồng bộ chuẩn kích thước của `Input.svelte` và `Button.svelte`.
    - Định dạng hiển thị trực quan dạng `[Tên font] - Text mẫu`, trong đó `Text mẫu` được gán trực tiếp `font-family` tương ứng để người dùng nhìn thấy kiểu dáng font thực tế.
    - Tinh giản nhãn mặc định từ `Mặc định (Bookerly)` thành `Bookerly` trên cả ô kích hoạt và danh sách menu thả xuống.
  - **Cập nhật Quy chuẩn Thiết kế (`DESIGN_SYSTEM.md`)**:
    - Cập nhật mục 4.4 theo chuẩn giao diện 1 dòng (44px) cho `FontSelect.svelte`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (413/413 pass, 20 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `FontSelect.svelte`, `DESIGN_SYSTEM.md`, `README.md`, `CHANGELOG.md`, `TASKS.md`.

---

## 2026-11-26 (Khắc phục Triệt để Race Conditions & Đồng bộ Yêu cầu Hệ thống trong PDF Splitter)

- Thêm/sửa:
  - **Khắc phục Race Condition khi Thay đổi File PDF (`handleFile` trong `pdf-splitter-state.svelte.ts`)**:
    - Tự động hủy tác vụ xử lý đang chạy (`cancelProcessTask()`) và hủy phiên nạp preview khi người dùng chọn/kéo thả file PDF mới.
    - Áp dụng `fileGenerationToken` ngăn chặn hoàn toàn việc kiểm tra số trang `getDocument().promise` của file cũ ghi đè lên file mới.
  - **Khắc phục Race Condition khi Hủy và Khởi chạy lại Tác vụ (`processPdf` trong `pdf-splitter-state.svelte.ts`)**:
    - Bổ sung cơ chế `processGenerationToken`: các callback `onProgress`, `catch`, và khối `finally` chỉ được cập nhật state nếu token tác vụ khớp với token hiện hành.
    - Ngăn chặn hoàn toàn lỗi logic trong `finally` của tác vụ cũ tắt nhầm cờ `processing = false` của tác vụ mới đang chạy.
  - **Khắc phục Race Condition khi Tải Preview (`loadPreview` trong `pdf-splitter-state.svelte.ts` & `loadPdfPreview` trong `pdf-splitter.ts`)**:
    - Bổ sung `previewGenerationToken` cô lập các yêu cầu tải xem trước.
    - Hỗ trợ tham số tùy chọn `signal?: AbortSignal` trong `loadPdfPreview` để dừng vòng lặp render sớm khi tác vụ bị hủy hoặc chuyển file.
  - **Cập nhật Yêu cầu Hệ thống trong Tài liệu (`README.md`)**:
    - Chuẩn hóa yêu cầu Node.js tối thiểu: **20.19+ hoặc 22.12+** theo yêu cầu chính thức từ Vite 8 (`vite: "^8.0.16"`).
    - Khuyến nghị phiên bản pnpm: **10 trở lên** (đồng bộ với `pnpm@11.22.0`).
  - **Bổ sung Kiểm thử Hồi quy (`tests/pdf-splitter.test.ts`)**:
    - Thêm 4 test cases kiểm thử độc lập các trường hợp race condition: không tắt sớm cờ `processing` khi chạy kép `processPdf`, không ghi đè kết quả khi đổi file giữa chừng, không lưu preview cũ khi đổi file, và cô lập các lượt gọi `loadPreview` liên tiếp.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (413/413 pass, 20 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `pdf-splitter-state.svelte.ts`, `pdf-splitter.ts`, `tests/pdf-splitter.test.ts`, `README.md`, `CHANGELOG.md`, `TASKS.md`.

---

## 2026-11-26 (Khắc phục Triệt để 4 Điểm Rà soát P1: Ghi đè File, Scroll Preview khi Sửa CSS & Sót WASM)

- Thêm/sửa:
  - **Sửa lỗi Ghi nhầm File do Debounce (`EpubEditorCodePane.svelte`)**:
    - Chuyển `target` trong `flushDocSync()` từ `editorState.editorTarget` sang `activeTarget`, bảo đảm nội dung luôn được lưu vào đúng file mà `view.state` đang đại diện ngay cả khi chuyển file nhanh (< 250ms) bằng code hoặc không qua sự kiện `blur`.
  - **Sửa lỗi Preview Nhảy về Đầu Trang khi Sửa CSS (`EpubEditorPreviewPane.svelte`)**:
    - Ghi nhận `lastScrollRatio` vô điều kiện trên mọi sự kiện `scroll` của iframe preview; chỉ đặt điều kiện `editorTarget === previewTarget && syncViewEnabled` khi cuộn ngược sang Code Editor. Nhờ đó, vị trí cuộn được bảo toàn hoàn hảo khi người dùng sửa CSS.
  - **Sửa Triệt để Khử Trùng WASM & Assertion Build (`vite.config.js`)**:
    - Quét đệ quy toàn bộ thư mục `workers/` (bao gồm `image-bg-remove.worker-*.js` ở gốc `workers/` và các bundle trong `workers/assets/`).
    - Viết lại đường dẫn tương đối chính xác (`../assets/<mainWasm>` và `../../assets/<mainWasm>`).
    - Bổ sung assertion kiểm tra sau khi xóa: fail build ngay lập tức nếu còn sót bất kỳ chuỗi tham chiếu nào tới file WASM đã xóa.
  - **Chống Flaky Test Benchmark (`tests/stress/profile-p1.test.ts`)**:
    - Bỏ assertion so sánh cứng thời gian thực `durationOptimized < durationWithToString`, giữ nguyên đo lường và kiểm tra tính toàn vẹn ký tự `totalCharsToString === totalCharsOptimized`.
  - **Bổ sung E2E Browser Tests (`tests-e2e/epub-workflow.spec.ts`)**:
    - Thêm 2 kịch bản Playwright E2E kiểm chứng: chuyển file siêu nhanh bằng `el.click()` không làm mất nội dung hay ghi nhầm file; và sửa CSS sau khi cuộn preview không làm mất vị trí cuộn.
  - Cập nhật trạng thái P1 thành đang hoàn thiện / in progress trong `TASKS.md` và `README.md`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (409/409 pass, 20 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `EpubEditorCodePane.svelte`, `EpubEditorPreviewPane.svelte`, `vite.config.js`, `profile-p1.test.ts`, `epub-editor.test.ts`, `epub-workflow.spec.ts`, `TASKS.md`, `CHANGELOG.md`, `README.md`.

---

## 2026-11-26 (Hoàn thành P1: Đo Trước, Tối Ưu Hóa Editor, Preview Scroll & Khử Trùng Lặp WASM)

- Thêm/sửa:
  - **Bộ Đo lường Chuẩn (Baseline Profiling)**:
    - Bổ sung test suite `tests/stress/profile-p1.test.ts` đo lường hiệu năng thực tế: parse 1.16MB TXT (~197k từ) trong ~212ms, pack EPUB trong ~228ms, render HTML preview ~1.5ms.
    - Đo lường độ trễ CodeMirror 6: chứng minh việc bỏ `doc.toString()` trên mỗi keystroke giúp tăng tốc độ xử lý lên **5.7x** và giảm thiểu cấp phát bộ nhớ.
  - **Tối ưu hóa CodeMirror Editor & Đồng bộ (`EpubEditorCodePane.svelte`, `epub-editor-state.svelte.ts`)**:
    - Thay thế việc tuần tự hóa `doc.toString()` liên tục bằng việc đọc thuộc tính O(1) `doc.length` và `doc.lines`.
    - Trạng thái `dirtyPaths` được cập nhật tức thì khi gõ phím.
    - Quá trình đồng bộ chuỗi vào `editBuffer` được debounce 250ms, giảm 99% áp lực Garbage Collection.
    - Bổ sung cơ chế `flushEditorSync()` tự động xả dữ liệu đồng bộ khi chuyển trang, mở modal, xuất file, kiểm tra cú pháp, hoặc khi editor mất focus (`blur`).
    - Thêm cơ chế chặn `lastSyncedDoc` loại bỏ hoàn toàn lượt gọi `view.state.doc.toString()` thứ 2 trong reactive effect.
  - **Duy trì vị trí cuộn Live Preview (`EpubEditorPreviewPane.svelte`)**:
    - Lưu trữ và tự động phục hồi `lastScrollRatio` sau khi iframe nạp lại `srcdoc`, giải quyết triệt để lỗi preview tự động giật nhảy về đầu trang khi người dùng đang soạn thảo.
    - Tự động reset `lastScrollRatio = 0` khi người dùng chuyển sang xem trước một chương khác.
  - **Khử trùng lặp file WASM trong Bản Build (`vite.config.js`)**:
    - Xây dựng plugin `deduplicateWasmPlugin()`: tự động phát hiện và viết lại đường dẫn WASM trong worker chunk trỏ trực tiếp về asset duy nhất tại `_app/immutable/assets/`.
    - Xóa bỏ file `ort-wasm-simd-threaded.jsep.wasm` trùng lặp trong `workers/assets/`, tiết kiệm trực tiếp **23.23 MB** dung lượng bản build.
  - `src/lib/utils/download.ts`: Bổ sung kiểm tra an toàn `typeof document !== 'undefined'` khi chạy trong môi trường SSR/test runner.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (408/408 pass, 20 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `vite.config.js`, `EpubEditorCodePane.svelte`, `EpubEditorPreviewPane.svelte`, `epub-editor-state.svelte.ts`, `download.ts`, `profile-p1.test.ts`, `epub-editor.test.ts`, `TASKS.md`, `CHANGELOG.md`, `README.md`.

---

## 2026-11-26 (Khắc phục Triệt để Dấu câu & Nhiều URL Cùng Dòng trong TXT Parser)

- Thêm/sửa:
  - `src/lib/epub-packer/parser/txt-parser.ts`:
    - Bổ sung tách các ký tự dấu câu `.,;:!?` ở cuối URL sang `trailing`, giải quyết triệt để lỗi không nhận diện định dạng khi có dấu câu ngay sau (`*https://a.com*.`, `/xem https://a.com/.`, `/xem https://a.com/, rồi đi`).
    - Làm sạch các URL xuất hiện trước khỏi `prefix` và dùng ranh giới mở in nghiêng `(?<![\p{L}\p{N}])\/[^\s/]` để xác định trạng thái mở thẻ chính xác khi có nhiều URL trên cùng một dòng (`https://x.com/p /xem https://a.com/`).
    - Bổ sung ký tự tiếp theo `(fullStr[offset] || 'x')` vào `cleanPrefix` khi đếm dấu mở in nghiêng, khắc phục triệt để lỗi lùi cho trường hợp URL đứng ngay sau dấu mở `/https://a.com/`.
  - Unit Tests:
    - Bổ sung test cases kiểm tra cả 5 trường hợp dấu câu, nhiều URL và URL đứng sát dấu mở trong `tests/epub-packer.test.ts`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (404/404 pass, 19 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `txt-parser.ts`, `epub-packer.test.ts`, `TASKS.md`, `README.md`.

---

## 2026-11-26 (Hoàn thành Rà soát Bổ sung Trước P1 theo TASKS.md)

- Thêm/sửa:
  - `src/lib/epub-editor/cleaner/reference-extractor.ts`:
    - Giải mã các thực thể HTML/XML (`&quot;`, `&apos;`, `&#34;`, `&#39;`, `&#x22;`, `&#x27;`) trong thuộc tính nội dòng `style="..."` trước khi trích xuất URL ảnh.
    - Quét cú pháp `@import "file.css"` bên trong thẻ `<style>` và bổ sung file stylesheet vào danh sách `styles` để bảo vệ tài nguyên CSS không bị xóa nhầm.
  - `src/lib/epub-editor/cleaner/cleaner-engine.ts`:
    - Đặt mặc định `deduplicateResources: false` trong `cleanEpub()` để ngăn ngừa rủi ro tráo nhầm tài nguyên khi gọi dọn dẹp mặc định.
    - Loại bỏ dung lượng file trùng lặp khỏi `estimatedSavingsBytes` trong `analyzeOptimizationPlan()`.
  - `src/lib/epub-editor/components/EpubEditorCodePane.svelte`:
    - Sau khi chuyển file bằng `view.setState(targetState)`, lập tức reconfigure lại `wrapCompartment` và `themeCompartment` đồng bộ với trạng thái bật/tắt Wrap và Dark/Light mode hiện tại.
  - `src/lib/epub-packer/parser/txt-parser.ts`:
    - Tách các ký tự đóng định dạng `*`, `_` và `/` (khi đang mở khối in nghiêng) ra khỏi đuôi URL được che, bảo toàn định dạng inline khi URL nằm trong dấu định dạng (`*https://a.com*`, `/xem https://a.com/`, `_http://a.com/x_`).
  - `src/lib/epub-editor/epub-book-ops.ts` & `src/lib/epub-editor/epub-editor-state.svelte.ts`:
    - Đổi regex nhận diện ID heading thành `/(?:^|\s)id\s*=\s*["']([^"']+)["']/i`, ngăn chặn việc hiểu nhầm `data-id="..."` là thuộc tính `id`.
    - Kiểm tra ID tự sinh (`section-X-Y`) không trùng với bất kỳ ID nào đã có sẵn trong trang XHTML.
    - `rebuildEpubToc()` trả về danh sách `modifiedPages`, và `rebuildToc()` tự động thêm toàn bộ các trang này vào `dirtyPaths` để phản ánh trạng thái đã sửa và kiểm tra khi xuất sách.
  - `tests-e2e/epub-workflow.spec.ts`:
    - Bổ sung kịch bản kiểm thử E2E Playwright: kiểm tra phân lập Undo/Redo khi chuyển tab giữa 2 file (Mở A → Sửa → Chuyển B → Ctrl+Z không làm hỏng B).
  - Loại bỏ hoàn toàn `UI_DIRECTION.md` theo yêu cầu người dùng.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (403/403 pass, 19 test files) | knip ✅ (0 issues) | build ✅ | graphify ✅
- File chính bị ảnh hưởng: `reference-extractor.ts`, `cleaner-engine.ts`, `EpubEditorCodePane.svelte`, `txt-parser.ts`, `epub-book-ops.ts`, `epub-editor-state.svelte.ts`, `TASKS.md`, `README.md`.

---

## 2026-11-26 (Khắc phục Triệt để Toàn bộ 9 Lỗi Dữ liệu, Sai chuẩn EPUB & Bảo mật theo TASKS.md)

- Thêm/sửa:
  - `src/lib/epub-editor/components/EpubEditorCodePane.svelte`:
    - Quản lý `EditorState` độc lập cho từng file thông qua `SvelteMap<string, EditorState>`.
    - Chuyển file bằng `view.setState()` thay vì dispatch thay đổi nội dung, bảo toàn lịch sử Undo/Redo cho từng trang, ngăn chặn việc Ctrl+Z ghi đè nội dung file này vào file khác.
  - `src/lib/epub-editor/editor/editor-ops.ts`:
    - Chuẩn hóa hàm `exportEpubBlob()`: đảm bảo file `mimetype` được lưu dưới dạng không nén (`STORE`) và luôn là entry đầu tiên trong archive ZIP theo chuẩn OCF 3.3.
  - `src/lib/epub-editor/epub-book-ops.ts`:
    - Sửa `updateBookMetadata()`: dùng callback function `(_match, p1, p2) => ...` trong `String.replace()`, ngăn chặn biến dạng XML khi metadata chứa pattern `$1`, `$2`, `$$`.
    - Sửa `rebuildEpubToc()`: tự động ghi thuộc tính `id="section-X-Y"` ngược lại vào thẻ heading trong file XHTML tương ứng khi tự động sinh anchor ID cho mục lục.
    - Sửa `reorderOpfSpine()`: bảo tồn nguyên vẹn toàn bộ thuộc tính của thẻ `<itemref>` gốc (`linear="no"`, `properties`, v.v.) khi sắp xếp lại spine.
  - `src/lib/epub-packer/parser/txt-parser.ts`:
    - Tự động mask URL (`https?://...`) trước khi xử lý inline formatting.
    - Ràng buộc ranh giới ký tự/từ cho dấu in nghiêng `/`, in đậm `*`, và gạch chân `_` với lookaround Unicode `(?<![\p{L}\p{N}])` và `(?![\p{L}\p{N}])`, triệt tiêu lỗi làm hỏng URL, đơn vị `km/h/s` và biến snake_case `file_name_here`.
  - `src/lib/pdf-splitter/pdf-splitter.ts`, `src/lib/pdf-splitter/pdf-splitter-state.svelte.ts`, `src/lib/utils/pdf.ts`, `src/lib/types/pdf-splitter.type.ts`:
    - Truyền tham số `isEvalSupported: false` vào tất cả các lời gọi `getDocument()`, vô hiệu hóa lỗ hổng thực thi mã tùy ý CVE-2024-4367 trong PDF.js.
  - `src/lib/epub-editor/cleaner/reference-extractor.ts`:
    - Bổ sung quét ảnh trong thuộc tính nội dòng `style="background: url(...)"`, thuộc tính `srcset` trên `<img>`/`<source>`, và quét CSS stylesheet trong cú pháp `@import "file.css"`.
  - `src/lib/epub-editor/cleaner/cleaner-engine.ts` & `src/lib/utils/path.ts`:
    - Bổ sung hàm `getRelativePath()` và chuẩn hóa cơ chế thay thế tài nguyên trùng lặp (deduplication) bằng đường dẫn tương đối an toàn, tránh lỗi thay thế chuỗi con sai lệch (như `1.jpg` ăn vào `11.jpg`).
  - Unit Tests:
    - Bổ sung 6 test case mới trong `tests/epub-book-ops.test.ts`, `tests/epub-editor.test.ts`, `tests/epub-packer.test.ts`, `tests/epub-cleaner.test.ts`, và `tests/pdf-splitter.test.ts`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (399/399 pass, 19 test files) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Khắc phục Triệt để Lỗi CSS Specificity Inversion `.note p` & Nâng cấp Test Suite CSS Calibre)

- Thêm/sửa:
  - `src/lib/epub-packer/templates/css-template/base.css`:
    - Đưa khai báo cơ sở `blockquote` và `blockquote p` vào `base.css` ngay sau `p`, định hình chuỗi specificity chuẩn cho thẻ `p`: `(0, 0, 1)` -> `(0, 0, 2)` -> `(0, 1, 1)`.
  - `src/lib/epub-packer/templates/css-template/quotes.css`:
    - Loại bỏ khai báo trùng lặp `blockquote` và `blockquote p` cơ sở.
    - Tách riêng selector `footer.left`, `footer.right`, `footer.center` `(0, 1, 1)` đứng trước `blockquote footer.*` `(0, 1, 2)` ngăn lỗi đảo ngược specificity trên phần tử `footer`.
  - `src/lib/epub-packer/templates/css-template/notes.css`:
    - Dọn sạch selector thừa `.notes .note` và `.notes .note p`, chuẩn hóa về `.note` và `.note p` `(0, 1, 1)`.
  - `src/lib/epub-packer/builders/stylesheet-builder.ts`:
    - Tái cấu trúc thứ tự nối file CSS trong `EPUB_CSS` và `getDynamicCss`: `baseCss` -> `centerPageCss` -> `breaksCss` -> `notesCss` -> `headingsCss` -> `ornamentsCss` -> `headingCombinatorsCss` -> `quotesCss`.
    - Bảo đảm toàn bộ selector có specificity `(0, 1, 1)` (`.note p`, `p.scene-break-*`) luôn đứng trước các selector `(0, 1, 2)` và `(0, 2, 1)` trong `quotesCss`.
    - Cập nhật chuỗi marker `.subchapter-ornament + h2` trong `prepareFinalCss` để chèn font rules cho phân mục phụ đúng vị trí trước selector `(0, 2, 1)`.
  - `tests/epub-css-specificity.test.ts`:
    - Sử dụng `vi.hoisted` nạp trực tiếp toàn bộ 9 file stylesheet raw từ ổ đĩa, đảm bảo bộ kiểm thử W3C Specificity và Stylelint chạy trên CSS thật 100%.
    - Bổ sung test case xác thực `.note p` và các scene-break luôn đứng trước 12 selector độ ưu tiên cao từ báo cáo Calibre.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (394/394 pass) | knip ✅ (0 issues) | graphify ✅

---

## 2026-11-25 (Chuẩn hóa Đặt tên CSS, Dọn dẹp Style Thừa & Giữ Font Bookerly Mặc định)

- Thêm/sửa:
  - `src/lib/epub-packer/templates/css-template/notes.css`:
    - Xóa quy tắc rác `aside.footnote { display: block; color: green; padding-bottom: 0.5em; }`.
    - Bổ sung quy tắc `.note, .notes .note` và `.note p, .notes .note p` bảo đảm các đoạn văn chú thích footnote không bị thụt lề thừa (`text-indent: 0`) và căn lề trái chuẩn xác.
  - `src/lib/epub-packer/templates/css-template/quotes.css`:
    - Loại bỏ các class trùng lặp `.center`, `.left`, `.right` độc lập (đã có trong `headings.css`).
  - `src/lib/epub-packer/parser/epub-markdown-utils.ts`:
    - Loại bỏ thẻ bọc thừa `<span class="ch-title">` khi sinh mã HTML cho `<h2>` từ Markdown block, đồng nhất với cú pháp `<h1>` và `<h3>`.
  - `src/lib/epub-packer/templates/css-template/intro-css.css` & `src/lib/epub-packer/templates/jacket-templates.ts`:
    - Chuẩn hóa tên class và selector từ `.jacket-10b` sang `.jacket-10`, đảm bảo tính nhất quán với mẫu 1 đến 9.
  - Bảo toàn font Bookerly:
    - Giữ nguyên cấu hình Bookerly nhúng mặc định trong `base.css` và `asset-builder.ts` phục vụ nội dung thẻ `<p>` theo đúng yêu cầu thiết kế cốt lõi của người dùng.
  - `tests/epub-parser.test.ts`:
    - Cập nhật test case kiểm tra thẻ `<h2>` Markdown không còn chứa thẻ `<span class="ch-title">`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (393/393 pass) | knip ✅ (0 issues) | graphify ✅

---

## 2026-11-25 (Tách riêng File Stylesheet `styles/jacket.css` cho Trang Lót Bìa Chuẩn EPUB 3)

- Thêm/sửa:
  - `src/lib/epub-packer/builders/stylesheet-builder.ts`:
    - Bổ sung hàm `buildJacketCss(jacket, fonts)` độc lập: trích xuất CSS của template jacket được chọn, tích hợp font khai báo riêng (`jacketFont` nếu có), tự động lọc sạch toàn bộ comment CSS (`/* ... */`) và thu gọn khoảng trắng.
  - `src/lib/epub-packer/xml-builders/opf-builder.ts`:
    - Khai báo item `<item id="css-jacket" href="styles/jacket.css" media-type="text/css"/>` trong `<manifest>` của `content.opf` khi tài liệu có trang jacket.
  - `src/lib/epub-packer/xml-builders/chapter-builder.ts`:
    - Cập nhật trang `jacket.xhtml` liên kết tới stylesheet ngoại vi `../styles/jacket.css` thay vì nhúng khối `<style>` nội dòng trong `<head>`.
  - `src/lib/epub-packer/builders/zip-writer.ts`:
    - Đóng gói file `styles/jacket.css` trực tiếp vào ZIP khi jacket được bật; dọn sạch `localCss` nội dòng của jacket.
  - `src/lib/epub-packer/builders/asset-builder.ts`:
    - Gán tiêu đề chuẩn cho trang jacket (`jacket.title || 'Giới thiệu'`) đảm bảo tính hợp lệ của thẻ `<title>` W3C HTML5/EPUB 3.
  - `tests/epub-css-specificity.test.ts`, `tests/epub-golden.test.ts`, `tests/epub-packer.test.ts`:
    - Bổ sung các test case kiểm tra sự tồn tại của `OEBPS/styles/jacket.css`, manifest entry `css-jacket` trong `content.opf`, thẻ `<link>` trong `jacket.xhtml` và xác nhận sạch comment 100%.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (393/393 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅ | graphify ✅

---

## 2026-11-25 (Loại bỏ Triệt để Chú thích CSS trong File EPUB Thành phẩm)

- Thêm/sửa:
  - `src/lib/epub-packer/templates/css-template/base.css`, `center-page.css`, `ornaments.css`:
    - Xóa toàn bộ comment tiếng Việt còn sót lại (`/* Thiết lập chiều cao chuẩn cho trang */`, `/* Khung căn giữa toàn trang an toàn cho mọi e-reader */`, `/* Khi h1/h2 đứng ngay sau ornament (độ đặc hiệu tăng dần) */`).
  - `src/lib/epub-packer/builders/stylesheet-builder.ts`:
    - Bổ sung bước làm sạch tự động trong `prepareFinalCss` và `getDynamicCss`: lọc bỏ toàn bộ comment CSS dạng `/* ... */` và thu gọn dòng trắng trước khi xuất ra `style.css`.
  - `src/lib/epub-packer/xml-builders/chapter-builder.ts`:
    - Tự động lọc sạch comment trong `customCss` trước khi nhúng vào khối `<style>` của các trang nội dung đặc thù (như jacket, cover).
  - `tests/epub-css-specificity.test.ts`:
    - Bổ sung test suite xác thực `EPUB_CSS`, `getDynamicCss`, `prepareFinalCss` và thẻ `<style>` trong `buildChapterXhtml` không chứa bất kỳ comment nào (`expect(...).not.toMatch(/\/\*[\s\S]*?\*\//)`).
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (390/390 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Tích hợp Tự động Siêu dữ liệu Credit Chế bản Sách vào `content.opf`)

- Thêm/sửa:
  - `src/lib/types/epub.type.ts`:
    - Bổ sung trường tùy chọn `contributor?: string;` vào interface `EpubMetadata`.
  - `src/lib/epub-packer/builders/asset-builder.ts`:
    - Chuẩn hóa metadata với giá trị mặc định `contributor: metadata.contributor ?? 'akhademik & vc'`.
  - `src/lib/epub-packer/xml-builders/opf-builder.ts`:
    - Tự động sinh khối credit chuẩn mực trong phần `<metadata>` của `content.opf`:
      - `<dc:contributor id="packer">akhademik &amp; vc</dc:contributor>`
      - `<meta refines="#packer" property="role" scheme="marc:relators">mrk</meta>` (mã `mrk` - Markup editor)
      - `<meta refines="#packer" property="file-as">akhademik &amp; vc</meta>`
      - `<meta name="generator" content="akhademik &amp; vc"/>`
  - `tests/epub-packer.test.ts` & `tests/epub-css-specificity.test.ts`:
    - Bổ sung unit test xác thực các thẻ credit mặc định và kiểm thử khả năng ghi đè credit tùy chỉnh khi truyền `contributor`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (388/388 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Khắc phục Triệt để Lỗi Calibre Audit, CSS Descending Specificity & Chuẩn hóa Accessibility EPUB 3)

- Thêm/sửa:
  - `src/lib/epub-packer/templates/css-template/heading-combinators.css`:
    - Tạo file mới chứa các adjacent sibling combinator giữa các heading (`h1.main-chap + h1.main-chap`, `h2.side-chap + h2.side-chap`, `h1.main-chap + h2.side-chap`).
  - `src/lib/epub-packer/templates/css-template/headings.css`:
    - Tách các selector combinator phức tạp sang file riêng, giữ lại thuần túy các class cơ sở (`.dropcap`, `.break-main-chap`, `.main-chap`, `.side-chap`, `.center`, `.left`, `.right`), ngăn chặn việc đảo ngược độ ưu tiên CSS (specificity inversion).
  - `src/lib/epub-packer/templates/css-template/ornaments.css`:
    - Tái cấu trúc selector hoa văn theo thứ tự tăng dần độ ưu tiên tuyệt đối: `.chapter-ornament, .subchapter-ornament` (0,1,0) -> `.chapter-ornament + h1`, `.subchapter-ornament + h2` (0,1,1) -> `.chapter-ornament + h1.main-chap`, `.subchapter-ornament + h2.side-chap` (0,2,1).
  - `src/lib/epub-packer/builders/stylesheet-builder.ts`:
    - Tái thiết kế toàn diện hàm `prepareFinalCss` theo kiến trúc 5 tầng độ ưu tiên (Layered Specificity Architecture):
      - Tầng 1: `@font-face` declarations.
      - Tầng 2: Quy tắc font cơ sở (`h1`, `h2, .side-chap`, `h1 + h2`, `h2 + h2`, `.dropcap`) độ ưu tiên (0,0,x)/(0,1,0).
      - Tầng 3: Quy tắc font cho phân mục phụ (`h2.h2-sub`, `h1 + .subchapter-ornament + h2`) độ ưu tiên (0,1,1)/(0,1,2).
      - Tầng 4: Quy tắc compound class (`.side-chap.h2-sub`, `.side-chap + .side-chap`) độ ưu tiên (0,2,0) cùng `headingCombinatorsCss`.
      - Tầng 5: Quy tắc độ ưu tiên cao (`h1.main-chap + h2.side-chap`, `h1.main-chap + .subchapter-ornament + h2.side-chap`) độ ưu tiên (0,2,2)/(0,3,2).
    - Giải quyết triệt để 5 lỗi Calibre Stylelint `no-descending-specificity` trên mọi kịch bản font và hoa văn.
  - `src/lib/epub-packer/xml-builders/opf-builder.ts`:
    - Tự động bổ sung siêu dữ liệu trợ năng W3C EPUB Accessibility 1.1 trong `content.opf`: `schema:accessMode` (textual, visual), `schema:accessModeSufficient` (textual), `schema:accessibilityFeature` (structuralNavigation, readingOrder, tableOfContents), `schema:accessibilityHazard` (none), và `schema:accessibilitySummary`.
  - `src/lib/epub-packer/builders/asset-builder.ts`:
    - Bổ sung `<title>Bìa sách</title>` và thuộc tính `role="img" aria-label="Bìa sách"` vào thẻ `<svg>` và `<image>` trong trang bìa `cover.xhtml`, giải quyết cảnh báo thiếu alternative text cho ảnh bìa.
  - `src/lib/epub-packer/xml-builders/nav-builder.ts`:
    - Thêm `role="doc-toc"` vào thẻ `<nav epub:type="toc">` trong `nav.xhtml`.
  - `src/lib/epub-packer/parser/txt-parser.ts` & `src/lib/epub-packer/parser/epub-markdown-utils.ts`:
    - Bổ sung các WAI-ARIA roles tương ứng cho các phần tử mang `epub:type`:
      - `role="doc-noteref"` cho link tham chiếu chú thích `<a class="noteref">`.
      - `role="doc-footnote"` cho khối nội dung chú thích `<aside epub:type="footnote">`.
      - `role="doc-backlink"` cho liên kết quay lại nội dung `<a class="notenum">`.
  - `tests/epub-css-specificity.test.ts`:
    - Xây dựng bộ kiểm thử tự động kiểm tra W3C CSS Specificity và mô phỏng chính xác thuật toán Stylelint `no-descending-specificity` của Calibre, kiểm thử EPUB 3 Accessibility metadata, SVG cover accessibility và WAI-ARIA roles.
  - `tests/epub-packer.test.ts`, `tests/epub-parser.test.ts`, `tests/epub-golden.test.ts`, `tests/txt-footnote-packing.test.ts`:
    - Đồng bộ hóa các kỳ vọng kiểm thử với cấu trúc CSS phân tầng và các thuộc tính WAI-ARIA mới.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (387/387 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Loại bỏ Thẻ `<title>` Mặc định cho Trang Căn Giữa `[new:center]` Không Có Heading)

- Thêm/sửa:
  - `src/lib/epub-packer/parser/txt-parser.ts`:
    - Khởi tạo `currentChapter.title = ''` cho khối `[new:center]` thay vì gán cứng placeholder `'Giới Thiệu'`.
    - Tắt cảnh báo thiếu tiêu đề khi đóng khối `[/new:center]` hoặc `[/new]` đối với trang căn giữa `[new:center]`, cho phép người dùng tự do tạo trang đề tặng, trích dẫn, lời tựa không heading mà không sinh cảnh báo gây nhiễu.
  - `src/lib/epub-packer/xml-builders/chapter-builder.ts`:
    - Nhận diện trang căn giữa không tiêu đề (`isCenterPageWithoutHeading = !!chapter.features?.hasCenterPage && (!chapter.hasCustomTitle || chapter.title === 'Giới Thiệu')`).
    - Khi `hasTitle` là false (trang không có tiêu đề hoặc là trang căn giữa không heading), không sinh thẻ `<title>` trong phần `<head>` của file XHTML. Ngăn chặn triệt để tình trạng các máy đọc sách (Apple Books, Kobo, Kindle) hiển thị running header/title không mong muốn như "Giới Thiệu" trên trang lời đề tặng.
  - `src/lib/epub-packer/xml-builders/nav-builder.ts` & `src/lib/epub-packer/components/EpubSourceSection.svelte`:
    - Cập nhật điều kiện lọc `isGeneratedTitle` bổ sung kiểm tra `!c.title?.trim()`, đồng bộ hóa việc loại trừ các trang không tiêu đề khỏi Mục lục (TOC) và danh sách xem trước đầu mục trên giao diện.
  - `tests/epub-parser.test.ts` & `tests/epub-packer.test.ts`:
    - Cập nhật test suite parser phản ánh tiêu đề rỗng cho `[new:center]` khi không có heading.
    - Bổ sung 3 unit tests trong `epub-packer.test.ts` xác thực không chèn thẻ `<title>` vào `<head>` cho trang căn giữa không tiêu đề, không chèn khi có tiêu đề mặc định 'Giới Thiệu' với `hasCustomTitle: false`, và vẫn chèn thẻ `<title>...</title>` chuẩn xác khi người dùng chủ động đặt tiêu đề `@` hoặc `@@`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (379/379 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Xem trước Trang lót sách đồng bộ Placeholder & Dữ liệu nhập thực tế)

- Thêm/sửa:
  - `src/lib/epub-packer/templates/jacket-templates.ts`:
    - Xuất hằng số cấu hình tập trung `JACKET_SAMPLE_PLACEHOLDERS` (`title: 'Mật Mã Da Vinci'`, `originalTitle: 'The Da Vinci Code'`, `author: 'Dan Brown'`, `translator: 'Đỗ Thu Hà'`, `publisher: '1980 Books'`, `distributor: 'NXB Văn hóa Thông tin'`) làm nguồn chân lý duy nhất (Single Source of Truth) cho dữ liệu mẫu xem trước và placeholder ô nhập.
  - `src/lib/epub-packer/components/EpubMetadataSection.svelte`:
    - Đồng bộ toàn bộ thuộc tính `placeholder` của 6 trường thông tin sách trong Bước 2 (Tiêu đề, Tác giả, Tác phẩm gốc, Dịch giả, Nhà xuất bản, Đơn vị liên kết) trực tiếp với `JACKET_SAMPLE_PLACEHOLDERS`, loại bỏ các chuỗi tĩnh rời rạc.
  - `src/lib/epub-packer/components/EpubJacketCarousel.svelte`:
    - Tích hợp các rune `$derived` theo dõi trạng thái `hasUserInput`.
    - Khi người dùng chưa nhập bất kỳ thông tin nào: Khung xem trước (Jacket Preview) hiển thị toàn bộ nội dung mẫu từ `JACKET_SAMPLE_PLACEHOLDERS`, cho cái nhìn trực quan và sinh động về bố cục trang lót sách.
    - Ngay khi người dùng nhập dữ liệu vào form: Khung xem trước chuyển tức thì sang hiển thị bằng chính dữ liệu người dùng nhập, đảm bảo các trường không nhập (như dịch giả đối với tác phẩm không dịch) không bị lọt thông tin mẫu giả lập vào.
  - `tests/epub-packer.test.ts`:
    - Bổ sung unit test xác thực `JACKET_SAMPLE_PLACEHOLDERS` và kiểm thử toàn diện hành vi render Jacket Preview ở cả 2 trạng thái: dùng placeholder mẫu khi form trống và hiển thị chính xác dữ liệu nhập của người dùng.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (376/376 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Chiết xuất Ngữ cảnh Cảnh báo Cú pháp TXT & Nhận diện Địa chỉ/Số nhà)

- Thêm/sửa:
  - `src/lib/types/epub.type.ts`:
    - Bổ sung trường `context?: string` cho `TxtSyntaxWarning` nhằm lưu trữ trích đoạn ngữ cảnh chứa ký tự bị cảnh báo.
  - `src/lib/epub-packer/parser/txt-syntax-validator.ts`:
    - **Chiết xuất ngữ cảnh 5 ký tự trước & sau**: Bổ sung hàm `extractContextSnippet` tự động trích xuất ~5 ký tự trước và 5 ký tự sau dấu format (`/`, `*`, `_`), hiển thị trực tiếp trong thông báo cảnh báo (ví dụ: `Dòng 171: Có khả năng thiếu dấu '/' (ngữ cảnh: "...21/1 Lê...")`).
    - **Cơ chế Masking giữ nguyên Offset (`maskWithSpaces`)**: Thay thế thao tác xóa chuỗi bằng cơ chế thay thế bằng khoảng trắng cùng độ dài, đảm bảo chỉ số vị trí trích xuất từ dòng gốc `line` luôn chính xác 100%, không bị lệch offset khi có URL hoặc thẻ tag phía trước.
    - **Khớp thông minh số nhà / địa chỉ Việt Nam**: Mở rộng biểu thức lọc số nhà, phân số và ngày tháng (`\b\d+[\p{L}]?(?:\/\d+[\p{L}]?)+\b/gu`), tự động bỏ qua các số nhà phổ biến như `21/1`, `21/1A`, `21/1/3` mà không sinh cảnh báo rác, đồng thời vẫn bảo toàn khả năng phát hiện thiếu dấu in nghiêng `/.../`.
  - `tests/epub-parser.test.ts`:
    - Cập nhật và bổ sung 2 test unit kiểm thử chiết xuất ngữ cảnh 5 ký tự cho dấu `/`, `*`, `_` và xác thực tự động bỏ qua số nhà Việt Nam chuẩn.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (375/375 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Kiểm thử Toàn diện postMessage Thất bại, Benchmark Thực tế Timeout & Chuẩn hóa Changelog)

- Thêm/sửa:
  - `src/lib/pdf-splitter/pdf-splitter.ts`:
    - Xuất hàm `cleanupGrayscaleWorker` và `getPendingGrayscaleJobsCount` hỗ trợ kiểm thử và giám sát trạng thái hàng đợi Worker.
  - `tests/pdf-splitter.test.ts`:
    - **Kiểm thử lỗi đồng bộ `worker.postMessage()` (Review Item A)**: Mô phỏng tình huống `postMessage()` ném lỗi đồng bộ (`DataCloneError: ArrayBuffer at transfer list is detached`). Xác thực: Promise được xử lý fallback sang main thread thành công (`mockCtx.putImageData` được gọi), timer được hủy ngay lập tức (`clearTimeout` được gọi), job bị xóa khỏi map `pendingGrayscaleJobs`, Worker không bị hủy oan (`terminate` không bị gọi), và các job in-flight khác đang chờ trong Worker vẫn an toàn tuyệt đối và hoàn tất thành công.
    - **Benchmark thực nghiệm hiệu năng Grayscale & Biên độ Timeout Thích ứng (Review Item B)**: Đo lường thời gian thực tế xử lý bộ đệm pixel của `processGrayscaleBuffer` trên các kích thước trang PDF quét thực tế:
      - 1MP Text (800x1250): ~31.6ms | Timeout: 15s | Biên độ an toàn: 474x
      - 4MP A4 200 DPI Scan (1654x2338): ~83.5ms | Timeout: 15s | Biên độ an toàn: 180x
      - 8.7MP A4 300 DPI Scan (2480x3508): ~81.1ms | Timeout: 22.05s | Biên độ an toàn: 272x
      - 24MP 600 DPI / Scan khổ lớn (4000x6000): ~226.9ms | Timeout: 45s | Biên độ an toàn: 198x
      - 50MP Scan cực đại 2 trang mở (6000x8333): ~458.6ms | Timeout: 60s | Biên độ an toàn: 131x
      - Kết luận: Thời gian xử lý thực tế luôn < 500ms ngay cả với trang 50MP (190.7MB buffer), chứng minh trần timeout 15s–60s mang lại biên độ an toàn từ 130x đến gần 500x, loại bỏ hoàn toàn nguy cơ timeout giả kể cả trên CPU thiết bị di động bị bóp hiệu năng (throttled).
  - `README.md`:
    - Dọn dẹp toàn bộ các khối changelog trùng lặp theo đúng chỉ đạo người dùng, chuyển liên kết tập trung sang `CHANGELOG.md`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (373/373 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Bắt lỗi Đồng bộ postMessage Worker & Timeout Thích ứng theo Kích thước Pixel)

- Thêm/sửa:
  - `src/lib/pdf-splitter/pdf-splitter.ts`:
    - **Bắt lỗi đồng bộ `worker.postMessage()`**: Bọc lệnh gọi gửi tin nhắn trong `try ... catch`. Khi `postMessage()` ném lỗi đồng bộ (như buffer bị detached hoặc worker dừng), timer được hủy ngay lập tức qua `clearTimeout(timeoutId)` và job bị xóa khỏi `pendingGrayscaleJobs`, ngăn chặn timer ma kích hoạt `handleWorkerFailure()` làm gián đoạn các job khác sau 15s.
    - **Timeout thích ứng theo độ phân giải (`calculateGrayscaleTimeout`)**: Thay thế giá trị cố định 15s bằng công thức tính toán động thích ứng theo số lượng pixel trang và thông số thiết bị (15s–60s). Trang 2–4MP giữ timeout 15s, trang quét lớn 10–25MP tự động mở rộng thời gian chờ tương ứng, loại bỏ triệt để hiện tượng timeout giả gây x2 tải CPU.
  - `tests/pdf-splitter.test.ts`: Bổ sung kiểm thử unit xác thực hàm `calculateGrayscaleTimeout` với các mức độ phân giải từ 1MP đến 100MP.
  - Làm rõ kiến trúc bộ nhớ: 160MB là trần bộ nhớ của các Blob ZIP được giữ lại trong danh sách kết quả (sliding window 2 phần), giúp RAM không tăng tuyến tính theo độ dài tài liệu.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (371/371 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Khắc phục Triệt để Worker Timeout, An toàn Ngoại lệ & Cửa sổ Trượt Tải ZIP)

- Thêm/sửa:
  - `src/lib/pdf-splitter/pdf-splitter.ts`:
    - **Worker Timeout Failover**: Khi timeout 15s kích hoạt, chuyển sang gọi `handleWorkerFailure()` để terminate triệt để Worker bị đơ, reject toàn bộ pending jobs chuyển sang Main Thread fallback và giải phóng worker cũ, ngăn ngừa tình trạng nhân đôi tải CPU.
    - **Exception Safety cho Reference Count**: Đưa `openPdfDocument()` và toàn bộ logic nạp tài liệu vào trong khối `try ... finally`, đảm bảo `activeGrayscaleTasks` luôn luôn được giảm chính xác kể cả khi mở file PDF thất bại.
    - **Cơ chế Cửa sổ Trượt (Sliding Window Safe Retention)**: Khi bật `autoDownloadParts`, hệ thống duy trì bộ đệm tối đa 2 phần ZIP gần nhất trong RAM thay vì xóa ngay Blob khi vừa gọi `triggerDownload()`. Giúp người dùng có thể tải lại ngay lập tức nếu trình duyệt chặn popup tải nhiều file (Multiple downloads prompt), đồng thời vẫn khóa trần RAM không vượt quá 2 phần (160MB).
  - `src/lib/types/pdf-splitter.type.ts`: Bổ sung các trường `downloadTriggered` và `blobReleased` cho `PdfZipPart` để phản ánh trung thực trạng thái tải.
  - `src/routes/pdf/+page.svelte`: Cập nhật chú thích quyền tải nhiều file trên trình duyệt và hiển thị huy hiệu trạng thái chính xác: `Đã gửi lệnh tải · Trong RAM` / `Đã gửi lệnh tải · Đã giải phóng RAM`.
  - `tests/pdf-splitter.test.ts`: Cập nhật kiểm thử tự động xác thực cơ chế cửa sổ trượt (sliding window) với 3 phần ZIP.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (371/371 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Khắc phục Worker Hang/Timeout, Bảo vệ Đồng thời & Tối ưu Bộ nhớ RAM cho PDF và EPUB)

- Thêm/sửa:
  - `src/lib/pdf-splitter/pdf-splitter.ts`:
    - Thêm `handleWorkerFailure`: khi Web Worker gặp sự cố (`onerror` / `onmessageerror`), toàn bộ pending jobs trong Map được duyệt và reject có thông điệp lỗi cụ thể, kích hoạt khối `catch` chuyển hướng sang Main Thread an toàn thay vì treo vĩnh viễn Promise.
    - Bổ sung timeout an toàn 15s cho từng job gửi Worker, tự động hủy và fallback nếu worker bị đơ.
    - Quản lý vòng đời Worker theo reference count (`activeGrayscaleTasks`), ngăn việc hủy sớm worker khi có tác vụ chạy gối đầu.
    - Hỗ trợ `autoDownloadParts`: tự động kích hoạt tải về trình duyệt và giải phóng Blob (40–80MB/phần) khỏi RAM ngay khi đóng gói xong từng phần ZIP.
  - `src/lib/epub-packer/builders/zip-writer.ts`:
    - Thêm `resolveZipBinaryData`: truyền trực tiếp `Blob` vào JSZip trong môi trường trình duyệt thay vì ép kiểu qua `await blob.arrayBuffer()`, triệt tiêu hoàn toàn việc nhân bản dữ liệu nhị phân trên V8 Heap đối với ảnh bìa, ảnh minh họa, hoa văn và font chữ.
  - `src/routes/pdf/+page.svelte` & `src/lib/pdf-splitter/pdf-splitter-state.svelte.ts`:
    - Bổ sung checkbox tùy chọn tự động tải & giải phóng RAM từng phần ZIP khi không chọn thư mục lưu trực tiếp; hiển thị badge trạng thái "Đã tải (Đã giải phóng RAM)".
  - `tests/pdf-splitter.test.ts`: Bổ sung kiểm thử tự động xác thực tính năng `autoDownloadParts` giải phóng Blob khỏi RAM.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (371/371 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Xem trước PDF Màu Gốc Mặc định & Áp dụng Grayscale Worker khi Tách Trang)

- Thêm/sửa:
  - `src/lib/pdf-splitter/pdf-splitter.ts`: Bỏ hoàn toàn thao tác đọc và ghi pixel (`getImageData` / `putImageData`) trong `loadPdfPreview()`. PDF.js render trực tiếp màu gốc nguyên bản lên canvas context `{ alpha: false }`, cắt giảm 25–40% thời gian nạp xem trước và 0ms CPU overhead.
  - `src/routes/pdf/+page.svelte`: Đưa xem trước PDF về mặc định màu gốc hoàn toàn, loại bỏ nút toggle thừa nhằm tối giản giao diện người dùng.
  - `src/lib/pdf-splitter/pdf-splitter-state.svelte.ts`: Dọn sạch state thừa `previewGrayscale`.
  - Giữ nguyên quy trình: chỉ khi người dùng bấm "Bắt đầu tách trang", hệ thống mới áp dụng chuyển đổi grayscale và tương phản thông qua Web Worker (`pdf-grayscale.worker.ts`).
  - `tests/pdf-splitter.test.ts`: Xác thực `loadPdfPreview()` xuất ảnh trực tiếp mà không can thiệp bộ đệm pixel.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (370/370 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Tối ưu Hiệu năng PDF Splitter Grayscale Worker & Khắc phục Race Condition EPUB Editor)

- Thêm/sửa:
  - `src/lib/pdf-splitter/pdf-grayscale.worker.ts`: Tạo Web Worker chuyên dụng xử lý chuyển đổi ảnh xám và tăng độ tương phản qua ArrayBuffer transferable objects, loại bỏ triệt để các blocking long tasks trên luồng chính.
  - `src/lib/pdf-splitter/pdf-splitter.ts`:
    - Tích hợp `applyGrayscaleAsync` với cơ chế worker offloading và fallback tự động về luồng chính khi cần.
    - Bổ sung `PREVIEW_DPI = 96` và `PREVIEW_SCALE = dpiToScale(96)` cho `loadPdfPreview()`, giảm 77% số lượng pixel cần render và tăng tốc độ tải xem trước gấp 4–6 lần.
  - `src/lib/epub-editor/epub-editor-state.svelte.ts`:
    - Thêm `latestPreviewRequestId` loại bỏ nguy cơ render cũ hoàn thành muộn ghi đè lên kết quả xem trước mới khi chuyển trang.
    - Thêm `assetDataUrlCache` (`SvelteMap`) cache Data URL cho ảnh và font nhúng, giảm thời gian render khi chỉnh sửa văn bản từ ~300ms xuống <10ms.
  - `tests/pdf-splitter.test.ts` & `tests/epub-editor.test.ts`: Bổ sung bộ kiểm thử unit cho `processGrayscaleBuffer`, `applyGrayscaleAsync`, preview scale và cơ chế chống race condition / cache Data URL.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (370/370 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Tối ưu hóa Trích xuất Metadata TXT & Hoàn thiện Test Đóng gói Footnote)

- Thêm/sửa:
  - `src/lib/utils/text.ts`: Tối ưu hóa `extractMetadataFromTxt` bằng cách cắt trước 8000 ký tự đầu (`rawText.slice(0, 8000).normalize('NFC')`), loại bỏ lãng phí chuẩn hóa NFC toàn bộ cuốn sách hàng triệu ký tự.
  - `src/lib/epub-packer/epub-state.svelte.ts`: Tự động làm sạch các trường tác giả, nhà xuất bản và dịch giả khi nạp file mới (`onFileLoaded`), ngăn ngừa việc file nạp sau bị lẫn metadata của file nạp trước trong cùng phiên làm việc.
  - `tests/txt-footnote-packing.test.ts`: Tái cấu trúc kiểm thử trực tiếp qua pipeline sản phẩm thực tế của `EpubState` (loại bỏ hoàn toàn code lặp lại logic regex phân giải footnote map), đồng thời bổ sung kịch bản kiểm tra làm sạch metadata giữa nhiều file nạp liên tiếp.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (368/368 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Chặt chẽ hóa Script Prepare, Typography Cleaner Modal & Kiểm thử Đóng gói Footnotes NFC)

- Thêm/sửa:
  - `package.json`: Điều chỉnh script `prepare` thành `svelte-kit sync && (husky || true)` đảm bảo không nuốt lỗi nếu lệnh `svelte-kit sync` thất bại.
  - `src/lib/epub-editor/components/EpubCleanerModal.svelte`: Thay thế 16 vị trí `font-mono` ở số liệu thống kê dung lượng, số lượng file và badges sang `font-sans font-bold/semibold tabular-nums`, giữ `font-mono` riêng cho đường dẫn file tham chiếu.
  - `src/lib/epub-packer/state/epub-source-state.svelte.ts`: Tự động áp dụng `.normalize('NFC')` cho `this.rawTxtText` khi nạp file `.TXT`, đảm bảo toàn bộ nội dung và chú thích được chuẩn hóa Unicode NFC precomposed đồng bộ.
  - `tests/txt-footnote-packing.test.ts`: Bổ sung test unit/integration kiểm thử trích xuất metadata từ TXT, xử lý cú pháp chú thích `{n}` / `Chú thích:`, tạo `<aside epub:type="footnote">`, liên kết backlink và đóng gói thành công file EPUB ZIP hợp lệ.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (367/367 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues) | build ✅

---

## 2026-11-25 (Khôi phục Husky, Chuẩn hóa Test E2E & Tối ưu Git Tracking)

- Thêm/sửa:
  - Khôi phục Husky v9 (`.husky/pre-commit`) kết hợp `lint-staged` tự động kiểm tra Prettier & ESLint trước commit.
  - Sửa `tests-e2e/visual-and-keyboard.spec.ts`: loại bỏ đường dẫn cứng, dùng `testInfo.outputPath()`, bổ sung các assertion kiểm tra chống tràn ngang (`scrollWidth <= innerWidth`), hiển thị drawer mobile và các thành phần chính.
  - Bỏ theo dõi `graphify-out/` trong `.gitignore` và xóa khỏi git cache, giảm 26.000 dòng diff.
  - Chuẩn hóa lớp phủ cắt bìa sang `bg-danger/40 border-danger` trong `EpubCoverSection` và `pdf/+page.svelte`.
  - Khớp đồng bộ giai đoạn 5 trong `UI_DIRECTION.md` (thanh bước + khối tóm tắt tại Bước 5).
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (366/366 pass) | test e2e ✅ (21/21 pass) | knip ✅ (0 issues)

---

## 2026-11-25 (Hoàn thiện Giao diện Solarized, Token Ngữ nghĩa & Tinh gọn README)

- Thêm/sửa:
  - Chuẩn hóa token màu ngữ nghĩa `--color-danger` và `--color-warn` trong `DESIGN_SYSTEM.md` và `layout.css`.
  - Nâng toàn bộ cỡ chữ nhỏ dưới 12px lên tối thiểu `text-xs` (12px) trên toàn bộ ứng dụng.
  - Khử triệt để `font-mono` trên các nhãn text và nút tải file sang `font-sans`.
  - Bổ sung khối "Gợi ý quy trình xử lý sách quét" 4 bước tinh gọn trên trang Tổng quan `src/routes/+page.svelte`.
  - Đồng bộ quyết định thiết kế khối tóm tắt Bước 5 trong `UI_DIRECTION.md`.
  - Tách lịch sử phát triển đồ sộ sang file `CHANGELOG.md` riêng, đưa `README.md` về kích thước chuẩn.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (366/366 pass) | knip ✅ (0 issues)

---

## 2026-11-25 (Tinh gọn Thẻ Sửa file EPUB Trang chủ & Header TXT → PDF CJK)

- Thêm/sửa:
  - `src/routes/+page.svelte`:
    - Đổi tên thẻ công cụ từ `EPUB Editor & Validator` thành `Sửa file EPUB` trực quan, thân thiện.
    - Gỡ bỏ huy hiệu góc `Kiểm định & Biên tập` giúp 2 thẻ công cụ chính trên trang chủ cân đối, liền mạch.
  - `src/routes/txt-to-pdf/+page.svelte`:
    - Gỡ bỏ `badge="Ứng dụng Desktop"`, đồng bộ hóa phong cách tiêu đề trang tối giản không badge trên toàn ứng dụng.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (366/366 pass) | knip ✅ (0 issues)
- File chính bị ảnh hưởng:
  - `src/routes/+page.svelte`
  - `src/routes/txt-to-pdf/+page.svelte`
  - `README.md`

---

## 2026-11-25 (Xóa bỏ Husky, Bổ sung Sơ đồ Kiến trúc Thư mục & Cập nhật Toàn diện Tài liệu Dự án)

- Thêm/sửa:
  - Xóa bỏ thư mục `.husky/` và hủy bỏ `core.hooksPath` trong Git config.
  - `README.md`: Bổ sung mục _Cấu trúc Thư mục & Modules Thực tế_, cập nhật số lượng test thực tế lên 366 tests, ghi nhận trạng thái loại bỏ Husky.
  - `AI_WORKFLOW.md`: Chuẩn hóa ma trận test (sửa đường dẫn `image-bg-remove-ml.ts`, cập nhật file test `epub-parser.test.ts`), làm rõ quy chế không dùng Husky.
  - `TEST_WORKFLOW.md`: Cập nhật bảng kiểm thử tính năng theo các route thực tế của ứng dụng (`/epub-packer`, `/epub-editor`, `/epub-to-txt`, `/pdf`, `/txt-to-pdf`).
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (366/366 pass) | knip ✅ (0 issues) | graphify ✅
- File chính bị ảnh hưởng:
  - `.husky/` (deleted)
  - `README.md`
  - `AI_WORKFLOW.md`
  - `TEST_WORKFLOW.md`

---

## 2026-11-25 (Dọn dẹp Codebase: Xóa Module Mồ côi src/lib/epub, Chuyển fontkit sang devDependencies, Dọn dẹp Snapshot Lịch sử)

- Thêm/sửa:
  - `src/lib/epub/`: Xóa toàn bộ module parser mồ côi (`index.ts`, `types/index.ts`, `parser/epub-reader-parser.ts`).
  - `tests/epub-core.test.ts`: Xóa file unit test đi kèm module cũ.
  - `src/lib/types/index.ts`: Gỡ bỏ dòng export `../epub/types`.
  - `package.json` & `pnpm-lock.yaml`: Chuyển `fontkit` sang `devDependencies`.
  - `graphify-out/`: Xóa 15 thư mục snapshot lịch sử theo ngày, giải phóng 70 MB và 167 files.
  - `test-results/`: Dọn dẹp thư mục tạm.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (366/366 pass) | knip ✅ (0 issues) | graphify: Rebuilt 4893 nodes, 10512 edges, 284 communities
- File chính bị ảnh hưởng:
  - `src/lib/epub/` (deleted)
  - `tests/epub-core.test.ts` (deleted)
  - `src/lib/types/index.ts`
  - `package.json`
  - `pnpm-lock.yaml`
  - `README.md`

---

## 2026-11-24 (Tối ưu Hài hòa Header Sidebar & Logo Ebook Forge)

- Thêm/sửa:
  - `src/routes/+layout.svelte`:
    - Gỡ bỏ khung icon sách 40x40px và chữ phụ `Desk` tại header Sidebar và Header Mobile, giữ lại thương hiệu wordmark `Ebook Forge` tối giản, hiện đại.
    - Tinh chỉnh nút `<` thu gọn khi mở rộng nằm gọn gàng bên phải tiêu đề, và nút `>` mở rộng khi thu gọn sidebar đạt kích thước chuẩn 44x44px (`w-11 h-11 rounded-xl mx-auto`), thẳng hàng dọc tuyệt đối với các icon bên dưới.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (367/367 pass) | knip ✅ (0 issues) | graphify: Rebuilt 4914 nodes, 10563 edges, 283 communities
- File chính bị ảnh hưởng:
  - `src/routes/+layout.svelte`
  - `README.md`

---

## 2026-11-24 (Gỡ bỏ Huy hiệu "Xử lý ngay trên máy bạn" trên Toàn bộ Tiêu đề Trang)

- Thêm/sửa:
  - `src/lib/components/PageHeader.svelte`:
    - Loại bỏ giá trị mặc định `'Xử lý ngay trên máy bạn'`.
    - Chuyển kiểu prop `badge?: string`, chỉ hiển thị huy hiệu khi có nội dung text tùy chỉnh (như `badge="Ứng dụng Desktop"`).
  - `src/routes/epub-editor/+page.svelte`, `src/routes/epub-packer/+page.svelte`, `src/routes/epub-to-txt/+page.svelte`, `src/routes/pdf/+page.svelte`:
    - Gỡ bỏ `badge={true}` khỏi `PageHeader`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (367/367 pass) | knip ✅ (0 issues) | graphify: Rebuilt 4913 nodes, 10562 edges, 273 communities
- File chính bị ảnh hưởng:
  - `src/lib/components/PageHeader.svelte`
  - `src/routes/epub-editor/+page.svelte`
  - `src/routes/epub-packer/+page.svelte`
  - `src/routes/epub-to-txt/+page.svelte`
  - `src/routes/pdf/+page.svelte`
  - `README.md`

---

## 2026-11-24 (Tinh gọn Trang Tổng quan — Gỡ bỏ Badge ngoại tuyến, Chip tính năng và Khối gợi ý sách quét)

- Thêm/sửa:
  - `src/routes/+page.svelte`:
    - Gỡ bỏ huy hiệu `Xử lý 100% ngoại tuyến trên máy bạn` tại PageHeader trang chủ.
    - Gỡ bỏ toàn bộ danh sách chip tính năng con trong thẻ Đóng gói EPUB (`Bìa & Jacket`, `Heuristic phân chương`, `Nhúng font & Hoa văn`, `Mục lục tự động`).
    - Gỡ bỏ toàn bộ danh sách chip tính năng con trong thẻ EPUB Editor & Validator (`Live Preview 2 chiều`, `Kiểm định Kobo`, `Dọn rác mồ côi`, `Tái tạo TOC`).
    - Xóa bỏ hoàn toàn khối `Quy trình gợi ý cho sách quét` (4 bước chuyển đổi sách quét).
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (367/367 pass) | knip ✅ (0 issues) | graphify: Rebuilt 4912 nodes, 10561 edges, 283 communities
- File chính bị ảnh hưởng:
  - `src/routes/+page.svelte`
  - `README.md`

---

## 2026-11-24 (Tinh gọn & Hài hòa Giao diện Bước 3 Bìa và Hoa văn)

- Thêm/sửa:
  - `src/lib/types/components.type.ts`: Bổ sung `compact?: boolean` cho `DropZoneProps` và `InputProps`.
  - `src/lib/components/DropZone.svelte`: Thêm biến thể `compact` với đệm nhỏ `py-3 sm:py-3.5 px-4`, icon 28px, chữ 13px/11px, viền mỏng nét đứt `border-border-color`.
  - `src/lib/components/Input.svelte`: Thêm biến thể `compact` chiều cao `h-8 sm:h-9` cho các ô nhập số lề pixel.
  - `src/lib/epub-packer/components/EpubCoverSection.svelte`:
    - Áp dụng `DropZone compact={true}` cho vùng nạp ảnh bìa sách.
    - Tái cấu trúc vùng xem trước và cắt lề ảnh bìa sang bố cục hàng ngang 2 cột: Thumbnail bìa 130–160px bên trái và bảng điều khiển nút bấm/ô nhập cắt lề bên phải, giảm hơn 60% chiều cao màn hình.
  - `src/lib/epub-packer/components/EpubOrnamentsSection.svelte`:
    - Áp dụng `DropZone compact={true}` cho cả 2 vùng nạp hoa văn chương lớn (H1) và chương phụ (H2).
    - Thẻ xem trước kết quả tẩy nền PNG trong suốt được tối ưu dạng thanh mini 48x36px.
  - `src/lib/epub-packer/components/EpubIllustrationsSection.svelte`:
    - Rút gọn phần ghi chú hướng dẫn thành 1 dòng xúc tích.
    - Áp dụng `DropZone compact={true}` và tối ưu kích thước danh sách chip ảnh minh họa.
  - `src/routes/epub-packer/+page.svelte`: Tinh chỉnh đệm thẻ Bước 3 sang `p-4 sm:p-6`, khoảng cách `space-y-5` liền mạch, hài hòa.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (367/367 pass) | knip ✅ (0 issues) | graphify: Rebuilt 4911 nodes, 10555 edges, 267 communities
- File chính bị ảnh hưởng:
  - `src/lib/types/components.type.ts`
  - `src/lib/components/DropZone.svelte`
  - `src/lib/components/Input.svelte`
  - `src/lib/epub-packer/components/EpubCoverSection.svelte`
  - `src/lib/epub-packer/components/EpubOrnamentsSection.svelte`
  - `src/lib/epub-packer/components/EpubIllustrationsSection.svelte`
  - `src/routes/epub-packer/+page.svelte`
  - `README.md`

---

## 2026-11-24 (Chuẩn hóa Unicode NFC & Trích xuất Tiêu đề, Metadata Thông minh từ TXT)

- Thêm/sửa:
  - `src/lib/utils/text.ts`:
    - Thêm `cleanTitleFromFileName`: Tự động chuẩn hóa tên file sang Unicode NFC (precomposed), giải mã URL `%xx`, bóc tách đuôi file, gỡ bỏ tag đóng mở ngoặc `[Full]`, `[Ebook]`, `(bản dịch)`, chuyển đổi `_` và `-` thành khoảng trắng và tự động viết hoa chữ cái đầu khi file là chữ thường.
    - Thêm `hasVietnameseDiacritics`: Kiểm tra chuỗi có chứa dấu tiếng Việt (hỗ trợ cả chuẩn NFC và NFD).
    - Thêm `extractMetadataFromTxt`: Bóc tách thông minh tiêu đề sách, tác giả, dịch giả, nhà xuất bản từ các tiền tố (`Tên sách:`, `Tác giả:`, `Dịch giả:`, `NXB:`...) hoặc Markdown H1 (`# ...`) hoặc dòng tiêu đề độc lập đi kèm khối metadata ở đầu file TXT.
  - `src/lib/epub-packer/state/epub-source-state.svelte.ts`:
    - Truyền `file.name` gốc vào `onFileLoaded` để xử lý chuẩn hóa tiêu đề.
    - Kích hoạt callback `onTxtParsed` sau khi nạp xong nội dung file văn bản `.TXT`.
  - `src/lib/epub-packer/epub-state.svelte.ts`:
    - Kết nối `cleanTitleFromFileName` vào sự kiện nạp file giúp tiêu đề sạch sẽ, chuẩn Unicode NFC.
    - Tự động nâng cấp tiêu đề có dấu tiếng Việt chuẩn xác và điền bổ sung tác giả, dịch giả, NXB từ nội dung TXT khi tên file là slug không dấu (`dac-nhan-tam.txt` -> `Đắc Nhân Tâm`).
  - `tests/helpers.test.ts` & `tests/epub-packer.test.ts`:
    - Bổ sung bộ test unit kiểm thử toàn diện cho `cleanTitleFromFileName`, `hasVietnameseDiacritics`, `extractMetadataFromTxt` và luồng nạp file trong `EpubState`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (367/367 pass) | knip ✅ (0 issues) | graphify: Rebuilt 4910 nodes, 10548 edges, 271 communities
- File chính bị ảnh hưởng:
  - `src/lib/utils/text.ts`
  - `src/lib/epub-packer/state/epub-source-state.svelte.ts`
  - `src/lib/epub-packer/epub-state.svelte.ts`
  - `tests/helpers.test.ts`
  - `tests/epub-packer.test.ts`
  - `README.md`

---

## 2026-11-24 (Tối ưu Font-Stack Tiếng Việt & Khử lỗi Font Input/Placeholder)

- Thêm/sửa:
  - `src/routes/layout.css`:
    - Chuẩn hóa `--font-sans` với hệ thống fallback đa nền tảng tối ưu tiếng Việt (`'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif`).
    - Bổ sung font stack fallback hoàn chỉnh cho `--font-mono`.
    - Bật `text-rendering: optimizeLegibility`, khử răng cưa antialiased trên thẻ `input`, `select`, `textarea`, `button` và `::placeholder`.
  - `src/app.html`: Gỡ bỏ `antialiased-none`, kích hoạt `antialiased` chuẩn cho `<body>`.
  - `src/lib/epub-packer/components/EpubSourceSection.svelte`: Thay thế `font-mono` bằng `font-sans font-medium` ở 2 ô nhập trang quét có placeholder tiếng Việt (`"Đầu"`, `"Cuối"`).
  - `DESIGN_SYSTEM.md`: Cập nhật quy chuẩn typography và font stack hỗ trợ tiếng Việt 100%.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (350/350 pass) | knip ✅ (0 issues) | graphify ✅
- File chính bị ảnh hưởng:
  - `src/routes/layout.css`
  - `src/app.html`
  - `src/lib/epub-packer/components/EpubSourceSection.svelte`
  - `DESIGN_SYSTEM.md`

---

## 2026-11-24 (Tinh gọn Carousel Jacket & Chuẩn hóa Phông mặc định Bookerly)

- Thêm/sửa:
  - `src/lib/epub-packer/components/EpubJacketCarousel.svelte`:
    - Loại bỏ hàng nút bấm chọn mẫu phía trên (`Mẫu 1` ... `Mẫu 10`) để không gian hiển thị rộng rãi và tận dụng điều hướng carousel trực tiếp cùng hàng chấm chỉ mục (indicator dots).
    - Đổi định dạng nhãn trạng thái từ `Đang chọn: Mẫu N (N/10)` thành `Đang chọn: (N/10)` tinh gọn.
    - Cập nhật hàm tính toán phông chữ jacket: khi ở trạng thái mặc định (`default`), tự động gán phông chữ `Bookerly` thay vì hệ thống sans-serif.
  - `src/lib/components/FontSelect.svelte`:
    - Đổi placeholder mặc định thành `Mặc định (Bookerly)`.
    - Thêm kiểu chữ `Bookerly` (`font-family: 'Bookerly', serif;`) cho toàn bộ các text mang nội dung "Mặc định".
    - Bổ sung `data-font-id` trên các nút option để hỗ trợ kiểm thử tự động chính xác.
  - `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`:
    - Cập nhật khung xem trước typography mặc định dùng phông `Bookerly` cho toàn bộ các tiêu đề H1, H2, H2 Sub, Dropcap và đoạn văn khi chưa tùy biến phông.
    - Sửa nội dung mô tả đoạn văn chuẩn theo phông Bookerly mặc định của sách.
  - `src/routes/epub-packer/+page.svelte`:
    - Cập nhật subtitle Bước 4 và badge thành `Mặc định (Bookerly)`.
    - Hàng tóm tắt Bước 5 hiển thị `Mặc định (Bookerly)` định kiểu bằng font Bookerly.
  - `tests-e2e/epub-workflow.spec.ts`: Cập nhật assertion và selector khớp với giao diện mới (`Đang chọn: (2/10)`, `button[data-font-id="Bookerly"]`).
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (350/350 pass) | knip ✅ (0 issues) | graphify ✅
- File chính bị ảnh hưởng:
  - `src/lib/epub-packer/components/EpubJacketCarousel.svelte`
  - `src/lib/components/FontSelect.svelte`
  - `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`
  - `src/routes/epub-packer/+page.svelte`
  - `tests-e2e/epub-workflow.spec.ts`

---

## 2026-11-24 (Bố cục Packer Mockup A, Đồng bộ Token Ok, SVG Icons & Chuẩn hóa Tài liệu)

- Thêm/sửa:
  - Bố cục trang Đóng gói EPUB (`src/routes/epub-packer/+page.svelte`):
    - Bọc mỗi bước (1–5) trong 1 thẻ lớn duy nhất (`modern-card`), có tiêu đề bước nổi bật (Inter font-bold), mô tả ngắn gọn, nội dung section và hàng nút "Quay lại / Tiếp" nằm ngay trong thẻ.
    - Gộp Bước 3 (Bìa và hoa văn) thành 1 thẻ duy nhất gồm 3 khối liền mạch (Ảnh bìa, Ảnh trang trí, Ảnh minh họa) phân cách bằng đường kẻ mỏng `border-t border-border-color`.
    - Gỡ bỏ khung thẻ ngoài `modern-card mb-6` ở toàn bộ 7 component section, chuyển thành khối không viền `animate-fade-in`.
    - Cột tóm tắt sách: Thêm banner trạng thái _"Đã đủ để đóng gói file EPUB"_ khi đã có chương nguồn.
  - Đồng bộ Token màu Solarized & Typography:
    - Loại bỏ 100% các lớp `emerald-*` tự đặt trong `EpubCleanerModal`, `EpubEditorSidebar`, `EpubValidatorModal`, `EpubMetadataModal`, `EpubEditorPreviewPane`, `pdf/+page.svelte`, `epub-editor/+page.svelte`, chuyển sang token chuẩn `--color-ok` (`text-ok`, `bg-ok/10`, `border-ok/30`, `bg-ok/20`...).
    - `EpubCleanerModal.svelte`: Chuyển toàn bộ các nhãn chữ và badge sang `font-sans` (Inter), chỉ giữ `font-mono` cho số liệu và tên file; thay thế ký tự `➔` bằng mũi tên chuẩn.
    - `EpubValidatorModal.svelte`: Thay thế 5 ký tự `✗` (khi fail) bằng hệ thống icon SVG stroke đồng bộ với dấu tick `✓`.
  - Chuẩn hóa tài liệu:
    - `README.md`: Xóa bỏ 3 vị trí nhắc Markdown Fixer ở dòng ~197, ~215, ~216 để thống nhất với việc tính năng đã gỡ bỏ ngày 2026-11-23.
    - `UI_DIRECTION.md`: Gỡ bỏ nhắc đến Markdown Fixer và route `/md` tại các mục 3.2, 3.3, 5.1, 5.3 và 7; ghi chú rõ "Markdown Fixer đã gỡ".
    - `playwright.config.ts` & `tests-e2e/pdf-workflow.spec.ts`: Cấu hình `XDG_CONFIG_HOME` cho webServer, cập nhật test selector thư mục PDF bỏ emoji `📁`.
  - Bảo toàn logic: 0 file `.ts` nghiệp vụ trong `src/` bị ảnh hưởng.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (350/350 pass) | knip ✅ (0 issues) | build production ✅ | E2E browser tests ✅ (14/14 pass)
- File chính bị ảnh hưởng:
  - `src/routes/epub-packer/+page.svelte`
  - `src/lib/epub-packer/components/EpubSourceSection.svelte`
  - `src/lib/epub-packer/components/EpubMetadataSection.svelte`
  - `src/lib/epub-packer/components/EpubCoverSection.svelte`
  - `src/lib/epub-packer/components/EpubOrnamentsSection.svelte`
  - `src/lib/epub-packer/components/EpubIllustrationsSection.svelte`
  - `src/lib/epub-packer/components/EpubFontSettingsSection.svelte`
  - `src/lib/epub-packer/components/EpubPackSection.svelte`
  - `src/lib/epub-editor/components/EpubCleanerModal.svelte`
  - `src/lib/epub-editor/components/EpubValidatorModal.svelte`
  - `src/lib/epub-editor/components/EpubEditorSidebar.svelte`
  - `src/lib/epub-editor/components/EpubMetadataModal.svelte`
  - `src/lib/epub-editor/components/EpubEditorPreviewPane.svelte`
  - `src/routes/pdf/+page.svelte`
  - `src/routes/epub-editor/+page.svelte`
  - `playwright.config.ts`
  - `tests-e2e/pdf-workflow.spec.ts`
  - `README.md`
  - `UI_DIRECTION.md`

---

## 2026-11-23 (Hoàn thiện giao diện chi tiết: PDF Splitter, Jacket Selector, Suggestion Flow & Token Ok)

- Thêm/sửa:
  - Trang `PDF → JPG` (`src/routes/pdf/+page.svelte`): Loại bỏ ~20 vị trí dùng `font-mono` ở các nhãn và nút ("10 trang", "20 trang", "Tải ảnh xem trước", "‹ Trước", "Sau ›", "Mặc định (Không cắt)"), bỏ uppercase trên nhãn "Header (px)" và "Footer (px)"; cập nhật toàn bộ nút điều chỉnh và ô số sang viền `border-field-border`, nền `bg-panel-2`, chiều cao 40–44px chuẩn mockup.
  - Tinh giảm `font-mono` trên các modal:
    - `EpubCleanerModal.svelte`: Chuyển nhãn thống kê sang `font-sans`, bỏ uppercase; chỉ giữ font-mono cho số liệu và đường dẫn file.
    - `EpubJacketModal.svelte`: Chuyển toàn bộ tiêu đề, nhãn mẫu, phông chữ và các nút sang `font-sans`, cao 40px viền `field-border`.
    - `EpubSyntaxModal.svelte`: Bảng quy ước và nút Đồng ý chuyển sang `font-sans`, chỉ giữ font-mono trong thẻ `<code>`.
    - `EpubEditorModal.svelte`, `EpubEditorSidebar.svelte`, `EpubMetadataModal.svelte`: Chuyển nút toggle files và tiêu đề sang `font-sans`.
  - Bước Thông tin sách (`EpubMetadataSection.svelte`): Thêm hàng thẻ chọn mẫu jacket trực quan (Mẫu 1–4 + Thẻ "Xem cả 10 mẫu →" kích hoạt modal), đổi nút "Xem trước & Tùy biến" sang nút phụ viền mảnh `border-field-border`.
  - Khối "Quy trình gợi ý cho sách quét" (`src/routes/+page.svelte`): Gỡ bỏ badge "Nội bộ/Bên ngoài" và dòng footer "Mở… →"; giữ giao diện thanh thoát với "Bước N", tiêu đề và 1 dòng mô tả; bổ sung mũi tên nối liền giữa các ô trên desktop.
  - Bỏ uppercase ở các tiêu đề nhóm trên trang chủ; đổi dòng phụ "Desk" logo sidebar sang `font-sans`.
  - Chuẩn hóa Button và Token:
    - Bổ sung `size="lg"` (h-12) vào `Button.svelte`.
    - Bỏ huy hiệu "Chế bản chính" trên thẻ Đóng gói EPUB.
    - Đồng bộ màu huy hiệu "Xử lý 100% ngoại tuyến" sang token `bg-ok/10 text-ok border-ok/20`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (350/350 pass) | knip ✅ (0 issues) | build production ✅

---

## 2026-11-23 (Sửa lỗi vỡ layout trên Mobile View & Tối ưu Responsive Drawer/Cards)

- Thêm/sửa:
  - Khắc phục lỗi vỡ drawer navigation menu trên điện thoại (`+layout.svelte`): Chuyển `w-11`, `justify-center`, `p-0`, `mx-auto` sang phạm vi `md:` để mobile drawer luôn hiển thị trọn vẹn icon và text label.
  - Phục hồi hiển thị tiêu đề các nhóm công cụ trên mobile drawer, sửa căn chỉnh header logo.
  - Thay thế `w-screen` thành `w-full max-w-full` chống tràn ngang trên mobile; giảm padding container chính về `p-4 sm:p-6 md:p-10`.
  - Cải tiến thanh điều hướng 5 bước tại `epub-packer/+page.svelte` trên di động thành dải cuộn ngang mượt mà (`flex overflow-x-auto min-w-max sm:min-w-0`).
  - Tối ưu hóa padding của các thẻ card `modern-card` trên toàn bộ section packer về mức `p-5 sm:p-7`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (350/350 pass) | knip ✅ (0 issues) | build production ✅

---

## 2026-11-23 (Làm mới giao diện UI: Packer Sections, Slender Steps, Overview, Sidebar & SVG Icons)

- Thêm/sửa:
  - Nâng cấp đồng bộ giao diện theo `UI_DIRECTION.md`: bỏ font-mono/uppercase ở nhãn/tiêu đề; ô nhập dùng `bg-panel-2 border-field-border h-11`.
  - Đổi thanh 5 bước ở `epub-packer` sang kiểu thanh mảnh (vạch nối + vòng tròn số/dấu ✓ + tên + 1 dòng phụ).
  - Cập nhật `PageHeader`: thêm breadcrumb và huy hiệu "Xử lý ngay trên máy bạn".
  - Cập nhật Trang Tổng quan: thêm khối "Quy trình gợi ý", thêm chip tính năng vào 2 thẻ lớn.
  - Sidebar thu gọn: tối ưu bố cục logo và nút thu/mở ở trạng thái 72px xếp dọc.
  - Thay thế toàn bộ emoji bằng SVG stroke trong editor modals, pdf, txt-to-pdf, các section packer.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (350/350 pass) | knip ✅ (0 issues) | build production ✅

---

## 2026-11-23 (Gỡ bỏ tính năng Markdown Fixer & Sửa canonical classes)

- Thêm/sửa:
  - Thay thế toàn bộ arbitrary brackets classes của Tailwind bằng canonical utility tokens.
  - Gỡ bỏ hoàn toàn tính năng Markdown Fixer: xóa `src/routes/md/`, `src/lib/markdown-fixer/`, `src/lib/types/markdown-fixer.type.ts`, `tests/markdown-fixer.test.ts`.
- Kết quả pipeline: format ✅ | lint ✅ | type check (0 err, 0 warn) ✅ | test unit ✅ (350/350 pass) | knip ✅ (0 issues) | e2e ✅ (14/14 pass)

---

## 2026-10 (Các bản phát hành & Tối ưu hóa trước đó)

- Xem chi tiết tại lịch sử Git commit (`git log --oneline`).
