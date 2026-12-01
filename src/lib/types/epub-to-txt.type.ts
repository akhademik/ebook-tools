// src/lib/types/epub-to-txt.type.ts
import type { DomElementNode } from '$lib/epub-to-txt/html-dom';

export interface ExternalNoterefMatch {
	targetKey: string;
	rawNum: number | null;
	href: string;
}

export interface ExternalFootnoteCandidate {
	sourcePath: string;
	key: string;
	elementId: string;
	rawNum: number | null;
	element: DomElementNode;
	backlinkElements: Set<DomElementNode>;
}

export interface ExternalFootnotePlan {
	noterefByNode: WeakMap<DomElementNode, ExternalNoterefMatch>;
	footnotesByDoc: Map<string, ExternalFootnoteCandidate[]>;
	notesDocPaths: Set<string>;
}
