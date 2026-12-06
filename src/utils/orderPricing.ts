import { CartEntry, MenuItem } from '../types/bakery';

export interface ItemOrderOption {
  key: string;
  label: string;
  price: string;
}

export interface OrderSummary {
  itemsSubtotal: number;
  deliveryFeeAmount: number;
  grandTotal: number;
  totalUnits: number;
  itemsWithoutPrice: number;
  hasKnownItemsTotal: boolean;
  hasDeliveryFee: boolean;
}

export interface OrderMessagePayload {
  businessName: string;
  cart: CartEntry[];
  summary: OrderSummary;
  customerName: string;
  fulfillment: 'entrega' | 'retirada';
  neighborhood: string;
  streetAddress: string;
  paymentMethod: 'Pix' | 'Dinheiro' | 'Cartão';
  cashChangeFor: string;
  extraNote: string;
}

export function normalizeBRLPrice(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (/^r\$/i.test(trimmed)) {
    return trimmed.replace(/^r\$\s*/i, 'R$ ');
  }
  if (/^\d+([.,]\d{1,2})?$/.test(trimmed)) {
    return `R$ ${trimmed.replace('.', ',')}`;
  }
  return trimmed;
}

export function parseBRLPrice(raw?: string): number | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  const match = trimmed.match(/(\d+(?:[.,]\d{1,2})?)/);
  if (!match) return null;
  const numeric = Number.parseFloat(match[1].replace(',', '.'));
  return Number.isFinite(numeric) ? numeric : null;
}

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function getItemOrderOptions(item: MenuItem): ItemOrderOption[] {
  if (item.footerPriceOptions && item.footerPriceOptions.length > 0) {
    const subtitleParts = (item.subtitle || '')
      .split('·')
      .map((part) => part.trim())
      .filter(Boolean);

    return item.footerPriceOptions.map((opt, index) => {
      const explicitLabel = (opt.label || '').trim();
      const subtitleLabel =
        subtitleParts.length === item.footerPriceOptions!.length
          ? subtitleParts[index]
          : '';
      const label =
        explicitLabel ||
        subtitleLabel ||
        (item.footerPriceOptions!.length > 1
          ? `Opção ${index + 1}`
          : item.unitLabel || '');

      return {
        key: `${index}`,
        label,
        price: normalizeBRLPrice(opt.price),
      };
    });
  }

  return [
    {
      key: 'default',
      label: item.unitLabel || '',
      price: normalizeBRLPrice(item.price),
    },
  ];
}

export function calculateOrderSummary(
  cart: CartEntry[],
  fulfillment: 'entrega' | 'retirada',
  deliveryFeeRaw?: string,
): OrderSummary {
  let itemsSubtotal = 0;
  let totalUnits = 0;
  let itemsWithoutPrice = 0;

  cart.forEach((entry) => {
    totalUnits += entry.quantity;
    const numeric = parseBRLPrice(entry.unitPrice);
    if (numeric !== null) {
      itemsSubtotal += numeric * entry.quantity;
    } else {
      itemsWithoutPrice += 1;
    }
  });

  const parsedFee =
    fulfillment === 'entrega' ? parseBRLPrice(deliveryFeeRaw) : null;
  const deliveryFeeAmount =
    parsedFee !== null && parsedFee > 0 ? parsedFee : 0;
  const hasDeliveryFee = deliveryFeeAmount > 0;
  const hasKnownItemsTotal = itemsSubtotal > 0;
  const grandTotal = itemsSubtotal + deliveryFeeAmount;

  return {
    itemsSubtotal,
    deliveryFeeAmount,
    grandTotal,
    totalUnits,
    itemsWithoutPrice,
    hasKnownItemsTotal,
    hasDeliveryFee,
  };
}

export function buildWhatsAppOrderMessage({
  businessName,
  cart,
  summary,
  customerName,
  fulfillment,
  neighborhood,
  streetAddress,
  paymentMethod,
  cashChangeFor,
  extraNote,
}: OrderMessagePayload): string {
  const lines: string[] = [`Olá, *${businessName}*!`, ''];

  if (customerName.trim()) {
    lines.push(`*Cliente:* ${customerName.trim()}`);
  }

  lines.push(
    `*Recebimento:* ${
      fulfillment === 'entrega' ? 'Entrega em Manaus' : 'Retirada no balcão'
    }`,
  );

  if (fulfillment === 'entrega') {
    if (neighborhood.trim()) {
      lines.push(`*Bairro:* ${neighborhood.trim()}`);
    }
    if (streetAddress.trim()) {
      lines.push(`*Endereço:* ${streetAddress.trim()}`);
    }
  }

  const paymentLine =
    paymentMethod === 'Dinheiro' && cashChangeFor.trim()
      ? `${paymentMethod} (Troco para ${cashChangeFor.trim()})`
      : paymentMethod;
  lines.push(`*Pagamento:* ${paymentLine}`);

  if (cart.length > 0) {
    lines.push('');
    lines.push('*Itens do pedido:*');
    cart.forEach((entry) => {
      const optionText = entry.selectedLabel ? ` [${entry.selectedLabel}]` : '';
      const unitNumeric = parseBRLPrice(entry.unitPrice);
      if (unitNumeric !== null) {
        const lineTotal = formatBRL(unitNumeric * entry.quantity);
        const unitFormatted = formatBRL(unitNumeric);
        lines.push(
          `- ${entry.quantity}x ${entry.item.name}${optionText} (${unitFormatted} cada · Subtotal: ${lineTotal})`,
        );
      } else {
        lines.push(
          `- ${entry.quantity}x ${entry.item.name}${optionText} (Consultar valor)`,
        );
      }
    });
    lines.push('');

    if (summary.hasDeliveryFee) {
      if (summary.hasKnownItemsTotal) {
        lines.push(`*Subtotal dos itens:* ${formatBRL(summary.itemsSubtotal)}`);
      }
      lines.push(`*Taxa de entrega:* ${formatBRL(summary.deliveryFeeAmount)}`);
    }

    if (summary.hasKnownItemsTotal || summary.hasDeliveryFee) {
      const suffix =
        summary.itemsWithoutPrice > 0
          ? ` (+ ${summary.itemsWithoutPrice} ${
              summary.itemsWithoutPrice === 1
                ? 'item a consultar'
                : 'itens a consultar'
            })`
          : '';
      lines.push(`*Total do pedido:* ${formatBRL(summary.grandTotal)}${suffix}`);
    } else {
      lines.push('*Total do pedido:* Consultar valor no atendimento');
    }
  }

  if (extraNote.trim()) {
    lines.push('');
    lines.push(`*Observações:* ${extraNote.trim()}`);
  }

  if (cart.length === 0 && !extraNote.trim()) {
    lines.push('');
    lines.push('Gostaria de consultar os itens disponíveis e valores de hoje.');
  }

  return lines.join('\n');
}
