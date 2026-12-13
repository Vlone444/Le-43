import { NeonTrail } from "@/components/neon/NeonTrail";
import { BrandBand } from "@/components/home/BrandBand";
import { FindUs } from "@/components/home/FindUs";
import { Hero } from "@/components/home/Hero";
import { Manifesto } from "@/components/home/Manifesto";
import { MenuPicks } from "@/components/home/MenuPicks";
import { Reviews } from "@/components/home/Reviews";

export default function HomePage() {
  return (
    <div style={{ position: "relative" }}>
      {/* Le néon part du hero et descend toute la page */}
      <NeonTrail />
      <Hero />
      <BrandBand />
      <Manifesto />
      <MenuPicks />
      <Reviews />
      <FindUs />
      <div data-trail="center" aria-hidden="true" />
    </div>
  );
}
