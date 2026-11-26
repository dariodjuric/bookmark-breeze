import { useEffect, useRef, useState } from 'react';

// The screenshots come from demo mode of the extension. To make them again, run
// "pnpm --filter bookmark-breeze-web screenshots". The first one is the one in
// the design.
const SLIDES = [
  {
    name: '3-broken-links',
    lead: 'Find broken links.',
    text: 'One scan checks every bookmark and shows only the ones that need review.',
    alt: 'Bookmark Breeze shows the 6 bookmarks with broken links, each marked "Needs review".',
  },
  {
    name: '4-duplicates',
    lead: 'Remove duplicates.',
    text: 'See which copy is the original, then delete the extra copies at once.',
    alt: 'Bookmark Breeze marks each bookmark as "Original" or "Duplicate" and offers to delete the extra copies.',
  },
  {
    name: '2-scanning',
    lead: 'Watch the scan.',
    text: 'Broken links show up in the tree while the scan checks the rest.',
    alt: 'A scan in progress at 20 of 41 bookmarks, with 3 broken links found so far.',
  },
  {
    name: '5-move-to-folder',
    lead: 'Move in one click.',
    text: 'Pick a folder from a list you can search, and the bookmark moves there.',
    alt: 'The move to folder menu, with a search field and the list of folders.',
  },
  {
    name: '1-overview',
    lead: 'All your bookmarks in one tree.',
    text: 'Search, rename, sort and drag bookmarks without leaving the page.',
    alt: 'The Bookmark Breeze page with the bookmark tree, the settings and the broken links and duplicates cards.',
  },
];

export default function ScreenshotCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  // The track scrolls by itself (swipe, trackpad, keyboard). The dot that
  // is on follows the scroll position.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    function onScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!track) return;
        setCurrent(Math.round(track.scrollLeft / track.clientWidth));
      });
    }
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener('scroll', onScroll);
    };
  }, []);

  function goTo(index: number) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: index * track.clientWidth });
  }

  const slide = SLIDES[current] ?? SLIDES[0];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Screenshots"
      className="flex w-full flex-col items-center gap-6 px-4 pb-20 sm:pb-30"
    >
      <div className="flex w-full max-w-260 flex-col overflow-clip rounded-2xl border border-border bg-card shadow-[0_30px_60px_-20px_#2c24212e,0_8px_20px_-8px_#a54a0d1f]">
        <div className="flex h-8 shrink-0 items-center gap-2 border-b border-border bg-muted px-4.5 sm:h-11">
          <span className="size-2 rounded-full bg-dot sm:size-3" />
          <span className="size-2 rounded-full bg-dot sm:size-3" />
          <span className="size-2 rounded-full bg-dot sm:size-3" />
        </div>
        <div
          ref={trackRef}
          tabIndex={0}
          aria-label="Slides"
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
        >
          {SLIDES.map((item, index) => (
            <div
              key={item.name}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${SLIDES.length}`}
              className="flex-[0_0_100%] snap-center snap-always"
            >
              {/* The images show only the bottom of the screenshot, without
                  the header of the extension page, as in the design. */}
              <img
                src={`/screenshots/${item.name}-1280.webp`}
                srcSet={`/screenshots/${item.name}-720.webp 720w, /screenshots/${item.name}-1280.webp 1280w, /screenshots/${item.name}-2560.webp 2560w`}
                sizes="(min-width: 1074px) 1040px, calc(100vw - 34px)"
                width={1280}
                height={665}
                alt={item.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'low'}
                draggable={false}
                className="aspect-[1040/540] w-full object-cover object-bottom"
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex max-w-140 flex-col items-center gap-4 pt-2">
        <nav aria-label="Choose a screenshot" className="flex items-center">
          {SLIDES.map((item, index) => (
            <button
              key={item.name}
              type="button"
              aria-label={`Screenshot ${index + 1}: ${item.lead}`}
              aria-current={index === current ? 'true' : undefined}
              onClick={() => goTo(index)}
              // A 24 by 24 pixel target around the small dot.
              className="group flex h-6 w-6 cursor-pointer items-center justify-center"
            >
              <span className="h-2 w-2 rounded-full bg-dot transition-[width,background-color] duration-300 group-hover:bg-[#c4bcb5] group-aria-[current=true]:w-5 group-aria-[current=true]:bg-primary" />
            </button>
          ))}
        </nav>
        <p
          aria-live="polite"
          className="min-h-13 text-center text-[17px] leading-6.5 text-muted-foreground"
        >
          <span className="font-semibold text-foreground">{slide.lead}</span>{' '}
          {slide.text}
        </p>
      </div>
    </section>
  );
}
