<script lang="ts">
	import DropZone from '$lib/components/DropZone.svelte';
	import Input from '$lib/components/Input.svelte';
	import type { EpubState } from '../epub-state.svelte';

	interface Props {
		epubState: EpubState;
		onOpenSyntaxModal: () => void;
	}

	let { epubState, onOpenSyntaxModal }: Props = $props();

	const tocChapters = $derived.by(() => {
		const chapters = epubState.source.epubChapters;
		if (chapters.length === 0) return [];

		const headingRegex = /<h([12])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;

		const filtered = chapters.filter((c) => {
			if (c.fileName === 'notes' || c.isNotes) return true;
			const html = c.html || '';
			headingRegex.lastIndex = 0;
			let match;
			let hasValidHeading = false;
			while ((match = headingRegex.exec(html)) !== null) {
				if (!/\bno-toc\b/i.test(match[2])) {
					hasValidHeading = true;
					break;
				}
			}
			if (hasValidHeading) return true;

			const isGenerated =
				c.hasCustomTitle === false || c.title === 'Giới Thiệu' || !c.title?.trim();
			return !isGenerated;
		});

		return filtered.length > 0 ? filtered : chapters.slice(0, 1);
	});
</script>

<div class="animate-fade-in">
	<DropZone
		accept=".zip,.txt,application/zip,text/plain"
		onSelect={(f) => epubState.source.handleFile(f)}
		title="Kéo thả hoặc click để chọn file"
		subtitle="Chỉ hỗ trợ file .ZIP chứa các chương (.md) hoặc file .TXT"
		selectedFile={epubState.source.epubFileSelected}
	/>

	<!-- Custom Syntax Config for TXT -->
	<div
		class="mt-5 bg-panel-2 p-4 rounded-xl border border-border-color flex justify-between items-center gap-4"
	>
		<span class="text-sm font-semibold text-text-color">Bảng quy ước</span>
		<button
			type="button"
			class="bg-brand-bg border border-border-color hover:border-text-color text-text-color text-xs font-semibold py-1.5 px-3 rounded-lg active:scale-[0.98] transition-all cursor-pointer"
			onclick={() => onOpenSyntaxModal()}
		>
			Xem
		</button>
	</div>

	{#if epubState.source.epubRawFiles.length > 0}
		<div class="mt-5 animate-fade-in">
			<Input
				bind:value={epubState.source.mergePattern}
				oninput={() => epubState.source.applyGrouping()}
				label="Từ khóa nhận diện tiêu đề chương mới"
				placeholder="Ví dụ: chương — để trống nếu mỗi file là 1 chương"
			/>
		</div>

		<div class="flex items-center gap-3 mt-5">
			<input
				type="checkbox"
				id="epub-heuristic-mode"
				bind:checked={epubState.source.heuristicMode}
				onchange={() => epubState.source.applyGrouping()}
				class="w-4 h-4 accent-accent-color cursor-pointer"
			/>
			<div>
				<label for="epub-heuristic-mode" class="text-sm text-text-color cursor-pointer font-medium"
					>Nhận diện bằng Heuristic thông minh</label
				>
				<span class="block text-xs text-text-mute mt-0.5"
					>Tính điểm tiêu đề dựa trên chữ viết HOA, độ dài và dấu câu</span
				>
			</div>
		</div>

		<div class="flex items-center gap-3 mt-4">
			<input
				type="checkbox"
				id="epub-ignore-markdown-format"
				bind:checked={epubState.source.ignoreMarkdownFormat}
				onchange={() => epubState.source.applyGrouping()}
				class="w-4 h-4 accent-accent-color cursor-pointer"
			/>
			<div>
				<label
					for="epub-ignore-markdown-format"
					class="text-sm text-text-color cursor-pointer font-medium"
					>Bỏ qua định dạng Markdown</label
				>
				<span class="block text-xs text-text-mute mt-0.5"
					>Giữ nguyên các ký tự định dạng như **, *, _ trong nội dung hiển thị</span
				>
			</div>
		</div>

		{#if epubState.source.heuristicMode}
			<div
				class="flex items-center gap-3 mt-4 flex-wrap animate-fade-in bg-panel-2 p-4 rounded-xl border border-border-color"
			>
				<div class="flex items-center gap-3 w-full flex-wrap">
					<span class="text-sm text-text-mute">Giới hạn Heuristic từ trang</span>
					<input
						type="number"
						bind:value={epubState.source.heuristicStart}
						oninput={() => epubState.source.applyGrouping()}
						class="bg-panel-2 border border-field-border text-text-color font-sans font-medium text-sm h-11 px-3 rounded-xl w-20 text-center outline-none focus:border-accent-color"
						min="1"
						placeholder="Đầu"
					/>
					<span class="text-sm text-text-mute">đến trang</span>
					<input
						type="number"
						bind:value={epubState.source.heuristicEnd}
						oninput={() => epubState.source.applyGrouping()}
						class="bg-panel-2 border border-field-border text-text-color font-sans font-medium text-sm h-11 px-3 rounded-xl w-20 text-center outline-none focus:border-accent-color"
						min="1"
						placeholder="Cuối"
					/>
				</div>
				<div
					class="flex items-center gap-3 w-full mt-4 flex-wrap border-t border-border-color pt-4"
				>
					<span class="text-sm text-text-mute">Ngưỡng điểm (Threshold):</span>
					<input
						type="range"
						min="1"
						max="10"
						step="1"
						bind:value={epubState.source.heuristicThreshold}
						oninput={() => epubState.source.applyGrouping()}
						class="h-1.5 bg-brand-bg rounded-lg appearance-none cursor-pointer accent-accent-color w-40"
					/>
					<span class="font-mono text-sm font-semibold text-accent-color w-8 text-center"
						>{epubState.source.heuristicThreshold}</span
					>
					<p class="text-xs text-text-mute w-full mt-1.5 leading-relaxed">
						Giảm ngưỡng để bắt nhiều tiêu đề hơn (cho sách quét OCR xấu). Tăng ngưỡng để tránh nhận
						diện nhầm đoạn văn thường thành chương.
					</p>
				</div>
			</div>
		{/if}

		<div class="mt-5 bg-panel-2 p-4 rounded-xl border border-border-color flex flex-col gap-3">
			<div>
				<span class="text-xs font-semibold text-text-mute mb-1.5 block"
					>Lọc Header/Footer (Tùy chọn)</span
				>
				<input
					type="text"
					bind:value={epubState.source.cleanKeywords}
					oninput={() => epubState.source.applyGrouping()}
					class="w-full bg-panel-2 border border-field-border text-text-color text-sm h-11 px-3.5 rounded-xl outline-none focus:border-accent-color"
					placeholder="Tên sách, Nhà xuất bản"
				/>
			</div>
			<div class="flex items-center gap-3 mt-1.5 flex-wrap border-t border-border-color pt-3">
				<span class="text-sm text-text-mute">Số dòng quét đầu/cuối trang:</span>
				<input
					type="range"
					min="1"
					max="5"
					step="1"
					bind:value={epubState.source.cleanLineLimit}
					oninput={() => epubState.source.applyGrouping()}
					class="h-1.5 bg-brand-bg rounded-lg appearance-none cursor-pointer accent-accent-color w-32"
				/>
				<span class="font-mono text-sm font-semibold text-accent-color w-6 text-center"
					>{epubState.source.cleanLineLimit}</span
				>
				<p class="text-xs text-text-mute w-full leading-relaxed mt-1">
					Chỉ quét các file có từ 6 dòng trở lên. Tự động bỏ qua lọc nếu dòng đầu hoặc cuối là đoạn
					văn đầy đủ (để tránh mất nội dung truyện).
				</p>
			</div>
		</div>
	{/if}

	{#if epubState.source.epubChapters.length > 0}
		<!-- Tab Navigation -->
		<div class="flex border-b border-border-color mt-6 text-xs font-medium">
			<button
				type="button"
				class="py-2.5 px-4 font-semibold transition-colors border-b-2 cursor-pointer {epubState
					.source.activeTab === 'toc'
					? 'border-accent-color text-accent-color'
					: 'border-transparent text-text-mute hover:text-text-color'}"
				onclick={() => {
					epubState.source.activeTab = 'toc';
				}}>Đầu mục tìm thấy: ({tocChapters.length} chương)</button
			>

			{#if epubState.source.fileType === 'zip'}
				<button
					type="button"
					class="py-2.5 px-4 font-semibold transition-colors border-b-2 cursor-pointer relative {epubState
						.source.activeTab === 'diff'
						? 'border-accent-color text-accent-color'
						: 'border-transparent text-text-mute hover:text-text-color'}"
					onclick={() => {
						epubState.source.activeTab = 'diff';
					}}
				>
					Lọc Header/Footer ({epubState.source.cleanedLinesReport.length})
				</button>
			{/if}
		</div>

		<!-- Tab Contents -->
		{#if epubState.source.activeTab === 'toc'}
			<div
				class="mt-5 border border-border-color rounded-xl max-h-75 overflow-y-auto bg-brand-bg p-4 text-sm divide-y divide-border-color animate-fade-in"
			>
				{#each tocChapters as chap, idx (chap.fileName)}
					<div class="py-3 first:pt-0 last:pb-0 flex flex-col gap-1.5">
						<div class="flex justify-between items-start gap-4">
							<span class="font-semibold text-text-color">
								{#if chap.fileName === 'notes' || chap.isNotes}
									: {chap.title}
								{:else if chap.isChapter}
									{idx + 1}: {chap.title}
								{:else}
									{chap.title}
								{/if}
							</span>
							<span class="text-text-mute text-xs shrink-0 font-mono">{chap.fileName}.xhtml</span>
						</div>
						{#if chap.sources && chap.sources.some((src) => src !== 'File TXT')}
							<div class="text-xs text-text-mute flex flex-wrap gap-x-2 gap-y-0.5">
								<span class="text-accent-color font-semibold">Nguồn:</span>
								{#each chap.sources.filter((src) => src !== 'File TXT') as src, sIdx (sIdx)}
									<span>{src}</span>
								{/each}
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{:else if epubState.source.activeTab === 'diff' && epubState.source.fileType === 'zip'}
			<div
				class="mt-5 flex flex-col gap-4 animate-fade-in max-h-100 overflow-y-auto bg-brand-bg p-4 rounded-xl border border-border-color"
			>
				{#if epubState.source.cleanedLinesReport.length === 0}
					<p class="text-sm text-text-mute text-center py-6">
						Không phát hiện Header/Footer nào khớp bộ lọc.
					</p>
				{:else}
					{#each epubState.source.cleanedLinesReport.slice(0, epubState.source.visibleCleanedCount) as reportItem (reportItem.fileName)}
						<div
							class="p-4 rounded-xl bg-panel-2 border border-border-color flex flex-col gap-2 shrink-0"
						>
							<span
								class="font-mono text-xs font-semibold text-text-color border-b border-border-color pb-1.5"
								>{reportItem.fileName}.md</span
							>
							<div class="flex flex-col gap-1.5">
								{#each reportItem.scanned as scan, scIdx (scIdx)}
									<div class="flex items-start gap-3 text-xs font-mono">
										<span
											class="text-xs px-1.5 py-0.5 rounded-sm shrink-0 {scan.location === 'Đầu file'
												? 'bg-accent-soft text-accent-color'
												: 'bg-warn/15 text-warn'}">{scan.location} (Dòng {scan.lineNum})</span
										>
										<span
											class="flex-1 break-all {scan.isRemoved
												? 'line-through text-danger opacity-60'
												: 'text-ok'}">{scan.text}</span
										>
										<span
											class="shrink-0 text-xs font-semibold {scan.isRemoved
												? 'text-danger'
												: 'text-ok'}">{scan.isRemoved ? 'Sẽ xóa' : 'Giữ lại'}</span
										>
									</div>
								{/each}
							</div>
						</div>
					{/each}

					{#if epubState.source.visibleCleanedCount < epubState.source.cleanedLinesReport.length}
						<button
							type="button"
							class="w-full py-2.5 bg-panel-2 border border-border-color rounded-xl text-xs font-semibold text-amber-color hover:border-amber-color cursor-pointer transition-colors"
							onclick={() => {
								epubState.source.visibleCleanedCount += 20;
							}}
							>Xem thêm ({epubState.source.cleanedLinesReport.length -
								epubState.source.visibleCleanedCount} trang ẩn)</button
						>
					{/if}
				{/if}
			</div>
		{/if}
	{/if}

	{#if epubState.source.fileType === 'txt' && epubState.source.rawTxtText && (epubState.source.parseIsError || epubState.source.ignoreTxtSyntaxErrors)}
		<div
			class="mt-4 p-3.5 rounded-xl bg-panel-2 border border-border-color flex items-start gap-3 animate-fade-in"
		>
			<input
				type="checkbox"
				id="epub-ignore-txt-syntax-errors"
				bind:checked={epubState.source.ignoreTxtSyntaxErrors}
				onchange={() => epubState.source.applyTxtGrouping()}
				class="w-4 h-4 mt-0.5 accent-accent-color cursor-pointer shrink-0"
			/>
			<div class="min-w-0">
				<label
					for="epub-ignore-txt-syntax-errors"
					class="text-sm text-text-color cursor-pointer font-medium block"
				>
					Bỏ qua lỗi cú pháp TXT để đóng gói thử (kiểm tra dàn trang)
				</label>
				<span class="block text-xs text-text-mute mt-0.5">
					Cho phép tiếp tục chia chương và đóng gói EPUB ngay cả khi thiếu mục Chú thích hoặc còn
					lỗi cú pháp.
				</span>
			</div>
		</div>
	{/if}

	{#if epubState.source.parseStatus}
		{#if epubState.source.parseIsError}
			<div
				class="text-xs mt-4 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-danger flex items-start gap-2.5 animate-fade-in"
			>
				<svg
					class="w-4 h-4 text-danger shrink-0 mt-0.5"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
					/>
				</svg>
				<div class="flex-1 wrap-break-word whitespace-pre-line leading-relaxed font-medium">
					{epubState.source.parseStatus}
				</div>
			</div>
		{:else}
			<div class="text-sm mt-3 flex items-center justify-between gap-2 text-text-mute">
				<span>{epubState.source.parseStatus}</span>
				{#if epubState.source.parseStatus.includes('Đang') || epubState.source.parseStatus.includes('xếp hàng')}
					<button
						type="button"
						class="text-xs text-danger hover:underline cursor-pointer bg-transparent border-0 shrink-0"
						onclick={() => epubState.source.cancelParseTask()}
					>
						Hủy
					</button>
				{/if}
			</div>
		{/if}
	{/if}

	{#if epubState.source.parseWarnings.length > 0}
		<div
			class="text-xs mt-3.5 p-3 rounded-xl bg-warn/10 border border-warn/30 text-warn flex flex-col gap-1.5 animate-fade-in"
		>
			<div class="flex items-center gap-2 font-semibold">
				<svg
					class="w-4 h-4 text-warn shrink-0"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
					/>
				</svg>
				<span>Cảnh báo định dạng ({epubState.source.parseWarnings.length}):</span>
			</div>
			<div class="pl-6 flex flex-col gap-1 max-h-36 overflow-y-auto">
				{#each epubState.source.parseWarnings as warn, wIdx (wIdx)}
					<div class="leading-relaxed font-mono text-xs">{warn}</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
