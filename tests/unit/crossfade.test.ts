import { describe, expect, it } from 'vitest';
import {
	computeBaseVolume,
	computeCrossfadeVolumes,
	shouldStartCrossfade
} from '../../src/lib/audio/crossfade';

describe('computeCrossfadeVolumes', () => {
	it('keeps the next deck silent at the start', () => {
		const { current, next } = computeCrossfadeVolumes({
			baseVolume: 1,
			progress: 0
		});
		expect(current).toBeCloseTo(1, 6);
		expect(next).toBeCloseTo(0, 6);
	});

	it('ramps the next deck to full at the end', () => {
		const { current, next } = computeCrossfadeVolumes({
			baseVolume: 1,
			progress: 1
		});
		expect(current).toBeCloseTo(0, 6);
		expect(next).toBeCloseTo(1, 6);
	});

	it('splits levels evenly at midpoint', () => {
		const { current, next } = computeCrossfadeVolumes({
			baseVolume: 0.8,
			progress: 0.5
		});
		expect(current).toBeCloseTo(0.4, 6);
		expect(next).toBeCloseTo(0.4, 6);
	});
});

describe('computeBaseVolume', () => {
	it('applies replay gain and clamps output', () => {
		expect(computeBaseVolume({ baseVolume: 1, replayGainDb: 0 })).toBeCloseTo(1, 6);
		expect(computeBaseVolume({ baseVolume: 2, replayGainDb: 0 })).toBe(1);
		expect(computeBaseVolume({ baseVolume: -1, replayGainDb: 0 })).toBe(0);
	});
});

describe('shouldStartCrossfade', () => {
	it('allows crossfade near the end during normal playback', () => {
		expect(
			shouldStartCrossfade({
				status: 'playing',
				repeatMode: 'off',
				crossfadeSeconds: 6,
				activeQuality: 'LOSSLESS',
				duration: 100,
				currentTime: 95,
				hasNextTrack: true,
				blocked: false
			})
		).toBe(true);
	});

	it('blocks crossfade for manual or spam actions', () => {
		expect(
			shouldStartCrossfade({
				status: 'playing',
				repeatMode: 'off',
				crossfadeSeconds: 6,
				activeQuality: 'LOSSLESS',
				duration: 100,
				currentTime: 95,
				hasNextTrack: true,
				blocked: true
			})
		).toBe(false);
	});

	it('skips crossfade on hi-res sources or repeat-one', () => {
		expect(
			shouldStartCrossfade({
				status: 'playing',
				repeatMode: 'one',
				crossfadeSeconds: 6,
				activeQuality: 'LOSSLESS',
				duration: 100,
				currentTime: 95,
				hasNextTrack: true,
				blocked: false
			})
		).toBe(false);
		expect(
			shouldStartCrossfade({
				status: 'playing',
				repeatMode: 'off',
				crossfadeSeconds: 6,
				activeQuality: 'HI_RES_LOSSLESS',
				duration: 100,
				currentTime: 95,
				hasNextTrack: true,
				blocked: false
			})
		).toBe(false);
	});
});
