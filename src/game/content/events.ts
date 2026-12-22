export type EventId = "power" | "wifi" | "cat" | "van" | "mom";
export const EVENTS: Record<EventId, string> = {
  power: "Power cut! The computer is off. The breaker is in the garage.",
  wifi: "The Wi-Fi is down. Listen to that silence. Go, go, go.",
  cat: "Pixel is asleep on your keyboard. You know the law.",
  van: "Is that the ice cream van? It will not wait long.",
  mom: "Mom is calling.",
};
