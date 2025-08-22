export const metadata = {
  title: "Rentronics – Appliances on Subscription",
  description: "LG appliances on subscription in Maharashtra"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
