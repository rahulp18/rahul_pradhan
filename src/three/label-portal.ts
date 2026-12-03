/**
 * DOM node (owned by TourExperience, outside the Canvas) that drei <Html> labels render into.
 * A module ref because R3F doesn't forward React context into <Canvas>. Rendering the labels into
 * our own container avoids drei's default target (the canvas wrapper), whose teardown threw
 * `removeChild` errors when the tour unmounted.
 */
export const labelPortal: { current: HTMLElement | null } = { current: null };
