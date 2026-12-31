Lỗi nặng: [orn-@@] / [orn-@] trong [heading-box]

Ví dụ này được validator cho là hợp lệ:

[heading-box]
@@ Nhãn
[orn-@]
@ Tiêu đề trong hộp
[/heading-box]
File XHTML sinh ra dư một </div>, trình phân tích XML báo lỗi mismatched tag, dù có tải ảnh hoa văn hay không. Máy đọc sách có thể không mở được trang đó.
Chuyển ngược về TXT thì mất tiêu đề trong hộp và cả thẻ [orn-@].

Nguyên nhân là khi thẻ orn đứng ngay sau dòng nhãn, parser không mở <div class="hb-body"> nhưng vẫn đóng nó. Cách sửa, ở nhánh manualOrnHtml của heading-box trong txt-parser.ts:

ts
if (manualOrnHtml !== null) {
const activeChapter = ensureChapterOpen();
if (headingBoxLineIndex === 1) {
activeChapter.html += `  <div class="hb-body">\n`;
}
activeChapter.html += manualOrnHtml;
headingBoxLineIndex++;
lineIdx++;
continue;
}

Tôi đã thử trên bản sao ở máy tôi: XML hợp lệ, TXT giữ đủ nội dung, 577 test vẫn qua. Sau đó tôi hoàn nguyên, nên repo của bạn không bị thay đổi. Bạn nhớ thêm một test cho ca này.

Lỗi nhỏ: [orn-@@] ở đầu file, trước @@ đầu tiên

Kết quả là một trang riêng tên "Chương 1" chỉ có hoa văn, rồi trang chương thật lại có thêm hoa văn tự động. Việc tránh chèn trùng chỉ có tác dụng khi hai dòng cùng một chương, ví dụ trong [new]. Nếu không muốn vậy, bạn có thể cho validator cảnh báo hoặc parser bỏ qua thẻ ở vị trí này.

Phần còn lại ổn

___ và [orn-…] trong [wrap], [poem], [letter], [letter-box] hiển thị đúng và chuyển ngược về TXT được.
[wrap] không còn tự chèn hoa văn.
Lỗi chuỗi dài tràn khung đã được thêm word-break: break-word như tôi đề xuất.
