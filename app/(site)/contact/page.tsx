import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { SectionType } from "@prisma/client";
import { getSiteSettings } from "@/lib/data/settings";
import { ContactSection } from "@/components/site/sections/ContactSection";
import type { ContactContent } from "@/lib/types/sections";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: `Contact | ${settings.firmName}`,
    description: `Get in touch with ${settings.firmName}.`,
  };
}

export default async function ContactPage() {
  const [section, settings] = await Promise.all([
    prisma.pageSection.findUnique({
      where: { page_type: { page: "home", type: SectionType.CONTACT } },
    }),
    getSiteSettings(),
  ]);

  const content = (section?.content as ContactContent) || {
    heading: "Get in Touch",
    description: "Share your requirement and our team will get back to you shortly.",
  };

  return (
    <div className="pt-10">
      <ContactSection content={content} />
      {settings.googleMapsEmbed && (
        <div className="mx-auto max-w-7xl px-6 pb-24 lg:px-8">
          {/* <iframe
            src={settings.googleMapsEmbed}
            className="h-96 w-full rounded-2xl border border-border"
            loading="lazy"
            title="Location map"
          /> */}
          <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3577.2445800709534!2d73.02777640000001!3d26.2861701!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39418d92ad1b8c3d%3A0xe950146f4cc53b42!2sKankariya%20and%20Associates!5e0!3m2!1sen!2sin!4v1794462361798!5m2!1sen!2sin" width="600" height="450" className="h-96 w-full rounded-2xl border border-border" loading="lazy" title="Location map"/> 
        </div>
      )}
    </div>
  );
}
