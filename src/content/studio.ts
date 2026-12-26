export const sections = [
  ["origin", "Origin"],
  ["web", "Web Systems"],
  ["mobile", "Mobile Craft"],
  ["ai", "IT, Cloud & AI"],
  ["iot", "Hardware + IoT"],
  ["work", "Our Work"],
  ["about", "About Us"],
  ["connect", "Connect"],
] as const;

export const services = [
  {
    id: "mobile",
    key: "petal",
    name: "Petal",
    title: "Mobile Craft",
    steps: [
      [
        "Pick a bouquet.",
        "Customers can browse a florist’s seasonal selection and compare prices on their phone.",
      ],
      [
        "Make it personal.",
        "Choose the size, add a note and see the price before checkout.",
      ],
      [
        "Ready for delivery.",
        "One tap takes customers from order confirmation to delivery tracking.",
      ],
    ],
  },
  {
    id: "ai",
    key: "order",
    name: "Clay Studio",
    title: "IT, Cloud & AI",
    steps: [
      [
        "From inbox to inventory.",
        "A wholesale request arrives by email. AI reads the product, quantity and due date.",
      ],
      [
        "You check the details.",
        "Your team reviews the draft against the original request before approving it.",
      ],
      [
        "Your tools stay in sync.",
        "Approval updates the cloud inventory and notifies the dispatch team.",
      ],
    ],
  },
  {
    id: "iot",
    key: "grove",
    name: "Grove",
    title: "Hardware + IoT",
    steps: [
      [
        "Know when to water.",
        "A sensor in the soil monitors moisture around the roots.",
      ],
      [
        "Inside the sensor.",
        "The probes take a reading. A small wireless board sends it to the app.",
      ],
      [
        "Get the right alert.",
        "When the soil gets too dry, a notification tells you which plant needs water.",
      ],
    ],
  },
] as const;
export type Service = (typeof services)[number];

export const projects = [
  {
    image: "casa",
    name: "Casa Mar",
    category: "Web",
    section: "web",
    detail:
      "A direct booking experience for a guesthouse in Goa. Guests can compare rooms, explore the courtyard and choose their dates.",
  },
  {
    image: "petal",
    name: "Petal",
    category: "Mobile",
    section: "mobile",
    detail:
      "A flower shop in your pocket. Browse seasonal flowers, customise a bouquet and follow the delivery.",
  },
  {
    image: "grove",
    name: "Grove",
    category: "IoT",
    section: "iot",
    detail:
      "A garden sensor paired with a mobile app. See soil moisture at a glance and get watering reminders for each plant.",
  },
] as const;
