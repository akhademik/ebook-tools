<script lang="ts">
	interface Props {
		show?: boolean;
	}

	let { show = $bindable(false) }: Props = $props();
</script>

<svelte:window
	onkeydown={(e) => {
		if (show && e.key === 'Escape') show = false;
	}}
/>

{#if show}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
		role="dialog"
		aria-modal="true"
	>
		<!-- Modal box -->
		<div
			class="bg-panel-1 border border-border-color w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-slide-up"
		>
			<!-- Header -->
			<div class="p-4 border-b border-border-color flex justify-between items-center bg-panel-2">
				<span class="font-sans text-base font-bold text-text-color">Bảng quy ước</span>
				<button
					type="button"
					class="text-text-mute hover:text-text-color transition-colors font-sans text-xs font-semibold cursor-pointer"
					onclick={() => (show = false)}
				>
					Đóng
				</button>
			</div>

			<!-- Body -->
			<div class="p-6 overflow-y-auto flex-1 bg-brand-bg flex flex-col gap-4">
				<div class="overflow-x-auto">
					<table class="w-full text-left font-sans text-xs border-collapse text-text-color">
						<thead>
							<tr class="border-b border-border-color text-text-mute">
								<th class="py-2.5 px-3 whitespace-nowrap">Cú pháp trong TXT</th>
								<th class="py-2.5 px-3">Ý nghĩa &amp; Cách hiển thị</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-border-color">
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>@@ Tiêu đề</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Tiêu đề chính — tách thành 1 chương mới, gom toàn bộ nội dung phía sau cho đến
										tiêu đề tiếp theo (có trong Mục lục, mặc định căn giữa).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>@ Tiêu đề</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Tiêu đề phụ / Chương nhỏ — nằm trong cùng chương, có hiển thị trong Mục lục
										(mặc định căn giữa).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>@! Tiêu đề</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Tiêu đề phụ / Chương nhỏ — nằm trong cùng chương, <strong>KHÔNG</strong> đưa vào
										Mục lục (mặc định căn giữa).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>@@t / @t / @!t</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-text-mute">Thêm hậu tố <code>t</code> để căn trái tiêu đề.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>@@p / @p / @!p</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-text-mute">Thêm hậu tố <code>p</code> để căn phải tiêu đề.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>Không có hậu tố</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-text-mute">Căn giữa tiêu đề theo mặc định.</span>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>~ Lời thoại</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Khối trích dẫn / lời thoại (mặc định căn giữa; hỗ trợ <code>~t</code> căn trái,
										<code>~p</code> căn phải).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>&gt; Tác giả</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Tên tác giả hoặc nguồn trích dẫn. Chỉ có tác dụng khi đứng liền mạch ngay sau
										dòng <code>~</code> trích dẫn (hỗ trợ tối đa 3 dòng liền nhau, không có dòng
										trống ngăn cách; hỗ trợ <code>&gt;t</code> căn trái, <code>&gt;p</code> căn
										phải, <code>&gt;c</code> căn giữa, hoặc <code>&gt;</code> tự động ăn theo căn lề của
										trích dẫn).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>###</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Dấu ngắt cảnh lớn (<code>• • •</code>, phải đứng riêng một dòng).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>##</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Dấu ngắt cảnh nhỏ có dấu sao (<code>*</code>, phải đứng riêng một dòng).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>#</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Dấu ngắt cảnh nhỏ dạng khoảng trống (phải đứng riêng một dòng).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>___</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Đường kẻ hoa văn phân đoạn (chỉ dùng đứng riêng một dòng bên ngoài; nếu ghi bên
										trong <code>[poem]</code>, <code>[letter]</code>, <code>[letter-box]</code> sẽ
										hiển thị thành chữ <code>___</code> bình thường). Đoạn văn ngay sau
										<code>___</code> sẽ tự động phóng to chữ đầu dòng (Dropcap) như sau
										<code>@@</code>/<code>@</code> (trừ khi dùng <code>!D</code>). Mặc định là Mẫu 1
										và có thể chọn 1 trong 15 mẫu ở bước Font chữ.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>*in đậm*</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute">Định dạng <strong>chữ in đậm</strong>.</span>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>/in nghiêng/</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute">Định dạng <em>chữ in nghiêng</em>.</span>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>_gạch chân_</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Định dạng <span class="underline">chữ gạch chân</span>.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>&#123;n&#125;</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-text-mute">Liên kết chú thích qua lại (Footnotes):</span><br />
									- Phải có đúng một dòng riêng biệt nằm cuối sách ghi: <code>Chú thích:</code> và
									ngay bên dưới bắt đầu ngay bằng <code>&#123;n&#125;</code>.<br />
									- Mỗi mã <code>&#123;n&#125;</code> bắt buộc xuất hiện đúng 2 lần (1 lần trong nội
									dung truyện và 1 lần sau dòng <code>Chú thích:</code>).
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[new]...[/new]</code
									><br />
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color mt-1 inline-block"
										>[new:center]...[/new]</code
									></td
								>
								<td class="py-3 px-3">
									<span class="text-text-mute">Gom thành 1 trang riêng / Căn giữa trang:</span><br
									/>
									<span class="text-xs text-text-mute"
										><code>[new]</code>: Gom mọi nội dung bên trong vào 1 trang độc lập duy nhất.<br
										/>
										<code>[new:center]</code>: Tách thành 1 trang độc lập và căn giữa toàn bộ nội
										dung theo chiều dọc.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[letter]...[/letter]</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Khối thư, mỗi dòng bên trong là 1 đoạn có thụt lề riêng. Hỗ trợ lồng bài thơ
										con (<code>[poem]</code>).</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[wrap]...[/wrap]</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute block">
										<strong>Khung bọc nội dung co giãn theo chữ:</strong> Ôm gọn các thẻ bên trong (kiểu
										dáng chọn tại mục Phông chữ &amp; Trang trí).
									</span>
									<span class="text-xs text-text-mute block mt-0.5">
										• <strong>Chỉ chứa tiêu đề, trích dẫn &amp; trang trí:</strong> Hỗ trợ
										<code>@@</code>, <code>@@!</code>, <code>@</code>, <code>@!</code>,
										<code>~</code>, <code>&gt;</code> (kèm <code>t</code>, <code>p</code>,
										<code>c</code>), đường kẻ <code>___</code> (tự đổi theo Mẫu Line Breaker) và
										<code>[orn-@@]</code> / <code>[orn-@]</code>; chỉ tiêu đề đầu mới được dùng
										<code>@@</code> cắt chương; không tự chèn ornament cho <code>@@</code>/<code
											>@</code
										>
										bên trong và tự động Dropcap đoạn văn ngay dưới <code>[/wrap]</code>.<br />
										• <strong>Quy tắc lồng khối:</strong> Có thể đặt ở cấp gốc hoặc trong
										<code>[new]</code> / <code>[new:center]</code>; không lồng với các khối hộp
										khác.<br />
										• <strong>Lưu ý mẫu tròn/vòm (Mẫu 10–13):</strong> Chỉ dành cho nội dung ngắn; trên
										máy đọc không hỗ trợ bo góc, khung sẽ hiển thị thành hình chữ nhật.
									</span>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[heading-box]...[/heading-box]</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute block">
										<strong>Khung tiêu đề bo viền:</strong> Dòng đầu tiên nằm trên đường viền hộp
										(hậu tố <code>t</code> trái, <code>p</code> phải, mặc định giữa); các dòng tiêu đề
										bên dưới nằm bên trong khung.
									</span>
									<span class="text-xs text-text-mute block mt-0.5">
										• <strong>Chỉ chứa tiêu đề:</strong> Hỗ trợ <code>@@</code>, <code>@@!</code>,
										<code>@</code>, <code>@!</code> (kèm <code>t</code>/<code>p</code>, giữ nguyên
										TOC cho <code>@@</code>/<code>@</code>); chỉ dòng đầu mới được dùng
										<code>@@</code> cắt chương; không chèn ornament và đoạn văn ngay sau hộp vẫn tự
										động Dropcap.<br />
										• <strong>Quy tắc lồng khối:</strong> Có thể đặt trong <code>[new]</code> hoặc
										<code>[new:center]</code> (tối đa 1 khối và không đặt thêm <code>@@</code>/<code
											>@</code
										> ngoài khung trong trang đó); không lồng với khối khác.
									</span>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[letter-box]...[/letter-box]</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute block">
										<strong>Khối hộp có viền bo quanh:</strong> Đóng khung nội dung với viền và khoảng
										lề trang trọng.
									</span>
									<span class="text-xs text-text-mute block mt-0.5">
										• <strong>Không nối dòng OCR:</strong> Giữ nguyên từng đoạn/dòng đúng như người
										dùng nhập, không bị ghép tự động.<br />
										• <strong>Cho phép lồng cú pháp:</strong> Hỗ trợ trích dẫn (<code>~ quote</code
										>, <code>&gt; author</code>), tiêu đề (<code>@@t</code>, <code>@p</code>), khối
										thư con (<code>[letter]</code>), bài thơ (<code>[poem]</code>) và định dạng chữ.<br
										/>
										• <strong>Quy tắc chia trang:</strong> Có thể đặt trong <code>[new]</code> hoặc
										<code>[new:center]</code>; không được mở <code>[new]</code> bên trong
										<code>[letter-box]</code>.
									</span>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[poem]...[/poem]</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Khối thơ, mỗi dòng bên trong là 1 đoạn và luôn căn giữa.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[c] nội dung...</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Dropcap (chữ phóng to đầu đoạn). Chỉ nhận diện khi đứng đầu dòng, bên trong [ ]
										là từ 1 đến 2 ký tự (ví dụ <code>[c]</code> hoặc <code>["A]</code>) và có ít
										nhất 1 khoảng trắng theo sau dấu ]. Khoảng trắng này sẽ tự động được loại bỏ khi
										xuất bản.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>!D Nội dung...</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Tắt tự động Dropcap (chữ phóng to đầu đoạn) cho đoạn văn ngay sau tiêu đề (<code
											>@@</code
										>, <code>@</code>) hoặc đường kẻ (<code>___</code>). Cú pháp <code>!D </code>
										bắt buộc phải đứng ở đầu đoạn và theo sau là ít nhất một khoảng trắng.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[orn-@@] / [orn-@@t] / [orn-@@p]</code
									><br />
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color mt-1 inline-block"
										>[orn-@] / [orn-@t] / [orn-@p]</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Chèn thủ công hoa văn (ornament) đứng riêng 1 dòng; chỉ dùng ở cấp chương /
										<code>[new]</code> / <code>[new:center]</code> hoặc bên trong
										<code>[wrap]</code> (không dùng trong <code>[heading-box]</code>,
										<code>[letter-box]</code>, <code>[letter]</code>, <code>[poem]</code>).
										<code>[orn-@@]</code> ăn theo hình của <code>@@</code>, <code>[orn-@]</code> ăn
										theo hình của <code>@</code>; mặc định không hậu tố căn giữa, thêm
										<code>t</code>
										căn trái, thêm <code>p</code> căn phải. Ngoài <code>[wrap]</code>, nếu đặt ngay
										phía trên <code>@@</code> hoặc <code>@</code> thì thẻ tự bỏ qua để dùng hoa văn gắn
										theo tiêu đề.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[hinh-tên]</code
									>
								</td>
								<td class="py-3 px-3">
									<span class="text-xs text-text-mute"
										>Chèn ảnh minh họa đứng riêng 1 dòng. Tên sau <code>hinh-</code> hỗ trợ chữ
										không dấu, số, <code>-</code>, <code>_</code>, <code>.</code> (ví dụ
										<code>[hinh-1]</code>, <code>[hinh-chapter1-3]</code>,
										<code>[hinh-chap_1_2]</code>, <code>[hinh-chap1.2.4]</code>) trùng với tên file
										ảnh tải lên (không dấu, không khoảng trắng, không viết kèm đuôi
										<code>.jpg/.png...</code> vào thẻ; hệ thống tự gắn đúng định dạng file).</span
									>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>
		</div>
	</div>
{/if}
