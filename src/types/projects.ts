export type PaymentStep = { label: string; amount: string; detail?: string };

export type Project = {
  id: number;
  name: string;
  city: string;
  zone: string;
  country: string;
  countryCode: string;
  type: string;
  unitType: string;
  price: string;
  priceNum: number;
  entry?: string;
  status: string;
  statusColor: string;
  entrega: string;
  estado: string;
  financiacion: string;
  airbnb: boolean;
  lat: number;
  lng: number;
  photos: string[];
  desc: string;
  // rich detail fields
  whyInvest?: string;
  features?: string[];
  videoUrl?: string;
  paymentPlan?: PaymentStep[];
  rentabilidad?: string;
  vendida?: boolean;
};
