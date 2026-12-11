import * as dotenv from "dotenv";
dotenv.config();

import { db } from "./index";
import { users, events } from "./schema";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { eq } from "drizzle-orm";

/**
 * BookMyShow Surat Theatre Plays Seed
 * Source category: https://in.bookmyshow.com/explore/plays-surat?cat=PL
 * Iconic Gujarati and Hindi Theatre Plays staged at Surat's premier auditoriums
 */

async function seedSuratPlays() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run demo seed script in production.");
  }
  console.log("🎭 Seeding BookMyShow Surat Theatre Plays...");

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
  const d = (days: number, hour = 19, minute = 30) => {
    const t = new Date(now);
    t.setDate(t.getDate() + days);
    t.setHours(hour, minute, 0, 0);
    return t;
  };

  const suratPlays = [
    {
      title: "Welcome Zindagi – Gujarati Natak",
      description:
        "The critically acclaimed Gujarati masterpiece starring Saumya Joshi and Jigna Vyas. A heartwarming and bittersweet comedy-drama exploring the generational gap, father-son relationship, and finding joy in everyday life. Over 500 housefull shows across India.",
      category: "Plays",
      location: "Sanjeev Kumar Auditorium, Pal, Surat",
      startsAt: d(2, 20, 0),
      endsAt: d(2, 22, 45),
      ticketPriceCents: 50000, // ₹500
      capacity: 1100,
      ticketsRemaining: 430,
      imageUrl: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Hu Ne Tame Bane Sathe – Romantic Comedy",
      description:
        "A laugh-out-loud romantic Gujarati play about a modern married couple navigating quirky in-laws, high-pressure careers, and hilarious marital misunderstandings. Full of witty one-liners, relatable family situations, and emotional warmth.",
      category: "Plays",
      location: "Gandhi Smruti Bhavan, Nanpura, Surat",
      startsAt: d(4, 19, 30),
      endsAt: d(4, 22, 0),
      ticketPriceCents: 35000, // ₹350
      capacity: 850,
      ticketsRemaining: 390,
      imageUrl: "https://images.unsplash.com/photo-1469488865564-c2de10f69f96?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Khel Khele Khelaiya – Mystery Suspense Play",
      description:
        "An edge-of-the-seat Gujarati psychological suspense thriller. A secluded farmhouse gathering of old college friends turns sinister when an unexpected blackmailer reveals everyone's darkest secrets. Who is playing whom?",
      category: "Plays",
      location: "Sanjeev Kumar Auditorium, Pal, Surat",
      startsAt: d(7, 20, 30),
      endsAt: d(7, 23, 0),
      ticketPriceCents: 45000, // ₹450
      capacity: 1100,
      ticketsRemaining: 560,
      imageUrl: "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Baap Re Baap – Family Laughter Riot",
      description:
        "Veteran Gujarati stage actors come together in this side-splitting family comedy. When a strict traditional patriarch tries to micromanage his three sons' love marriages, comic chaos erupts in the household. Guaranteed non-stop laughs for the entire family.",
      category: "Plays",
      location: "Science Centre Auditorium, Citylight, Surat",
      startsAt: d(9, 19, 0),
      endsAt: d(9, 21, 45),
      ticketPriceCents: 30000, // ₹300
      capacity: 600,
      ticketsRemaining: 210,
      imageUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Kashmakash – Contemporary Hindi Theatre",
      description:
        "A compelling Hindi social drama revolving around justice, morality, and corporate ethics. Directed by an award-winning NSD alumnus, Kashmakash features intense performances, minimalist stage design, and evocative live background scoring.",
      category: "Plays",
      location: "Sanjeev Kumar Auditorium, Pal, Surat",
      startsAt: d(12, 18, 30),
      endsAt: d(12, 21, 0),
      ticketPriceCents: 40000, // ₹400
      capacity: 1100,
      ticketsRemaining: 680,
      imageUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Pari Hoon Main – Musical Monologue Drama",
      description:
        "An inspiring one-woman musical theatre piece tracing the journey of a small-town girl who overcomes societal barriers to fulfill her dream of becoming a world-renowned dancer. Featuring live classical-contemporary dance integration.",
      category: "Plays",
      location: "Gandhi Smruti Bhavan, Nanpura, Surat",
      startsAt: d(15, 20, 0),
      endsAt: d(15, 22, 15),
      ticketPriceCents: 35000, // ₹350
      capacity: 850,
      ticketsRemaining: 410,
      imageUrl: "https://images.unsplash.com/photo-1547153760-18fc86324498?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Doctor Saheb – Medical Comedy Drama",
      description:
        "A hilarious take on hospital life and crazy patient encounters in a busy urban clinic. Dr. Parikh just wants a peaceful Sunday, but a series of eccentric hypochondriacs, pushy salesmen, and nosy relatives have other plans.",
      category: "Plays",
      location: "Science Centre Auditorium, Citylight, Surat",
      startsAt: d(18, 19, 30),
      endsAt: d(18, 22, 0),
      ticketPriceCents: 25000, // ₹250
      capacity: 600,
      ticketsRemaining: 320,
      imageUrl: "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
  ];

  let added = 0;
  let skipped = 0;

  for (const item of suratPlays) {
    const existing = await db.query.events.findFirst({
      where: eq(events.title, item.title),
    });

    if (!existing) {
      await db.insert(events).values(item);
      console.log(`✅ [Plays] Added: ${item.title}`);
      added++;
    } else {
      console.log(`⏭️  Skipped (already exists): ${item.title}`);
      skipped++;
    }
  }

  console.log(`\n🎉 Surat Theatre Plays seed complete! Added: ${added}, Skipped: ${skipped}`);
  process.exit(0);
}

seedSuratPlays().catch((err) => {
  console.error("❌ Surat Plays seed failed:", err);
  process.exit(1);
});
