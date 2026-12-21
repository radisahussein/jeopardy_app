// The two curves every animated screen uses: easeOut for things arriving, easeInOut for things moving on
// screen. Nothing eases in: a slow start reads as lag on a TV across the room.
export const easeOut = [0.23, 1, 0.32, 1] as const;
export const easeInOut = [0.77, 0, 0.175, 1] as const;
