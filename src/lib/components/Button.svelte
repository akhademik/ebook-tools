<script lang="ts">
	import type { ButtonProps } from '$lib/types';

	interface Props extends ButtonProps {
		class?: string;
		size?: 'default' | 'lg';
	}

	let {
		onclick,
		disabled = false,
		variant = 'primary',
		type = 'button',
		size = 'default',
		class: customClass = '',
		children
	}: Props = $props();
	const variantClasses = $derived.by(() => {
		if (disabled) {
			return 'bg-panel text-text-mute border border-border-color shadow-none opacity-65 cursor-not-allowed pointer-events-none';
		}
		if (variant === 'primary') {
			return 'bg-accent-color text-on-accent hover:bg-accent-hover shadow-sm cursor-pointer active:scale-[0.99]';
		}
		if (variant === 'secondary') {
			return 'bg-transparent border border-field-border text-text-color hover:bg-panel shadow-sm font-medium cursor-pointer active:scale-[0.99]';
		}
		if (variant === 'danger') {
			return 'bg-danger hover:opacity-90 text-on-accent shadow-sm cursor-pointer active:scale-[0.99]';
		}
		return 'bg-warn hover:opacity-90 text-on-accent shadow-sm cursor-pointer active:scale-[0.99]';
	});
</script>

<button
	{type}
	{disabled}
	{onclick}
	class="w-full {size === 'lg'
		? 'h-12 text-base'
		: 'h-11 text-[15px]'} px-4 rounded-xl font-sans font-semibold transition-all flex justify-center items-center gap-2 {variantClasses} {customClass}"
>
	{#if children}
		{@render children()}
	{/if}
</button>
