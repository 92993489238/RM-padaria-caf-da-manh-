/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_BAKERY_CONFIG,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_MENU_ITEMS,
  DEFAULT_TESTIMONIALS,
} from './data/defaultBakeryData';
import {
  BakeryConfig,
  CartEntry,
  MenuItem,
  TestimonialItem,
} from './types/bakery';
import { Navbar } from './components/Navbar';
import { GlobalVideoBackground } from './components/GlobalVideoBackground';
import { HeroSection } from './components/HeroSection';
import { ServicesCraftSection } from './components/ServicesCraftSection';
import { MenuCatalogSection } from './components/MenuCatalogSection';
import { CinematicGallerySection } from './components/CinematicGallerySection';
import { PromotionsSection } from './components/PromotionsSection';
import { LocationMapSection } from './components/LocationMapSection';
import { Footer } from './components/Footer';
import { WhatsAppOrderDrawer } from './components/WhatsAppOrderDrawer';
import { SiteCustomizerDrawer } from './components/SiteCustomizerDrawer';
import { CanvaMotionInitializer } from './components/CanvaMotion';
import { getItemOrderOptions, normalizeBRLPrice } from './utils/orderPricing';

const STORAGE_KEYS = {
  config: 'mei_siteam_padaria_gosto_config_v1',
  menu: 'mei_siteam_padaria_gosto_menu_v1',
  testimonials: 'mei_siteam_padaria_gosto_reviews_v1',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [config, setConfig] = useState<BakeryConfig>(() => {
    const stored = loadStored(STORAGE_KEYS.config, DEFAULT_BAKERY_CONFIG);
    const previousDefaultHeadlines = [
      'Da massa descansada ao calor do forno de pedra.',
      'A melhor culinária do café da manhã em Manaus',
    ];
    return {
      ...DEFAULT_BAKERY_CONFIG,
      ...stored,
      whatsappNumber: stored.whatsappNumber || DEFAULT_BAKERY_CONFIG.whatsappNumber,
      logoUrl: stored.logoUrl || DEFAULT_BAKERY_CONFIG.logoUrl,
      storyHeadline:
        !stored.storyHeadline ||
        previousDefaultHeadlines.includes(stored.storyHeadline)
          ? DEFAULT_BAKERY_CONFIG.storyHeadline
          : stored.storyHeadline,
    };
  });
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => {
    const stored = loadStored(STORAGE_KEYS.menu, DEFAULT_MENU_ITEMS);
    const oldFirstImages = [
      '/src/assets/images/menu_paes_artesanais_1794763142635.jpg',
      '/assets/aistudio/__Cozy_Coffee_Date_cadc07f6.jpg',
      '/assets/aistudio/3D_billboard_displaying_food_15333aa5_2K_d8141144.png',
    ];
    const oldFirstNames = [
      'Pão Francês na Chapa & Fornada',
      'Bom dia, meu cliente! Fique à vontade e faça seu pedido',
    ];
    const oldFirstDescs = [
      'Clássico pão de sal assado em fornadas contínuas para chegar crocante e macio à mesa do café da manhã.',
      'Produto bem embalado, seu gosto preservado.',
    ];
    const oldFirstVideo =
      '/assets/aistudio/People_buying_products_at_bakery_96cd6861_509b78a7.mp4';
    const migrated = stored
      .filter(
        (item) =>
          item.id !== 'cesta-cafe-encomenda' &&
          item.id !== 'salgados-refrigerantes-sucos-rm' &&
          item.id !== 'x-caboquinho-cafe',
      )
      .map((item, index) => {
      if (index === 0) {
        return {
          ...item,
          category:
            item.id === 'pao-frances-crocante' &&
            (item.category === 'Pães' || item.category === 'Café Regional')
              ? DEFAULT_MENU_ITEMS[0].category
              : item.category,
          image: oldFirstImages.includes(item.image)
            ? DEFAULT_MENU_ITEMS[0].image
            : item.image,
          name: oldFirstNames.includes(item.name)
            ? DEFAULT_MENU_ITEMS[0].name
            : item.name,
          description: oldFirstDescs.includes(item.description)
            ? DEFAULT_MENU_ITEMS[0].description
            : item.description,
          videoUrl: item.videoUrl === oldFirstVideo ? undefined : item.videoUrl,
        };
      }
      if (item.id === 'pao-fermentacao-natural') {
        const defaultRustic = DEFAULT_MENU_ITEMS.find(
          (d) => d.id === 'pao-fermentacao-natural',
        );
        return {
          ...item,
          category:
            (item.category === 'Pães' ||
              (item.category as string) === 'Salgados Variados') &&
            defaultRustic
              ? defaultRustic.category
              : item.category,
          name:
            item.name === 'Pão Rústico de Fermentação Lenta' && defaultRustic
              ? defaultRustic.name
              : item.name,
          videoUrl: item.videoUrl || defaultRustic?.videoUrl,
        };
      }
      if (item.id === 'bolo-macaxeira-regional') {
        const defaultThirdCard = DEFAULT_MENU_ITEMS.find(
          (d) => d.id === 'bolo-macaxeira-regional',
        );
        const oldMacaxeiraNames = [
          'Bolo de Macaxeira Caramelizado',
          'Bolo de Macaxeira Cremoso',
        ];
        const oldMacaxeiraImage =
          '/src/assets/images/menu_bolo_macaxeira_1794763144078.jpg';
        const oldMacaxeiraVideo =
          '/assets/aistudio/Prepara__o_de_bolo_de_macaxeira_cf663695_40dc33a9.mp4';
        const oldMacaxeiraDesc =
          'Preparado com macaxeira fresca e toque dourado de forno, trazendo o sabor tradicional das manhãs do Amazonas.';
        const isOldVideo = item.videoUrl === oldMacaxeiraVideo;
        return {
          ...item,
          name:
            oldMacaxeiraNames.includes(item.name) && defaultThirdCard
              ? defaultThirdCard.name
              : item.name,
          description:
            item.description === oldMacaxeiraDesc && defaultThirdCard
              ? defaultThirdCard.description
              : item.description,
          image:
            (!item.image || item.image === oldMacaxeiraImage) && defaultThirdCard
              ? defaultThirdCard.image
              : item.image,
          videoUrl: isOldVideo ? undefined : item.videoUrl,
          muteAudio: isOldVideo ? undefined : item.muteAudio,
        };
      }
      if (item.id === 'croissant-manteiga') {
        const defaultItem = DEFAULT_MENU_ITEMS.find(
          (d) => d.id === 'croissant-manteiga',
        );
        const oldMagazineVideo =
          '/assets/aistudio/Pessoas_foliando_revista_na_padaria_d43627a9_55c74e80.mp4';
        const isOldVideo = !item.videoUrl || item.videoUrl === oldMagazineVideo;
        const oldTitles = [
          'Croissant Folhado na Manteiga',
          'Tapioca mais saborosa do São Jorge só aqui na RM Padaria',
        ];
        return {
          ...item,
          name:
            oldTitles.includes(item.name) && defaultItem
              ? defaultItem.name
              : item.name,
          videoUrl: isOldVideo ? defaultItem?.videoUrl : item.videoUrl,
          customAudioText: isOldVideo ? undefined : item.customAudioText,
          customAudioVoice: isOldVideo ? undefined : item.customAudioVoice,
        };
      }
      if (item.id === 'combo-cafe-tapioca') {
        const defaultCombo = DEFAULT_MENU_ITEMS.find(
          (d) => d.id === 'combo-cafe-tapioca',
        );
        const oldComboImage =
          '/src/assets/images/menu_cafe_tapioca_1794763143931.jpg';
        return {
          ...item,
          category:
            item.category === 'Café Regional' && defaultCombo
              ? defaultCombo.category
              : item.category,
          name:
            item.name === 'Café Regional com Pão de Queijo e Tapioca' &&
            defaultCombo
              ? defaultCombo.name
              : item.name,
          price: item.price || defaultCombo?.price || 'R$ 15,00',
          unitLabel:
            item.unitLabel === 'Combo Individual' ? '' : item.unitLabel,
          image:
            (!item.image || item.image === oldComboImage) && defaultCombo
              ? defaultCombo.image
              : item.image,
          videoUrl: item.videoUrl || defaultCombo?.videoUrl,
        };
      }
      if (item.id === 'sucos-refrigerantes-gosto-rm') {
        const defaultDrinksCard = DEFAULT_MENU_ITEMS.find(
          (d) => d.id === 'sucos-refrigerantes-gosto-rm',
        );
        const previousDrinksImage =
          '/assets/aistudio/Product_commercial_showcase_floa__8202f296_2K_9d01401c.jpg';
        const isPreviousImage =
          !item.image || item.image === previousDrinksImage;
        return {
          ...item,
          image:
            isPreviousImage && defaultDrinksCard
              ? defaultDrinksCard.image
              : item.image,
          imageFit: isPreviousImage ? 'contain' : item.imageFit,
          backdropImage:
            item.backdropImage || defaultDrinksCard?.backdropImage,
        };
      }
      if (item.id === 'cafe-por-do-sol-rm') {
        const defaultCoffeeCard = DEFAULT_MENU_ITEMS.find(
          (d) => d.id === 'cafe-por-do-sol-rm',
        );
        return {
          ...item,
          backdropImage:
            item.backdropImage || defaultCoffeeCard?.backdropImage,
          backdropStyle:
            item.backdropStyle || defaultCoffeeCard?.backdropStyle,
          showFooterPrice:
            item.showFooterPrice ?? defaultCoffeeCard?.showFooterPrice,
          santaSledImage:
            item.santaSledImage || defaultCoffeeCard?.santaSledImage,
          footerPricesOnSled:
            item.footerPricesOnSled ?? defaultCoffeeCard?.footerPricesOnSled,
          footerPriceOptions: defaultCoffeeCard?.footerPriceOptions ?? item.footerPriceOptions,
        };
      }
      if (item.id === 'pao-crocante-banana-frita-rm') {
        const defaultBananaCard = DEFAULT_MENU_ITEMS.find(
          (d) => d.id === 'pao-crocante-banana-frita-rm',
        );
        const isOldName =
          item.name === 'Pão crocante com banana frita da manhã RM';
        return {
          ...item,
          name:
            isOldName && defaultBananaCard ? defaultBananaCard.name : item.name,
          subtitle:
            isOldName && defaultBananaCard
              ? defaultBananaCard.subtitle
              : item.subtitle,
          description:
            isOldName && defaultBananaCard
              ? defaultBananaCard.description
              : item.description,
          footerPriceOptions:
            defaultBananaCard?.footerPriceOptions ?? item.footerPriceOptions,
        };
      }
      const defaultMatch = DEFAULT_MENU_ITEMS.find((d) => d.id === item.id);
      const normalizedItem =
        (item.category as string) === 'Salgados Variados'
          ? { ...item, category: 'Salgados e Sucos variados' as const }
          : item;
      if (defaultMatch?.footerPricesOnSled && !normalizedItem.footerPricesOnSled) {
        return {
          ...normalizedItem,
          price: normalizedItem.price || defaultMatch.price,
          showFooterPrice:
            normalizedItem.showFooterPrice ?? defaultMatch.showFooterPrice,
          santaSledImage:
            normalizedItem.santaSledImage || defaultMatch.santaSledImage,
          footerPricesOnSled: defaultMatch.footerPricesOnSled,
          footerPriceOptions:
            normalizedItem.footerPriceOptions?.length
              ? normalizedItem.footerPriceOptions
              : defaultMatch.footerPriceOptions,
        };
      }
      return normalizedItem;
    });

    const addedDefaults = [
      'pao-caseiro-sao-jorge',
      'pao-massa-fina-sao-jorge',
      'pao-doce-goiabada-rm',
      'pequenos-fofinhos-rm',
      'bolos-variados-rm',
      'picoles-sorvetes-rm',
      'sucos-refrigerantes-gosto-rm',
      'cafe-por-do-sol-rm',
      'nescau-forca-manha-rm',
      'pao-crocante-ovo-rm',
      'pao-crocante-queijo-ovo-rm',
      'pao-crocante-banana-frita-rm',
      'pao-crocante-caboquinho-rm',
      'misto-simples-completo-rm',
      'tapioca-crocante-manha-rm',
      'tapioca-crocante-banana-frita-rm',
      'sucos-naturais-manha-rm',
      'acai-copo-200ml-rm',
      'coca-cola-lata-350ml-rm',
      'coca-cola-pet-1l-rm',
      'refrigerante-bare-rm',
      'refrigerante-bare-2l-rm',
      'sucos-kapo-rm',
    ]
      .map((id) => DEFAULT_MENU_ITEMS.find((d) => d.id === id))
      .filter(
        (d): d is MenuItem =>
          Boolean(d) && !migrated.some((item) => item.id === d!.id),
      );
    return addedDefaults.length > 0 ? [...migrated, ...addedDefaults] : migrated;
  });
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(() =>
    loadStored(STORAGE_KEYS.testimonials, DEFAULT_TESTIMONIALS),
  );

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [orderDrawerOpen, setOrderDrawerOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [orderNote, setOrderNote] = useState('');

  // Sync Tailwind v4 dark class & CSS accent token with config
  useEffect(() => {
    const root = document.documentElement;
    if (config.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.setProperty('--brand-accent', config.accentColor);
    document.title = `${config.businessName} – ${config.cityLabel}`;
  }, [config.themeMode, config.accentColor, config.businessName, config.cityLabel]);

  // Persist customizations locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    } catch {
      // Ignore storage quota issues
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.menu, JSON.stringify(menuItems));
    } catch {
      // Ignore storage quota issues
    }
  }, [menuItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.testimonials,
        JSON.stringify(testimonials),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [testimonials]);

  const totalCartItems = useMemo(
    () => cart.reduce((acc, entry) => acc + entry.quantity, 0),
    [cart],
  );

  const handleAddToCart = (item: MenuItem, optionKey?: string) => {
    const options = getItemOrderOptions(item);
    const chosen =
      (optionKey ? options.find((opt) => opt.key === optionKey) : undefined) ??
      options[0];
    const entryKey = `${item.id}::${chosen.key}`;

    setCart((prev) => {
      const existing = prev.find((entry) => entry.entryKey === entryKey);
      if (existing) {
        return prev.map((entry) =>
          entry.entryKey === entryKey
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        );
      }
      return [
        ...prev,
        {
          entryKey,
          item,
          quantity: 1,
          selectedOptionKey: chosen.key,
          selectedLabel: chosen.label,
          unitPrice: chosen.price,
        },
      ];
    });
  };

  const handleQuickWhatsAppItem = (item: MenuItem) => {
    handleAddToCart(item);
    setOrderNote('');
    setOrderDrawerOpen(true);
  };

  const handleUpdateQty = (entryKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.entryKey === entryKey
            ? { ...entry, quantity: entry.quantity + delta }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const handleRemoveCartItem = (entryKey: string) => {
    setCart((prev) => prev.filter((entry) => entry.entryKey !== entryKey));
  };

  const handleChangeCartOption = (entryKey: string, nextOptionKey: string) => {
    setCart((prev) => {
      const current = prev.find((entry) => entry.entryKey === entryKey);
      if (!current || current.isCustom) return prev;
      const options = getItemOrderOptions(current.item);
      const chosen = options.find((opt) => opt.key === nextOptionKey);
      if (!chosen) return prev;

      const nextEntryKey = `${current.item.id}::${chosen.key}`;
      if (nextEntryKey === entryKey) return prev;

      const duplicate = prev.find((entry) => entry.entryKey === nextEntryKey);
      if (duplicate) {
        return prev
          .map((entry) =>
            entry.entryKey === nextEntryKey
              ? { ...entry, quantity: entry.quantity + current.quantity }
              : entry,
          )
          .filter((entry) => entry.entryKey !== entryKey);
      }

      return prev.map((entry) =>
        entry.entryKey === entryKey
          ? {
              ...entry,
              entryKey: nextEntryKey,
              selectedOptionKey: chosen.key,
              selectedLabel: chosen.label,
              unitPrice: chosen.price,
            }
          : entry,
      );
    });
  };

  const handleAddCustomOrderItem = (
    title: string,
    quantity: number,
    unitPriceRaw: string,
  ) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const safeQty = Math.max(1, Math.floor(quantity) || 1);
    const normalizedPrice = normalizeBRLPrice(unitPriceRaw);
    const customId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const customItem: MenuItem = {
      id: customId,
      name: cleanTitle,
      category: 'Café Regional',
      subtitle: 'Solicitação personalizada',
      description: cleanTitle,
      price: normalizedPrice,
      unitLabel: 'Unidade',
      image: config.logoUrl,
    };

    setCart((prev) => [
      ...prev,
      {
        entryKey: customId,
        item: customItem,
        quantity: safeQty,
        selectedLabel: '',
        unitPrice: normalizedPrice,
        isCustom: true,
      },
    ]);
  };

  const handleInquiryPromo = () => {
    setOrderNote(`Gostaria de consultar informações sobre: ${config.promoTitle}.`);
    setOrderDrawerOpen(true);
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_BAKERY_CONFIG);
    setMenuItems(DEFAULT_MENU_ITEMS);
    try {
      window.localStorage.removeItem(STORAGE_KEYS.config);
      window.localStorage.removeItem(STORAGE_KEYS.menu);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="relative min-h-screen bg-transparent text-stone-900 dark:text-[#F5F2EB] transition-colors duration-200">
      <CanvaMotionInitializer />
      <GlobalVideoBackground
        posterImage={config.heroImage}
        businessName={config.businessName}
        themeMode={config.themeMode}
      />
      <Navbar
        config={config}
        cartCount={totalCartItems}
        onOpenOrderDrawer={() => {
          setOrderNote('');
          setOrderDrawerOpen(true);
        }}
      />

      <main>
        <HeroSection
          config={config}
          onOpenOrderDrawer={() => {
            setOrderNote('');
            setOrderDrawerOpen(true);
          }}
        />

        <ServicesCraftSection config={config} />

        <MenuCatalogSection
          config={config}
          items={menuItems}
          onAddToCart={handleAddToCart}
          onQuickWhatsAppItem={handleQuickWhatsAppItem}
        />

        <CinematicGallerySection config={config} items={DEFAULT_GALLERY_ITEMS} />

        <PromotionsSection config={config} onInquiryPromo={handleInquiryPromo} />

        <LocationMapSection
          config={config}
          onOpenOrderDrawer={() => {
            setOrderNote('');
            setOrderDrawerOpen(true);
          }}
          onOpenCustomizer={() => setCustomizerOpen(true)}
        />
      </main>

      <Footer config={config} />

      <WhatsAppOrderDrawer
        isOpen={orderDrawerOpen}
        onClose={() => setOrderDrawerOpen(false)}
        config={config}
        menuItems={menuItems}
        cart={cart}
        initialNote={orderNote}
        onAddToCart={handleAddToCart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onChangeOption={handleChangeCartOption}
        onAddCustomItem={handleAddCustomOrderItem}
        onClearCart={() => setCart([])}
        onSaveWhatsappNumber={(num) =>
          setConfig((prev) => ({ ...prev, whatsappNumber: num }))
        }
      />

      <SiteCustomizerDrawer
        isOpen={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        config={config}
        menuItems={menuItems}
        testimonials={testimonials}
        onChangeConfig={setConfig}
        onChangeMenuItems={setMenuItems}
        onResetDefaults={handleResetDefaults}
      />
    </div>
  );
}
