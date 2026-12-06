import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Plus, Search, ShoppingBag } from 'lucide-react';
import { BakeryConfig, MenuCategory, MenuItem } from '../types/bakery';
import { CulinaryVideoPlayer } from './CulinaryVideoPlayer';
import { ResilientImage } from './ResilientImage';
import { CanvaText } from './CanvaMotion';

interface MenuCatalogSectionProps {
  config: BakeryConfig;
  items: MenuItem[];
  onAddToCart: (item: MenuItem) => void;
  onQuickWhatsAppItem: (item: MenuItem) => void;
}

const CATEGORIES: MenuCategory[] = [
  'Todos',
  'Pães',
  'Bolos & Folhados',
  'Café Regional',
  'Salgados e Sucos variados',
  'Sobremesa',
];

export const MenuCatalogSection: React.FC<MenuCatalogSectionProps> = ({
  config,
  items,
  onAddToCart,
  onQuickWhatsAppItem,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Todos' || item.category === selectedCategory;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [items, selectedCategory, searchQuery]);

  const handleAdd = (item: MenuItem) => {
    onAddToCart(item);
    setJustAddedId(item.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === item.id ? null : curr));
    }, 1200);
  };

  return (
    <section
      id="cardapio"
      className="relative z-10 py-16 sm:py-24 border-b border-stone-200 dark:border-white/10"
    >
      <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <CanvaText
              as="p"
              text="Catálogo & Cardápio"
              variant="deslocar"
              mode="ambos"
              trigger="scroll"
              className="text-xs font-semibold tracking-wide mb-2"
              style={{ color: config.accentColor }}
            />
            <CanvaText
              as="h2"
              text="Seleção da Casa"
              variant="subir"
              mode="entrando"
              trigger="scroll"
              repeat={true}
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-stone-900 dark:text-[#F5F2EB] text-balance"
            />
          </div>

          <div className="w-full lg:w-80 relative">
            <label htmlFor="menu-search" className="sr-only">
              Buscar no cardápio
            </label>
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar pães, bolos, café..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-md text-sm bg-white dark:bg-[#181614] border border-stone-300 dark:border-white/10 text-stone-900 dark:text-[#F5F2EB] placeholder:text-stone-400 focus:outline-none focus:border-[#D99B38]"
            />
          </div>
        </div>

        {/* Interactive Category Segmented Filter Tabs */}
        <div
          role="tablist"
          aria-label="Categorias do cardápio"
          className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-10"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                data-canva-btn="pop shine color-shift"
                data-anim-trigger="mount"
                style={
                  active
                    ? { backgroundColor: config.accentColor, color: '#11100F' }
                    : undefined
                }
                className={`px-4 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'font-semibold shadow-sm'
                    : 'bg-stone-200/70 dark:bg-[#1A1816] text-stone-700 dark:text-[#A8A29E] hover:text-stone-950 dark:hover:text-[#F5F2EB] border border-stone-300/60 dark:border-white/10'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#181614] p-12 text-center">
            <p className="font-display text-2xl text-stone-900 dark:text-[#F5F2EB] mb-2">
              Nenhum item encontrado
            </p>
            <p className="text-sm text-stone-500 dark:text-[#A8A29E] mb-6">
              Tente limpar a busca ou selecionar outra categoria do cardápio.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Todos');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-md text-sm font-medium border border-stone-300 dark:border-white/15 text-stone-800 dark:text-[#F5F2EB] cursor-pointer"
            >
              Ver todo o cardápio
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item, idx) => {
              const isJustAdded = justAddedId === item.id;
              const showVideo = Boolean(item.videoUrl);
              return (
                <motion.article
                  key={`${selectedCategory}-${item.id}`}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={
                    prefersReducedMotion
                      ? undefined
                      : { y: -2, transition: { duration: 0.2, ease: 'easeOut' } }
                  }
                  viewport={{ once: true, amount: 0.18 }}
                  transition={{
                    duration: 0.65,
                    delay: prefersReducedMotion ? 0 : (idx % 3) * 0.1,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group flex flex-col rounded-xl overflow-hidden bg-white/92 dark:bg-[#141210]/80 backdrop-blur-md border border-stone-200 dark:border-white/12 shadow-lg"
                >
                  {/* 16:9 Full-frame Imagery / Video */}
                  <div className="relative aspect-video w-full overflow-hidden bg-[#141210]">
                    {showVideo && item.videoUrl ? (
                      <CulinaryVideoPlayer
                        src={item.videoUrl}
                        poster={item.image}
                        title={item.name}
                        accentColor={config.accentColor}
                        controlsPosition="bottom"
                        disableAudio={Boolean(item.muteAudio)}
                        customAudioText={item.customAudioText}
                        customAudioVoice={item.customAudioVoice}
                        videoClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <>
                        {item.backdropImage && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none overflow-hidden"
                          >
                            <img
                              src={item.backdropImage}
                              alt=""
                              loading="lazy"
                              className={
                                item.backdropStyle === 'crisp'
                                  ? 'w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]'
                                  : 'w-full h-full object-cover object-center scale-110 blur-[2px] brightness-[0.72] transition-transform duration-500 group-hover:scale-[1.13]'
                              }
                            />
                            {item.backdropStyle !== 'crisp' && (
                              <div className="absolute inset-0 bg-black/20" />
                            )}
                          </div>
                        )}
                        <ResilientImage
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className={`relative z-10 w-full h-full ${
                            item.imageFit === 'contain'
                              ? 'object-contain'
                              : 'object-cover'
                          } ${item.imagePosition ?? 'object-center'} ${
                            item.backdropImage
                              ? 'drop-shadow-[0_10px_24px_rgba(0,0,0,0.65)]'
                              : ''
                          } transition-transform duration-500 group-hover:scale-[1.03]`}
                          fallbackTitle={item.name}
                        />
                      </>
                    )}
                  </div>

                  {/* Card Body with Identical Field Order */}
                  <div className="p-6 flex flex-col flex-1">
                    {/* Zero-pill quiet metadata */}
                    <p className="text-xs text-stone-500 dark:text-[#A8A29E] mb-2">
                      <span>{item.category}</span>
                      {item.unitLabel && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">
                            ·
                          </span>
                          <span>{item.unitLabel}</span>
                        </>
                      )}
                    </p>

                    <CanvaText
                      as="h3"
                      text={item.name}
                      variant="mesclar"
                      mode="entrando"
                      granularity="word"
                      trigger="scroll"
                      staggerMs={20}
                      className={`font-display text-2xl ${
                        item.boldTitle ? 'font-bold' : 'font-semibold'
                      } text-stone-900 dark:text-[#F5F2EB] mb-2`}
                    />

                    <p className="text-sm text-stone-600 dark:text-[#A8A29E] leading-relaxed mb-6 flex-1">
                      {item.description}
                    </p>

                    {/* Footer Animation & Actions */}
                    <div className="pt-4 border-t border-stone-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {item.footerPricesOnSled ? (
                          <div className="relative inline-block shrink-0">
                            <img
                              src={item.santaSledImage || '/papai-noel-treno-cafe.gif'}
                              alt=""
                              aria-hidden="true"
                              width={228}
                              height={126}
                              className="h-[66px] sm:h-[86px] w-auto bg-transparent object-contain pointer-events-none select-none"
                            />
                            {item.footerPriceOptions && item.footerPriceOptions.length > 0 && (
                              <div
                                className={`absolute left-[2%] ${
                                  item.footerPriceOptions.length >= 3
                                    ? 'bottom-[32%] gap-0'
                                    : 'bottom-[34%] gap-0.5'
                                } w-[50%] flex flex-col items-center justify-end leading-none pointer-events-none select-none`}
                              >
                                {item.footerPriceOptions.map((option) => (
                                  <div
                                    key={`${option.label}-${option.price}`}
                                    className={`flex items-baseline justify-center gap-1 whitespace-nowrap font-mono-tabular ${
                                      item.footerPriceOptions!.length >= 3
                                        ? 'text-[9px] sm:text-[11px] leading-[1.08]'
                                        : item.footerPriceOptions!.length === 1
                                          ? 'text-[11px] sm:text-[14px]'
                                          : 'text-[10.5px] sm:text-[13px]'
                                    } font-bold text-stone-900 dark:text-[#F5F2EB]`}
                                  >
                                    {option.label && (
                                      <span className="text-[10px] sm:text-[12px] font-semibold text-stone-600 dark:text-[#D6D1C7]">
                                        {option.label}
                                      </span>
                                    )}
                                    <span>{option.price}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <>
                            <img
                              src={item.santaSledImage || '/papai-noel-miniatura.gif'}
                              alt=""
                              aria-hidden="true"
                              width={180}
                              height={120}
                              className="h-[40px] sm:h-[55px] w-auto shrink-0 bg-transparent object-contain pointer-events-none select-none"
                            />
                            {item.footerPriceOptions && item.footerPriceOptions.length > 0 ? (
                              <div className="flex items-center gap-2.5 min-w-0">
                                {item.footerPriceOptions.map((option) => (
                                  <div
                                    key={`${option.label}-${option.price}`}
                                    className="flex flex-col leading-tight min-w-0"
                                  >
                                    <span className="text-[11px] font-medium text-stone-500 dark:text-[#A8A29E] whitespace-nowrap">
                                      {option.label}
                                    </span>
                                    <span className="font-mono-tabular text-sm font-semibold text-stone-900 dark:text-[#F5F2EB] whitespace-nowrap">
                                      {option.price}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              item.showFooterPrice &&
                              (item.unitLabel || item.price) && (
                                <div className="flex flex-col leading-tight min-w-0">
                                  {item.unitLabel && (
                                    <span className="text-[11px] font-medium text-stone-500 dark:text-[#A8A29E] whitespace-nowrap">
                                      {item.unitLabel}
                                    </span>
                                  )}
                                  {item.price && (
                                    <span className="font-mono-tabular text-sm font-semibold text-stone-900 dark:text-[#F5F2EB] whitespace-nowrap">
                                      {item.price}
                                    </span>
                                  )}
                                </div>
                              )
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAdd(item)}
                          data-canva-btn="slide-up shine pop color-shift"
                          data-anim-mode="entrando"
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md text-xs font-medium border border-stone-300 dark:border-white/15 text-stone-800 dark:text-[#F5F2EB] hover:bg-stone-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {isJustAdded ? 'Adicionado' : 'Adicionar'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onQuickWhatsAppItem(item)}
                          data-canva-btn="slide-up shine pop particles magnetic color-shift"
                          data-anim-mode="entrando"
                          style={{ backgroundColor: config.accentColor }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md text-xs font-semibold text-[#11100F] hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Pedir
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
