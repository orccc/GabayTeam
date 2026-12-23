import React from "react";
import HeroSection from "../components/hero/HeroSection";
import ServicesGrid from "../components/services/ServicesGrid";
import WorkGallery from "../components/gallery/WorkGallery";
import AboutSection from "../components/about/AboutSection";
import TestimonialsSection from "../components/testimonials/TestimonialsSection";
import ContactSection from "../components/contact/ContactSection";

// הטקסטים, התמונות והרשימות של כל החלקים: src/content/defaults.js, ומעליהם מה שפורסם מהעורך (/edit)
export default function Home() {
  return (
    <div className="min-h-screen">
      <HeroSection />
      <ServicesGrid />
      <WorkGallery />
      <AboutSection />
      <TestimonialsSection />
      <ContactSection />
    </div>
  );
}
