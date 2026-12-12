import * as dotenv from "dotenv";
import { type events } from "./schema";
import { windowDate } from "./event-date-window";
import {
  ensureDemoOrganizer,
  isDirectExecution,
  upsertSeedEventsList,
} from "./seed-runner";

/**
 * BookMyShow Surat Activities Seed
 * Scheduled strictly between Dec 14, 2026 and Jan 31, 2027.
 */
export function buildSuratActivitiesEvents(
  organizerId: number
): Array<typeof events.$inferInsert> {
  const d = windowDate;

  return [
    // 🎢 1. Flagship Theme & Water Parks (BookMyShow Listed)
    {
      title: "Amaazia Water Park – Full Day Pass",
      description:
        "Surat's premier world-class water theme park designed by Sanderson Group. Featuring thrilling high-speed water slides, the giant wave pool, lazy river, rain dance DJ arena, and specialized kids water playgrounds. Locker and splash gear available.",
      category: "Activities",
      location: "Amaazia Theme Park, Shubhash Chandra Bose Marg, Surat",
      startsAt: d(1, 10, 0),
      endsAt: d(1, 18, 0),
      ticketPriceCents: 99900, // ₹999
      capacity: 3000,
      ticketsRemaining: 1850,
      imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Imagicaa Theme & Water Park Experience",
      description:
        "India's favourite themed entertainment destination! Experience thrilling international roller coasters, nitro rides, indoor dark rides, grand carnival parades, and the massive aqua water park with simulated beach waves.",
      category: "Activities",
      location: "Imagicaa Park (Surat Express Shuttle Available)",
      startsAt: d(22, 9, 30),
      endsAt: d(22, 20, 0),
      ticketPriceCents: 169900, // ₹1,699
      capacity: 5000,
      ticketsRemaining: 3200,
      imageUrl: "https://images.unsplash.com/photo-1513889961551-628c1e5e2ee9?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Wonderla Amusement Park – Ultimate Day Out",
      description:
        "Ranked among India's top amusement parks on BookMyShow. Over 60 high-thrill land rides, reverse looping roller coasters, vertical drop towers, and giant heated wave pools. Unlimited access to all regular attractions with this pass.",
      category: "Activities",
      location: "Wonderla Amusement Park (BMS Weekend Pass)",
      startsAt: d(30, 11, 0),
      endsAt: d(30, 19, 0),
      ticketPriceCents: 149900, // ₹1,499
      capacity: 4000,
      ticketsRemaining: 2100,
      imageUrl: "https://images.unsplash.com/photo-1508873696983-2df57046475a?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Ramoji Film City Studio Tour",
      description:
        "Explore the Guinness World Record holder for the world's largest film studio complex. Guided vintage bus tours through live movie sets, the replica Mughal gardens, Wild West frontier towns, stunt shows, and cinematic illusion museum.",
      category: "Activities",
      location: "Ramoji Film City Complex",
      startsAt: d(42, 9, 0),
      endsAt: d(42, 18, 0),
      ticketPriceCents: 135000, // ₹1,350
      capacity: 2500,
      ticketsRemaining: 1400,
      imageUrl: "https://images.unsplash.com/photo-1574267432553-4b4628081c31?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    // 🎳 2. Gaming, VR & Indoor Entertainment
    {
      title: "Timezone VR Mall Surat – All-Play Gaming Card",
      description:
        "Surat's favourite family entertainment hub at VR Mall. Includes 90 minutes of unlimited arcade gaming, hyper-realistic VR racing simulators, interactive bumper cars, and laser bowling lanes. Great for kids, teens, and adults.",
      category: "Activities",
      location: "Timezone, VR Mall, Dumas Road, Surat",
      startsAt: d(3, 11, 0),
      endsAt: d(3, 22, 0),
      ticketPriceCents: 79900, // ₹799
      capacity: 500,
      ticketsRemaining: 340,
      imageUrl: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Surat Paintball & Tactical Warfare Arena",
      description:
        "Battle your squad in a 15,000 sq ft military-themed obstacle arena. Complete with bunker defenses, sniper towers, smoke canisters, and tactical body armor. Package includes 100 paintballs per person, protective gear, and a referee.",
      category: "Activities",
      location: "BattleZone Arena, VIP Road, Vesu, Surat",
      startsAt: d(16, 14, 0),
      endsAt: d(16, 17, 0),
      ticketPriceCents: 59900, // ₹599
      capacity: 80,
      ticketsRemaining: 45,
      imageUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    // ☕ 3. Festivals & Cultural Experiences
    {
      title: "Gourmet Coffee Festival 2026",
      description:
        "Featured on BookMyShow Activities! An artisanal coffee festival celebrating India's finest single-origin roasters. Includes pour-over brewing workshops, latte art showdowns, coffee tasting flights, and dessert pairings with live indie acoustic performances.",
      category: "Activities",
      location: "Courtyard Artisan Hub, Surat",
      startsAt: d(6, 10, 0),
      endsAt: d(7, 21, 0),
      ticketPriceCents: 49900, // ₹499
      capacity: 1200,
      ticketsRemaining: 680,
      imageUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    // 🌊 4. Outdoors & Nature
    {
      title: "Tapi Riverfront Kayaking & Speed Boat Club",
      description:
        "Glide along Surat's iconic Tapi riverfront. Led by certified water sports instructors, enjoy sunset tandem kayaking or thrill rides on high-speed jet boats. Safety lifejackets and waterproof gear provided.",
      category: "Activities",
      location: "Tapi Riverfront Promenade Water Sports Gate, Surat",
      startsAt: d(26, 16, 0),
      endsAt: d(26, 19, 30),
      ticketPriceCents: 45000, // ₹450
      capacity: 150,
      ticketsRemaining: 85,
      imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Science Centre Surat – 3D Planetarium & Space Odyssey",
      description:
        "Embark on a breathtaking journey across distant galaxies, black holes, and the solar system inside Surat's high-tech digital 3D planetarium dome. Includes access to the fun science gallery and interactive robotics lab.",
      category: "Activities",
      location: "Science Centre Surat, Citylight Road",
      startsAt: d(11, 10, 30),
      endsAt: d(11, 13, 0),
      ticketPriceCents: 20000, // ₹200
      capacity: 350,
      ticketsRemaining: 210,
      imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
    {
      title: "Sarthana Nature Park & Wildlife Guided Safari",
      description:
        "Discover Surat's rich biodiversity at Sarthana Nature Park along the Tapi River. Guided wildlife walk through the botanical sanctuary, deer reserve, and big cat conservation area. Ideal for photography enthusiasts and families.",
      category: "Activities",
      location: "Sarthana Nature Park, Surat-Kamrej Road",
      startsAt: d(35, 8, 30),
      endsAt: d(35, 12, 30),
      ticketPriceCents: 15000, // ₹150
      capacity: 400,
      ticketsRemaining: 275,
      imageUrl: "https://images.unsplash.com/photo-1534567153574-2b12153a87f0?auto=format&fit=crop&w=800&q=80",
      organizerId,
    },
  ];
}

async function seedSuratActivities() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run demo seed script in production.");
  }
  dotenv.config();
  console.log("🎢 Seeding BookMyShow Surat Activities & Attractions...");

  const organizerId = await ensureDemoOrganizer();
  const activities = buildSuratActivitiesEvents(organizerId);
  await upsertSeedEventsList("Surat Activities seed", activities);

  process.exit(0);
}

if (isDirectExecution(import.meta.url)) {
  seedSuratActivities().catch((err) => {
    console.error("❌ Surat Activities seed failed:", err);
    process.exit(1);
  });
}
