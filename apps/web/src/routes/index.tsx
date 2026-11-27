import type { ReactNode } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import AddToChrome from '../components/add-to-chrome';
import HeroLeaves from '../components/hero-leaves';
import ScreenshotCarousel from '../components/screenshot-carousel';
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  CHROME_WEB_STORE_URL,
  SITE_URL,
  SOURCE_CODE_URL,
  SUPPORT_EMAIL,
} from '../site';

// The title and the description are for search results and link previews.
// They say what people search for: broken and duplicate bookmarks in Chrome.
const TITLE = 'Bookmark Breeze: Find broken & duplicate bookmarks in Chrome';
const DESCRIPTION =
  'A free bookmark manager for Chrome that finds broken and duplicate bookmarks, so you can clean them up fast. Search, edit, move and sort in one click.';
// The text under the headline, from the design.
const LEAD =
  'Bookmark Breeze is a bookmark manager for Chrome that finds broken and duplicate bookmarks, so you can clean them up fast. Search, edit, move and sort in one click.';

const FEATURES = [
  'Scan every bookmark for broken and unreachable links.',
  'Find duplicates.',
  'Delete every extra copy at once, or review them one by one.',
  'Search all your bookmarks as you type.',
  'Rename, edit and add bookmarks right in the tree.',
  'Move bookmarks to another folder in one click.',
  'Drag and drop to reorder bookmarks and folders.',
  'Sort any folder by name.',
  'Changes sync with Chrome right away.',
];

// The answer is plain text for the structured data. The page shows the body
// instead, when a question has one, so that the answer can have a link.
const QUESTIONS: { question: string; answer: string; body?: ReactNode }[] = [
  {
    question: 'Is Bookmark Breeze free?',
    answer:
      "Yes. It's free on the Chrome Web Store, with no account and no paid plan. It's also open source under the MIT license, and the code is on GitHub.",
    body: (
      <>
        Yes. It's free on the Chrome Web Store, with no account and no paid
        plan. It's also open source under the MIT license, and the{' '}
        <a
          href={SOURCE_CODE_URL}
          className="text-foreground underline decoration-1 underline-offset-2 hover:text-accent-foreground"
        >
          code is on GitHub
        </a>
        .
      </>
    ),
  },
  {
    question: 'How do I find duplicate bookmarks in Chrome?',
    answer:
      'Click the Bookmark Breeze icon in your toolbar, then Review duplicates. It finds copies of the same page, even when one uses http or a trailing slash, keeps the original and lets you delete the extra copies at once.',
  },
  {
    question: 'How do I remove broken bookmarks?',
    answer:
      "Click Scan for broken links. Bookmark Breeze checks every bookmark and shows only the ones that don't load, so you can review and delete them. Chrome asks you once for permission to check the links.",
  },
  {
    question: 'Does it work with my existing Chrome bookmarks?',
    answer:
      'Yes. It edits the same bookmarks you see in Chrome, and every change shows up in Chrome right away.',
  },
  {
    question: 'Does Bookmark Breeze collect my data?',
    answer:
      'No. There is no account, no analytics and no tracking, and your bookmarks stay in your browser. Bookmark Breeze asks for website access only when you start a broken link scan, because it must open each link to check it.',
  },
];

