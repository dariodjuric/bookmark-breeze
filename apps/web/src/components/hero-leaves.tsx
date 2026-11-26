import type { CSSProperties } from 'react';

type Leaf = {
  // The file name in public/leaves, without the width and the extension.
  name: string;
  width: number;
  opacity: number;
  // Blurred and less saturated, so the leaf looks farther away.
  soft?: boolean;
};

// The positions come from the 1440 by 700 hero in the design. Visitors who ask
// for reduced motion see the leaves still, in these positions. The box stays
// 1440 pixels wide and centered, so on a narrow screen the outer leaves are
// cut off.
const STILL_LEAVES: (Leaf & {
  left: number;
  top: number;
  rotate: number;
  // Hidden on small screens, where it sits behind the headline.
  wideOnly?: boolean;
})[] = [
  {
    name: 'leaf-1',
    left: 32,
    top: 41,
    width: 110,
    rotate: 35,
    opacity: 0.38,
  },
  {
    name: 'leaf-2',
    left: 211,
    top: 439,
    width: 120,
    rotate: 145,
    opacity: 0.38,
  },
  {
    name: 'leaf-3',
    left: 402,
    top: 34,
    width: 60,
    rotate: -30,
    opacity: 0.28,
    soft: true,
  },
  {
    name: 'leaf-1',
    left: 1296,
    top: 122,
    width: 104,
    rotate: 100,
    opacity: 0.38,
  },
  {
    name: 'leaf-2',
    left: 1231,
    top: 461,
    width: 90,
    rotate: 20,
    opacity: 0.38,
  },
  {
    name: 'leaf-3',
    left: 615,
    top: 391,
    width: 70,
    rotate: 200,
    opacity: 0.2,
    soft: true,
    wideOnly: true,
  },
];

// The leaves that blow across the hero from left to right. Each one has its
// own timing, so they never move in step. The big, sharp leaves are near and
// fast. The small, blurred ones are far and slow. The keyframes are in
// styles.css. All times are in seconds.
const BLOWING_LEAVES: (Leaf & {
  // The height of the path in the hero, in pixels.
  top: number;
  // One trip across the hero.
  drift: number;
  // Where the leaf is on its trip when the page opens, from 0 to 1. Thus
  // the hero is not empty at the start.
  start: number;
  // The gust pushes the leaf ahead and lets it fall back, so it speeds up
  // and slows down.
  gust: number;
  gustTime: number;
  // The leaf rises and falls this many pixels, and tilts as it does.
  bob: number;
  bobTime: number;
  tilt: number;
  // One full turn. A negative time turns the leaf counterclockwise.
  spinTime: number;
})[] = [
  {
    name: 'leaf-1',
    width: 110,
    opacity: 0.38,
    top: 60,
    drift: 26,
    start: 0.08,
    gust: 60,
    gustTime: 7,
    bob: 22,
    bobTime: 4.6,
    tilt: 14,
    spinTime: 18,
  },
  {
    name: 'leaf-2',
    width: 120,
    opacity: 0.38,
    top: 400,
    drift: 31,
    start: 0.55,
    gust: 70,
    gustTime: 9,
    bob: 30,
    bobTime: 5.8,
    tilt: 18,
    spinTime: -24,
  },
  {
    name: 'leaf-3',
    width: 60,
    opacity: 0.28,
    soft: true,
    top: 30,
    drift: 47,
    start: 0.36,
    gust: 40,
    gustTime: 8,
    bob: 16,
    bobTime: 6.4,
    tilt: 10,
    spinTime: 30,
  },
  {
    name: 'leaf-1',
    width: 104,
    opacity: 0.38,
    top: 160,
    drift: 28,
    start: 0.82,
    gust: 55,
    gustTime: 6.5,
    bob: 26,
    bobTime: 5.2,
    tilt: 20,
    spinTime: -20,
  },
  {
    name: 'leaf-2',
    width: 90,
    opacity: 0.38,
    top: 470,
    drift: 35,
    start: 0.22,
    gust: 50,
    gustTime: 7.5,
    bob: 20,
    bobTime: 4.2,
    tilt: 16,
    spinTime: 16,
  },
  {
    name: 'leaf-3',
    width: 70,
    opacity: 0.2,
    soft: true,
    top: 380,
    drift: 52,
    start: 0.68,
    gust: 45,
    gustTime: 10,
    bob: 18,
    bobTime: 7,
    tilt: 12,
    spinTime: -34,
  },
  {
    name: 'leaf-3',
    width: 50,
    opacity: 0.22,
    soft: true,
    top: 250,
    drift: 58,
    start: 0.02,
    gust: 35,
    gustTime: 9.5,
    bob: 14,
    bobTime: 6,
    tilt: 10,
    spinTime: 40,
  },
];

