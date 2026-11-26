// Sample bookmarks for demo mode. Use them for store screenshots.
//
// The data has duplicates (the same page in two folders) and broken links
// (`broken: true`), so that the duplicates card and the broken links card
// show results.

export interface DemoBookmark {
  title: string;
  url: string;
  // The age of the bookmark. The oldest copy of a duplicate is the original.
  daysAgo: number;
  // When true, the fake link check gives a 404 for this URL.
  broken?: boolean;
}

export interface DemoFolder {
  title: string;
  children: DemoNode[];
}

export type DemoNode = DemoBookmark | DemoFolder;

export const demoBookmarksBar: DemoNode[] = [
  {
    title: 'Work',
    children: [
      { title: 'Linear', url: 'https://linear.app/', daysAgo: 410 },
      {
        title: 'GitHub pull requests',
        url: 'https://github.com/pulls',
        daysAgo: 380,
      },
      {
        title: 'Figma',
        url: 'https://www.figma.com/files/recent',
        daysAgo: 350,
      },
      { title: 'Notion', url: 'https://www.notion.so/', daysAgo: 300 },
      {
        title: 'Vercel dashboard',
        url: 'https://vercel.com/dashboard',
        daysAgo: 210,
      },
      {
        title: 'Q3 planning doc',
        url: 'https://docs.google.com/document/d/1x9Kq3planning2023/edit',
        daysAgo: 720,
        broken: true,
      },
    ],
  },
  {
    title: 'Dev docs',
    children: [
      {
        title: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/',
        daysAgo: 900,
      },
      { title: 'React', url: 'https://react.dev/learn', daysAgo: 400 },
      {
        title: 'TypeScript handbook',
        url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
        daysAgo: 380,
      },
      {
        title: 'Tailwind CSS',
        url: 'https://tailwindcss.com/docs',
        daysAgo: 250,
      },
      { title: 'Can I use', url: 'https://caniuse.com/', daysAgo: 600 },
      {
        title: 'Chrome extensions',
        url: 'https://developer.chrome.com/docs/extensions',
        daysAgo: 120,
      },
      {
        title: 'Webpack 3 migration guide',
        url: 'https://webpack.js.org/guides/migrating-v3/',
        daysAgo: 2100,
        broken: true,
      },
    ],
  },
  {
    title: 'Design inspiration',
    children: [
      { title: 'Dribbble', url: 'https://dribbble.com/', daysAgo: 800 },
      { title: 'Mobbin', url: 'https://mobbin.com/', daysAgo: 200 },
      { title: 'Awwwards', url: 'https://www.awwwards.com/', daysAgo: 500 },
      { title: 'Coolors', url: 'https://coolors.co/', daysAgo: 450 },
      { title: 'Figma', url: 'http://figma.com/files/recent/', daysAgo: 90 },
      { title: 'Google Fonts', url: 'https://fonts.google.com/', daysAgo: 700 },
      {
        title: 'Free icon pack 2019',
        url: 'https://www.iconshock.com/free-icon-pack-2019/',
        daysAgo: 1900,
        broken: true,
      },
    ],
  },
];

export const demoOtherBookmarks: DemoNode[] = [
  {
    title: 'Recipes',
    children: [
      {
        title: 'The food lab',
        url: 'https://www.seriouseats.com/the-food-lab',
        daysAgo: 1000,
      },
      {
        title: 'NYT Cooking',
        url: 'https://cooking.nytimes.com/',
        daysAgo: 950,
      },
      {
        title: 'Budget Bytes',
        url: 'https://www.budgetbytes.com/',
        daysAgo: 640,
      },
      {
        title: "Grandma's lasagna",
        url: 'https://www.allrecipes.com/recipe/23600/grandmas-lasagna/',
        daysAgo: 2400,
        broken: true,
      },
      { title: 'NYT Cooking', url: 'http://cooking.nytimes.com', daysAgo: 30 },
    ],
  },
  {
    title: 'Travel',
    children: [
      {
        title: 'Lisbon guide',
        url: 'https://www.lonelyplanet.com/portugal/lisbon',
        daysAgo: 160,
      },
      {
        title: 'Google Flights',
        url: 'https://www.google.com/travel/flights',
        daysAgo: 500,
      },
      { title: 'Airbnb', url: 'https://www.airbnb.com/', daysAgo: 800 },
      { title: 'Rome2Rio', url: 'https://www.rome2rio.com/', daysAgo: 420 },
      {
        title: 'Japan Rail Pass',
        url: 'https://www.japan-guide.com/e/e2357.html',
        daysAgo: 140,
      },
      {
        title: 'Hostel deals summer 2018',
        url: 'https://www.hostelworld.com/deals/summer-2018',
        daysAgo: 2300,
        broken: true,
      },
    ],
  },
  {
    title: 'Reading list',
    children: [
      {
        title: 'How to do great work',
        url: 'https://paulgraham.com/greatwork.html',
        daysAgo: 300,
      },
      {
        title: 'The Pragmatic Engineer',
        url: 'https://blog.pragmaticengineer.com/',
        daysAgo: 260,
      },
      {
        title: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US',
        daysAgo: 45,
      },
      { title: 'Stratechery', url: 'https://stratechery.com/', daysAgo: 700 },
      {
        title: '10 CSS tricks you never knew',
        url: 'https://medium.com/@devtips/10-css-tricks-you-never-knew-4f2a1b',
        daysAgo: 2000,
        broken: true,
      },
    ],
  },
  { title: 'Gmail', url: 'https://mail.google.com/', daysAgo: 1500 },
  { title: 'Linear', url: 'https://linear.app', daysAgo: 20 },
];

export const demoMobileBookmarks: DemoNode[] = [
  { title: 'Hacker News', url: 'https://news.ycombinator.com/', daysAgo: 1200 },
  { title: 'Weather', url: 'https://weather.com/', daysAgo: 900 },
  { title: 'Hacker News', url: 'https://news.ycombinator.com', daysAgo: 10 },
];
