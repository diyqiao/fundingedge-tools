/*
 * FundingEdge Tools monetization configuration.
 * Replace placeholder URLs/addresses ONLY after live merchant verification.
 * While `activated` is false, UI buttons display an honest "Pending Activation" modal
 * and never simulate a completed payment.
 */
window.FUNDINGEDGE_MONETIZATION = {
  brand: "FundingEdge Tools",
  version: "2026.12",
  contactLabel: "Support channel opens upon merchant activation",
  checkouts: {
    creemPro: {
      label: "Buy Pro Toolkit via Creem.io (Card / Apple Pay)",
      priceUsd: 29,
      feeSummary: "MoR fee: 3.9% + $0.40 | Supports Polygon USDC & bank payouts",
      url: "",
      activated: false,
      note: "Creem.io Merchant-of-Record checkout link is pending live approval."
    },
    paddlePro: {
      label: "Backup Checkout via Paddle",
      priceUsd: 29,
      feeSummary: "MoR fee: 5% + $0.50 | Monthly payout via Payoneer or SWIFT",
      url: "",
      activated: false,
      note: "Paddle backup checkout URL is pending live approval."
    },
    usdcPolygon: {
      label: "Pay $29 USDC (Polygon Network)",
      priceUsd: 29,
      network: "Polygon PoS (USDC native)",
      address: "",
      activated: false,
      note: "Dedicated receiving address is pending deployment of the order verification webhook."
    }
  },
  affiliates: [
    {
      name: "Perpetual Funding Data Terminal",
      category: "Market Data",
      desc: "Real-time 8h/4h/1h funding rates, open interest, and cross-exchange basis heatmaps.",
      tag: "Partner Slot",
      url: "",
      activated: false
    },
    {
      name: "Low-Latency Exchange VPS",
      category: "Infrastructure",
      desc: "Proximity servers in Tokyo and Singapore for REST/WebSocket funding rate monitors.",
      tag: "Partner Slot",
      url: "",
      activated: false
    },
    {
      name: "Portfolio Tax & Reconciliation Suite",
      category: "Accounting",
      desc: "Automated CSV ingestion for perpetual funding settlements, spot hedges, and fees.",
      tag: "Partner Slot",
      url: "",
      activated: false
    }
  ]
};
