import type { AudioQuality } from '$lib/types';
import type { PlaybackStatus, RepeatMode } from './state';

export const HI_RES_QUALITIES = new Set<AudioQuality>(['HI_RES_LOSSLESS']);
export const CROSSFADE_MAX_SECONDS = 12;
export const CROSSFADE_MIN_SECONDS = 0;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function computeBaseVolume(params: { baseVolume: number; replayGainDb?: number | null }) {
	const base = clamp(params.baseVolume, 0, 1);
	const gain = params.replayGainDb ? Math.pow(10, params.replayGainDb / 20) : 1;
	return clamp(base * gain, 0, 1);
}

export function normalizeCrossfadeSeconds(value: number): number {
	if (!Number.isFinite(value)) {
		return 0;
	}
	return clamp(Math.round(value), CROSSFADE_MIN_SECONDS, CROSSFADE_MAX_SECONDS);
}

export function computeCrossfadeVolumes(params: {
	baseVolume: number;
	currentReplayGainDb?: number | null;
	nextReplayGainDb?: number | null;
	progress: number;
}) {
	const currentVolume = computeBaseVolume({
		baseVolume: params.baseVolume,
		replayGainDb: params.currentReplayGainDb
	});
	const nextVolume = computeBaseVolume({
		baseVolume: params.baseVolume,
		replayGainDb: params.nextReplayGainDb
	});
	const progress = clamp(params.progress, 0, 1);
	const currentFade = clamp(1 - progress, 0, 1);
	const nextFade = clamp(progress, 0, 1);

	// Linear fades keep combined gain <= 1 when deck gains are clamped, reducing clipping risk.
	return {
		current: currentVolume * currentFade,
		next: nextVolume * nextFade,
		currentFade,
		nextFade
	};
}

export function shouldStartCrossfade(params: {
	status: PlaybackStatus;
	repeatMode: RepeatMode;
	crossfadeSeconds: number;
	activeQuality: AudioQuality | null;
	duration: number;
	currentTime: number;
	hasNextTrack: boolean;
	blocked: boolean;
}) {
	if (params.blocked) {
		return false;
	}
	if (params.status !== 'playing') {
		return false;
	}
	if (params.repeatMode === 'one') {
		return false;
	}
	const seconds = normalizeCrossfadeSeconds(params.crossfadeSeconds);
	if (seconds <= 0) {
		return false;
	}
	if (HI_RES_QUALITIES.has(params.activeQuality ?? 'LOSSLESS')) {
		return false;
	}
	if (!params.hasNextTrack) {
		return false;
	}
	if (!Number.isFinite(params.duration) || params.duration <= 0) {
		return false;
	}
	const remaining = params.duration - params.currentTime;
	if (!Number.isFinite(remaining) || remaining > seconds || remaining <= 0) {
		return false;
	}
	return true;
}
