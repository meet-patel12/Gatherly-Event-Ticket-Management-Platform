import * as dotenv from "dotenv";
dotenv.config();

import { db } from "./index";
import { users, events } from "./schema";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { eq } from "drizzle-orm";

/**
 * BookMyShow-Inspired Seed Data
 * Covers: Movies, Live Concerts, Events, Plays, Sports, Activities
 * Based on real listings from BookMyShow India (November 2026)
 */

async function seedBookMyShow() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run demo seed script in production.");
  }
  console.log("🎬 Seeding BookMyShow-inspired events...");

  const seedSecret = process.env.DEMO_SEED_PASSWORD || crypto.randomBytes(16).toString("hex");
  const passwordHash = await bcrypt.hash(seedSecret, 12);

  // Ensure organizer exists
  const existingOrganizer = await db.query.users.findFirst({
    where: eq(users.email, "organizer@demo.com"),
  });

  let organizerId: number;
  if (!existingOrganizer) {
    const [inserted] = await db
      .insert(users)
      .values({
        name: "Demo Organizer",
        email: "organizer@demo.com",
        passwordHash,
        role: "organizer",
      })
      .returning();
    organizerId = inserted.id;
    console.log("Created organizer: organizer@demo.com");
  } else {
    organizerId = existingOrganizer.id;
    console.log("Organizer already exists.");
  }

  const now = new Date();
  const d = (days: number, hour = 10, minute = 0) => {
    const t = new Date(now);
    t.setDate(t.getDate() + days);
    t.setHours(hour, minute, 0, 0);
    return t;
  };

  const bmsEvents = [
    // ─────────────────────────────────────────────
    // 🎬 MOVIES
    // ─────────────────────────────────────────────
    {
      title: "Pushpa 2: The Rule – Part 2",
      description:
        "Allu Arjun returns as the fierce and unyielding Pushpa Raj in this explosive sequel. With jaw-dropping action sequences, iconic dialogues, and Sukumar's masterful direction, Pushpa 2 is a cinematic spectacle that takes the smuggling saga to a whole new level. 'Thaggede Le!'",
      category: "Movies",
      location: "PVR IMAX, Phoenix Palladium, Mumbai",
      startsAt: d(1, 10, 0),
      endsAt: d(1, 13, 20),
      ticketPriceCents: 45000,
      capacity: 450,
      ticketsRemaining: 320,
      imageUrl:
        "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Stree 3",
      description:
        "The horror-comedy universe expands! Vicky and his gang face an even more terrifying supernatural entity threatening Chanderi. Rajkummar Rao and Shraddha Kapoor lead the ensemble in this laugh-out-loud, spine-chilling third installment. Don't go alone!",
      category: "Movies",
      location: "INOX Multiplex, City Center, Delhi",
      startsAt: d(2, 11, 0),
      endsAt: d(2, 13, 15),
      ticketPriceCents: 32000,
      capacity: 380,
      ticketsRemaining: 290,
      imageUrl:
        "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "RRR 2 – Rise Roar Revolt",
      description:
        "SS Rajamouli returns with the mega-sequel to the global sensation. Ram Charan and Jr. NTR reprise their legendary roles in an even grander tale of brotherhood, rebellion, and sacrifice set across colonial India. Presented in Dolby Atmos.",
      category: "Movies",
      location: "PVR Cinemas, Forum Mall, Bangalore",
      startsAt: d(3, 9, 30),
      endsAt: d(3, 13, 0),
      ticketPriceCents: 55000,
      capacity: 500,
      ticketsRemaining: 230,
      imageUrl:
        "https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Kalki 2898 AD – Extended Cut",
      description:
        "The dystopian epic returns with 25 minutes of never-before-seen footage. Prabhas, Deepika Padukone, Amitabh Bachchan, and Kamal Haasan star in this mythological sci-fi masterpiece. Experience it in 4DX for maximum impact.",
      category: "Movies",
      location: "Cinépolis 4DX, Orion Mall, Bangalore",
      startsAt: d(4, 15, 0),
      endsAt: d(4, 18, 40),
      ticketPriceCents: 65000,
      capacity: 300,
      ticketsRemaining: 185,
      imageUrl:
        "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Bhool Bhulaiyaa 4",
      description:
        "Kartik Aaryan's Rooh Baba is back for another haunted adventure! This time, the horror-comedy sets its sights on a cursed palatial haveli with dark secrets. Laugh, scream, and clap as Bollywood's most beloved haunted franchise continues with even bigger scares.",
      category: "Movies",
      location: "Miraj Cinemas, Westend Mall, Pune",
      startsAt: d(5, 12, 0),
      endsAt: d(5, 14, 30),
      ticketPriceCents: 28000,
      capacity: 420,
      ticketsRemaining: 350,
      imageUrl:
        "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Animal Park",
      description:
        "Ranbir Kapoor's most visceral character returns in this gritty, violent standalone sequel. Directed by Sandeep Reddy Vanga, Animal Park dives deeper into the dark psyche of Ranvijay Singh and his empire. Only for the brave. Rated A.",
      category: "Movies",
      location: "Carnival Cinemas, Multiplex Hub, Hyderabad",
      startsAt: d(6, 20, 0),
      endsAt: d(6, 23, 0),
      ticketPriceCents: 38000,
      capacity: 360,
      ticketsRemaining: 210,
      imageUrl:
        "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Jawan 2: The Force Awakens",
      description:
        "Shah Rukh Khan makes a thunderous comeback in the sequel to Atlee's blockbuster. A new threat emerges, and the Jawan team must reunite for India's most critical mission yet. Featuring electrifying action choreography and an unforgettable climax.",
      category: "Movies",
      location: "PVR Icon, Ambience Mall, Gurugram",
      startsAt: d(7, 18, 30),
      endsAt: d(7, 21, 30),
      ticketPriceCents: 50000,
      capacity: 480,
      ticketsRemaining: 150,
      imageUrl:
        "https://images.unsplash.com/photo-1512070679279-8988d32161be?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Interstellar – 10th Anniversary IMAX Re-release",
      description:
        "Christopher Nolan's mind-bending space odyssey returns to IMAX screens for its 10th anniversary. Experience the grandeur of space, time dilation, and Hans Zimmer's iconic score like never before on the biggest screen. 'Do not go gentle into that good night.'",
      category: "Movies",
      location: "IMAX at Inorbit Mall, Vashi, Mumbai",
      startsAt: d(8, 11, 0),
      endsAt: d(8, 14, 49),
      ticketPriceCents: 60000,
      capacity: 350,
      ticketsRemaining: 140,
      imageUrl:
        "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Leo 2 – The Yaksha Chronicles",
      description:
        "Thalapathy Vijay returns in the action-packed sequel. After the events of Leo, the story continues with deeper criminal underworld revelations and high-octane action across three countries. Lokesh Kanagaraj delivers another LCU masterpiece.",
      category: "Movies",
      location: "AGS Cinemas, T. Nagar, Chennai",
      startsAt: d(9, 10, 30),
      endsAt: d(9, 13, 30),
      ticketPriceCents: 42000,
      capacity: 400,
      ticketsRemaining: 310,
      imageUrl:
        "https://images.unsplash.com/photo-1574267432553-4b4628081c31?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },

    // ─────────────────────────────────────────────
    // 🎵 LIVE CONCERTS & MUSIC
    // ─────────────────────────────────────────────
    {
      title: "Arijit Singh – Live in Concert 2026",
      description:
        "India's most beloved playback singer Arijit Singh brings his soulful voice to a live stage experience like no other. Featuring his biggest hits — Tum Hi Ho, Channa Mereya, Agar Tum Saath Ho — performed live with a full symphonic orchestra. This is an evening you'll cherish forever.",
      category: "Music",
      location: "DY Patil Stadium, Navi Mumbai",
      startsAt: d(10, 19, 0),
      endsAt: d(10, 23, 0),
      ticketPriceCents: 199900,
      capacity: 55000,
      ticketsRemaining: 32000,
      imageUrl:
        "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Diljit Dosanjh – Dil-Luminati World Tour India",
      description:
        "Punjab's global ambassador Diljit Dosanjh brings his record-breaking Dil-Luminati tour to India. After selling out arenas worldwide, the king of Punjabi music performs his greatest hits including G.O.A.T., Do You Know, and Lover with stunning production and pyrotechnics.",
      category: "Music",
      location: "JLN Stadium, New Delhi",
      startsAt: d(14, 18, 30),
      endsAt: d(14, 22, 30),
      ticketPriceCents: 250000,
      capacity: 75000,
      ticketsRemaining: 25000,
      imageUrl:
        "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "AR Rahman – Muse of The Millennium Concert",
      description:
        "The Mozart of Madras, A.R. Rahman, presents an extraordinary orchestral concert celebrating 30+ years of iconic music. From Roja to Slumdog Millionaire, experience timeless melodies performed live by a 100-piece orchestra and backing vocalists at a spectacular outdoor venue.",
      category: "Music",
      location: "MMRDA Grounds, BKC, Mumbai",
      startsAt: d(21, 18, 0),
      endsAt: d(21, 22, 30),
      ticketPriceCents: 300000,
      capacity: 40000,
      ticketsRemaining: 15000,
      imageUrl:
        "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Coldplay – Music of the Spheres World Tour",
      description:
        "Coldplay makes their much-anticipated return to India! Chris Martin and band bring their spectacular Music of the Spheres World Tour – the most sustainable and visually stunning concert production ever seen. With LED wristbands, confetti cannons, and songs spanning 25 years.",
      category: "Music",
      location: "Narendra Modi Stadium, Ahmedabad",
      startsAt: d(28, 19, 0),
      endsAt: d(28, 23, 0),
      ticketPriceCents: 500000,
      capacity: 100000,
      ticketsRemaining: 8000,
      imageUrl:
        "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Nucleya – Bass Rani Rave Night",
      description:
        "Udyan Sagar aka Nucleya brings his legendary bass-heavy DJ set to Bangalore. Renowned for fusing Indian folk with electronic music, Nucleya's sets are a full-body experience. Expect earth-shaking basslines, visual spectacle, and an all-night rave atmosphere.",
      category: "Music",
      location: "Palace Grounds, Bangalore",
      startsAt: d(12, 20, 0),
      endsAt: d(13, 2, 0),
      ticketPriceCents: 149900,
      capacity: 15000,
      ticketsRemaining: 9800,
      imageUrl:
        "https://images.unsplash.com/photo-1571266028243-d220c6cb67e1?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "NH7 Weekender – Pune Edition",
      description:
        "Asia's happiest music festival returns to Pune! NH7 Weekender features 100+ artists across 5 stages over 3 days — spanning indie, electronic, hip-hop, rock, and folk. Discover new artists, reconnect with old favourites, and dance through the weekend.",
      category: "Music",
      location: "Shivajinagar Grounds, Pune",
      startsAt: d(18, 12, 0),
      endsAt: d(20, 23, 0),
      ticketPriceCents: 399900,
      capacity: 20000,
      ticketsRemaining: 7500,
      imageUrl:
        "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Shankar-Ehsaan-Loy – Live Symphonic Night",
      description:
        "The legendary composer trio Shankar-Ehsaan-Loy perform live with a 70-piece philharmonic orchestra. Relive the magic of Dil Chahta Hai, Kal Ho Naa Ho, Lakshya, Rock On!, and Zindagi Na Milegi Dobara. A nostalgic evening for every Bollywood music lover.",
      category: "Music",
      location: "Thyagaraj Stadium, New Delhi",
      startsAt: d(16, 19, 30),
      endsAt: d(16, 23, 0),
      ticketPriceCents: 175000,
      capacity: 8000,
      ticketsRemaining: 4200,
      imageUrl:
        "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },

    // ─────────────────────────────────────────────
    // 🎭 EVENTS (Comedy, Culture, Fashion)
    // ─────────────────────────────────────────────
    {
      title: "Zakir Khan – Sakht Launda Live Tour",
      description:
        "India's most relatable stand-up comedian Zakir Khan is back on stage! His new hour-long special tackles love, rejection, life in a small town, and that eternal question: Why are we like this? Laugh until your stomach hurts at this must-see performance.",
      category: "Comedy",
      location: "Siri Fort Auditorium, New Delhi",
      startsAt: d(11, 19, 0),
      endsAt: d(11, 21, 30),
      ticketPriceCents: 89900,
      capacity: 2000,
      ticketsRemaining: 580,
      imageUrl:
        "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Vir Das – Vividh Comedy Special",
      description:
        "India's most internationally acclaimed stand-up comedian, Vir Das, performs his brand-new hour of comedy. Having toured 30+ countries and filmed 6 Netflix specials, Vir brings his sharpest wit and social commentary to your city. An unmissable evening.",
      category: "Comedy",
      location: "Chowdiah Memorial Hall, Bangalore",
      startsAt: d(13, 20, 0),
      endsAt: d(13, 22, 0),
      ticketPriceCents: 120000,
      capacity: 1200,
      ticketsRemaining: 380,
      imageUrl:
        "https://images.unsplash.com/photo-1543954616-be267fb13b3e?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Sunburn Festival 2026 – Goa",
      description:
        "Asia's biggest electronic music festival returns to Goa! Sunburn 2026 features world-class DJs including Martin Garrix, Hardwell, and KSHMR over 4 epic days. Sprawling stages, immersive art installations, beach vibes, and the best electronic music on the planet.",
      category: "Music",
      location: "Vagator Beach, North Goa",
      startsAt: d(25, 14, 0),
      endsAt: d(28, 2, 0),
      ticketPriceCents: 599900,
      capacity: 80000,
      ticketsRemaining: 22000,
      imageUrl:
        "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "India Couture Week 2026 – Day 1 Pass",
      description:
        "Witness India's most prestigious fashion event as top designers unveil their bridal and couture collections on the runway. Featuring debut collections from emerging designers alongside legends of Indian fashion. Celebrity appearances, front-row glamour, and exclusive access.",
      category: "Business",
      location: "NSIC Exhibition Grounds, New Delhi",
      startsAt: d(15, 10, 0),
      endsAt: d(15, 20, 0),
      ticketPriceCents: 250000,
      capacity: 500,
      ticketsRemaining: 140,
      imageUrl:
        "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Comic Con India 2026 – Mumbai",
      description:
        "India's biggest pop culture celebration is back! Comic Con Mumbai features celebrity guest panels, cosplay competitions, exclusive merchandise, gaming arenas, artist alley, and exclusive first-looks at upcoming films and comics. The nerd's paradise awaits!",
      category: "Tech",
      location: "Bombay Exhibition Centre, Goregaon, Mumbai",
      startsAt: d(22, 10, 0),
      endsAt: d(23, 20, 0),
      ticketPriceCents: 69900,
      capacity: 10000,
      ticketsRemaining: 3500,
      imageUrl:
        "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },

    // ─────────────────────────────────────────────
    // 🎭 PLAYS & THEATRE
    // ─────────────────────────────────────────────
    {
      title: "Mughal-E-Azam: The Musical",
      description:
        "India's most celebrated period drama comes alive on stage in a stunning Broadway-style musical. Featuring opulent sets, 300+ costumes, Mughal architecture recreations, and original Urdu poetry. The epic love story of Prince Salim and Anarkali reimagined for the modern stage.",
      category: "Plays",
      location: "NCPA, Nariman Point, Mumbai",
      startsAt: d(17, 19, 30),
      endsAt: d(17, 22, 30),
      ticketPriceCents: 180000,
      capacity: 1109,
      ticketsRemaining: 420,
      imageUrl:
        "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Broken Images – Girish Karnad Tribute",
      description:
        "Award-winning actress Shabana Azmi performs this landmark one-woman play that explores identity, language, and national pride. A tribute to the legendary playwright Girish Karnad, 'Broken Images' features Azmi playing twin characters in a tour-de-force performance.",
      category: "Plays",
      location: "Alliance Française, Bangalore",
      startsAt: d(19, 18, 30),
      endsAt: d(19, 21, 0),
      ticketPriceCents: 80000,
      capacity: 300,
      ticketsRemaining: 90,
      imageUrl:
        "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },

    // ─────────────────────────────────────────────
    // ⚽ SPORTS
    // ─────────────────────────────────────────────
    {
      title: "IPL 2027 – Season Ticket Pass",
      description:
        "Experience the thrill of the Indian Premier League live! This all-access season pass grants entry to all home matches at your city's stadium. Watch global cricket superstars slug it out under floodlights with roaring crowds. The world's greatest cricket league awaits.",
      category: "Sports",
      location: "Wankhede Stadium, Mumbai",
      startsAt: d(30, 15, 0),
      endsAt: d(90, 22, 0),
      ticketPriceCents: 1500000,
      capacity: 33000,
      ticketsRemaining: 8000,
      imageUrl:
        "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Pro Kabaddi League – Season 11 Finals",
      description:
        "The ultimate kabaddi showdown! Two titans of Pro Kabaddi League battle it out for the Season 11 championship trophy. With nail-biting raids, tackle-heavy defense, and thousands of passionate fans, PKL Finals is the most electrifying sporting event in India.",
      category: "Sports",
      location: "Gachibowli Indoor Stadium, Hyderabad",
      startsAt: d(23, 19, 30),
      endsAt: d(23, 22, 30),
      ticketPriceCents: 55000,
      capacity: 5000,
      ticketsRemaining: 1800,
      imageUrl:
        "https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "India vs Australia – T20 International",
      description:
        "Team India hosts Australia in an action-packed T20 International clash. Watch Rohit Sharma, Virat Kohli, and the Men in Blue take on the fierce Aussies in front of a packed, electric crowd. A stadium night cricket experience like no other.",
      category: "Sports",
      location: "M. Chinnaswamy Stadium, Bangalore",
      startsAt: d(26, 19, 0),
      endsAt: d(26, 23, 30),
      ticketPriceCents: 120000,
      capacity: 40000,
      ticketsRemaining: 12000,
      imageUrl:
        "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },

    // ─────────────────────────────────────────────
    // 🏄 ACTIVITIES & WORKSHOPS
    // ─────────────────────────────────────────────
    {
      title: "MasterClass: Tabla with Zakir Hussain",
      description:
        "An extraordinarily rare opportunity to learn from the legendary Ustad Zakir Hussain himself. In this intimate masterclass for 30 students, the world's greatest tabla player shares techniques, compositions, and the philosophy of classical percussion. Lifetime experience guaranteed.",
      category: "Activities",
      location: "Sangeet Natak Akademi, New Delhi",
      startsAt: d(24, 10, 0),
      endsAt: d(24, 13, 0),
      ticketPriceCents: 500000,
      capacity: 30,
      ticketsRemaining: 8,
      imageUrl:
        "https://images.unsplash.com/photo-1619983081563-430f63602796?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Yoga & Meditation Retreat – Rishikesh Day Tour",
      description:
        "A transformative full-day wellness retreat at the foothills of the Himalayas in Rishikesh. Begin with sunrise Hatha Yoga on the Ganges banks, followed by guided Vipassana meditation, Pranayama breathing techniques, Ayurvedic lunch, and sunset Aarti ceremony.",
      category: "Activities",
      location: "Parmarth Niketan Ashram, Rishikesh",
      startsAt: d(27, 6, 0),
      endsAt: d(27, 18, 0),
      ticketPriceCents: 350000,
      capacity: 50,
      ticketsRemaining: 22,
      imageUrl:
        "https://images.unsplash.com/photo-1545389336-cf090694435e?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Escape Room: The Haunted Haveli – Level Expert",
      description:
        "India's most immersive escape room experience! Navigate through 7 interconnected rooms inside a recreated 19th-century Indian haveli. Solve cryptic puzzles, decode ancient manuscripts, and escape before the clock runs out. Minimum team size 4, maximum 8. Ages 16+.",
      category: "Activities",
      location: "Escape Hunt, Connaught Place, Delhi",
      startsAt: d(3, 14, 0),
      endsAt: d(3, 15, 30),
      ticketPriceCents: 149900,
      capacity: 32,
      ticketsRemaining: 16,
      imageUrl:
        "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Bollywood Dance Workshop with Terence Lewis",
      description:
        "Learn signature Bollywood choreography directly from the acclaimed choreographer and So You Think You Can Dance judge, Terence Lewis. This 3-hour intensive workshop covers hip-hop fusion, classical Bollywood moves, and a final group performance. All skill levels welcome.",
      category: "Activities",
      location: "Terence Lewis Academy, Andheri, Mumbai",
      startsAt: d(20, 15, 0),
      endsAt: d(20, 18, 0),
      ticketPriceCents: 199900,
      capacity: 40,
      ticketsRemaining: 15,
      imageUrl:
        "https://images.unsplash.com/photo-1547153760-18fc86324498?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Street Photography Walk – Old Delhi Heritage Tour",
      description:
        "Join award-winning photojournalist Raghu Rai for an exclusive street photography tour through the lanes of Old Delhi. Walk through Chandni Chowk, Jama Masjid, Lal Qila, and spice markets while learning composition, natural lighting, and storytelling through the lens.",
      category: "Activities",
      location: "Chandni Chowk Metro Gate, New Delhi",
      startsAt: d(29, 7, 0),
      endsAt: d(29, 12, 0),
      ticketPriceCents: 89900,
      capacity: 20,
      ticketsRemaining: 7,
      imageUrl:
        "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },

    // ─────────────────────────────────────────────
    // 🍽️ FOOD & EXPERIENCES
    // ─────────────────────────────────────────────
    {
      title: "India International Food Festival 2026",
      description:
        "Three days of gastronomic paradise featuring 200+ food stalls from 40 countries, Michelin-star chef demonstrations, international street food showdowns, cocktail masterclasses, and live music. The ultimate food lover's festival in India's culinary capital.",
      category: "Food",
      location: "Pragati Maidan, New Delhi",
      startsAt: d(15, 11, 0),
      endsAt: d(17, 22, 0),
      ticketPriceCents: 59900,
      capacity: 5000,
      ticketsRemaining: 2800,
      imageUrl:
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Chef's Table – 7-Course Degustation by Vikas Khanna",
      description:
        "An ultra-exclusive 7-course degustation dinner crafted by Michelin-starred chef Vikas Khanna. Each course pairs seasonal Indian ingredients with global techniques, accompanied by sommelier-curated wine pairings and personal storytelling by the chef himself. Only 20 seats.",
      category: "Food",
      location: "Junoon Restaurant, Connaught Place, Delhi",
      startsAt: d(31, 19, 30),
      endsAt: d(31, 23, 0),
      ticketPriceCents: 1200000,
      capacity: 20,
      ticketsRemaining: 5,
      imageUrl:
        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
  ];

  let added = 0;
  let skipped = 0;

  for (const event of bmsEvents) {
    const existing = await db.query.events.findFirst({
      where: eq(events.title, event.title),
    });
    if (!existing) {
      await db.insert(events).values(event);
      console.log(`✅ Added [${event.category}]: ${event.title}`);
      added++;
    } else {
      console.log(`⏭️  Skipped (already exists): ${event.title}`);
      skipped++;
    }
  }

  console.log(`\n🎉 BookMyShow seed complete! Added: ${added}, Skipped: ${skipped}`);
  process.exit(0);
}

seedBookMyShow().catch((err) => {
  console.error("❌ BookMyShow seed failed:", err);
  process.exit(1);
});
