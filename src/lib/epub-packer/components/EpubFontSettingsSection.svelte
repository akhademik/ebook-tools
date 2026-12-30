<script lang="ts">
	import FontSelect from '$lib/components/FontSelect.svelte';
	import { findFont } from '$lib/epub-packer/templates/fonts';
	import { getLineBreakerTemplate, LINE_BREAKERS } from '$lib/epub-packer/templates/line-breakers';
	import { getWrapBoxTemplate, WRAP_BOXES } from '$lib/epub-packer/templates/wrap-boxes';
	import type { EpubState } from '../epub-state.svelte';

	interface Props {
		epubState: EpubState;
	}

	let { epubState }: Props = $props();

	const h1FontInfo = $derived(
		epubState.fonts.h1Font !== 'default' ? findFont(epubState.fonts.h1Font) : null
	);
	const h2FontInfo = $derived(
		epubState.fonts.h2Font !== 'default' ? findFont(epubState.fonts.h2Font) : null
	);
	const h2SubFontInfo = $derived(
		epubState.fonts.h2SubFont !== 'default' ? findFont(epubState.fonts.h2SubFont) : null
	);
	const dropcapFontInfo = $derived(
		epubState.fonts.dropcapFont !== 'default' ? findFont(epubState.fonts.dropcapFont) : null
	);
	const quoteFontInfo = $derived(
		epubState.fonts.quoteFont !== 'default' ? findFont(epubState.fonts.quoteFont) : null
	);
	const quoteAuthorFontInfo = $derived(
		epubState.fonts.quoteAuthorFont !== 'default' ? findFont(epubState.fonts.quoteAuthorFont) : null
	);
	const selectedLineBreaker = $derived(getLineBreakerTemplate(epubState.fonts.lineBreakerId));
	const selectedWrapBox = $derived(getWrapBoxTemplate(epubState.fonts.wrapBoxId));
</script>

