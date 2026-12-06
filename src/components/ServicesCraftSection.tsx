import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { BakeryConfig } from '../types/bakery';
import { CanvaText } from './CanvaMotion';

interface ServicesCraftSectionProps {
  config: BakeryConfig;
}

const CRAFT_PILLARS = [
  {
    index: '01.',
    title: 'Fornadas Diárias e Fermentação Cuidada',
    description:
      'Pães assados em ritmo contínuo para garantir casca crocante, miolo macio e frescor real do balcão à sua mesa.',
  },
  {
    index: '02.',
    title: 'Sabores Regionais de Manaus',
    description:
      'Receitas tradicionais que valorizam o paladar amazônico, como bolo de macaxeira, tapioca preparada na hora e café fresco.',
  },
  {
    index: '03.',
    title: 'Encomendas Diretas pelo WhatsApp',
    description:
      'Atendimento ágil para pedidos do dia a dia, cestas de café da manhã, lanches em família e eventos corporativos.',
  },
];

export const ServicesCraftSection: React.FC<ServicesCraftSectionProps> = ({ config }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="relative z-10 py-16 sm:py-24 border-b border-stone-200 dark:border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Editorial Numbered Services List */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <CanvaText
              as="p"
              text="Essência & Serviços"
              variant="deslocar"
              mode="ambos"
              trigger="scroll"
              className="text-xs font-semibold tracking-wide mb-3"
              style={{ color: config.accentColor }}
            />
            <CanvaText
              as="h2"
              text="Tradição saborosa da melhor padaria do São Jorge, Amazonas, Brasil."
              variant="subir"
              mode="entrando"
              trigger="scroll"
              repeat={true}
              className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-[#F5F2EB] text-balance mb-4"
            />
            <CanvaText
              as="p"
              text={config.storyDescription}
              variant="mesclar"
              mode="entrando"
              granularity="word"
              trigger="scroll"
              className="text-base text-stone-700 dark:text-[#D6D1C7] leading-relaxed mb-10 max-w-[60ch]"
            />

            <div className="divide-y divide-stone-200 dark:divide-white/15 border-y border-stone-200 dark:border-white/15">
              {CRAFT_PILLARS.map((pillar, idx) => (
                <motion.div
                  key={pillar.index}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
                >
                  <span
                    className="sm:col-span-2 font-mono-tabular text-sm font-medium"
                    style={{ color: config.accentColor }}
                  >
                    {pillar.index}
                  </span>
                  <div className="sm:col-span-10">
                    <CanvaText
                      as="h3"
                      text={pillar.title}
                      variant="subir"
                      mode="entrando"
                      trigger="scroll"
                      delayMs={idx * 70}
                      className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F5F2EB] mb-1.5"
                    />
                    <p className="text-sm sm:text-base text-stone-700 dark:text-[#D6D1C7] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
