import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Phone, 
  MessageCircle, 
  Instagram, 
  Facebook, 
  Music,
  MapPin,
  Clock
} from "lucide-react";
import { Text, useContent } from "@/content/ContentContext";
import { phoneDigits, phoneInternational } from "@/content/format";

// האייקון והצבע של כל דרך התקשרות. הטקסטים והקישורים בתוכן (contact.methods), לפי אותו id.
const methodStyles = {
  phone: { icon: Phone, color: "from-green-500 to-green-600" },
  whatsapp: { icon: MessageCircle, color: "from-green-400 to-green-500" },
  instagram: { icon: Instagram, color: "from-pink-500 to-purple-600" },
  facebook: { icon: Facebook, color: "from-blue-600 to-blue-700" },
  tiktok: { icon: Music, color: "from-black to-gray-800" },
};

// הטלפון והוואטסאפ נגזרים ממספר הטלפון של האתר, כדי שיהיה מקום אחד לשנות אותו
function methodLink(method, phone) {
  if (method.id === "phone") return { href: `tel:${phoneDigits(phone)}`, action: phoneDigits(phone) };
  if (method.id === "whatsapp") return { href: `https://wa.me/${phoneInternational(phone)}` };
  return { href: method.href };
}

export default function ContactSection() {
  const { content, ui } = useContent();

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#f5f3ee] text-black">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 sm:mb-16">
          <Text path="contact.title" as="h2" className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6" />
          <div className="w-16 sm:w-24 h-1 gold-gradient rounded-full mx-auto mb-6 sm:mb-8"></div>
          <Text path="contact.subtitle" as="p" className="text-lg sm:text-xl text-gray-700 max-w-2xl mx-auto px-4" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6 mb-12 sm:mb-16">
          {content.contact.methods.map((method, index) => {
            const { icon: Icon, color } = methodStyles[method.id];
            const { href, action } = methodLink(method, content.phone);
            const path = `contact.methods.${index}`;
            const usesPhone = method.id === "phone" || method.id === "whatsapp";
            return (
              <Card key={method.id} className="group relative bg-[#faf7f3] border-gold/20 hover:border-gold/60 transition-all duration-300 hover:shadow-gold">
                {ui && <ui.ItemTools path="contact.methods" index={index} label={method.title} />}
                <CardContent className="p-4 sm:p-6 text-center">
                  <div className={`w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 rounded-full bg-gradient-to-br ${color} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                  </div>
                  <Text path={`${path}.title`} as="h3" className="text-lg sm:text-xl font-semibold mb-2 group-hover:text-gold transition-colors" />
                  <Text path={`${path}.subtitle`} as="p" className="text-gray-600 text-sm mb-2 sm:mb-3" />
                  <Text path={`${path}.description`} as="p" className="text-gray-700 text-xs mb-3 sm:mb-4" />
                  <Button 
                    asChild
                    className="w-full bg-gold hover:bg-gold-dark text-black font-semibold transition-all duration-300 text-sm sm:text-base"
                  >
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {action ?? <Text path={`${path}.action`} />}
                    </a>
                  </Button>
                  {ui && (
                    <ui.EditButton
                      className="mt-3"
                      label={usesPhone ? "שינוי המספר" : "שינוי הקישור"}
                      fields={[
                        usesPhone
                          ? { path: "phone", label: "מספר הטלפון (משתנה בכל האתר, גם בוואטסאפ)", type: "phone" }
                          : { path: `${path}.href`, label: `הקישור לעמוד ה${method.title}`, type: "url" },
                      ]}
                    />
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <Card className="bg-[#faf7f3] border-gold/20">
            <CardContent className="p-4 sm:p-6 text-center">
              <MapPin className="h-6 w-6 sm:h-8 sm:w-8 text-gold mx-auto mb-3 sm:mb-4" />
              <Text path="contact.areaTitle" as="h3" className="text-lg sm:text-xl font-semibold mb-2 text-black" />
              <Text path="contact.area" as="p" multiline className="text-gray-700 text-sm sm:text-base" />
            </CardContent>
          </Card>

          <Card className="bg-[#faf7f3] border-gold/20">
            <CardContent className="p-4 sm:p-6 text-center">
              <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-gold mx-auto mb-3 sm:mb-4" />
              <Text path="contact.hoursTitle" as="h3" className="text-lg sm:text-xl font-semibold mb-2 text-black" />
              <Text path="contact.hours" as="p" multiline className="text-gray-700 text-sm sm:text-base" />
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}