// Tells search engines that the page is about a free Chrome extension, and
// gives them the questions and answers.
const STRUCTURED_DATA = [
  // Tells Google the name of the site for search results.
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Bookmark Breeze',
    url: `${SITE_URL}/`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Bookmark Breeze',
    description: DESCRIPTION,
    url: `${SITE_URL}/`,
    downloadUrl: CHROME_WEB_STORE_URL,
    installUrl: CHROME_WEB_STORE_URL,
    image: `${SITE_URL}/app-icon.png`,
    applicationCategory: 'BrowserApplication',
    operatingSystem: 'Chrome',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    author: { '@type': 'Person', name: AUTHOR_NAME, url: AUTHOR_URL },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: QUESTIONS.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  },
];

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: DESCRIPTION },
      { property: 'og:url', content: `${SITE_URL}/` },
    ],
    links: [{ rel: 'canonical', href: `${SITE_URL}/` }],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify(STRUCTURED_DATA),
      },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div className="flex flex-col items-center overflow-clip">
      <header className="relative flex min-h-175 w-full flex-col items-center justify-center overflow-clip bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,#faeee5_0%,#fbfaf900_100%)] px-4 py-16 sm:py-0">
        <HeroLeaves />
        <div className="relative flex w-full max-w-180 flex-col items-center pt-5">
          <div className="flex flex-col items-center gap-3 pb-7">
            <img
              src="/app-icon.webp"
              alt=""
              width={76}
              height={76}
              className="size-19 rounded-[18px] shadow-[0_10px_30px_#ee792b47,0_2px_6px_#a54a0d26]"
            />
            <p className="font-display text-xl leading-6 font-semibold tracking-[-0.01em]">
              Bookmark Breeze
            </p>
            <p className="flex h-7 items-center rounded-[14px] bg-accent px-3 text-sm leading-4.5 font-medium text-accent-foreground">
              Bookmark manager for Chrome
            </p>
          </div>
          <h1 className="text-center font-display text-[40px] leading-11 font-semibold tracking-[-0.03em] text-balance sm:text-6xl sm:leading-16">
            The bookmark manager that sweeps away dead links
          </h1>
          <p className="max-w-140 pt-5 text-center text-lg leading-7 text-muted-foreground sm:text-xl sm:leading-7.5">
            {LEAD}
          </p>
          <div className="pt-10">
            <AddToChrome />
          </div>
        </div>
      </header>

      <ScreenshotCarousel />

      <main className="flex w-full max-w-168 flex-col px-4">
        <section className="flex flex-col gap-5 pb-20 sm:pb-24">
          <h2 className="max-w-120 pb-1 font-display text-3xl font-semibold tracking-[-0.02em] sm:text-4xl sm:leading-10.5">
            A better way to manage Chrome bookmarks
          </h2>
          <p className="text-lg leading-7.5 text-body">
            Saved links pile up over the years. Pages move, sites shut down, and
            the same article ends up in three different folders. Chrome doesn't
            tell you which bookmarks still work.
          </p>
          <p className="text-lg leading-7.5 text-body">
            Bookmark Breeze checks every link for you and shows only the ones
            that need a look. It spots duplicates too, keeps the original, and
            lets you delete the extra copies in one go.
          </p>
          <ul className="flex flex-col gap-3.5 pt-3">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex gap-4 text-lg leading-7">
                {/* The bullet is centered on the first line of the text. */}
                <span className="mt-[10.5px] size-1.75 shrink-0 rounded-full bg-primary" />
                {feature}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col pb-20 sm:pb-24">
          <h2 className="pb-5 font-display text-3xl font-semibold tracking-[-0.02em] sm:text-4xl sm:leading-10.5">
            Questions
          </h2>
          {QUESTIONS.map(({ question, answer, body }) => (
            <div
              key={question}
              className="flex flex-col gap-2 border-t border-border py-5.5"
            >
              <h3 className="text-lg leading-6.5 font-semibold">{question}</h3>
              <p className="text-[17px] leading-6.75 text-body">
                {body ?? answer}
              </p>
            </div>
          ))}
        </section>
      </main>

      <div className="flex w-full justify-center px-4 pt-6 pb-16">
        <AddToChrome />
      </div>

      <footer className="w-full max-w-268 px-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-7 pb-14 text-[15px] leading-5 text-muted-foreground">
          <p>
            © {new Date().getFullYear()}{' '}
            <a
              href={AUTHOR_URL}
              className="text-foreground underline decoration-1 underline-offset-2 hover:text-accent-foreground"
            >
              {AUTHOR_NAME}
            </a>
          </p>
          <nav className="flex items-center gap-7">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="hover:text-foreground"
            >
              Support
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
