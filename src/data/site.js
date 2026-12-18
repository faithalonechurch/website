// Facts about the church that appear in more than one place. Change them here.
// Anything set to null is left off the site.
export const site = {
  name: 'Faith Alone Church',
  // The name as the header shows it: a bold part, then a plain part.
  wordmark: ['Faith Alone', 'Church'],
  motto: 'Sola Fide',
  tagline: 'Saved by grace, through faith.',
  description: 'Faith Alone Church. Saved by grace alone, through faith alone, in Christ alone.',
  shareImage: '/share.png',
  worship: 'Sundays, 10:00 AM',
  email: null,
  give: null,
  sermons: 'https://sermons.faithalone.dev',
  facebook: null,
  youtube: null,
  spotify: null,
  // The line at the very bottom of every page. null for none.
  smallPrint: 'A demonstration church for ChurchKit, from solafide.dev.',
};

// Where the church meets.
//   name          the building's name, if it isn't the church's own (optional)
//   address       two lines, or null while there is none to show
//   directions    a map link for the "Get directions" buttons
//   note          anything a visitor should know on arrival (optional)
//   sundaySchool  the time, or null when there is no Sunday school
//   nursery       true when nursery is offered during the service
//   about         a sentence or two explaining a temporary move (temporary only, optional)
//   notice        the sentence in the bar across the top of every page (temporary only)

// The church's own place.
const home = {
  name: null,
  address: null,
  directions: null,
  note: null,
  sundaySchool: null,
  nursery: false,
};

// Somewhere the church is meeting for a while. Fill this in with the same keys as
// above, plus `about` and `notice`, and the whole site shows it; set it back to null
// when the church is home again.
const temporary = null;

// The place the site shows: the temporary one while there is one.
export const place = { ...(temporary ?? home), temporary: Boolean(temporary) };

// The menu. A group with `items` opens as a dropdown on a wide screen.
export const nav = [
  { label: 'Plan your visit', href: '/plan-your-visit/' },
  { label: 'What we believe', href: '/what-we-believe/' },
  { label: 'Sermons', href: '/sermons/' },
];

// The home page's own words.
export const home_page = {
  eyebrow: 'Welcome',
  heading: ['Saved by grace,', 'through faith.'],
  welcome: 'We gather each Sunday to sing, to pray and to hear the Bible opened. Whoever you are, there is a seat for you.',
  expect: [
    ['Come as you are', 'There is nothing to dress up for and nothing to bring.'],
    ['The service', 'About an hour and a quarter: songs, prayer, and a sermon that works through a passage of Scripture.'],
    ['Your children', 'Children are welcome in the service with their families.'],
    ['Afterwards', 'Stay for a coffee. Someone will be glad to meet you.'],
  ],
  sermons: {
    heading: 'Every sermon, searchable.',
    text: 'Each sermon with its recording and a full transcript. Search by word, topic or Scripture passage.',
    placeholder: 'Try “grace” or “Romans 3:28”',
  },
  closing: {
    eyebrow: 'This Sunday',
    heading: 'Come and worship with us.',
    text: 'Everything a first-time visitor might want to know is on one page.',
  },
};

// The people who lead the church: { name, role, bio }. Empty leaves them off the site.
export const team = [];
