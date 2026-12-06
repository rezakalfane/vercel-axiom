import type { Money, ProductPrices } from "./products";

const DEFAULT_LOCALE = "en-IE";
const PRICE_UNAVAILABLE = "Price unavailable";

function normalizeCurrencyCode(
  currencyCode: unknown
): string | null {
  if (typeof currencyCode !== "string") {
    return null;
  }

  const normalized = currencyCode.trim().toUpperCase();

  return /^[A-Z]{3}$/.test(normalized) ? normalized : null;
}

function isValidMoney(
  money: Money | null | undefined
): money is Money {
  if (money == null) {
    return false;
  }

  return (
    typeof money.value === "number" &&
    Number.isFinite(money.value) &&
    money.value >= 0 &&
    normalizeCurrencyCode(money.currencyCode) !== null
  );
}

export function formatMoney(
  money: Money | null | undefined
): string {
  if (!isValidMoney(money)) {
    return PRICE_UNAVAILABLE;
  }

  const currency = normalizeCurrencyCode(money.currencyCode);

  if (!currency) {
    return PRICE_UNAVAILABLE;
  }

  try {
    return new Intl.NumberFormat(DEFAULT_LOCALE, {
      style: "currency",
      currency,
    }).format(money.value);
  } catch {
    return PRICE_UNAVAILABLE;
  }
}

function getValidPriceRange(
  prices: ProductPrices | null | undefined
): { min: Money; max: Money } | null {
  const min = prices?.priceRange?.min;
  const max = prices?.priceRange?.max;

  if (!isValidMoney(min) || !isValidMoney(max)) {
    return null;
  }

  const minCurrency = normalizeCurrencyCode(min.currencyCode);
  const maxCurrency = normalizeCurrencyCode(max.currencyCode);

  if (!minCurrency || minCurrency !== maxCurrency) {
    return null;
  }

  if (min.value > max.value) {
    return null;
  }

  return { min, max };
}

export function hasPriceVariation(
  prices: ProductPrices | null | undefined
): boolean {
  const range = getValidPriceRange(prices);

  return range !== null && range.min.value < range.max.value;
}

export function formatProductPrice(
  prices: ProductPrices | null | undefined
): string {
  const range = getValidPriceRange(prices);

  if (range) {
    const formattedMin = formatMoney(range.min);
    const formattedMax = formatMoney(range.max);

    if (
      formattedMin !== PRICE_UNAVAILABLE &&
      formattedMax !== PRICE_UNAVAILABLE
    ) {
      return range.min.value === range.max.value
        ? formattedMin
        : `${formattedMin} – ${formattedMax}`;
    }
  }

  return formatMoney(prices?.price);
}
