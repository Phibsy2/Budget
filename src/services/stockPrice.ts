// Stock Price Service - Automatischer Kursabruf
// Nutzt Yahoo Finance API über einen CORS-Proxy

export interface StockQuote {
  symbol: string;
  name?: string;
  price: number;
  change: number;
  changePercent: number;
  currency: string;
  lastUpdated: string;
}

export interface FetchResult {
  success: boolean;
  data?: StockQuote;
  error?: string;
}

// CORS-Proxy für Yahoo Finance (kostenlos, aber mit Limits)
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
];

// Yahoo Finance API Endpoint
const YAHOO_QUOTE_URL = 'https://query1.finance.yahoo.com/v8/finance/chart/';

// Bekannte ISIN -> Symbol Mappings für deutsche Aktien
const ISIN_SYMBOL_MAP: Record<string, string> = {
  // DAX
  'DE0007164600': 'SAP.DE',
  'DE0007236101': 'SIE.DE',
  'DE0008404005': 'ALV.DE',
  'DE000BASF111': 'BAS.DE',
  'DE0005810055': 'DB1.DE',
  'DE0007100000': 'MBG.DE',
  'DE0005557508': 'DTE.DE',
  'DE000A1EWWW0': 'ADS.DE',
  'DE0006231004': 'IFX.DE',
  'DE0005552004': 'DPW.DE',
  // ETFs
  'IE00B4L5Y983': 'IWDA.AS',  // iShares Core MSCI World
  'IE00B5BMR087': 'CSPX.L',   // iShares Core S&P 500
  'LU0392494562': 'DBXD.DE',  // Xtrackers DAX
  'IE00B3RBWM25': 'VWCE.DE',  // Vanguard FTSE All-World
  'IE00BK5BQT80': 'VUSA.L',   // Vanguard S&P 500
  // US Tech
  'US0378331005': 'AAPL',     // Apple
  'US5949181045': 'MSFT',     // Microsoft
  'US02079K3059': 'GOOGL',    // Alphabet
  'US0231351067': 'AMZN',     // Amazon
  'US88160R1014': 'TSLA',     // Tesla
  'US30303M1027': 'META',     // Meta
  'US67066G1040': 'NVDA',     // Nvidia
};

/**
 * Konvertiert ISIN zu Yahoo Finance Symbol
 */
export function isinToSymbol(isin: string, fallbackSymbol?: string): string | null {
  const upperIsin = isin.toUpperCase();

  // Prüfe bekannte Mappings
  if (ISIN_SYMBOL_MAP[upperIsin]) {
    return ISIN_SYMBOL_MAP[upperIsin];
  }

  // Nutze Fallback-Symbol wenn vorhanden
  if (fallbackSymbol) {
    return fallbackSymbol;
  }

  return null;
}

/**
 * Holt Kursdaten von Yahoo Finance
 */
async function fetchFromYahoo(symbol: string): Promise<FetchResult> {
  const url = `${YAHOO_QUOTE_URL}${encodeURIComponent(symbol)}?interval=1d&range=1d`;

  // Versuche verschiedene CORS-Proxies
  for (const proxy of CORS_PROXIES) {
    try {
      const response = await fetch(proxy + encodeURIComponent(url), {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        continue;
      }

      const data = await response.json();

      if (data.chart?.error) {
        continue;
      }

      const result = data.chart?.result?.[0];
      if (!result) {
        continue;
      }

      const meta = result.meta;
      const quote = result.indicators?.quote?.[0];

      // Aktueller Preis
      const currentPrice = meta.regularMarketPrice || quote?.close?.[quote.close.length - 1];
      const previousClose = meta.previousClose || meta.chartPreviousClose;

      if (!currentPrice) {
        continue;
      }

      const change = previousClose ? currentPrice - previousClose : 0;
      const changePercent = previousClose ? (change / previousClose) * 100 : 0;

      return {
        success: true,
        data: {
          symbol: meta.symbol,
          name: meta.shortName || meta.longName,
          price: currentPrice,
          change,
          changePercent,
          currency: meta.currency || 'EUR',
          lastUpdated: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.warn(`CORS Proxy ${proxy} failed:`, error);
      continue;
    }
  }

  return {
    success: false,
    error: 'Kurs konnte nicht abgerufen werden. Bitte Symbol prüfen oder manuell eingeben.',
  };
}

/**
 * Alternative: Direkter Fetch (funktioniert evtl. in einigen Browsern)
 */
async function fetchDirect(symbol: string): Promise<FetchResult> {
  try {
    const url = `${YAHOO_QUOTE_URL}${encodeURIComponent(symbol)}?interval=1d&range=1d`;

    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
    });

    if (!response.ok) {
      return { success: false, error: 'API nicht erreichbar' };
    }

    const data = await response.json();
    const result = data.chart?.result?.[0];

    if (!result) {
      return { success: false, error: 'Keine Daten gefunden' };
    }

    const meta = result.meta;
    const currentPrice = meta.regularMarketPrice;
    const previousClose = meta.previousClose;

    return {
      success: true,
      data: {
        symbol: meta.symbol,
        name: meta.shortName,
        price: currentPrice,
        change: currentPrice - previousClose,
        changePercent: ((currentPrice - previousClose) / previousClose) * 100,
        currency: meta.currency,
        lastUpdated: new Date().toISOString(),
      },
    };
  } catch {
    return { success: false, error: 'Direkter Abruf fehlgeschlagen' };
  }
}

/**
 * Hauptfunktion: Holt den aktuellen Kurs für eine Aktie
 */
export async function fetchStockPrice(
  isin: string,
  symbol?: string
): Promise<FetchResult> {
  // Bestimme das Symbol
  const yahooSymbol = isinToSymbol(isin, symbol);

  if (!yahooSymbol) {
    return {
      success: false,
      error: 'Kein Symbol bekannt. Bitte Symbol (z.B. "SAP.DE") in den Aktiendetails eintragen.',
    };
  }

  // Versuche zuerst den direkten Abruf
  let result = await fetchDirect(yahooSymbol);

  // Falls das nicht funktioniert, versuche es über CORS-Proxy
  if (!result.success) {
    result = await fetchFromYahoo(yahooSymbol);
  }

  return result;
}

/**
 * Holt Kurse für mehrere Aktien parallel
 */
export async function fetchMultipleStockPrices(
  stocks: Array<{ isin: string; symbol?: string }>
): Promise<Map<string, FetchResult>> {
  const results = new Map<string, FetchResult>();

  const promises = stocks.map(async (stock) => {
    const result = await fetchStockPrice(stock.isin, stock.symbol);
    results.set(stock.isin, result);
  });

  await Promise.all(promises);

  return results;
}

/**
 * Prüft ob ein Symbol im bekannten Mapping existiert
 */
export function hasKnownSymbol(isin: string): boolean {
  return !!ISIN_SYMBOL_MAP[isin.toUpperCase()];
}

/**
 * Gibt das bekannte Symbol für eine ISIN zurück
 */
export function getKnownSymbol(isin: string): string | undefined {
  return ISIN_SYMBOL_MAP[isin.toUpperCase()];
}

/**
 * Fügt ein neues ISIN->Symbol Mapping hinzu (für die Session)
 */
export function addSymbolMapping(isin: string, symbol: string): void {
  ISIN_SYMBOL_MAP[isin.toUpperCase()] = symbol;
}
