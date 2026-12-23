import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PlayCircle, Shield } from "lucide-react";
import { SiteImage, Text, useContent, useImageSource } from "@/content/ContentContext";
import { youTubeId } from "@/content/format";

export default function HeroSection() {
  const { content, ui } = useContent();
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const background = useImageSource(content.images.heroBg);
  const videoId = youTubeId(content.videoUrl);

  const playButtonClass =
    "bg-gold hover:bg-gold-dark text-black font-bold px-6 sm:px-10 py-4 sm:py-5 rounded-full shadow-2xl transition-all duration-300 transform hover:scale-110 text-base sm:text-lg";
  const playButtonLabel = (
    <>
      <PlayCircle className="h-6 w-6 sm:h-7 sm:w-7 ml-2" />
      <Text path="hero.videoButton" />
    </>
  );

  return (
    <section className="relative min-h-screen overflow-hidden flex items-center justify-center bg-[#f5f3ee]">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: background && `url('${background}')`,
        }}
      />
      
      {/* Warm overlay to keep the premium neutral feel */}
      <div className="absolute inset-0 bg-[#171310]/60"></div>
      
      <div className="absolute inset-0 bg-gradient-to-t from-[#171310]/85 via-[#171310]/45 to-[#171310]/60"></div>

      <div className="relative z-10 container mx-auto px-4 py-6 sm:py-8">
        {ui && <ui.ImageButton path="images.heroBg" label="החלפת תמונת הרקע" maxSize={1920} className="justify-center mb-5" />}
        {/* Main Content */}
        <div className="flex flex-col gap-8 sm:gap-12">
          {/* Top - Title */}
          <div className="text-center animate-fade-in">
             <div className="flex justify-center items-center mb-6">
                <Badge variant="outline" className="border-gold text-gold bg-black/30 backdrop-blur-sm px-4 py-2 text-sm sm:text-base">
                  <Shield className="h-4 w-4 sm:h-5 sm:w-5 ml-2" />
                  <Text path="hero.badge" />
                </Badge>
              </div>
            <Text
              path="hero.title"
              as="h1"
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-4 sm:mb-6 leading-tight text-shadow-lg"
            />
            <div className="w-20 sm:w-32 h-1 gold-gradient rounded-full mx-auto mb-6 sm:mb-8"></div>
            <Text path="hero.subtitle" as="p" className="text-xl sm:text-2xl text-gold font-medium mb-8" />
          </div>

          {/* Video Section */}
          <div className="animate-slide-up mb-8">
            <Card className="bg-[#201b18]/60 backdrop-blur-md border-gold/30 overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
              <CardContent className="p-0">
                <div className="relative aspect-video">
                  {!isVideoPlaying ? (
                    <div className="relative h-full">
                      <SiteImage
                        src={content.images.heroPoster}
                        alt="תמונה מקדימה של הסרטון"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        {videoId && !ui && (
                          <Button onClick={() => setIsVideoPlaying(true)} className={playButtonClass}>
                            {playButtonLabel}
                          </Button>
                        )}
                        {ui && (
                          <Button asChild className={playButtonClass}>
                            <div>{playButtonLabel}</div>
                          </Button>
                        )}
                      </div>
                      {ui && (
                        <div className="absolute top-3 right-3 flex flex-wrap gap-2">
                          <ui.ImageButton path="images.heroPoster" label="החלפת תמונה" maxSize={1280} />
                          <ui.EditButton
                            label="קישור לסרטון"
                            fields={[{ path: "videoUrl", label: "קישור לסרטון ביוטיוב", type: "youtube" }]}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <iframe 
                      className="w-full h-full"
                      src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
                      title="סרטון עבודות"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Services Content */}
          <div className="animate-fade-in">
            <div className="bg-[#f3ebdf]/10 backdrop-blur-md rounded-xl p-5 sm:p-7 border border-gold/30 hover:border-gold/60 transition-all duration-300 shadow-xl">
              <Text path="hero.boxTitle" as="h3" className="text-xl sm:text-2xl font-bold text-gold mb-3 sm:mb-4" />
              <Text path="hero.boxText" as="p" className="text-gray-200 leading-relaxed text-base sm:text-lg mb-4" />
              <div className="space-y-2 text-gray-200 leading-relaxed text-base sm:text-lg">
                {content.hero.areas.map((area, index) => (
                  <p key={area.id}>
                    <Text path={`hero.areas.${index}.title`} className="font-semibold text-gold" />
                    <br />
                    <Text path={`hero.areas.${index}.text`} />
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
