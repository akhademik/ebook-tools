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
								<th class="py-2.5 px-3">Ý nghĩa & Cấu trúc HTML sinh ra</th>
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
									<code>&lt;h1 class="main-chap center"&gt;Tiêu đề&lt;/h1&gt;</code><br />
									<span class="text-xs text-text-mute"
										>Tách file gom nội dung — gom toàn bộ nội dung phía sau cho đến tiêu đề tiếp
										theo (có trong Mục lục / TOC).</span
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
									<code>&lt;h2 class="side-chap center"&gt;Tiêu đề&lt;/h2&gt;</code><br />
									<span class="text-xs text-text-mute"
										>Tiêu đề phụ / Chương nhỏ — không tách file, có hiển thị trong Mục lục (TOC).</span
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
									<code>&lt;h2 class="side-chap center no-toc"&gt;Tiêu đề&lt;/h2&gt;</code><br />
									<span class="text-xs text-text-mute"
										>Tiêu đề phụ / Chương nhỏ — không tách file, <strong>KHÔNG</strong> đưa vào Mục lục
										(TOC).</span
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
									<span class="text-text-mute">Hậu tố căn trái:</span>
									<code>t</code>
									&rarr; class <code>left</code> (e.g.
									<code>&lt;h1 class="main-chap left"&gt;</code>)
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
									<span class="text-text-mute">Hậu tố căn phải:</span>
									<code>p</code>
									&rarr; class <code>right</code> (e.g.
									<code>&lt;h1 class="main-chap right"&gt;</code>)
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
									<span class="text-text-mute">Căn giữa mặc định:</span> class
									<code>center</code>
									(e.g. <code>&lt;h1 class="main-chap center"&gt;</code>)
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
									<code
										>&lt;blockquote class="center"&gt;&lt;p&gt;Lời
										thoại&lt;/p&gt;&lt;/blockquote&gt;</code
									><br />
									<span class="text-xs text-text-mute"
										>Quote / Lời thoại (hỗ trợ <code>~t</code> căn trái,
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
									<code>&lt;footer&gt;Tác giả&lt;/footer&gt;</code> (bên trong blockquote)<br />
									<span class="text-xs text-text-mute"
										>Chỉ có tác dụng khi đứng liền mạch ngay sau dòng <code>~</code> trích dẫn (hỗ
										trợ tối đa 3 dòng footer liền nhau, không có dòng trống ngăn cách; hỗ trợ
										<code>&gt;t</code>
										căn trái, <code>&gt;p</code> căn phải, <code>&gt;c</code> căn giữa, hoặc
										<code>&gt;</code> tự động ăn theo căn lề của trích dẫn).</span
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
									<code>&lt;p class="scene-break-big" role="separator"&gt;• • •&lt;/p&gt;</code><br
									/>
									<span class="text-xs text-text-mute"
										>Dấu ngắt cảnh lớn (phải đứng riêng một dòng).</span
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
									<code>&lt;p class="scene-break-small" role="separator"&gt;*&lt;/p&gt;</code><br />
									<span class="text-xs text-text-mute"
										>Dấu ngắt cảnh nhỏ có dấu sao (phải đứng riêng một dòng).</span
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
									<code>&lt;p class="scene-break-small" role="separator"&gt;&lt;/p&gt;</code><br />
									<span class="text-xs text-text-mute"
										>Dấu ngắt cảnh nhỏ không có hoa thị / khoảng cách trống (phải đứng riêng một
										dòng).</span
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
									<code
										>&lt;div class="line-breaker-1"
										aria-hidden="true"&gt;&lt;svg...&gt;...&lt;/svg&gt;&lt;/div&gt;</code
									><br />
									<span class="text-xs text-text-mute"
										>Đường kẻ hoa văn phân đoạn bằng SVG (chỉ dùng đứng riêng một dòng bên ngoài,
										không lồng trong <code>[poem]</code>, <code>[letter]</code>,
										<code>[letter-box]</code>; nếu ghi bên trong sẽ giữ nguyên dạng
										<code>&lt;p&gt;___&lt;/p&gt;</code>). Đoạn văn ngay sau <code>___</code> sẽ tự
										động áp dụng Dropcap như sau <code>@@</code>/<code>@</code> (trừ khi dùng
										<code>!D</code>). Mặc định là Mẫu 1 và có thể chọn 1 trong 15 mẫu ở mục Font.</span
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
								<td class="py-3 px-3"><code>&lt;b&gt;in đậm&lt;/b&gt;</code></td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>/in nghiêng/</code
									></td
								>
								<td class="py-3 px-3"><code>&lt;i&gt;in nghiêng&lt;/i&gt;</code></td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap"
									><code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>_gạch chân_</code
									></td
								>
								<td class="py-3 px-3"><code>&lt;u&gt;gạch chân&lt;/u&gt;</code></td>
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
									<span class="text-text-mute">Gom thành 1 file XHTML / Căn giữa trang:</span><br />
									<span class="text-xs text-text-mute"
										><code>[new]</code>: Gom mọi nội dung bên trong vào 1 file XHTML duy nhất.<br />
										<code>[new:center]</code>: Tách thành 1 file XHTML và căn giữa toàn trang (sử
										dụng
										<code
											>&lt;section class="center-page"&gt;&lt;div
											class="center-page-content"&gt;...&lt;/div&gt;&lt;/section&gt;</code
										>).</span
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
									<code>&lt;div class="letter"&gt;&lt;p&gt;...&lt;/p&gt;&lt;/div&gt;</code><br />
									<span class="text-xs text-text-mute"
										>Khối thư, mỗi dòng bên trong là 1 đoạn, có thụt lề riêng theo CSS. Hỗ trợ lồng
										bài thơ con (<code>[poem]</code>).</span
									>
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
									<code>&lt;div class="letter-box"&gt;...&lt;/div&gt;</code><br />
									<span class="text-xs text-text-mute block mt-1">
										<strong>Khối hộp có viền bo quanh (Border Wrapper):</strong> Đóng khung nội dung với
										viền 3px, padding và thụt lề chuẩn.
									</span>
									<span class="text-xs text-text-mute block mt-0.5">
										• <strong>Không nối dòng OCR:</strong> Giữ nguyên từng đoạn/dòng đúng như người
										dùng nhập, không bị ghép tự động.<br />
										• <strong>Cho phép lồng cú pháp:</strong> Hỗ trợ trích dẫn (<code>~ quote</code
										>, <code>&gt; author</code>), tiêu đề (<code>@@t</code>, <code>@p</code>), khối
										thư con (<code>[letter]</code>), bài thơ (<code>[poem]</code>) và định dạng
										inline.<br />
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
									<code>&lt;div class="poem"&gt;&lt;p&gt;...&lt;/p&gt;&lt;/div&gt;</code><br />
									<span class="text-xs text-text-mute"
										>Khối thơ, mỗi dòng bên trong là 1 đoạn, luôn canh giữa.</span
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
									<code
										>&lt;p class="has-dropcap"&gt;&lt;span class="dropcap"&gt;c&lt;/span&gt;nội
										dung...&lt;/p&gt;</code
									><br />
									<span class="text-xs text-text-mute"
										>Dropcap (chữ phóng to đầu đoạn). Chỉ nhận diện khi đứng đầu dòng, bên trong [ ]
										là đúng 1 ký tự và có ít nhất 1 khoảng trắng theo sau dấu ]. Khoảng trắng này sẽ
										tự động được loại bỏ khi xuất bản.</span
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
									<code>&lt;p&gt;Nội dung...&lt;/p&gt;</code><br />
									<span class="text-xs text-text-mute"
										>Tắt tự động Dropcap (chữ phóng to đầu đoạn) cho đoạn văn ngay sau tiêu đề (<code
											>@@</code
										>
										hoặc <code>@</code>). Cú pháp <code>!D </code> bắt buộc phải đứng ở đầu đoạn và theo
										sau là ít nhất một khoảng trắng.</span
									>
								</td>
							</tr>
							<tr>
								<td class="py-3 px-3 whitespace-nowrap">
									<code
										class="bg-brand-bg px-1.5 py-0.5 rounded border border-border-color text-accent-color"
										>[hinh-1]</code
									>
								</td>
								<td class="py-3 px-3">
									<code
										>&lt;figure class="illust-box"&gt;&lt;img class="illust-img"
										src="../images/hinh-1.jpg" alt="hinh-1"/&gt;&lt;/figure&gt;</code
									><br />
									<span class="text-xs text-text-mute"
										>Chèn ảnh minh họa (tên trong ngoặc vuông trùng với tên file ảnh tải lên, hệ
										thống tự động gắn đúng định dạng file <code>.jpg, .png, .webp...</code>).</span
									>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>

			<!-- Footer -->
			<div class="p-4 border-t border-border-color flex justify-end bg-panel-2">
				<button
					type="button"
					class="bg-accent-color text-on-accent font-sans text-sm font-semibold h-10 px-5 rounded-xl hover:bg-accent-hover active:scale-[0.98] transition-all cursor-pointer"
					onclick={() => (show = false)}
				>
					Đồng ý
				</button>
			</div>
		</div>
	</div>
{/if}
