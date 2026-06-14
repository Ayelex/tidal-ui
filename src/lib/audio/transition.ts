export type TransitionState = 'IDLE' | 'PLAYING' | 'PREPARING_NEXT' | 'FADING' | 'CANCELED';
export type TransitionEvent =
	| 'PLAY'
	| 'PREPARE'
	| 'FADE_START'
	| 'FADE_COMPLETE'
	| 'FADE_CANCEL'
	| 'STOP';

const transitions: Record<TransitionState, Partial<Record<TransitionEvent, TransitionState>>> = {
	IDLE: {
		PLAY: 'PLAYING',
		PREPARE: 'PREPARING_NEXT'
	},
	PLAYING: {
		PREPARE: 'PREPARING_NEXT',
		FADE_START: 'FADING',
		STOP: 'IDLE'
	},
	PREPARING_NEXT: {
		PLAY: 'PLAYING',
		FADE_START: 'FADING',
		STOP: 'IDLE'
	},
	FADING: {
		FADE_COMPLETE: 'PLAYING',
		FADE_CANCEL: 'CANCELED',
		STOP: 'IDLE'
	},
	CANCELED: {
		PLAY: 'PLAYING',
		PREPARE: 'PREPARING_NEXT',
		STOP: 'IDLE'
	}
};

export function nextTransitionState(state: TransitionState, event: TransitionEvent): TransitionState {
	return transitions[state]?.[event] ?? state;
}
