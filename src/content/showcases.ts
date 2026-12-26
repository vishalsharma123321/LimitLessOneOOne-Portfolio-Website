import type { SceneId } from "../motion/timeline";

export interface ShowcaseItem {
  title: string;
  tag: string;
  caption: string;
  src: string;
}

export interface ShowcaseConfig {
  id: SceneId;
  number: string;
  title: string;
  subtitle: string;
  variant: "rail" | "deck" | "shutter" | "orbit";
  items: readonly ShowcaseItem[];
}

const base = "./media/LimitLessOneOOne-Scroll-Images/";

export const showcases: Record<SceneId, ShowcaseConfig> = {
  web: {
    id: "web",
    number: "01",
    title: "Web Systems",
    subtitle: "High-craft web platforms built to convert visits into bookings and sales.",
    variant: "rail",
    items: [
      {
        title: "Casa Mar",
        tag: "Hospitality",
        caption: "A direct booking experience for a slow stay in Goa with live room availability.",
        src: base + "Web/01-Casa-Mar.png",
      },
      {
        title: "Forma",
        tag: "Commerce",
        caption: "Tactile furniture storefront with finish swatches, editorial framing, and fast checkout.",
        src: base + "Web/02-Forma.png",
      },
      {
        title: "Ridgeline",
        tag: "Outdoor",
        caption: "Trail discovery and route journal designed for speed on desktop and field devices.",
        src: base + "Web/03-Ridgeline.png",
      },
      {
        title: "Miette",
        tag: "Bakery",
        caption: "Morning-fresh bakery ordering with warm visual identity and zero-friction cart flow.",
        src: base + "Web/04-Miette.png",
      },
    ],
  },
  mobile: {
    id: "mobile",
    number: "02",
    title: "Mobile Craft",
    subtitle: "Fluid native-feel apps where every tap, card, and transition responds effortlessly.",
    variant: "deck",
    items: [
      {
        title: "Petal",
        tag: "Retail",
        caption: "Browse seasonal bouquets, pick a size, and go from selection to bag in a single thumb reach.",
        src: base + "Apps/01-Petal.png",
      },
      {
        title: "Pace",
        tag: "Fintech",
        caption: "Clear balances, virtual cards, and monthly spending breakdowns in light and dark surfaces.",
        src: base + "Apps/02-Pace.png",
      },
      {
        title: "Roam",
        tag: "Travel",
        caption: "Coastal rail itineraries, live route maps, and instant QR tickets kept offline-ready.",
        src: base + "Apps/03-Roam.png",
      },
      {
        title: "Tempo",
        tag: "Wellness",
        caption: "Daily movement rings, guided sessions, and calm weekly progress tracking.",
        src: base + "Apps/04-Tempo.png",
      },
    ],
  },
  ai: {
    id: "ai",
    number: "03",
    title: "IT, Cloud & AI",
    subtitle: "Practical automation that reads incoming requests, drafts action, and keeps teams in sync.",
    variant: "shutter",
    items: [
      {
        title: "Order Drafting",
        tag: "Email → ERP",
        caption: "Wholesale emails become structured drafts with product, quantity, and due date ready for approval.",
        src: base + "AI/01-Order-Drafting.png",
      },
      {
        title: "Scheduling",
        tag: "Chat → Calendar",
        caption: "Natural patient messages are matched to open slots so staff confirm appointments in one tap.",
        src: base + "AI/02-Scheduling.png",
      },
      {
        title: "Inventory",
        tag: "Docs → Cloud",
        caption: "Packing slips and barcodes are extracted automatically and synced across warehouse stock.",
        src: base + "AI/03-Inventory.png",
      },
      {
        title: "Translation",
        tag: "Guest Ops",
        caption: "Incoming multilingual messages get instant translation and suggested replies for quick review.",
        src: base + "AI/04-Translation.png",
      },
    ],
  },
  iot: {
    id: "iot",
    number: "04",
    title: "Hardware + IoT",
    subtitle: "Custom sensors, wireless devices, and companion apps engineered together as one product.",
    variant: "orbit",
    items: [
      {
        title: "Grove",
        tag: "Smart Garden",
        caption: "Soil moisture probe paired with a live curve and gentle watering reminders per plant.",
        src: base + "IoT/01-Grove.png",
      },
      {
        title: "Haven",
        tag: "Home Climate",
        caption: "Minimal rotary thermostat synced with instant Auto and Eco controls in the app.",
        src: base + "IoT/02-Haven.png",
      },
      {
        title: "Porter",
        tag: "Tracking",
        caption: "Precision luggage tag with terminal mapping and one-tap proximity chimes.",
        src: base + "IoT/03-Porter.png",
      },
      {
        title: "Solace",
        tag: "Clean Energy",
        caption: "Connected solar inverter streaming live kW output curves and battery charge level.",
        src: base + "IoT/04-Solace.png",
      },
    ],
  },
};
