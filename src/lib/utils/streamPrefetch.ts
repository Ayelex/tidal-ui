import { browser } from '$app/environment';
import { losslessAPI } from '$lib/api';
import type { AudioQuality, Track } from '$lib/types';

type PrefetchItem = {
	trackId: number;
	quality: AudioQuality;
};

const queued = new Map<string, PrefetchItem>();
let draining = false;
const MAX_QUEUE = 30;
const DEFAULT_LIMIT = 8;
const PREFETCH_COOLDOWN_MS = 2 * 60 * 1000;
const MAX_PREFETCH_HISTORY = 500;
const prefetchHistory = new Map<string, number>();

function getKey(item: PrefetchItem): string {
	return `${item.trackId}:${item.quality}`;
}

function scheduleDrain() {
	if (draining) {
		return;
	}
	if (queued.size === 0) {
		return;
	}
	draining = true;
	if (typeof requestIdleCallback === 'function') {
		requestIdleCallback(() => void drainQueue());
	} else {
		setTimeout(() => void drainQueue(), 0);
	}
}

async function drainQueue() {
	while (queued.size > 0) {
		const [key, item] = queued.entries().next().value as [string, PrefetchItem];
		queued.delete(key);
		prefetchHistory.set(key, Date.now());
		try {
			await losslessAPI.getStreamData(item.trackId, item.quality);
		} catch (error) {
			console.debug('Stream prefetch failed', error);
		}
	}
	draining = false;
	if (queued.size > 0) {
		scheduleDrain();
	}
}

function normalizeTracks(tracks: Track[], limit: number): Track[] {
	if (!Array.isArray(tracks) || tracks.length === 0) {
		return [];
	}
	if (!Number.isFinite(limit) || limit <= 0) {
		return [];
	}
	return tracks.slice(0, Math.min(limit, tracks.length));
}

function prunePrefetchHistory(now: number) {
	if (prefetchHistory.size === 0) {
		return;
	}
	for (const [key, timestamp] of prefetchHistory.entries()) {
		if (now - timestamp > PREFETCH_COOLDOWN_MS) {
			prefetchHistory.delete(key);
		}
	}
	if (prefetchHistory.size > MAX_PREFETCH_HISTORY) {
		const entries = Array.from(prefetchHistory.entries()).sort((a, b) => a[1] - b[1]);
		const overflow = entries.length - MAX_PREFETCH_HISTORY;
		if (overflow > 0) {
			for (let index = 0; index < overflow; index += 1) {
				prefetchHistory.delete(entries[index]![0]);
			}
		}
	}
}

export function prefetchStreamUrls(
	tracks: Track[],
	quality: AudioQuality,
	limit: number = DEFAULT_LIMIT
): void {
	if (!browser) {
		return;
	}
	const candidates = normalizeTracks(tracks, limit);
	if (candidates.length === 0) {
		return;
	}
	const now = Date.now();
	prunePrefetchHistory(now);
	let queuedAny = false;
	for (const track of candidates) {
		if (!track || !Number.isFinite(track.id)) {
			continue;
		}
		if (queued.size >= MAX_QUEUE) {
			break;
		}
		const item: PrefetchItem = { trackId: track.id, quality };
		const key = getKey(item);
		const lastPrefetchedAt = prefetchHistory.get(key);
		if (typeof lastPrefetchedAt === 'number' && now - lastPrefetchedAt < PREFETCH_COOLDOWN_MS) {
			continue;
		}
		if (queued.has(key)) {
			continue;
		}
		queued.set(key, item);
		queuedAny = true;
	}
	if (queuedAny) {
		scheduleDrain();
	}
}
