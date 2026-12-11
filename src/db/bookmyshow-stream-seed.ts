import * as dotenv from "dotenv";
dotenv.config();

import { db } from "./index";
import { users, events } from "./schema";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { eq } from "drizzle-orm";

/**
 * BookMyShow Stream (Online Streaming Events) Seed
 * Scraped directly from: https://in.bookmyshow.com/explore/c/stream?cat=Online%20Streaming%20Events
 */

async function seedStream() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run demo seed script in production.");
  }
  console.log("📺 Seeding BookMyShow Stream Online Events...");

  const seedSecret = process.env.DEMO_SEED_PASSWORD || crypto.randomBytes(16).toString("hex");
  const passwordHash = await bcrypt.hash(seedSecret, 12);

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
  } else {
    organizerId = existingOrganizer.id;
  }

  const now = new Date();
  const d = (days: number, hour = 18, minute = 0) => {
    const t = new Date(now);
    t.setDate(t.getDate() + days);
    t.setHours(hour, minute, 0, 0);
    return t;
  };

  const streamEvents = [
    {
      title: "The Odyssey (BookMyShow Stream Premiere)",
      description:
        "Christopher Nolan brings Homer's foundational saga of heroes, gods and monsters to the screen as a mythic action epic shot around the globe. An unrivaled cinematic event starring Matt Damon, Tom Holland, Anne Hathaway, Robert Pattinson, Lupita Nyong'o, Samantha Morton, Zendaya and Charlize Theron. Watch in 4K HDR with Dolby Atmos on BMS Stream.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD/4K)",
      startsAt: d(0, 0, 0),
      endsAt: d(90, 23, 59),
      ticketPriceCents: 39900, // ₹399 Rent
      capacity: 50000,
      ticketsRemaining: 48900,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00452034-mkwmbmyahf-portrait.jpg",
      organizerId,
    },
    {
      title: "Other Mommy (Premiere Stream)",
      description:
        "Can I go inside your heart? From producer James Wan, one of the most influential architects of modern horror, and Blumhouse Atomic Monster comes a terrifying trip from director Rob Savage into the darkening world of a young girl, Bela, who forms a relationship with a sinister entity looking uncannily like her mother.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(1, 0, 0),
      endsAt: d(60, 23, 59),
      ticketPriceCents: 24900, // ₹249 Rent
      capacity: 25000,
      ticketsRemaining: 24600,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00506964-jsmmkanjwn-portrait.jpg",
      organizerId,
    },
    {
      title: "Heart of the Beast",
      description:
        "After a catastrophic plane crash deep in the Alaskan wilderness, a former Navy SEAL and his retired military dog must rely on one another to survive the harsh terrain, face the brutal elements, and fight their way back home. A pulse-pounding survival drama.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(2, 0, 0),
      endsAt: d(60, 23, 59),
      ticketPriceCents: 19900, // ₹199 Rent
      capacity: 20000,
      ticketsRemaining: 19800,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00504928-lklclafssp-portrait.jpg",
      organizerId,
    },
    {
      title: "Nightborn",
      description:
        "Hoping to build the family life she's always dreamed of, Saga returns with her husband Jon to the remote house tucked deep in the Finnish woods where she grew up. When their newborn arrives, Saga alone senses something disturbing is deeply wrong with the child. Psychological horror at its finest.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(3, 0, 0),
      endsAt: d(45, 23, 59),
      ticketPriceCents: 22900,
      capacity: 15000,
      ticketsRemaining: 14750,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00513763-tflakmtbms-portrait.jpg",
      organizerId,
    },
    {
      title: "The Spacewalker",
      description:
        "The incredible true story of two Russian cosmonauts preparing to perform the world's very first spacewalk. In the heat of the Cold War Space Race, two men risk everything in an unprecedented journey beyond the Earth's atmosphere.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(0, 0, 0),
      endsAt: d(90, 23, 59),
      ticketPriceCents: 14900,
      capacity: 30000,
      ticketsRemaining: 29500,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00313350-uyytwnnlxq-portrait.jpg",
      organizerId,
    },
    {
      title: "Widow's Shadow",
      description:
        "Aankhi meets Kajal while living in a widow shelter, and their bond slowly blossoms into love. However, their journey is fraught with struggles as they confront societal evils and deep-rooted prejudices. An emotional tale of resilience and hope.",
      category: "Stream",
      location: "Online / BookMyShow Stream (Hindi)",
      startsAt: d(1, 12, 0),
      endsAt: d(60, 23, 59),
      ticketPriceCents: 17900,
      capacity: 20000,
      ticketsRemaining: 19700,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00439480-efyjthhuxm-portrait.jpg",
      organizerId,
    },
    {
      title: "Runner",
      description:
        "A former soldier is thrown into a brutal race against time across European capitals when an emergency medical delivery makes him the target of a ruthless international cartel. High stakes, relentless action, and non-stop suspense.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(4, 0, 0),
      endsAt: d(50, 23, 59),
      ticketPriceCents: 24900,
      capacity: 15000,
      ticketsRemaining: 14800,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00508081-ufxespzxpb-portrait.jpg",
      organizerId,
    },
    {
      title: "The Hunger Games",
      description:
        "Katniss Everdeen volunteers to replace her younger sister in a televised tournament where only one participant can survive. Pitted against tributes who have trained their whole lives, she must rely on sheer instinct and archery skills. The dystopian modern classic.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(0, 0, 0),
      endsAt: d(120, 23, 59),
      ticketPriceCents: 14900,
      capacity: 40000,
      ticketsRemaining: 39200,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00009206-geekudujtu-portrait.jpg",
      organizerId,
    },
    {
      title: "The Hunger Games: The Ballad of Songbirds and Snakes",
      description:
        "Coriolanus Snow is the last hope for his failing lineage of the once-proud Snow family. Assigned to mentor Lucy Gray Baird, a tribute from District 12, Snow embarks on a race against time to survive and discover whether he will become a songbird or a snake.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(0, 0, 0),
      endsAt: d(90, 23, 59),
      ticketPriceCents: 29900,
      capacity: 35000,
      ticketsRemaining: 34100,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00356636-uebmrqprzh-portrait.jpg",
      organizerId,
    },
    {
      title: "Kadakh",
      description:
        "When Sunil is alone at home preparing for a Diwali party, a knock brings a stranger claiming to be the husband of Chhaya, the woman Sunil is secretly seeing. The confrontation turns deadly in Rajat Kapoor's sharp dark comedy-thriller.",
      category: "Stream",
      location: "Online / BookMyShow Stream (Hindi)",
      startsAt: d(2, 0, 0),
      endsAt: d(60, 23, 59),
      ticketPriceCents: 19900,
      capacity: 25000,
      ticketsRemaining: 24700,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/et00526342-jlfhuxfqkg-portrait.jpg",
      organizerId,
    },
    {
      title: "Spider-Man: No Way Home",
      description:
        "For the first time in cinematic history, Spider-Man's identity is revealed. When Peter asks Doctor Strange for help, a dangerous spell tears open the multiverse, unleashing villains from alternate dimensions. Watch Tom Holland, Tobey Maguire, and Andrew Garfield team up on BMS Stream.",
      category: "Stream",
      location: "Online / BookMyShow Stream (4K HDR)",
      startsAt: d(0, 0, 0),
      endsAt: d(180, 23, 59),
      ticketPriceCents: 29900,
      capacity: 60000,
      ticketsRemaining: 58500,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00310790-hvytwbwpmh-portrait.jpg",
      organizerId,
    },
    {
      title: "Spider-Man: Far From Home",
      description:
        "Peter Parker goes on a European school vacation to take a break from heroics, but Nick Fury recruits him to team up with Mysterio against mysterious elemental creatures attacking major cities.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(0, 0, 0),
      endsAt: d(180, 23, 59),
      ticketPriceCents: 19900,
      capacity: 40000,
      ticketsRemaining: 39400,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00078437-ftbaalejgt-portrait.jpg",
      organizerId,
    },
    {
      title: "The Amazing Spider-Man 2",
      description:
        "Andrew Garfield faces his most electrifying challenge yet as Electro emerges to threaten New York City, while Harry Osborn reveals a deadly corporate secret at Oscorp.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(0, 0, 0),
      endsAt: d(180, 23, 59),
      ticketPriceCents: 14900,
      capacity: 30000,
      ticketsRemaining: 29600,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00027548-gcppnetgsh-portrait.jpg",
      organizerId,
    },
    {
      title: "Michael Jackson's This Is It",
      description:
        "A rare, behind-the-scenes look at the performer as he developed, created, and rehearsed for his sold-out concerts at London's O2 Arena. Features extensive rehearsal footage and interviews with his creative team.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD / Music Special)",
      startsAt: d(0, 0, 0),
      endsAt: d(120, 23, 59),
      ticketPriceCents: 24900,
      capacity: 35000,
      ticketsRemaining: 34500,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00003745-rtjhfnjlep-portrait.jpg",
      organizerId,
    },
    {
      title: "The Housemaid",
      description:
        "A gripping psychological thriller adapted from the bestselling mystery novel. A young woman takes a job as a live-in housekeeper for a wealthy couple, only to realize the family harbours horrifying secrets locked behind bedroom doors.",
      category: "Stream",
      location: "Online / BookMyShow Stream (Premiere)",
      startsAt: d(3, 0, 0),
      endsAt: d(60, 23, 59),
      ticketPriceCents: 29900,
      capacity: 25000,
      ticketsRemaining: 24650,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00469548-fsyfnsrhhp-portrait.jpg",
      organizerId,
    },
    {
      title: "Marty Supreme",
      description:
        "An exhilarating sports biopic and comedy-drama starring Timothée Chalamet, chronicling the rise of a charismatic ping-pong hustler who revolutionizes professional table tennis in 1950s New York.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(5, 0, 0),
      endsAt: d(60, 23, 59),
      ticketPriceCents: 34900,
      capacity: 20000,
      ticketsRemaining: 19800,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00460568-jbcqmvuxep-portrait.jpg",
      organizerId,
    },
    {
      title: "Anaconda (4K Remastered Stream)",
      description:
        "The iconic 1997 creature-feature returns in stunning 4K! A documentary film crew in the Amazon rainforest is taken hostage by an insane snake hunter searching for the legendary giant green anaconda.",
      category: "Stream",
      location: "Online / BookMyShow Stream (4K)",
      startsAt: d(0, 0, 0),
      endsAt: d(120, 23, 59),
      ticketPriceCents: 14900,
      capacity: 30000,
      ticketsRemaining: 29700,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00448751-cpyhcaemzh-portrait.jpg",
      organizerId,
    },
    {
      title: "Blue (2026)",
      description:
        "An intimate oceanic documentary charting groundbreaking discoveries across the deepest abyssal trenches of the Indian and Pacific Oceans. Narrated with spellbinding original orchestral music.",
      category: "Stream",
      location: "Online / BookMyShow Stream (4K HDR)",
      startsAt: d(2, 0, 0),
      endsAt: d(90, 23, 59),
      ticketPriceCents: 19900,
      capacity: 20000,
      ticketsRemaining: 19900,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00523823-elsyyjyqth-portrait.jpg",
      organizerId,
    },
    {
      title: "The Awakening (Online Premiere)",
      description:
        "A supernatural suspense thriller following a renowned skeptic who travels to a rural boarding school to debunk ghost sightings, only to confront forces that defy any logical explanation.",
      category: "Stream",
      location: "Online / BookMyShow Stream (HD)",
      startsAt: d(4, 0, 0),
      endsAt: d(60, 23, 59),
      ticketPriceCents: 24900,
      capacity: 15000,
      ticketsRemaining: 14850,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00522138-wcgzjkbktv-portrait.jpg",
      organizerId,
    },
    {
      title: "The Invite (Interactive Virtual Stream)",
      description:
        "A high-society dinner party turns into a psychological battleground when an anonymous host locks the doors and demands the guests reveal their darkest secrets to win their freedom.",
      category: "Stream",
      location: "Online / BookMyShow Stream",
      startsAt: d(6, 0, 0),
      endsAt: d(45, 23, 59),
      ticketPriceCents: 22900,
      capacity: 18000,
      ticketsRemaining: 17900,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008/et00496185-eeqtyvuzyt-portrait.jpg",
      organizerId,
    },
  ];

  let added = 0;
  let skipped = 0;

  for (const item of streamEvents) {
    const existing = await db.query.events.findFirst({
      where: eq(events.title, item.title),
    });

    if (!existing) {
      await db.insert(events).values(item);
      console.log(`✅ [Stream] Added: ${item.title}`);
      added++;
    } else {
      console.log(`⏭️  Skipped (already exists): ${item.title}`);
      skipped++;
    }
  }

  console.log(`\n🎉 BookMyShow Stream seed complete! Added: ${added}, Skipped: ${skipped}`);
  process.exit(0);
}

seedStream().catch((err) => {
  console.error("❌ BookMyShow Stream seed failed:", err);
  process.exit(1);
});
