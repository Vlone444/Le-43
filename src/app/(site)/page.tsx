import { NeonTrail } from "@/components/neon/NeonTrail";
import { FinalCta } from "@/components/home/FinalCta";
import { FindUs } from "@/components/home/FindUs";
import { Hero } from "@/components/home/Hero";
import { MenuTeaser } from "@/components/home/MenuTeaser";
import { Promises } from "@/components/home/Promises";
import { Reviews } from "@/components/home/Reviews";
import { Signature } from "@/components/home/Signature";
import { TickerBand } from "@/components/home/TickerBand";

export default function HomePage() {
  return (
    <>
      <Hero />
      <div style={{ position: "relative" }}>
        <NeonTrail />
        <div data-trail="center" style={{ position: "absolute", top: 0, left: 0, right: 0 }} aria-hidden="true" />
        <TickerBand />
        <MenuTeaser />
        <Signature />
        <Promises />
        <Reviews />
        <FindUs />
        <FinalCta />
        <div data-trail="center" aria-hidden="true" />
      </div>
    </>
  );
}
