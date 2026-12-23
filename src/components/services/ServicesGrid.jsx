import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Text, useContent } from "@/content/ContentContext";
import { serviceIcons } from "./icons";

export default function ServicesGrid() {
  const { content, ui } = useContent();

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#f5f3ee]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 sm:mb-16">
          <Text path="services.title" as="h2" className="text-3xl sm:text-4xl md:text-5xl font-bold text-black mb-4 sm:mb-6" />
          <div className="w-16 sm:w-24 h-1 gold-gradient rounded-full mx-auto mb-6 sm:mb-8"></div>
          <Text path="services.subtitle" as="p" className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto px-4" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {content.services.items.map((service, index) => {
            const Icon = serviceIcons[service.icon] ?? serviceIcons.Hammer;
            const path = `services.items.${index}`;
            return (
              <Card 
                key={service.id}
                className="group relative hover:shadow-gold transition-all duration-300 border-0 bg-[#faf7f3] hover:transform hover:scale-105"
              >
                {ui && <ui.ItemTools path="services.items" index={index} label={service.title} />}
                <CardContent className="p-4 sm:p-6 text-center">
                  <div className={`relative w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 rounded-full bg-gradient-to-br ${index % 2 ? "from-gold-dark to-gold" : "from-gold to-gold-light"} flex items-center justify-center group-hover:rotate-6 transition-transform duration-300`}>
                    <Icon className="h-6 w-6 sm:h-8 sm:w-8 text-black" />
                    {ui && <ui.IconPicker path={`${path}.icon`} icons={serviceIcons} />}
                  </div>
                  <Text path={`${path}.title`} as="h3" className="text-lg sm:text-xl font-semibold text-black mb-2 sm:mb-3 group-hover:text-gold transition-colors" />
                  <Text path={`${path}.description`} as="p" className="text-gray-600 leading-relaxed text-sm sm:text-base" />
                </CardContent>
              </Card>
            );
          })}
          {ui && (
            <ui.AddTile
              path="services.items"
              label="הוספת שירות"
              item={{ icon: "Hammer", title: "שירות חדש", description: "כתבו כאן תיאור קצר של השירות" }}
            />
          )}
        </div>
      </div>
    </section>
  );
}
