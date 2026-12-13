
const overlapGroups = [
  {
    id: 'music-streaming',
    label: 'Music streaming overlap',
    services: [
      'spotify',
      'spotify premium',
      'youtube music',
      'youtube premium',
      'apple music',
      'jiosaavn',
    ],
  },
  {
    id: 'video-streaming',
    label: 'Video streaming overlap',
    services: [
      'netflix',
      'disney+ hotstar',
      'jiohotstar',
      'sonyliv',
      'zee5',
      'prime video',
    ],
  },
];

const bundles = [
  {
    parent: 'amazon prime',
    included: ['prime video', 'amazon music'],
    label: 'Included in Amazon Prime',
  },
];

function normalizeServiceName(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

module.exports = {
  overlapGroups,
  bundles,
  normalizeServiceName,
};
