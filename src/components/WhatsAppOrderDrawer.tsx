import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BakeryConfig, CartEntry, MenuCategory, MenuItem } from '../types/bakery';
import {
  buildWhatsAppOrderMessage,
  calculateOrderSummary,
  formatBRL,
  getItemOrderOptions,
  parseBRLPrice,
} from '../utils/orderPricing';

interface WhatsAppOrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: BakeryConfig;
  menuItems: MenuItem[];
  cart: CartEntry[];
  initialNote: string;
  onAddToCart: (item: MenuItem, optionKey?: string) => void;
  onUpdateQty: (entryKey: string, delta: number) => void;
  onRemoveItem: (entryKey: string) => void;
  onChangeOption: (entryKey: string, nextOptionKey: string) => void;
  onAddCustomItem: (
    title: string,
    quantity: number,
    unitPriceRaw: string,
  ) => void;
  onClearCart: () => void;
  onSaveWhatsappNumber: (number: string) => void;
}

type PaymentMethod = 'Pix' | 'Dinheiro' | 'Cartão';

export const WhatsAppOrderDrawer: React.FC<WhatsAppOrderDrawerProps> = ({
  isOpen,
  onClose,
  config,
  menuItems,
  cart,
  initialNote,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onChangeOption,
  onAddCustomItem,
  onClearCart,
  onSaveWhatsappNumber,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [fulfillment, setFulfillment] = useState<'entrega' | 'retirada'>(
    'entrega',
  );
  const [neighborhood, setNeighborhood] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');
  const [cashChangeFor, setCashChangeFor] = useState('');
  const [extraNote, setExtraNote] = useState(initialNote);
  const [copied, setCopied] = useState(false);

  const [catalogOpen, setCatalogOpen] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<
    MenuCategory | 'Novos'
  >('Todos');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customQty, setCustomQty] = useState(1);
  const [customPrice, setCustomPrice] = useState('');
  const [customFormOpen, setCustomFormOpen] = useState(false);

  React.useEffect(() => {
    if (initialNote) {
      setExtraNote(initialNote);
    }
  }, [initialNote]);

  const rawDigits = config.whatsappNumber.replace(/\D/g, '');
  const cleanWhatsappDigits =
    rawDigits.length === 10 || rawDigits.length === 11
      ? `55${rawDigits}`
      : rawDigits;

  const prioritizedCatalog = useMemo(() => {
    return menuItems
      .map((item, idx) => ({ item, idx }))
      .sort((a, b) => {
        const aIsNew = Boolean(a.item.footerPricesOnSled);
        const bIsNew = Boolean(b.item.footerPricesOnSled);
        if (aIsNew !== bIsNew) return aIsNew ? -1 : 1;
        if (aIsNew && bIsNew) return b.idx - a.idx;

        const aHasPrice = parseBRLPrice(a.item.price) !== null;
        const bHasPrice = parseBRLPrice(b.item.price) !== null;
        if (aHasPrice !== bHasPrice) return aHasPrice ? -1 : 1;

        return a.idx - b.idx;
      })
      .map((entry) => entry.item);
  }, [menuItems]);

  const newItemsCount = useMemo(
    () => menuItems.filter((item) => Boolean(item.footerPricesOnSled)).length,
    [menuItems],
  );

  const availableCategories = useMemo<
    Array<{ key: MenuCategory | 'Novos'; label: string; count: number }>
  >(() => {
    const counts = new Map<MenuCategory, number>();
    menuItems.forEach((item) => {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    });
    const list: Array<{
      key: MenuCategory | 'Novos';
      label: string;
      count: number;
    }> = [{ key: 'Todos', label: 'Todos', count: menuItems.length }];
    if (newItemsCount > 0) {
      list.push({ key: 'Novos', label: 'Novos', count: newItemsCount });
    }
    counts.forEach((count, category) => {
      list.push({ key: category, label: category, count });
    });
    return list;
  }, [menuItems, newItemsCount]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return prioritizedCatalog.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Todos'
          ? true
          : selectedCategory === 'Novos'
            ? Boolean(item.footerPricesOnSled)
            : item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [prioritizedCatalog, selectedCategory, catalogSearch]);

  const cartLookup = useMemo(() => {
    const map = new Map<string, CartEntry>();
    cart.forEach((entry) => {
      map.set(entry.entryKey, entry);
    });
    return map;
  }, [cart]);

  const orderSummary = useMemo(
    () => calculateOrderSummary(cart, fulfillment, config.deliveryFee),
    [cart, fulfillment, config.deliveryFee],
  );

  const formattedMessage = useMemo(
    () =>
      buildWhatsAppOrderMessage({
        businessName: config.businessName,
        cart,
        summary: orderSummary,
        customerName,
        fulfillment,
        neighborhood,
        streetAddress,
        paymentMethod,
        cashChangeFor,
        extraNote,
      }),
    [
      cart,
      cashChangeFor,
      config.businessName,
      customerName,
      extraNote,
      fulfillment,
      neighborhood,
      orderSummary,
      paymentMethod,
      streetAddress,
    ],
  );

  const whatsappHref = cleanWhatsappDigits
    ? `https://wa.me/${cleanWhatsappDigits}?text=${encodeURIComponent(
        formattedMessage,
      )}`
    : `https://wa.me/?text=${encodeURIComponent(formattedMessage)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    onAddCustomItem(customTitle, customQty, customPrice);
    setCustomTitle('');
    setCustomQty(1);
    setCustomPrice('');
    setCustomFormOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pedido pelo WhatsApp"
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full bg-[#F8F6F1] dark:bg-[#141210] text-stone-900 dark:text-[#F5F2EB] border-l border-stone-200 dark:border-white/10 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-stone-200 dark:border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">
              Card de Pedidos · WhatsApp
            </h2>
            <p className="text-xs text-stone-500 dark:text-[#A8A29E]">
              {config.businessName} · {config.cityLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de pedido"
            className="w-10 h-10 rounded-md border border-stone-300 dark:border-white/15 flex items-center justify-center hover:bg-stone-200/60 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Selected Items Cart */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">
                Itens Selecionados
                {orderSummary.totalUnits > 0 && (
                  <span className="ml-2 text-xs font-normal text-stone-500 dark:text-[#A8A29E]">
                    ({orderSummary.totalUnits}{' '}
                    {orderSummary.totalUnits === 1 ? 'unidade' : 'unidades'})
                  </span>
                )}
              </h3>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Limpar pedido
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="text-xs sm:text-sm text-stone-500 dark:text-[#A8A29E] p-4 rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#181614]">
                Seu carrinho está vazio. Selecione quantos produtos desejar do
                cardápio abaixo para montar sua combinação.
              </p>
            ) : (
              <div className="rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#181614] overflow-hidden">
                <ul className="divide-y divide-stone-200 dark:divide-white/10">
                  {cart.map((entry) => {
                    const options = entry.isCustom
                      ? []
                      : getItemOrderOptions(entry.item);
                    const unitNumeric = parseBRLPrice(entry.unitPrice);
                    const lineTotalText =
                      unitNumeric !== null
                        ? formatBRL(unitNumeric * entry.quantity)
                        : 'Consultar valor';

                    return (
                      <li key={entry.entryKey} className="p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium leading-snug break-words">
                              {entry.item.name}
                            </p>
                            <p className="font-mono-tabular text-xs text-stone-500 dark:text-[#A8A29E] mt-1">
                              {unitNumeric !== null ? (
                                <>
                                  {entry.selectedLabel
                                    ? `${entry.selectedLabel} · `
                                    : ''}
                                  {formatBRL(unitNumeric)} cada
                                  <span className="ml-2 font-semibold text-stone-900 dark:text-[#F5F2EB]">
                                    · Subtotal: {lineTotalText}
                                  </span>
                                </>
                              ) : (
                                <>
                                  {entry.selectedLabel
                                    ? `${entry.selectedLabel} · `
                                    : ''}
                                  Consultar valor
                                </>
                              )}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Diminuir quantidade de ${entry.item.name}`}
                              onClick={() => onUpdateQty(entry.entryKey, -1)}
                              className="w-8 h-8 rounded border border-stone-300 dark:border-white/15 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono-tabular w-6 text-center text-sm font-medium">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Aumentar quantidade de ${entry.item.name}`}
                              onClick={() => onUpdateQty(entry.entryKey, 1)}
                              className="w-8 h-8 rounded border border-stone-300 dark:border-white/15 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remover ${entry.item.name} do pedido`}
                              onClick={() => onRemoveItem(entry.entryKey)}
                              className="w-8 h-8 rounded border border-stone-300 dark:border-white/15 text-stone-500 hover:text-red-500 hover:border-red-400/50 flex items-center justify-center cursor-pointer ml-0.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Option & Price Selector when product has multiple choices */}
                        {options.length > 1 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {options.map((opt) => {
                              const isSelected =
                                entry.selectedOptionKey === opt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() =>
                                    onChangeOption(entry.entryKey, opt.key)
                                  }
                                  style={
                                    isSelected
                                      ? {
                                          backgroundColor: config.accentColor,
                                          color: '#11100F',
                                        }
                                      : undefined
                                  }
                                  className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'border-transparent font-semibold'
                                      : 'border-stone-300 dark:border-white/15 text-stone-600 dark:text-[#A8A29E] hover:bg-stone-100 dark:hover:bg-white/5'
                                  }`}
                                >
                                  {opt.label ? `${opt.label} · ` : ''}
                                  {opt.price || 'Consultar valor'}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {/* Order Totals Breakdown */}
                <div className="px-3.5 py-3 border-t border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#141210]/70 space-y-1.5">
                  {orderSummary.hasDeliveryFee && (
                    <>
                      <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#A8A29E]">
                        <span>Subtotal dos produtos</span>
                        <span className="font-mono-tabular">
                          {orderSummary.hasKnownItemsTotal
                            ? formatBRL(orderSummary.itemsSubtotal)
                            : 'Consultar valor'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#A8A29E]">
                        <span>Taxa de entrega</span>
                        <span className="font-mono-tabular">
                          {formatBRL(orderSummary.deliveryFeeAmount)}
                        </span>
                      </div>
                    </>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-xs font-medium text-stone-700 dark:text-[#D6D3CD]">
                      Total do pedido
                    </span>
                    <div className="text-right font-mono-tabular">
                      {orderSummary.hasKnownItemsTotal ||
                      orderSummary.hasDeliveryFee ? (
                        <>
                          <span className="text-sm font-bold text-stone-900 dark:text-[#F5F2EB]">
                            {formatBRL(orderSummary.grandTotal)}
                          </span>
                          {orderSummary.itemsWithoutPrice > 0 && (
                            <span className="block text-[11px] text-stone-500 dark:text-[#A8A29E]">
                              + {orderSummary.itemsWithoutPrice}{' '}
                              {orderSummary.itemsWithoutPrice === 1
                                ? 'item a consultar'
                                : 'itens a consultar'}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-stone-600 dark:text-[#A8A29E]">
                          Consultar valor
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Free Selection Catalog Picker with Categories */}
          <div className="rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#181614] overflow-hidden">
            <button
              type="button"
              onClick={() => setCatalogOpen((prev) => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left text-xs font-semibold text-stone-800 dark:text-[#F5F2EB] hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
            >
              <span>Adicionar produtos do cardápio ({menuItems.length})</span>
              {catalogOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>

            {catalogOpen && (
              <div className="px-4 pb-4 pt-2 border-t border-stone-200 dark:border-white/10 space-y-3">
                {/* Category Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="Filtrar produtos por categoria"
                  className="flex items-center gap-1.5 overflow-x-auto pb-1"
                >
                  {availableCategories.map((cat) => {
                    const active = selectedCategory === cat.key;
                    return (
                      <button
                        key={cat.key}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => setSelectedCategory(cat.key)}
                        style={
                          active
                            ? {
                                backgroundColor: config.accentColor,
                                color: '#11100F',
                              }
                            : undefined
                        }
                        className={`px-2.5 py-1.5 rounded text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                          active
                            ? 'border-transparent font-semibold'
                            : 'border-stone-300 dark:border-white/15 bg-stone-50 dark:bg-[#11100F] text-stone-600 dark:text-[#A8A29E]'
                        }`}
                      >
                        {cat.label} ({cat.count})
                      </button>
                    );
                  })}
                </div>

                {/* Search Box */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Buscar produto no cardápio..."
                    className="w-full pl-8 pr-3 py-2 rounded-md text-xs bg-stone-50 dark:bg-[#11100F] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
                  />
                </div>

                {/* Real Catalog Items */}
                <div className="max-h-96 overflow-y-auto divide-y divide-stone-200 dark:divide-white/10 pr-1">
                  {filteredCatalog.length === 0 ? (
                    <p className="py-3 text-xs text-stone-500 dark:text-[#A8A29E] text-center">
                      Nenhum produto encontrado nesta categoria.
                    </p>
                  ) : (
                    filteredCatalog.map((menuItem) => {
                      const options = getItemOrderOptions(menuItem);
                      return (
                        <div key={menuItem.id} className="py-2.5 space-y-2">
                          <div className="flex items-start gap-2.5">
                            {menuItem.image && (
                              <img
                                src={menuItem.image}
                                alt={menuItem.name}
                                loading="lazy"
                                className={`w-11 h-11 rounded-md shrink-0 border border-stone-200 dark:border-white/10 bg-[#141210] ${
                                  menuItem.imageFit === 'contain'
                                    ? 'object-contain'
                                    : 'object-cover'
                                }`}
                              />
                            )}
                            <div className="min-w-0 flex-1 flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-stone-800 dark:text-[#F5F2EB] leading-snug">
                                  {menuItem.name}
                                </p>
                                {menuItem.footerPricesOnSled && (
                                  <span className="inline-block mt-0.5 text-[10px] font-semibold text-[#B87D1E] dark:text-[#D99B38]">
                                    Novo no cardápio
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-stone-500 dark:text-[#A8A29E] shrink-0">
                                {menuItem.category}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {options.map((opt) => {
                              const entryKey = `${menuItem.id}::${opt.key}`;
                              const existingEntry = cartLookup.get(entryKey);

                              return existingEntry ? (
                                <div
                                  key={opt.key}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] font-medium border-[#D99B38]/60 bg-[#D99B38]/10 text-stone-900 dark:text-[#F5F2EB]"
                                >
                                  <span>
                                    {opt.label ? `${opt.label} · ` : ''}
                                    {opt.price || 'Consultar valor'}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Diminuir ${menuItem.name}`}
                                    onClick={() => onUpdateQty(entryKey, -1)}
                                    className="w-5 h-5 rounded border border-stone-300 dark:border-white/20 flex items-center justify-center hover:bg-stone-200/70 dark:hover:bg-white/10 cursor-pointer"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </button>
                                  <span className="font-mono-tabular text-xs font-bold min-w-[14px] text-center">
                                    {existingEntry.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Aumentar ${menuItem.name}`}
                                    onClick={() => onUpdateQty(entryKey, 1)}
                                    className="w-5 h-5 rounded border border-stone-300 dark:border-white/20 flex items-center justify-center hover:bg-stone-200/70 dark:hover:bg-white/10 cursor-pointer"
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => onAddToCart(menuItem, opt.key)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-medium border border-stone-300 dark:border-white/15 text-stone-800 dark:text-[#F5F2EB] hover:bg-stone-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>
                                    {opt.label ? `${opt.label} · ` : ''}
                                    {opt.price || 'Consultar valor'}
                                  </span>
                                  <span className="ml-0.5 font-semibold text-[#B87D1E] dark:text-[#D99B38]">
                                    Adicionar
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Custom Request / Special Order */}
          <div className="rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#181614] overflow-hidden">
            <button
              type="button"
              onClick={() => setCustomFormOpen((prev) => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left text-xs font-semibold text-stone-800 dark:text-[#F5F2EB] hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer"
            >
              <span>Incluir item personalizado ou encomenda sob medida</span>
              {customFormOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>

            {customFormOpen && (
              <form
                onSubmit={handleSubmitCustom}
                className="px-4 pb-4 pt-2 border-t border-stone-200 dark:border-white/10 space-y-2.5"
              >
                <div>
                  <label
                    htmlFor="wa-custom-title"
                    className="block text-[11px] font-medium text-stone-600 dark:text-[#D6D3CD] mb-1"
                  >
                    Descrição da solicitação
                  </label>
                  <input
                    id="wa-custom-title"
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Descreva o item e quantidade..."
                    className="w-full px-3 py-2 rounded-md text-xs bg-stone-50 dark:bg-[#11100F] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="wa-custom-qty"
                      className="block text-[11px] font-medium text-stone-600 dark:text-[#D6D3CD] mb-1"
                    >
                      Quantidade
                    </label>
                    <input
                      id="wa-custom-qty"
                      type="number"
                      min={1}
                      value={customQty}
                      onChange={(e) =>
                        setCustomQty(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-full px-3 py-2 rounded-md text-xs font-mono-tabular bg-stone-50 dark:bg-[#11100F] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wa-custom-price"
                      className="block text-[11px] font-medium text-stone-600 dark:text-[#D6D3CD] mb-1"
                    >
                      Valor unitário (opcional)
                    </label>
                    <input
                      id="wa-custom-price"
                      type="text"
                      value={customPrice}
                      onChange={(e) => setCustomPrice(e.target.value)}
                      placeholder="Deixe vazio para Consultar valor"
                      className="w-full px-3 py-2 rounded-md text-xs font-mono-tabular bg-stone-50 dark:bg-[#11100F] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  style={{ backgroundColor: config.accentColor }}
                  className="w-full py-2 px-3 rounded-md text-xs font-semibold text-[#11100F] hover:brightness-110 transition-all cursor-pointer"
                >
                  Adicionar solicitação ao pedido
                </button>
              </form>
            )}
          </div>

          {/* Customer Details */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="wa-customer-name"
                className="block text-xs font-medium text-stone-600 dark:text-[#D6D3CD] mb-1.5"
              >
                Seu nome
              </label>
              <input
                id="wa-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex.: Carlos Souza"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md text-sm bg-white dark:bg-[#181614] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-stone-600 dark:text-[#D6D3CD] mb-1.5">
                Como prefere receber?
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFulfillment('entrega')}
                  style={
                    fulfillment === 'entrega'
                      ? { backgroundColor: config.accentColor, color: '#11100F' }
                      : undefined
                  }
                  className={`py-2.5 px-3 rounded-md text-xs font-semibold border cursor-pointer ${
                    fulfillment === 'entrega'
                      ? 'border-transparent'
                      : 'border-stone-300 dark:border-white/15 text-stone-700 dark:text-[#A8A29E]'
                  }`}
                >
                  Entrega em Manaus
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillment('retirada')}
                  style={
                    fulfillment === 'retirada'
                      ? { backgroundColor: config.accentColor, color: '#11100F' }
                      : undefined
                  }
                  className={`py-2.5 px-3 rounded-md text-xs font-semibold border cursor-pointer ${
                    fulfillment === 'retirada'
                      ? 'border-transparent'
                      : 'border-stone-300 dark:border-white/15 text-stone-700 dark:text-[#A8A29E]'
                  }`}
                >
                  Retirar no Balcão
                </button>
              </div>
            </div>

            {fulfillment === 'entrega' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="wa-delivery-neighborhood"
                    className="block text-xs font-medium text-stone-600 dark:text-[#D6D3CD] mb-1.5"
                  >
                    Bairro
                  </label>
                  <input
                    id="wa-delivery-neighborhood"
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Ex.: São Jorge"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md text-sm bg-white dark:bg-[#181614] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="wa-delivery-address"
                    className="block text-xs font-medium text-stone-600 dark:text-[#D6D3CD] mb-1.5"
                  >
                    Endereço completo
                  </label>
                  <input
                    id="wa-delivery-address"
                    type="text"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="Rua, número e referência"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md text-sm bg-white dark:bg-[#181614] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
                  />
                </div>
              </div>
            )}

            <div>
              <span className="block text-xs font-medium text-stone-600 dark:text-[#D6D3CD] mb-1.5">
                Forma de pagamento
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['Pix', 'Dinheiro', 'Cartão'] as PaymentMethod[]).map(
                  (method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        style={
                          active
                            ? {
                                backgroundColor: config.accentColor,
                                color: '#11100F',
                              }
                            : undefined
                        }
                        className={`py-2 px-2.5 rounded-md text-xs font-semibold border cursor-pointer ${
                          active
                            ? 'border-transparent'
                            : 'border-stone-300 dark:border-white/15 text-stone-700 dark:text-[#A8A29E]'
                        }`}
                      >
                        {method}
                      </button>
                    );
                  },
                )}
              </div>
              {paymentMethod === 'Dinheiro' && (
                <input
                  type="text"
                  value={cashChangeFor}
                  onChange={(e) => setCashChangeFor(e.target.value)}
                  placeholder="Troco para quanto? (ex.: R$ 50,00)"
                  className="mt-2 w-full px-3.5 py-2 rounded-md text-xs bg-white dark:bg-[#181614] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="wa-extra-note"
                className="block text-xs font-medium text-stone-600 dark:text-[#D6D3CD] mb-1.5"
              >
                Observações ou horário desejado
              </label>
              <textarea
                id="wa-extra-note"
                rows={2}
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="Ex.: Sem cebola, para o café da manhã..."
                className="w-full px-3.5 py-2.5 rounded-md text-sm bg-white dark:bg-[#181614] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
              />
            </div>

            {/* Optional Owner WhatsApp Config */}
            <div className="p-4 rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#181614]">
              <label
                htmlFor="wa-store-number"
                className="block text-xs font-medium text-stone-700 dark:text-[#D6D3CD] mb-1"
              >
                Número WhatsApp da Padaria (com DDI e DDD)
              </label>
              <p className="text-[11px] text-stone-500 dark:text-[#A8A29E] mb-2">
                {cleanWhatsappDigits
                  ? 'Número configurado para envio direto.'
                  : 'Nenhum número cadastrado ainda. Você pode enviar escolhendo o contato no WhatsApp ou digitar o número da padaria abaixo (ex.: 5592...).'}
              </p>
              <input
                id="wa-store-number"
                type="tel"
                value={config.whatsappNumber}
                onChange={(e) => onSaveWhatsappNumber(e.target.value)}
                placeholder="Ex.: 5592999999999"
                className="w-full px-3 py-2 rounded-md text-xs font-mono-tabular bg-stone-50 dark:bg-[#11100F] border border-stone-300 dark:border-white/15 focus:outline-none focus:border-[#D99B38]"
              />
            </div>
          </div>

          {/* Message Preview */}
          <div>
            <p className="text-xs font-medium text-stone-500 dark:text-[#A8A29E] mb-1.5">
              Prévia da mensagem
            </p>
            <pre className="whitespace-pre-wrap text-xs font-sans p-3.5 rounded-lg bg-stone-200/60 dark:bg-[#181614] border border-stone-200 dark:border-white/10 text-stone-800 dark:text-[#E7E5E4]">
              {formattedMessage}
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-stone-200 dark:border-white/10 space-y-2.5">
          {cart.length > 0 && (
            <div className="flex items-center justify-between text-xs pb-1">
              <span className="text-stone-600 dark:text-[#A8A29E]">
                Total estimado ({orderSummary.totalUnits}{' '}
                {orderSummary.totalUnits === 1 ? 'item' : 'itens'}
                {orderSummary.hasDeliveryFee ? ' + entrega' : ''})
              </span>
              <span className="font-mono-tabular text-base font-bold text-stone-900 dark:text-[#F5F2EB]">
                {orderSummary.hasKnownItemsTotal || orderSummary.hasDeliveryFee
                  ? `${formatBRL(orderSummary.grandTotal)}${
                      orderSummary.itemsWithoutPrice > 0 ? ' + consultar' : ''
                    }`
                  : 'Consultar valor'}
              </span>
            </div>
          )}

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            data-canva-btn="shine pulse pop particles color-shift"
            data-anim-trigger="mount"
            style={{ backgroundColor: config.accentColor }}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 min-h-[48px] rounded-md text-sm font-semibold text-[#11100F] hover:brightness-110 transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            Abrir Pedido no WhatsApp
          </a>

          <button
            type="button"
            onClick={handleCopy}
            data-canva-btn="pop color-shift"
            data-anim-trigger="mount"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[42px] rounded-md text-xs font-medium border border-stone-300 dark:border-white/15 hover:bg-stone-200/60 dark:hover:bg-white/5 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                Mensagem copiada
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copiar texto do pedido
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
