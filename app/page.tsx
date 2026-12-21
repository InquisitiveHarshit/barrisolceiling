import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import ServicesSSR from "@/components/ServicesSSR";
import IndustriesWeServe from "@/components/IndustriesWeServe";
import WhyChooseUs from "@/components/WhyChooseUs";
import CtaBanner from "@/components/CtaBanner";
import OurClients from "@/components/OurClients";
import Gallery from "@/components/Gallery";
import BlogsSSR from "@/components/BlogsSSR";
import Testimonials from "@/components/Testimonials";
import Faq from "@/components/Faq";
import ContactForm from "@/components/ContactForm";
import Footer from "@/components/Footer";
import connectDB from "@/lib/db";
import HomePageSettings from "@/models/HomePageSettings";
import Service from "@/models/Service";
import Blog from "@/models/Blog";
import { GalleryImage } from "@/models/GalleryImage";
import { Metadata } from "next";

export const revalidate = 3600; // ISR: regenerate page every hour

export async function generateMetadata(): Promise<Metadata> {
  await connectDB();
  const settings = await HomePageSettings.findOne({}).lean();

  if (settings) {
    return {
      title: (settings as any).metaTitle || "Berrisol & Illusion Decors | Premium Stretch Ceilings",
      description: (settings as any).metaDescription || "Transform your space with innovative stretch ceiling solutions designed for elegance, durability, and flawless finishes.",
      alternates: { canonical: "/" },
    };
  }

  return {
    title: "Berrisol & Illusion Decors | Premium Stretch Ceilings",
    description: "Transform your space with innovative stretch ceiling solutions designed for elegance, durability, and flawless finishes.",
    alternates: { canonical: "/" },
  };
}

export default async function Home() {
  await connectDB();

  // Fetch all data server-side in parallel
  const [settingsRaw, servicesRaw, blogsRaw, heroRaw] = await Promise.all([
    HomePageSettings.findOne({}).lean(),
    Service.find({ isPublished: true }).sort({ createdAt: -1 }).limit(3).lean(),
    Blog.find({ isPublished: true }).sort({ createdAt: -1 }).limit(3).lean(),
    GalleryImage.find({ showInHero: true }).sort({ createdAt: -1 }).lean(),
  ]);

  // Hero images are rendered into the server HTML so the first photo is discoverable
  // immediately (no client fetch before LCP). Same ordering rule as /api/gallery/hero.
  type HeroDoc = { _id: unknown; url: string; title?: string; location?: string; order?: number; createdAt: Date | string };
  const heroImages = (heroRaw as unknown as HeroDoc[])
    .sort((a, b) => {
      const oa = typeof a.order === "number" && a.order > 0 ? a.order : 999999;
      const ob = typeof b.order === "number" && b.order > 0 ? b.order : 999999;
      if (oa !== ob) return oa - ob;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .map((d) => ({ _id: String(d._id), url: String(d.url), title: d.title || undefined, location: d.location || undefined }));

  const faqs = settingsRaw && (settingsRaw as any).faqs
    ? JSON.parse(JSON.stringify((settingsRaw as any).faqs))
    : [];

  const rawSchema = settingsRaw && (settingsRaw as any).schemaMarkup
    ? String((settingsRaw as any).schemaMarkup).trim()
    : "";

  // Strip wrapping <script> tags if user pasted full HTML snippet
  const cleanSchema = rawSchema.startsWith("<script")
    ? rawSchema.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "").trim()
    : rawSchema;

  // Serialize for client components (removes Mongoose internals)
  const services = JSON.parse(JSON.stringify(servicesRaw));
  const blogs = JSON.parse(JSON.stringify(blogsRaw));

  return (
    <main>
      {cleanSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: cleanSchema }}
        />
      )}
      <Navbar />
      <Hero images={heroImages} />
      <About />
      <ServicesSSR services={services} />
      <IndustriesWeServe />
      <WhyChooseUs />
      <CtaBanner />
      <OurClients />
      <Gallery />
      <BlogsSSR posts={blogs} />
      <Testimonials />
      <Faq faqs={faqs} />
      <ContactForm />
      <Footer />
    </main>
  );
}
