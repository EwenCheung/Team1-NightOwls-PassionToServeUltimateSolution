/**
 * Seeds realistic Passion to Serve volunteer events into the database.
 * Based on real programmes from passion-to-serve.com.
 * Run: node seed_volunteer_events.mjs
 */
import postgres from 'postgres';
import { readFileSync } from 'fs';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split('\n')
    .filter(l => l.includes('=') && !l.startsWith('#'))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const sql = postgres(env.DATABASE_URL);

const OPERATOR_ID = 1; // Bryan's operator account

const events = [
  {
    title: 'GIFTIK Distribution Day',
    subheader: 'Gift-In-Kind Distribution for Our Community',
    description: `Join us to distribute pre-loved clothing, books, and household items to community members at Penjuru Recreation Centre.
Volunteers will help sort donations, set up booths, assist workers in selecting items, and manage crowd flow.
We especially welcome volunteers who can speak Bengali, Tamil, or Mandarin to communicate directly with workers.
Physical fitness is helpful as the role involves carrying boxes and standing for extended periods.
No prior experience needed — a warm smile and patient attitude are the most important qualities.`,
    location: 'Penjuru Recreation Centre',
    start_ts: '2026-08-16 09:00:00+08',
    end_ts: '2026-08-16 17:00:00+08',
    max_volunteers: 20,
  },
  {
    title: 'Computer Literacy Workshop',
    subheader: 'Teach basic computer and internet skills to community members',
    description: `Passion to Serve is looking for volunteer educators to teach our Computer Literacy enrichment course for community members at RECHARGE Activity Centre, Sembawang.
Ideal volunteers have experience with computers and are comfortable explaining concepts simply.
Topics include using email, browsing the internet safely, Microsoft Word basics, and video calling family back home.
Volunteers who can communicate in Bengali, Tamil, or Hindi are especially valuable as many participants are from South Asia.
Lesson plans are provided — you don't need teaching experience, just patience and good English communication skills.`,
    location: 'RECHARGE Centre, Sembawang',
    start_ts: '2026-08-23 10:00:00+08',
    end_ts: '2026-08-23 13:00:00+08',
    max_volunteers: 6,
  },
  {
    title: 'Microsoft Excel Workshop',
    subheader: 'Help community members build spreadsheet skills for employment',
    description: `We are recruiting volunteer educators for our Microsoft Excel enrichment programme.
This course helps community members improve their employability by learning to use spreadsheets for budgeting, tracking work hours, and organising data.
Volunteers should be confident using Excel (intermediate level or above) and able to teach in simple English.
Prior teaching experience is a bonus but not required. The session is structured around hands-on exercises with laptops provided.
Volunteers fluent in Tamil or Mandarin are especially welcome as they can support participants who are less comfortable in English.`,
    location: 'RECHARGE Centre, Sembawang',
    start_ts: '2026-09-06 10:00:00+08',
    end_ts: '2026-09-06 13:00:00+08',
    max_volunteers: 6,
  },
  {
    title: 'Spoken English Conversation Class',
    subheader: 'Build English confidence in our community',
    description: `Help community members practice conversational English in a friendly, low-pressure environment.
Volunteer facilitators guide small group discussions on everyday topics — shopping, healthcare, workplace communication, and more.
You do not need formal teaching qualifications. What matters most is patience, clear pronunciation, and the ability to encourage shy participants to speak up.
Sessions are held in English; volunteers who also speak Bengali, Tamil, or Malay can help bridge understanding for participants who are just starting out.
This is a highly rewarding role for anyone who enjoys connecting with people from different cultures.`,
    location: 'RECHARGE Centre, Sembawang',
    start_ts: '2026-09-13 14:00:00+08',
    end_ts: '2026-09-13 16:00:00+08',
    max_volunteers: 8,
  },
  {
    title: 'Yoga & Wellness Session',
    subheader: 'Wellness class for community mental and physical health',
    description: `Passion to Serve is organising a free yoga and wellness session for community members as part of our ongoing health and wellbeing programme.
We need volunteer yoga instructors or fitness coaches who can lead a beginner-friendly 60–90 minute session.
No teaching credentials required — just solid personal practice and the ability to clearly demonstrate poses and breathing techniques.
The class will be conducted in English, but volunteers who can give simple instructions in Tamil or Bengali will help participants feel more comfortable.
We also need 2–3 event support volunteers to help with registration, mat setup, and refreshments.`,
    location: 'Penjuru Recreation Centre',
    start_ts: '2026-09-20 09:00:00+08',
    end_ts: '2026-09-20 11:00:00+08',
    max_volunteers: 5,
  },
  {
    title: 'Personal Finance Literacy Talk',
    subheader: 'Empower community members with money management skills',
    description: `Join us as a volunteer speaker or facilitator for our Personal Finance Literacy session, covering topics such as budgeting, remittance services, avoiding loan sharks, and savings goals.
We are looking for volunteers with a background in finance, banking, accounting, or economics — or simply someone who is good at managing money and wants to share practical tips.
Presentation slides are provided but you are welcome to personalise them. Sessions are in English and we welcome co-facilitators who can translate key points into Bengali, Tamil, or Hindi.
This is a great opportunity for finance professionals to give back and make a tangible difference to workers planning for their futures.`,
    location: 'RECHARGE Centre, Sembawang',
    start_ts: '2026-09-27 10:00:00+08',
    end_ts: '2026-09-27 12:00:00+08',
    max_volunteers: 4,
  },
  {
    title: 'GIFTIK Collection & Sorting Drive',
    subheader: 'Sort and pack donated items ahead of the distribution day',
    description: `Before our next distribution event, we need volunteers to help us sort, inspect, and pack donated clothing, books, and household items collected from our condominium drives.
This is a physical role — expect to lift boxes, organise items by category and size, and help prepare care packages for community members.
No special skills are needed, just energy and a willingness to get your hands a bit dusty!
Volunteers who speak Malay or Mandarin are helpful for coordinating with some of our community partners.
A great opportunity to volunteer with friends or family — children aged 12+ are welcome if accompanied by a parent.`,
    location: 'Passion to Serve Warehouse, Ang Mo Kio',
    start_ts: '2026-10-04 09:00:00+08',
    end_ts: '2026-10-04 13:00:00+08',
    max_volunteers: 15,
  },
  {
    title: 'Art & Craft Session',
    subheader: 'Creative expression session for community wellbeing',
    description: `We are looking for volunteers to help facilitate a relaxed art and craft session for community members — a chance to unwind, express themselves creatively, and socialise in a friendly setting.
Activities include painting, origami, friendship bracelet making, and simple crafts.
Ideal volunteers have some background in arts, crafts, or design, or simply have a creative streak and enjoy working with their hands.
The session will be conducted in English, and volunteers who can speak Tamil, Bengali, or Mandarin will help create a more inclusive atmosphere.
Event support volunteers (registration, materials setup, photography) are also needed.`,
    location: 'RECHARGE Centre, Sembawang',
    start_ts: '2026-10-11 14:00:00+08',
    end_ts: '2026-10-11 17:00:00+08',
    max_volunteers: 8,
  },
];

console.log(`Inserting ${events.length} events for operator_id=${OPERATOR_ID}...`);

for (const ev of events) {
  const [inserted] = await sql`
    INSERT INTO events (
      operator_id, title, subheader, description, location,
      start_ts, end_ts, max_volunteers, num_volunteers,
      max_signups, num_signups, num_favourites
    ) VALUES (
      ${OPERATOR_ID}, ${ev.title}, ${ev.subheader}, ${ev.description}, ${ev.location},
      ${ev.start_ts}, ${ev.end_ts}, ${ev.max_volunteers}, 0,
      ${ev.max_volunteers * 2}, 0, 0
    )
    RETURNING event_id, title;
  `;
  console.log(`  ✓ [${inserted.event_id}] ${inserted.title}`);
}

await sql.end();
console.log('\nDone.');
