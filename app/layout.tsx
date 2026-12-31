import "@fontsource-variable/outfit";
import "@fontsource-variable/cormorant-garamond";
import "./globals.css";
export const metadata = {
  title: "Año Nuevo 2027 · El Salvador",
  description:
    "Celebra la medianoche en El Salvador. Elige tu fuego artificial y enciende el cielo.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-SV">
      <body>{children}</body>
    </html>
  );
}
