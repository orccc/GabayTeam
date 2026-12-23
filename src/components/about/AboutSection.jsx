import React from "react";
import { SiteImage, Text, useContent } from "@/content/ContentContext";

export default function AboutSection() {
  const { content, ui } = useContent();

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#f5f3ee]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 sm:mb-16">
          <Text path="about.title" as="h2" className="text-3xl sm:text-4xl md:text-5xl font-bold text-black mb-4 sm:mb-6" />
          <div className="w-16 sm:w-24 h-1 gold-gradient rounded-full mx-auto mb-6 sm:mb-8"></div>
          <Text path="about.subtitle" as="p" className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto px-4" />
        </div>

        <div className="grid gap-8 lg:grid-cols-2 items-center">
          <div className="relative rounded-3xl overflow-hidden shadow-xl">
            <SiteImage
              src={content.images.about}
              alt="אליהו גבאי" 
              className="w-full h-full object-cover min-h-[320px]"
            />
            {ui && <ui.ImageButton path="images.about" label="החלפת תמונה" maxSize={1200} className="absolute top-4 right-4" />}
          </div>

          <div className="text-gray-700 leading-relaxed space-y-6 text-base sm:text-lg">
            {content.about.paragraphs.map((paragraph, index) => (
              <div key={paragraph.id} className="relative">
                <Text path={`about.paragraphs.${index}.text`} as="p" multiline />
                {ui && <ui.ItemTools path="about.paragraphs" index={index} label="הפסקה" />}
              </div>
            ))}
            {ui && <ui.AddTile path="about.paragraphs" label="הוספת פסקה" item={{ text: "כתבו כאן פסקה חדשה" }} compact />}
          </div>
        </div>
      </div>
    </section>
  );
}
