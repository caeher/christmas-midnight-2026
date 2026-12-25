import "@fontsource-variable/outfit";
import "@fontsource-variable/cormorant-garamond";
import "./globals.css";
export const metadata = {
  title: "Navidad 2026 · El Salvador",
  description:
    "Celebra la medianoche en El Salvador. Deja tu regalo bajo el árbol y enciende el cielo.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-SV">
      <body>{children}</body>
    </html>
  );
}
