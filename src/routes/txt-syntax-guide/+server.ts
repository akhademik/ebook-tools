// src/routes/txt-syntax-guide/+server.ts
import guideHtml from '../../../docs/txt-syntax-guide.html?raw';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => {
	return new Response(guideHtml, {
		headers: {
			'Content-Type': 'text/html; charset=utf-8'
		}
	});
};
