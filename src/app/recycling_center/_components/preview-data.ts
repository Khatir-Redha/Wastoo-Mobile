export const CENTRE_PREVIEW_DATA = __DEV__
  ? {
      facility: {
        name: "Demo Recycling Centre",
        address: "12 Greenway Road, Algiers",
        phoneNumber: "+213 555 010 204",
        openingHours: "Mon-Sat, 08:00-17:00",
        acceptedMaterials: ["Plastic", "Paper", "Glass"],
      },
      deliveries: [
        {
          id: "demo-1042",
          reference: "DEMO-1042",
          material: "Plastic",
          expectedWeightKg: 120,
          actualWeightKg: 118.5,
          date: "Nov 16, 2026",
          status: "Confirmed",
        },
        {
          id: "demo-1043",
          reference: "DEMO-1043",
          material: "Paper",
          expectedWeightKg: 80,
          actualWeightKg: 79,
          date: "Nov 17, 2026",
          status: "Confirmed",
        },
        {
          id: "demo-1044",
          reference: "DEMO-1044",
          material: "Glass",
          expectedWeightKg: 45,
          actualWeightKg: null,
          date: "Nov 18, 2026",
          status: "Pending",
        },
      ],
      prices: [
        { material: "Plastic", priceDzdPerKg: 45 },
        { material: "Paper", priceDzdPerKg: 30 },
        { material: "Glass", priceDzdPerKg: 10 },
      ],
      weeklySummary: {
        weekRange: "Nov 16-22, 2026",
        receivedKg: 197.5,
        confirmedDeliveries: 2,
        materials: [
          { material: "Plastic", receivedKg: 118.5 },
          { material: "Paper", receivedKg: 79 },
        ],
      },
    }
  : null;

export type CentrePreviewDelivery = NonNullable<
  typeof CENTRE_PREVIEW_DATA
>["deliveries"][number];
