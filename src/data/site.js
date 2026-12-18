// Facts about the church that appear in more than one place. Change them here.
// Anything set to null is left off the site.
//
// Faith Alone Church is not a real congregation. It is the demonstration church that
// the tools from solafide.dev are built against and shown on. The site says so in its
// own words; keep it that way.
export const site = {
  name: 'Faith Alone Church',
  // The name as the header shows it: a bold part, then a plain part.
  wordmark: ['Faith Alone', 'Church'],
  motto: 'Sola Fide',
  // What link previews and search results show when a page has no description of its own.
  description: 'Faith Alone Church is the demonstration church for the tools from solafide.dev: a real website, real accounts and a real sermons site, with AI-generated test sermons and no congregation.',
  shareImage: '/share.png',
  // The name on the test sermons. A placeholder: there is no preacher.
  preacher: 'John Doe',
  email: null,
  give: null,
  sermons: 'https://sermons.faithalone.dev',
  facebook: null,
  youtube: 'https://www.youtube.com/@faithalonechurch',
  spotify: 'https://open.spotify.com/show/04wrST8mw6FGVw96keAFzP',
  // This website's own source.
  source: 'https://github.com/faithalonechurch/website',
  // The project behind the church, its guides to ChurchKit, and where to reach it.
  project: 'https://solafide.dev',
  guides: 'https://solafide.dev/church-kit/',
  contact: 'https://github.com/solafide-dev',
  // A line under the name in the footer. null for none.
  footerLine: 'Not a congregation. A real church website, kept for trying and showing the tools from solafide.dev.',
  // The line at the very bottom of every page. null for none.
  smallPrint: 'A demonstration church for ChurchKit, from solafide.dev.',
};

// The menu. A group with `items` opens as a dropdown on a wide screen.
export const nav = [
  { label: 'About this demonstration', href: '/about/' },
  { label: 'What we believe', href: '/what-we-believe/' },
  { label: 'Sermons', href: '/sermons/' },
];

// The home page's own words.
export const home_page = {
  eyebrow: 'A demonstration church',
  heading: ['There is no congregation here.', 'Everything else is real.'],
  welcome: 'Faith Alone Church is the church the tools from solafide.dev are built against and shown on. This website, its accounts and its sermons site are real and working. Its sermons are written and voiced by AI for testing, and nobody meets on Sunday.',
  // The card under the opening: label, then a few words.
  card: [
    ['What is real', 'The website, the accounts, the tools'],
    ['What is not', 'The congregation and its preacher'],
  ],
  // What a visitor can look at. One with a null link is left off.
  look: {
    eyebrow: 'Look around',
    heading: 'What you can look at',
    text: 'Each of these is a real place, set up the way a church would set it up, and kept up to date by the tools.',
    items: [
      { title: 'The sermons site', href: site.sermons, link: 'sermons.faithalone.dev',
        text: 'Made by the Sermon Indexer. Every sermon with its recording, transcript, Scripture and topics, all searchable.' },
      { title: 'The YouTube channel', href: site.youtube, link: 'youtube.com/@faithalonechurch',
        text: 'Each sermon posted as a video, with its title, passage and description written for it.' },
      { title: 'The Spotify show', href: site.spotify, link: 'Open on Spotify',
        text: 'Each sermon as a podcast episode, for listening on the way to work.' },
      { title: 'The Facebook Page', href: site.facebook, link: 'Open on Facebook',
        text: 'Each sermon posted to the church’s Page.' },
      { title: 'This website', href: site.source, link: 'Its source on GitHub',
        text: 'A church website of the kind the tools sit beside: the latest sermon and a sermon search on the home page, and a page for each thing a visitor needs.' },
    ],
  },
  sermons: {
    heading: 'Every sermon, searchable.',
    text: 'Each sermon with its recording, a full transcript, its Scripture and its topics. Search by word, topic or passage.',
    // Said wherever the sermons are.
    honest: `The sermons are written and voiced by AI for testing, and each one opens by saying so. ${site.preacher}, the preacher’s name on them, is a placeholder.`,
    // The latest-sermon card, until the sermons site has one to show.
    fallback: 'Every test sermon is on the sermons site, with its recording and a full transcript.',
    placeholder: 'Try “grace” or “Romans 3:28”',
  },
  made: {
    eyebrow: 'How it is made',
    heading: 'ChurchKit, and the church’s own agent.',
    text: 'Each week a church’s own AI agent does the work with ChurchKit. It takes in the recording, transcribes it, finds the passage and the topics, posts the sermon to YouTube, Spotify and Facebook, and adds it to the sermons site. The church says yes before anything goes out. Here it all runs against a church that does not exist, so it can be tried before it reaches one that does.',
  },
};

// Said on the home page and the About page: there is no church here to go to, so go
// and find one. Sincere encouragement, not small print. No particular church, group or
// church finder is named.
export const find_a_church = {
  eyebrow: 'Looking for a church?',
  heading: 'Go and find a faithful church near you.',
  text: [
    'There is no church here to attend. If something on this site has stirred you, please do not stop at a website.',
    'Look for a church near you that preaches the Bible and the gospel of grace, through faith, in Christ. Go on a Sunday, and go back. A church is a family that gathers in person, where you can be known, cared for and taught. No website can be that for you.',
  ],
};

// The people who lead the church: { name, role, bio }. Empty leaves them off the site.
export const team = [];
