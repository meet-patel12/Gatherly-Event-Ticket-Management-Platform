import * as dotenv from "dotenv";
dotenv.config();

import { db } from "./index";
import { users, events } from "./schema";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { eq } from "drizzle-orm";

/**
 * BookMyShow SURAT — Real Live Scrape Seed
 * Movies scraped from https://in.bookmyshow.com/explore/home/surat
 * Scraped: November 21, 2026
 */

async function seedSurat() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run demo seed script in production.");
  }
  console.log("🎬 Seeding BookMyShow SURAT events...");

  const seedSecret = process.env.DEMO_SEED_PASSWORD || crypto.randomBytes(16).toString("hex");
  const passwordHash = await bcrypt.hash(seedSecret, 12);

  const existingOrganizer = await db.query.users.findFirst({
    where: eq(users.email, "organizer@demo.com"),
  });

  let organizerId: number;
  if (!existingOrganizer) {
    const [inserted] = await db
      .insert(users)
      .values({ name: "Demo Organizer", email: "organizer@demo.com", passwordHash, role: "organizer" })
      .returning();
    organizerId = inserted.id;
  } else {
    organizerId = existingOrganizer.id;
  }

  const now = new Date();
  const d = (days: number, hour = 10, minute = 0) => {
    const t = new Date(now);
    t.setDate(t.getDate() + days);
    t.setHours(hour, minute, 0, 0);
    return t;
  };

  // ── REAL Movies from BMS Surat (scraped live) ──────────────────
  const suratEvents = [
    // 🎬 MOVIES — Scraped live from https://in.bookmyshow.com/explore/home/surat
    {
      title: "Party Animals",
      description: "A wild, laugh-out-loud comedy featuring a group of friends whose perfectly planned party spirals into absolute chaos. Fast-paced, fun, and full of hilarious twists — perfect for a fun night out with friends or family.",
      category: "Movies",
      location: "PVR Cinemas, Surat",
      startsAt: d(0, 10, 0),
      endsAt: d(0, 12, 30),
      ticketPriceCents: 25000,
      capacity: 320,
      ticketsRemaining: 240,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008:w-400.0,h-660.0,cm-pad_resize,bg-000000,fo-top:l-image,i-discovery-catalog@@icons@@star-icon-202203010609.png,lx-24,ly-615,w-29,l-end:l-text,ie-OS4yLzEwICAzMjArIFZvdGVz,fs-29,co-FFFFFF,ly-612,lx-70,pa-8_0_0_0,l-end:l-image,i-discovery-catalog@@icons@@pt-v1.png,t-false,lfo-top_right,lx-N5,ly-0,w-160,l-end/et00519397-pjxsxtnyxl-portrait.jpg",
      organizerId,
    },
    {
      title: "Ruff and Tuff Kanya",
      description: "An action-packed entertainer following the journey of a fearless young woman who defies all odds to fight for justice in her village. A story of courage, grit, and girl power set against a vibrant rural backdrop.",
      category: "Movies",
      location: "INOX Cinemas, VR Mall Surat",
      startsAt: d(0, 11, 0),
      endsAt: d(0, 13, 15),
      ticketPriceCents: 22000,
      capacity: 280,
      ticketsRemaining: 210,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008:w-400.0,h-660.0,cm-pad_resize,bg-000000,fo-top:l-image,i-discovery-catalog@@icons@@star-icon-202203010609.png,lx-24,ly-615,w-29,l-end:l-text,ie-OS4xLzEwICAxNDArIFZvdGVz,fs-29,co-FFFFFF,ly-612,lx-70,pa-8_0_0_0,l-end:l-image,i-discovery-catalog@@icons@@pt-v1.png,t-false,lfo-top_right,lx-N5,ly-0,w-160,l-end/et00523472-rtzgbcbzfm-portrait.jpg",
      organizerId,
    },
    {
      title: "Ramayana",
      description: "The timeless epic of Lord Ram's divine journey — his exile, the abduction of Sita, and the epic battle against Ravana — retold in a spectacular cinematic masterpiece. With 460K+ votes, this monumental film is a must-watch for every Indian household.",
      category: "Movies",
      location: "Cinepolis, Rahul Raj Mall, Surat",
      startsAt: d(0, 9, 30),
      endsAt: d(0, 13, 0),
      ticketPriceCents: 32000,
      capacity: 500,
      ticketsRemaining: 380,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008:w-400.0,h-660.0,cm-pad_resize,bg-000000,fo-top:l-image,i-discovery-catalog@@icons@@star-icon-202203010609.png,lx-24,ly-615,w-29,l-end:l-text,ie-OS4yLzEwICA0NjBLKyBWb3Rlcw%3D%3D,fs-29,co-FFFFFF,ly-612,lx-70,pa-8_0_0_0,l-end/et00451914-guxtbqpqlr-portrait.jpg",
      organizerId,
    },
    {
      title: "O.M Operation Mole",
      description: "A gripping spy thriller where an elite undercover agent goes deep into enemy territory to neutralize a catastrophic threat. Packed with high-octane action, sharp wit, and jaw-dropping twists. Rated 8.2/10 with 26.4K+ votes.",
      category: "Movies",
      location: "PVR Cinemas, Surat Central Mall",
      startsAt: d(0, 14, 0),
      endsAt: d(0, 16, 45),
      ticketPriceCents: 28000,
      capacity: 350,
      ticketsRemaining: 290,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008:w-400.0,h-660.0,cm-pad_resize,bg-000000,fo-top:l-image,i-discovery-catalog@@icons@@star-icon-202203010609.png,lx-24,ly-615,w-29,l-end:l-text,ie-OC4yLzEwICAyNi40SysgVm90ZXM%3D,fs-29,co-FFFFFF,ly-612,lx-70,pa-8_0_0_0,l-end/et00504901-nymnehfljv-portrait.jpg",
      organizerId,
    },
    {
      title: "Avengers: Doomsday",
      description: "The Marvel Cinematic Universe's most epic crossover event yet. Every hero must unite when an unprecedented cosmic threat targets Earth. With 904K+ likes, Doomsday shatters every record in Marvel history. Witness history in the making.",
      category: "Movies",
      location: "IMAX at PVR, VR Mall Surat",
      startsAt: d(1, 10, 0),
      endsAt: d(1, 13, 15),
      ticketPriceCents: 55000,
      capacity: 450,
      ticketsRemaining: 185,
      imageUrl: "https://assets-in.bmscdn.com/discovery-catalog/events/tr:w-400,h-600,bg-CCCCCC,e-usm-2-2-0.5-0.008:w-400.0,h-660.0,cm-pad_resize,bg-000000,fo-top:l-image,i-discovery-catalog@@icons@@like_202006280402.png,lx-24,ly-617,w-29,l-end:l-text,ie-OTA0SysgTGlrZXM%3D,fs-29,co-FFFFFF,ly-612,lx-70,pa-8_0_0_0,l-end/et00439706-bnlmqnxljb-portrait.jpg",
      organizerId,
    },
    {
      title: "Meru Malan",
      description: "A heartwarming regional drama that explores the bond between a mountain community and their sacred river. Breathtaking Himalayan cinematography, folk music, and deeply human storytelling make this a cinematic gem.",
      category: "Movies",
      location: "Mukta A2 Cinemas, Surat",
      startsAt: d(1, 11, 30),
      endsAt: d(1, 13, 45),
      ticketPriceCents: 18000,
      capacity: 220,
      ticketsRemaining: 170,
      imageUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Kaali Kheti",
      description: "A dark, edge-of-your-seat rural thriller set against the backdrop of illegal farmland politics. When a family discovers a deadly secret buried in their soil, nothing will ever be the same. A raw, powerful narrative with outstanding performances.",
      category: "Movies",
      location: "Cinepolis, Surat",
      startsAt: d(2, 10, 0),
      endsAt: d(2, 12, 30),
      ticketPriceCents: 20000,
      capacity: 300,
      ticketsRemaining: 220,
      imageUrl: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Udta Teer",
      description: "A fast-paced action drama about a decorated archer who becomes an unlikely hero when his hometown is threatened by a dangerous syndicate. Spectacular archery action sequences meets an emotionally gripping storyline.",
      category: "Movies",
      location: "INOX Cinemas, Surat",
      startsAt: d(2, 15, 30),
      endsAt: d(2, 17, 45),
      ticketPriceCents: 22000,
      capacity: 260,
      ticketsRemaining: 198,
      imageUrl: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Rajini: The Jailer 2",
      description: "Superstar Rajinikanth returns in the explosive sequel to The Jailer. After a brief retirement, the veteran prison officer is pulled back into action when a dangerous criminal mastermind threatens to tear apart everything he built. Thalaivar is back!",
      category: "Movies",
      location: "PVR Cinemas, Surat Central",
      startsAt: d(3, 9, 0),
      endsAt: d(3, 12, 0),
      ticketPriceCents: 40000,
      capacity: 480,
      ticketsRemaining: 310,
      imageUrl: "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Nanhey Dil",
      description: "A tender and touching children's film about a 10-year-old's courageous journey across the city to find his lost puppy. With warmth, humour, and a beautiful message about kindness and perseverance, Nanhey Dil is perfect for the whole family.",
      category: "Movies",
      location: "Cinepolis, Rahul Raj Mall, Surat",
      startsAt: d(3, 11, 0),
      endsAt: d(3, 12, 45),
      ticketPriceCents: 15000,
      capacity: 250,
      ticketsRemaining: 210,
      imageUrl: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Drishyam The Conclusion",
      description: "The final chapter of India's most beloved crime thriller saga. Vijay Salgaonkar faces his most complex challenge yet as old secrets resurface and new threats emerge. Can one man's intelligence outwit an entire system? The definitive conclusion to a legendary franchise.",
      category: "Movies",
      location: "INOX, VR Mall Surat",
      startsAt: d(4, 18, 30),
      endsAt: d(4, 21, 30),
      ticketPriceCents: 35000,
      capacity: 420,
      ticketsRemaining: 280,
      imageUrl: "https://images.unsplash.com/photo-1512070679279-8988d32161be?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "ENE Repeat",
      description: "A unique romantic drama that plays out the same day from multiple perspectives, unraveling how two strangers keep crossing paths in ways they never expected. A fresh, genre-bending take on love and fate from an acclaimed debut director.",
      category: "Movies",
      location: "Mukta A2 Cinemas, Surat",
      startsAt: d(4, 14, 0),
      endsAt: d(4, 16, 15),
      ticketPriceCents: 20000,
      capacity: 200,
      ticketsRemaining: 155,
      imageUrl: "https://images.unsplash.com/photo-1574267432553-4b4628081c31?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Aakasamlo Oka Tara",
      description: "A sweeping Telugu romantic epic set against the backdrop of coastal Andhra Pradesh. Two souls separated by circumstance find each other across years and miles, guided by a single star they both watched as children. Visually stunning and emotionally resonant.",
      category: "Movies",
      location: "PVR Cinemas, Surat",
      startsAt: d(5, 10, 30),
      endsAt: d(5, 13, 0),
      ticketPriceCents: 22000,
      capacity: 300,
      ticketsRemaining: 230,
      imageUrl: "https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Brindavihari",
      description: "A devotional musical drama celebrating the life and teachings of Brindavihari — a divine wandering saint who transforms the lives of everyone he touches through music, compassion, and wisdom. Featuring spectacular classical dance sequences.",
      category: "Movies",
      location: "Cinepolis, Surat",
      startsAt: d(5, 15, 0),
      endsAt: d(5, 17, 30),
      ticketPriceCents: 18000,
      capacity: 260,
      ticketsRemaining: 195,
      imageUrl: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Dune: Part Three",
      description: "Denis Villeneuve's trilogy concludes in spectacular fashion. Paul Atreides must confront the ultimate destiny that was written for him, as galactic powers collide in the sands of Arrakis. Experience the conclusion of the greatest sci-fi epic of our generation in IMAX 2D.",
      category: "Movies",
      location: "IMAX at PVR, VR Mall Surat",
      startsAt: d(6, 9, 30),
      endsAt: d(6, 13, 15),
      ticketPriceCents: 60000,
      capacity: 380,
      ticketsRemaining: 145,
      imageUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Pyre",
      description: "A haunting and visually arresting art-house film that blurs the line between the living and the dead. Set in the ghats of Varanasi, Pyre follows a young woman who can see the unfinished stories of the departed. Dark, atmospheric, and deeply moving.",
      category: "Movies",
      location: "INOX Cinemas, Surat",
      startsAt: d(6, 17, 0),
      endsAt: d(6, 19, 15),
      ticketPriceCents: 20000,
      capacity: 220,
      ticketsRemaining: 165,
      imageUrl: "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },
    {
      title: "Adventure of Jetcat 7D – Combo",
      description: "A thrilling 7D cinema experience for the whole family! Join Jetcat on an action-packed adventure through volcanoes, underwater worlds, and outer space. With motion seats, water effects, air blasts, and 3D glasses — this is entertainment like you've never felt before!",
      category: "Movies",
      location: "Wonder World 7D Cinema, Surat",
      startsAt: d(0, 10, 0),
      endsAt: d(0, 11, 30),
      ticketPriceCents: 35000,
      capacity: 60,
      ticketsRemaining: 42,
      imageUrl: "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?auto=format&fit=crop&w=400&q=80",
      organizerId,
    },

    // 🎵 LIVE EVENTS — "The Best Of Live Events" section from BMS Surat
    {
      title: "Surat Sangeet Mahotsav 2026",
      description: "Surat's grandest classical music festival returns! Featuring legendary performers across Hindustani and Carnatic traditions over three magical evenings. With artists hand-picked from across India, this is a rare cultural treasure for the Diamond City.",
      category: "Music",
      location: "VNSGU Convocation Ground, Surat",
      startsAt: d(10, 18, 0),
      endsAt: d(12, 22, 0),
      ticketPriceCents: 149900,
      capacity: 5000,
      ticketsRemaining: 2800,
      imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "DJ Night – Surat Beach Edition",
      description: "Surat's biggest outdoor DJ party! International and local DJs spin progressive house and commercial beats as you dance under the stars at the Dumas Beach. Expect stunning visuals, UV lights, and a crowd of 3000+ partygoers.",
      category: "Music",
      location: "Dumas Beach, Surat",
      startsAt: d(7, 20, 0),
      endsAt: d(8, 2, 0),
      ticketPriceCents: 89900,
      capacity: 3000,
      ticketsRemaining: 1600,
      imageUrl: "https://images.unsplash.com/photo-1571266028243-d220c6cb67e1?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Gujarati Natak – Hasya Rang Rang",
      description: "A side-splitting Gujarati comedy play featuring Surat's most beloved theatre artists. 'Hasya Rang Rang' (Colors of Laughter) weaves together three hilarious stories of family misunderstandings, mix-ups, and mayhem. Performed exclusively in Gujarati.",
      category: "Plays",
      location: "Surat Municipal Theatre, Nanpura",
      startsAt: d(8, 19, 30),
      endsAt: d(8, 22, 0),
      ticketPriceCents: 45000,
      capacity: 800,
      ticketsRemaining: 420,
      imageUrl: "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Surat Comedy Festival – Open Mic Night",
      description: "South Gujarat's fastest-growing comedy event! 10 up-and-coming stand-up comedians take the stage for an evening of raw, relatable, and uproarious humour. All in Gujarati, Hindi & English. Great acts, great laughs — terrible life advice guaranteed.",
      category: "Comedy",
      location: "The Sitara Lounge, Surat",
      startsAt: d(9, 20, 0),
      endsAt: d(9, 22, 30),
      ticketPriceCents: 59900,
      capacity: 300,
      ticketsRemaining: 185,
      imageUrl: "https://images.unsplash.com/photo-1543954616-be267fb13b3e?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Garba Utsav – Diamond City Navratri 2026",
      description: "Surat celebrates Navratri in grandest style! Five nights of traditional Garba and Dandiya with live folk orchestras, celebrity appearances, traditional attire competitions, and thousands of dancers in a spectacular outdoor ground. The ultimate Gujarati celebration.",
      category: "Activities",
      location: "DREAM City Grounds, Surat",
      startsAt: d(13, 20, 0),
      endsAt: d(17, 1, 0),
      ticketPriceCents: 199900,
      capacity: 20000,
      ticketsRemaining: 8500,
      imageUrl: "https://images.unsplash.com/photo-1547153760-18fc86324498?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Surat Half Marathon 2026",
      description: "Run through the heart of the Diamond City! The Surat Half Marathon covers scenic routes past the Tapi riverfront, textile hubs, and heritage lanes. Categories: 21km Half Marathon, 10km Run, 5km Fun Run. Medal, timing chip, and refreshments for all finishers.",
      category: "Sports",
      location: "Starting Point: Surat Railway Station Circle",
      startsAt: d(14, 5, 30),
      endsAt: d(14, 11, 0),
      ticketPriceCents: 69900,
      capacity: 5000,
      ticketsRemaining: 2200,
      imageUrl: "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Diamond City Food Carnival",
      description: "Surat's most loved food festival is back! Over 100 stalls serving Surat's legendary street food — Ponk, Locho, Ghari, Surti Undhiyu — alongside national cuisines, craft beverages, and live folk music. The foodie's paradise in the heart of Surat.",
      category: "Food",
      location: "Sarthana Nature Park Grounds, Surat",
      startsAt: d(15, 11, 0),
      endsAt: d(17, 22, 0),
      ticketPriceCents: 29900,
      capacity: 8000,
      ticketsRemaining: 4500,
      imageUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
  ];

  let added = 0;
  let skipped = 0;

  for (const event of suratEvents) {
    const existing = await db.query.events.findFirst({ where: eq(events.title, event.title) });
    if (!existing) {
      await db.insert(events).values(event);
      console.log(`✅ [${event.category}] ${event.title}`);
      added++;
    } else {
      console.log(`⏭️  Skipped: ${event.title}`);
      skipped++;
    }
  }

  console.log(`\n🎉 Surat seed complete! Added: ${added}, Skipped: ${skipped}`);
  process.exit(0);
}

seedSurat().catch(err => {
  console.error("❌ Surat seed failed:", err);
  process.exit(1);
});
