import { NeonTrail } from "@/components/neon/NeonTrail";
import { BrandBand } from "@/components/home/BrandBand";
import { FinalCta } from "@/components/home/FinalCta";
import { FindUs } from "@/components/home/FindUs";
import { Hero } from "@/components/home/Hero";
import { Manifesto } from "@/components/home/Manifesto";
import { MenuPicks } from "@/components/home/MenuPicks";
import { Reviews } from "@/components/home/Reviews";
import { Signature } from "@/components/home/Signature";
import { SmashSteps } from "@/components/home/SmashSteps";

export default function HomePage() {
  return (
    <>
      <Hero />
      <div style={{ position: "relative" }}>
        <NeonTrail />
        <div data-trail="center" style={{ position: "absolute", top: 0, left: 0, right: 0 }} aria-hidden="true" />
        <BrandBand />
        <Manifesto />
        <MenuPicks />
        <SmashSteps />
        <Signature />
        <Reviews />
        <FindUs />
        <FinalCta />
        <div data-trail="center" aria-hidden="true" />
      </div>
    </>
  );
}
