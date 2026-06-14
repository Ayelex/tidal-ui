import { describe, expect, it } from 'vitest';
import { nextTransitionState, type TransitionState } from '../../src/lib/audio/transition';

describe('nextTransitionState', () => {
	it('moves from idle to playing on play', () => {
		expect(nextTransitionState('IDLE', 'PLAY')).toBe('PLAYING');
	});

	it('moves to preparing when queued', () => {
		expect(nextTransitionState('PLAYING', 'PREPARE')).toBe('PREPARING_NEXT');
	});

	it('moves into fading and back to playing on completion', () => {
		const fading = nextTransitionState('PLAYING', 'FADE_START');
		expect(fading).toBe('FADING');
		expect(nextTransitionState(fading, 'FADE_COMPLETE')).toBe('PLAYING');
	});

	it('cancels fading and returns to playing on play event', () => {
		const canceled = nextTransitionState('FADING', 'FADE_CANCEL');
		expect(canceled).toBe('CANCELED');
		expect(nextTransitionState(canceled, 'PLAY')).toBe('PLAYING');
	});

	it('ignores invalid transitions', () => {
		const state: TransitionState = 'IDLE';
		expect(nextTransitionState(state, 'FADE_START')).toBe(state);
	});
});
