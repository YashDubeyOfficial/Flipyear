/** Poster colours shared by the opening animation and the onboarding: page and the ink printed on it. */
export const posters = {
  saffron: { page: '#F7B21A', ink: '#8A2B06', back: '#FCE3A6' },
  rose: { page: '#E23D6B', ink: '#FFD3DC', back: '#F6B4C5' },
  green: { page: '#0B6B45', ink: '#F5C443', back: '#8FC7AC' },
};
export type Poster = (typeof posters)[keyof typeof posters];
