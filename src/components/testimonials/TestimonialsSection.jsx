import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Quote, Eye, X } from "lucide-react";
import { SiteImage, Text, useContent } from "@/content/ContentContext";
import { youTubeId } from "@/content/format";

const StarRating = ({ rating }) => {
  return (
    <div className="flex justify-center gap-1 mb-4">
      {[...Array(5)].map((_, index) => (
        <Star
          key={index}
          className="h-5 w-5 text-gold"
          style={{ fill: index < rating ? 'var(--gold)' : 'transparent', stroke: index < rating ? 'var(--gold)' : '#D1D5DB' }}
        />
      ))}
    </div>
  );
};

export default function TestimonialsSection() {
  const { content, ui } = useContent();
  const [activeVideo, setActiveVideo] = useState(null);

  return (
    <section id="testimonials" className="py-12 sm:py-16 lg:py-20 bg-[#f5f3ee]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 sm:mb-16">
          <Text path="testimonials.title" as="h2" className="text-3xl sm:text-4xl md:text-5xl font-bold text-black mb-4 sm:mb-6" />
          <div className="w-16 sm:w-24 h-1 gold-gradient rounded-full mx-auto mb-6 sm:mb-8"></div>
          <Text path="testimonials.subtitle" as="p" className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto px-4" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          {content.testimonials.items.map((testimonial, index) => {
            const path = `testimonials.items.${index}`;
            return (
              <Card 
                key={testimonial.id ?? index}
                className="group relative hover:shadow-gold transition-all duration-300 border-0 bg-[#faf7f3] hover:transform hover:scale-105"
              >
                {ui && <ui.ItemTools path="testimonials.items" index={index} label={testimonial.name} />}
                <CardContent className="p-6 text-center relative">
                  <div className="absolute top-4 right-4 opacity-20">
                    <Quote className="h-8 w-8 text-gold" />
                  </div>
                  
                  {testimonial.image && (
                    <div className="flex justify-center mb-4">
                      <SiteImage
                        src={testimonial.image}
                        alt={testimonial.name}
                        className="w-20 h-20 rounded-full object-cover object-top border-2 border-gold shadow-md"
                      />
                    </div>
                  )}
                  {ui && (
                    <div className="flex flex-wrap justify-center gap-2 mb-4">
                      <ui.ImageButton path={`${path}.image`} label={testimonial.image ? "החלפת תמונה" : "הוספת תמונה"} maxSize={160} square removable />
                      <ui.EditButton label="סרטון" fields={[{ path: `${path}.videoUrl`, label: "קישור לסרטון ביוטיוב (אפשר להשאיר ריק)", type: "youtube", optional: true }]} />
                    </div>
                  )}

                  <div className="mb-4">
                    <Text path={`${path}.name`} as="h3" className="text-lg sm:text-xl font-semibold text-black mb-3 group-hover:text-gold transition-colors" />
                    {ui ? <ui.Stars path={`${path}.rating`} /> : <StarRating rating={testimonial.rating} />}
                  </div>
                  
                  <p className="text-gray-600 leading-relaxed text-sm sm:text-base italic">
                    "<Text path={`${path}.testimonial`} multiline />"
                  </p>
                  
                  {testimonial.videoUrl && !ui && (
                    <div className="mt-4 flex justify-center">
                      <button
                        onClick={() => setActiveVideo(testimonial.videoUrl)}
                        className="flex items-center gap-2 bg-black text-gold border border-gold/40 rounded-full px-6 py-2 text-sm font-semibold transition-all duration-300 transform hover:scale-110 select-none"
                      >
                        <Eye className="h-4 w-4" />
                        להצצה
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
          {ui && (
            <ui.AddTile
              path="testimonials.items"
              label="הוספת המלצה"
              item={{ name: "שם הלקוח", rating: 5, testimonial: "כתבו כאן את ההמלצה", image: null, videoUrl: null }}
              first
            />
          )}
        </div>

        <div className="text-center mt-12">
          <div className="inline-flex flex-col items-center gap-3 bg-[#faf7f3] rounded-full px-6 py-4 border border-gold/20 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex">
                {[...Array(5)].map((_, index) => (
                  <Star key={index} className="h-5 w-5 text-gold fill-gold" />
                ))}
              </div>
              <Text path="testimonials.rating" className="text-lg font-semibold text-black" />
            </div>
            <Text path="testimonials.ratingNote" className="text-gray-500" />
            <a
              href="https://search.google.com/local/writereview?placeid=ChIJNyE74RQrAxUR0h4p5gH2KOw"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full bg-gold px-5 py-2 text-sm font-semibold text-black transition-all duration-300 hover:bg-gold-dark"
            >
              כתבו לנו ביקורת ב-Google
            </a>
          </div>
        </div>
      </div>

      {activeVideo && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="relative w-full max-w-2xl aspect-video rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveVideo(null)}
              className="absolute top-3 left-3 z-10 bg-black/60 text-white rounded-full p-1 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
              <a
                href={activeVideo}
                target="_blank"
                rel="noreferrer"
                className="bg-black/60 text-white rounded-full px-3 py-1 text-sm font-medium"
              >
                פתח ביוטיוב
              </a>
            </div>
            <iframe
              src={`https://www.youtube.com/embed/${youTubeId(activeVideo)}?autoplay=1&rel=0&playsinline=1`}
              className="w-full h-full"
              width="100%"
              height="100%"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </section>
  );
}