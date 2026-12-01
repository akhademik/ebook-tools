<script lang="ts">
	import Button from '$lib/components/Button.svelte';
	import type { EpubState } from '../epub-state.svelte';

	interface Props {
		epubState: EpubState;
		onDownload: () => void;
	}

	let { epubState, onDownload }: Props = $props();

	const hasChapters = $derived(epubState.source.epubChapters.length > 0);
	const hasValidIllustrations = $derived(
		epubState.source.fileType !== 'txt' || epubState.illustrationValidation.isValid
	);
	const canPack = $derived(
		hasChapters && hasValidIllustrations && !epubState.processing && !epubState.isDownloadReady
	);
	const canDownload = $derived(epubState.isDownloadReady && !epubState.processing);
</script>

<div class="animate-fade-in">
	<div class="space-y-3.5">
		<Button onclick={() => epubState.processEpub()} disabled={!canPack} variant="primary" size="lg">
			{epubState.processing ? 'Đang đóng gói...' : 'Đóng gói file EPUB'}
		</Button>
		<Button
			onclick={() => onDownload()}
			disabled={!canDownload}
			variant={canDownload ? 'primary' : 'secondary'}
			size="lg"
		>
			Tải file .EPUB
		</Button>
	</div>

	{#if epubState.hasStaleOutput}
		<div class="mt-4 p-3 rounded-xl bg-warn/10 border border-warn/30 text-warn text-xs font-medium">
			Dữ liệu sách đã thay đổi sau lần đóng gói trước. Vui lòng bấm &quot;Đóng gói file EPUB&quot;
			để tạo bản mới.
		</div>
	{/if}

	{#if epubState.source.fileType === 'txt' && !epubState.illustrationValidation.isValid && !epubState.isError}
		<div
			class="mt-4 p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs font-medium"
		>
			{epubState.illustrationValidation.errorMessage}
		</div>
	{/if}

	{#if epubState.status}
		<div class="text-sm mt-4 {epubState.isError ? 'text-danger' : 'text-text-mute'}">
			{epubState.status}
		</div>
	{/if}
</div>
