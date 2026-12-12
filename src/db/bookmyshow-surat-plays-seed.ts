import * as dotenv from "dotenv";
import { type events } from "./schema";
import { windowDate } from "./event-date-window";
import {
  ensureDemoOrganizer,
  isDirectExecution,
  upsertSeedEventsList,
} from "./seed-runner";

/**
 * BookMyShow Surat Theatre Plays Seed
 * Scheduled strictly between Dec 14, 2026 and Jan 31, 2027.
 */
export function buildSuratPlaysEvents(
  organizerId: number
): Array<typeof events.$inferInsert> {
  const d = (days: number, hour = 19, minute = 30) => windowDate(days, hour, minute);

  return [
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
      startsAt: d(8, 19, 30),
      endsAt: d(8, 22, 0),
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
      startsAt: d(14, 20, 30),
      endsAt: d(14, 23, 0),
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
      startsAt: d(20, 19, 0),
      endsAt: d(20, 21, 45),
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
      startsAt: d(26, 18, 30),
      endsAt: d(26, 21, 0),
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
      startsAt: d(32, 20, 0),
      endsAt: d(32, 22, 15),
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
      startsAt: d(39, 19, 30),
      endsAt: d(39, 22, 0),
      ticketPriceCents: 25000, // ₹250
      capacity: 600,
      ticketsRemaining: 320,
      imageUrl: "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
  ];
}

async function seedSuratPlays() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run demo seed script in production.");
  }
  dotenv.config();
  console.log("🎭 Seeding BookMyShow Surat Theatre Plays...");

  const organizerId = await ensureDemoOrganizer();
  const suratPlays = buildSuratPlaysEvents(organizerId);
  await upsertSeedEventsList("Surat Theatre Plays seed", suratPlays);

  process.exit(0);
}

if (isDirectExecution(import.meta.url)) {
  seedSuratPlays().catch((err) => {
    console.error("❌ Surat Plays seed failed:", err);
    process.exit(1);
  });
}
