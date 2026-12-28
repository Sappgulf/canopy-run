// What a player earns: moves for sun shards, coats for seeds.
export const MOVES = [
  { id: 'leap', need: 3, name: 'Moon leap', text: 'Jump again in the air.' },
  { id: 'dive', need: 6, name: 'Night dive', text: 'Press slide in the air. She lands sliding and breaks cracked stone.' },
  { id: 'rush', need: 10, name: 'Moon rush', text: 'Seeds and stomps fill her markings. Full, she runs wild for five seconds.' },
  { id: 'fur', need: 4, pearl: true, name: 'Thick fur', text: 'One more hit before she falls.' },
  { id: 'long', need: 10, pearl: true, name: 'Long rush', text: 'Moon rush lasts eight seconds.' },
];
export const COATS = [
  { id: 'teal', name: 'Moonlit', c: null, need: 0 }, { id: 'ember', name: 'Ember', c: '#ff8a3a', need: 60 }, { id: 'orchid', name: 'Orchid', c: '#dc7cff', need: 130 },
  { id: 'honey', name: 'Honey', c: '#ffd24a', need: 200 }, { id: 'rose', name: 'Rose', c: '#ff6f91', need: 280 }, { id: 'frost', name: 'Frost', c: '#a9d8ff', need: 360 }, { id: 'full', name: 'Full moon', c: '#f4f8ff', all: true },
];
