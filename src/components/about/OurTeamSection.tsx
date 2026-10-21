import logoIcon3d from "@/assets/logo-icon-3d.png";
import teamHeroBar from "@/assets/team-hero-bar.png";
import { useTranslation } from "@/i18n/LanguageContext";
import { teamProfiles } from "./teamProfiles";

export function OurTeamSection() {
  const { lang } = useTranslation();

  return (
    <section id="team" className="py-12 md:py-16 bg-[#f2f4f5]" style={{ scrollMarginTop: "80px" }}>
      <div className="relative mb-8 md:mb-10 h-[90px] md:h-[120px] overflow-hidden">
        <img src={teamHeroBar} alt="" className="absolute inset-0 w-full h-full object-cover" aria-hidden="true" />
        <div className="absolute inset-0 flex items-center justify-center">
          <img
            src={logoIcon3d}
            alt="Global Paro"
            className="object-contain shrink-0 -mr-1"
            style={{ width: "clamp(3.5rem, 7vw, 7rem)", height: "clamp(3.5rem, 7vw, 7rem)" }}
          />
          <h2 className="font-black tracking-tight leading-none whitespace-nowrap" style={{ fontSize: "clamp(2.4rem, 4.8vw, 4.2rem)" }}>
            <strong className="font-black" style={{ color: "#015779" }}>ur </strong>
            <strong className="font-black" style={{ color: "#03989E" }}>TEAM</strong>
          </h2>
        </div>
      </div>

      <div className="container max-w-[1400px] mx-auto px-4 md:px-6">
        <div className="relative">
          {/* Gradient band behind the photos, only when all 8 members fit on one row */}
          <div
            className="hidden xl:block absolute inset-x-0 bottom-0 top-[88px] rounded-sm"
            style={{ background: "linear-gradient(90deg, #4b69a2 0%, #4e7ba8 50%, #57a8b1 100%)" }}
            aria-hidden="true"
          />

          <div className="relative grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-x-3 gap-y-8 xl:px-3 xl:pb-3">
            {teamProfiles.map((member) => {
              const title = lang === "id" ? member.title.id : member.title.en;
              const subtitle = lang === "id" ? member.subtitle.id : member.subtitle.en;
              const description = lang === "id" ? member.description.id : member.description.en;

              return (
                <article key={member.id} className="flex flex-col h-full">
                  <div className="flex justify-center">
                    <img
                      src={member.photo}
                      alt={member.name}
                      className="w-[112px] h-[112px] md:w-[104px] md:h-[104px] rounded-full object-cover border-4 bg-white"
                      style={{ borderColor: "#03989E" }}
                    />
                  </div>

                  <div className="bg-white text-center px-2 py-3 mt-3 min-h-[92px] flex flex-col justify-center">
                    <h3 className="font-bold leading-tight text-sm underline text-[#015779]">{member.name}</h3>
                    <p className="text-xs leading-snug mt-1 text-[#015779]">{title}</p>
                    {subtitle && <p className="text-xs leading-snug text-[#015779]">{subtitle}</p>}
                  </div>

                  <div
                    className="flex-1 px-3 py-3 text-white text-xs leading-relaxed whitespace-pre-line xl:bg-none"
                    style={{ background: "linear-gradient(135deg, #4b69a2 0%, #57a8b1 100%)" }}
                  >
                    {description}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      <div className="h-11 flex items-center justify-center mt-6 w-full" style={{ backgroundColor: "#015779" }}>
        <span className="text-white text-sm md:text-lg font-medium">www.GlobalParo.com</span>
      </div>
    </section>
  );
}
