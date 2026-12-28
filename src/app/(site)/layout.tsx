import { CartProvider } from "@/components/cart/CartProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MotionRuntime } from "@/components/layout/MotionRuntime";
import { PhoneBubble } from "@/components/layout/PhoneBubble";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { Preloader } from "@/components/layout/Preloader";

/** Mise en page du site public (l'écran cuisine /cuisine a la sienne). */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>
      <ShopProvider>
        <CartProvider>
          <Preloader />
          <MotionRuntime />
          <Header />
          <main id="contenu">{children}</main>
          <Footer />
          <CartDrawer />
          <PhoneBubble />
        </CartProvider>
      </ShopProvider>
    </>
  );
}