<div class="animate-fade-in">
	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
		<!-- Cột 1: Bộ chọn font chữ & mẫu phân đoạn (H1, H2, H2 Sub, Line Breaker, Dropcap, Quote, Quote Author) -->
		<div class="flex flex-col gap-3.5">
			<div>
				<FontSelect id="h1-font-select" label="Font H1 (@@)" bind:value={epubState.fonts.h1Font} />
			</div>
			<div>
				<FontSelect id="h2-font-select" label="Font H2 (@)" bind:value={epubState.fonts.h2Font} />
			</div>
			<div>
				<FontSelect
					id="h2-sub-font-select"
					label="Font H2 Sub (@ + @)"
					bind:value={epubState.fonts.h2SubFont}
				/>
			</div>
			<div>
				<label
					for="line-breaker-select"
					class="block text-[13px] font-semibold text-text-color mb-1.5 font-sans"
				>
					Mẫu Line Breaker (___)
				</label>
				<select
					id="line-breaker-select"
					bind:value={epubState.fonts.lineBreakerId}
					class="w-full h-11 rounded-[10px] border border-field-border bg-panel-2 text-text-color px-3.5 text-sm font-medium focus:border-accent-color outline-none transition-colors cursor-pointer"
				>
					{#each LINE_BREAKERS as breaker (breaker.id)}
						<option value={breaker.id}>{breaker.name}</option>
					{/each}
				</select>
			</div>
			<div>
				<FontSelect
					id="dropcap-font-select"
					label="Font cho Dropcap"
					bind:value={epubState.fonts.dropcapFont}
				/>
			</div>
			<div>
				<FontSelect
					id="quote-font-select"
					label="Font blockquote (~)"
					bind:value={epubState.fonts.quoteFont}
				/>
			</div>
			<div>
				<FontSelect
					id="quote-author-font-select"
					label="Font footer (>)"
					bind:value={epubState.fonts.quoteAuthorFont}
				/>
			</div>
			<div>
				<label
					for="wrap-box-select"
					class="block text-[13px] font-semibold text-text-color mb-1.5 font-sans"
				>
					Mẫu Khung Bọc ([wrap])
				</label>
				<select
					id="wrap-box-select"
					bind:value={epubState.fonts.wrapBoxId}
					class="w-full h-11 rounded-[10px] border border-field-border bg-panel-2 text-text-color px-3.5 text-sm font-medium focus:border-accent-color outline-none transition-colors cursor-pointer"
				>
					{#each WRAP_BOXES as box (box.id)}
						<option value={box.id}>{box.name}</option>
					{/each}
				</select>
				{#if [5, 6, 7, 9].includes(epubState.fonts.wrapBoxId)}
					<p class="mt-1 text-[11px] text-text-mute font-sans">
						Mẫu 5, 6, 7, 9 dùng nền tối chữ trắng — nên thử trên máy đọc sách trước khi phát hành.
					</p>
				{:else}
					<p class="mt-1 text-[11px] text-text-mute font-sans">
						Khuyến nghị cho sách phát hành rộng: Mẫu 1, 2, 3, 4, 8 (mặc định: Mẫu 1).
					</p>
				{/if}
			</div>
		</div>

		<!-- Cột 2: Khung Xem trước hiển thị nội dung chương -->
		<div class="flex flex-col h-full w-full">
			<span class="text-xs font-semibold text-text-mute mb-2 block font-sans">
				Xem trước trang sách (Preview)
			</span>
			<div
				class="border border-border-color rounded-2xl p-5 sm:p-7 shadow-inner w-full flex-1 flex flex-col justify-start"
				style="background-color: #fbf8ef; color: #073642; font-family: 'Bookerly', serif;"
			>
				<h1
					class="text-2xl sm:text-3xl font-bold mb-3 text-center"
					style="font-family: {h1FontInfo
						? `"${h1FontInfo.id}", "${h1FontInfo.cssFamily}", "${h1FontInfo.name}", sans-serif`
						: `'Bookerly', serif`};"
				>
					PHẦN THỨ NHẤT
				</h1>
				<h2
					class="text-xl sm:text-2xl font-semibold text-center"
					style="font-family: {h2FontInfo
						? `"${h2FontInfo.id}", "${h2FontInfo.cssFamily}", "${h2FontInfo.name}", sans-serif`
						: `'Bookerly', serif`}; color: #333333; margin-bottom: 0.25em;"
				>
					Nghệ Thuật Của Sự Tĩnh Lặng
				</h2>
				<h2
					class="text-base sm:text-lg font-semibold text-center mb-2"
					style="font-family: {h2SubFontInfo
						? `"${h2SubFontInfo.id}", "${h2SubFontInfo.cssFamily}", "${h2SubFontInfo.name}", sans-serif`
						: h2FontInfo
							? `"${h2FontInfo.id}", "${h2FontInfo.cssFamily}", "${h2FontInfo.name}", sans-serif`
							: `'Bookerly', serif`}; color: #333333; margin-top: -0.2em;"
				>
					Ghi chép bên tách trà buổi sáng
				</h2>
				<div class="{selectedLineBreaker.className} line-breaker-preview" aria-hidden="true">
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					{@html selectedLineBreaker.svg}
				</div>
				<p
					class="text-base sm:text-lg leading-relaxed text-gray-800"
					style="font-family: 'Bookerly', serif;"
				>
					<span
						class="dropcap"
						style="font-family: {dropcapFontInfo
							? `"${dropcapFontInfo.id}", "${dropcapFontInfo.cssFamily}", "${dropcapFontInfo.name}", sans-serif`
							: `'Bookerly', serif`};">Đ</span
					>ọc một trang sách đẹp cũng giống như bước vào một khu vườn được chăm chút kỹ lưỡng: từng
					khoảng trắng, nét chữ và đường phân cách đều có nhịp thở riêng. Khi mọi chi tiết hòa hợp
					với nhau, mắt người đọc sẽ trôi theo câu chữ một cách tự nhiên mà chẳng cần phải gắng sức.
				</p>
				<div class="wrap-box-outer">
					<div class="wrap-box {selectedWrapBox.className}" style={selectedWrapBox.outerCss}>
						<div class="wrap-box-inner" style={selectedWrapBox.innerCss}>
							<blockquote class="border-l-0 text-center">
								<p
									class="text-base sm:text-lg leading-relaxed"
									style="font-family: {quoteFontInfo
										? `"${quoteFontInfo.id}", "${quoteFontInfo.cssFamily}", "${quoteFontInfo.name}", sans-serif`
										: `'Bookerly', serif`}; text-align: center; margin: 0 0 0.4em;"
								>
									“Sự giản dị chính là đỉnh cao của nét tinh tế.”
								</p>
								<footer
									class="text-sm sm:text-base block"
									style="font-family: {quoteAuthorFontInfo
										? `"${quoteAuthorFontInfo.id}", "${quoteAuthorFontInfo.cssFamily}", "${quoteAuthorFontInfo.name}", sans-serif`
										: `'Bookerly', serif`}; text-align: right;"
								>
									— Leonardo da Vinci
								</footer>
							</blockquote>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</div>

<style>
	.dropcap {
		float: left;
		font-size: 3.2em;
		line-height: 0.85;
		margin-right: 0.1em;
		margin-top: 0.02em;
		font-weight: bold;
	}

	.line-breaker-preview {
		width: 80%;
		margin: 1.6em auto;
		text-align: center;
		line-height: 0;
	}

	.line-breaker-preview :global(svg) {
		width: 100%;
		height: auto;
		max-height: 28px;
		display: block;
		margin: 0 auto;
	}

	.wrap-box-outer {
		width: 100%;
		margin: 1.5em auto 0;
		text-align: center;
	}

	.wrap-box-inner blockquote {
		display: block;
		width: auto;
		max-width: 100%;
		margin: 0;
		padding: 0;
		text-align: center;
	}
</style>