// The leaf images are 60, 120, 180 and 240 pixels wide. The browser picks the
// smallest one that is sharp at the display size and the pixel density.
function leafImage(leaf: Leaf) {
  return {
    src: `/leaves/${leaf.name}-240.webp`,
    srcSet: [60, 120, 180, 240]
      .map((width) => `/leaves/${leaf.name}-${width}.webp ${width}w`)
      .join(', '),
    sizes: `${leaf.width}px`,
  };
}

function leafFilter(leaf: Leaf) {
  return leaf.soft ? 'saturate(80%) blur(1px)' : 'saturate(90%)';
}

export default function HeroLeaves() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-175 w-360 -translate-x-1/2 motion-safe:hidden"
      >
        {STILL_LEAVES.map((leaf, index) => (
          <img
            key={index}
            {...leafImage(leaf)}
            alt=""
            width={leaf.width}
            height={leaf.width * 1.5}
            className={`absolute origin-top-left ${leaf.wideOnly ? 'max-sm:hidden' : ''}`}
            style={{
              left: leaf.left,
              top: leaf.top,
              rotate: `${leaf.rotate}deg`,
              opacity: leaf.opacity,
              filter: leafFilter(leaf),
            }}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 motion-reduce:hidden"
      >
        {BLOWING_LEAVES.map((leaf, index) => (
          // Four layers, each with one motion: the trip across, the gusts,
          // the rise and fall, and the spin. Together they look like a leaf
          // in the wind.
          <div
            key={index}
            className="leaf-drift"
            style={
              {
                top: leaf.top,
                '--drift-time': `${leaf.drift}s`,
                '--drift-delay': `${-leaf.start * leaf.drift}s`,
              } as CSSProperties
            }
          >
            <div
              className="leaf-gust"
              style={
                {
                  // Smaller gusts on narrow screens, where the trip is short
                  // and a big gust would blow the leaf backward.
                  '--gust': `min(${leaf.gust}px, ${(leaf.gust / 14.4).toFixed(2)}vw)`,
                  '--gust-time': `${leaf.gustTime}s`,
                  '--gust-delay': `${-index * 1.3}s`,
                } as CSSProperties
              }
            >
              <div
                className="leaf-bob"
                style={
                  {
                    '--bob': `${leaf.bob}px`,
                    '--tilt': `${leaf.tilt}deg`,
                    '--bob-time': `${leaf.bobTime}s`,
                    '--bob-delay': `${-index * 0.9}s`,
                  } as CSSProperties
                }
              >
                <img
                  {...leafImage(leaf)}
                  alt=""
                  width={leaf.width}
                  height={leaf.width * 1.5}
                  className="leaf-spin"
                  style={
                    {
                      opacity: leaf.opacity,
                      filter: leafFilter(leaf),
                      '--spin-time': `${Math.abs(leaf.spinTime)}s`,
                      '--spin-delay': `${-index * 2.7}s`,
                      '--spin-direction':
                        leaf.spinTime < 0 ? 'reverse' : 'normal',
                    } as CSSProperties
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
