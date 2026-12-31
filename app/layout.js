import "@/styles/globals.css";
import "@/styles/public.css";
import "@/styles/admin.css";

export const metadata = {
  title: { default: "Estate Platform", template: "%s" },
  description:
    "Branded real estate websites and property management for dealers.",
  verification: {
    google: "J6ODqO2dtrCfc4rRc-3zCr4DyCah8APbGAFOdmNeEi0",
  },
};

export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
