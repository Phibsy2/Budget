import { useState } from 'react';
import type { Stock, StockPurchase, SavingsPlanFrequency } from '../types';
import { SAVINGS_PLAN_FREQUENCY_LABELS } from '../types';
import { storage } from '../storage';
import { getToday } from '../utils/analytics';

interface StockFormProps {
  stock?: Stock;
  onSubmit: (stock: Omit<Stock, 'id' | 'addedAt'> & { id?: string }) => void;
  onCancel: () => void;
}

export function StockForm({ stock, onSubmit, onCancel }: StockFormProps) {
  const [isin, setIsin] = useState(stock?.isin || '');
  const [name, setName] = useState(stock?.name || '');
  const [symbol, setSymbol] = useState(stock?.symbol || '');
  const [sector, setSector] = useState(stock?.sector || '');
  const [currency, setCurrency] = useState(stock?.currency || 'EUR');
  const [isinError, setIsinError] = useState('');

  // ISIN validieren (12 Zeichen, beginnt mit 2 Buchstaben)
  const validateIsin = (value: string): boolean => {
    const isinRegex = /^[A-Z]{2}[A-Z0-9]{10}$/;
    return isinRegex.test(value.toUpperCase());
  };

  const handleIsinChange = (value: string) => {
    const upperValue = value.toUpperCase();
    setIsin(upperValue);

    if (upperValue.length === 12) {
      if (!validateIsin(upperValue)) {
        setIsinError('Ungültiges ISIN-Format');
      } else {
        setIsinError('');
        // Prüfe ob ISIN bereits existiert
        const existing = storage.getStockByIsin(upperValue);
        if (existing && (!stock || existing.id !== stock.id)) {
          setIsinError('Diese ISIN existiert bereits');
        }
      }
    } else {
      setIsinError('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateIsin(isin)) {
      setIsinError('Ungültiges ISIN-Format');
      return;
    }

    const stockData: Omit<Stock, 'id' | 'addedAt'> & { id?: string } = {
      isin: isin.toUpperCase(),
      name: name.trim(),
      symbol: symbol.trim() || undefined,
      sector: sector.trim() || undefined,
      currency,
    };

    if (stock) {
      stockData.id = stock.id;
    }

    onSubmit(stockData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* ISIN */}
      <div>
        <label htmlFor="isin" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          ISIN *
        </label>
        <input
          type="text"
          id="isin"
          value={isin}
          onChange={e => handleIsinChange(e.target.value)}
          placeholder="z.B. DE0007164600"
          maxLength={12}
          required
          className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            isinError ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
          }`}
        />
        {isinError && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">{isinError}</p>
        )}
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          12-stellige internationale Wertpapierkennnummer
        </p>
      </div>

      {/* Name */}
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Name *
        </label>
        <input
          type="text"
          id="name"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="z.B. SAP SE"
          required
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Symbol */}
      <div>
        <label htmlFor="symbol" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Symbol (optional)
        </label>
        <input
          type="text"
          id="symbol"
          value={symbol}
          onChange={e => setSymbol(e.target.value.toUpperCase())}
          placeholder="z.B. SAP"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Branche */}
      <div>
        <label htmlFor="sector" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Branche (optional)
        </label>
        <select
          id="sector"
          value={sector}
          onChange={e => setSector(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Keine Angabe</option>
          <option value="Technologie">Technologie</option>
          <option value="Finanzen">Finanzen</option>
          <option value="Gesundheit">Gesundheit</option>
          <option value="Industrie">Industrie</option>
          <option value="Konsumgüter">Konsumgüter</option>
          <option value="Energie">Energie</option>
          <option value="Immobilien">Immobilien</option>
          <option value="Versorger">Versorger</option>
          <option value="Kommunikation">Kommunikation</option>
          <option value="Materialien">Materialien</option>
          <option value="ETF">ETF</option>
          <option value="Fonds">Fonds</option>
        </select>
      </div>

      {/* Währung */}
      <div>
        <label htmlFor="currency" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Währung
        </label>
        <select
          id="currency"
          value={currency}
          onChange={e => setCurrency(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="EUR">EUR (Euro)</option>
          <option value="USD">USD (US-Dollar)</option>
          <option value="GBP">GBP (Britisches Pfund)</option>
          <option value="CHF">CHF (Schweizer Franken)</option>
        </select>
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          disabled={!isin || !name || !!isinError}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          {stock ? 'Speichern' : 'Hinzufügen'}
        </button>
      </div>
    </form>
  );
}

// Kauf-Formular
interface PurchaseFormProps {
  stockId: string;
  purchase?: StockPurchase;
  onSubmit: (purchase: Omit<StockPurchase, 'id'> & { id?: string }) => void;
  onCancel: () => void;
}

export function PurchaseForm({ stockId, purchase, onSubmit, onCancel }: PurchaseFormProps) {
  const [date, setDate] = useState(purchase?.date || getToday());
  const [quantity, setQuantity] = useState(purchase?.quantity?.toString() || '');
  const [pricePerShare, setPricePerShare] = useState(purchase?.pricePerShare?.toString() || '');
  const [fees, setFees] = useState(purchase?.fees?.toString() || '');
  const [notes, setNotes] = useState(purchase?.notes || '');
  const [isSavingsPlan, setIsSavingsPlan] = useState(purchase?.isSavingsPlan || false);

  const parsedQuantity = parseFloat(quantity.replace(',', '.')) || 0;
  const parsedPrice = parseFloat(pricePerShare.replace(',', '.')) || 0;
  const parsedFees = parseFloat(fees.replace(',', '.')) || 0;
  const totalAmount = parsedQuantity * parsedPrice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (parsedQuantity <= 0 || parsedPrice <= 0) {
      return;
    }

    const purchaseData: Omit<StockPurchase, 'id'> & { id?: string } = {
      stockId,
      date,
      quantity: parsedQuantity,
      pricePerShare: parsedPrice,
      totalAmount,
      fees: parsedFees > 0 ? parsedFees : undefined,
      notes: notes.trim() || undefined,
      isSavingsPlan,
    };

    if (purchase) {
      purchaseData.id = purchase.id;
    }

    onSubmit(purchaseData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Datum */}
      <div>
        <label htmlFor="date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Kaufdatum
        </label>
        <input
          type="date"
          id="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Stückzahl */}
      <div>
        <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Stückzahl *
        </label>
        <input
          type="text"
          id="quantity"
          value={quantity}
          onChange={e => setQuantity(e.target.value)}
          placeholder="z.B. 10 oder 0,5"
          required
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Auch Bruchstücke möglich (z.B. 0,5)
        </p>
      </div>

      {/* Preis pro Stück */}
      <div>
        <label htmlFor="pricePerShare" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Preis pro Stück *
        </label>
        <div className="relative">
          <input
            type="text"
            id="pricePerShare"
            value={pricePerShare}
            onChange={e => setPricePerShare(e.target.value)}
            placeholder="0,00"
            required
            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
            €
          </span>
        </div>
      </div>

      {/* Gesamtbetrag (berechnet) */}
      <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600 dark:text-gray-400">Gesamtbetrag:</span>
          <span className="text-lg font-semibold text-gray-900 dark:text-white">
            {totalAmount.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}
          </span>
        </div>
      </div>

      {/* Gebühren */}
      <div>
        <label htmlFor="fees" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Gebühren (optional)
        </label>
        <div className="relative">
          <input
            type="text"
            id="fees"
            value={fees}
            onChange={e => setFees(e.target.value)}
            placeholder="0,00"
            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
            €
          </span>
        </div>
      </div>

      {/* Sparplan */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="isSavingsPlan"
          checked={isSavingsPlan}
          onChange={e => setIsSavingsPlan(e.target.checked)}
          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
        />
        <label htmlFor="isSavingsPlan" className="text-sm text-gray-700 dark:text-gray-300">
          Kauf aus Sparplan
        </label>
      </div>

      {/* Notizen */}
      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Notizen (optional)
        </label>
        <input
          type="text"
          id="notes"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="z.B. Nachkauf bei Kursschwäche"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          disabled={parsedQuantity <= 0 || parsedPrice <= 0}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          {purchase ? 'Speichern' : 'Kauf eintragen'}
        </button>
      </div>
    </form>
  );
}

// Sparplan-Formular
interface SavingsPlanFormProps {
  stockId: string;
  existingPlan?: {
    id: string;
    amount: number;
    frequency: SavingsPlanFrequency;
    executionDay: number;
    startDate: string;
    endDate?: string;
    isActive: boolean;
  };
  onSubmit: (plan: {
    stockId: string;
    amount: number;
    frequency: SavingsPlanFrequency;
    executionDay: number;
    startDate: string;
    endDate?: string;
    isActive: boolean;
    id?: string;
  }) => void;
  onCancel: () => void;
}

export function SavingsPlanForm({ stockId, existingPlan, onSubmit, onCancel }: SavingsPlanFormProps) {
  const [amount, setAmount] = useState(existingPlan?.amount?.toString() || '');
  const [frequency, setFrequency] = useState<SavingsPlanFrequency>(existingPlan?.frequency || 'monthly');
  const [executionDay, setExecutionDay] = useState(existingPlan?.executionDay?.toString() || '1');
  const [startDate, setStartDate] = useState(existingPlan?.startDate || getToday());
  const [endDate, setEndDate] = useState(existingPlan?.endDate || '');
  const [isActive, setIsActive] = useState(existingPlan?.isActive ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return;
    }

    const planData = {
      stockId,
      amount: parsedAmount,
      frequency,
      executionDay: parseInt(executionDay, 10),
      startDate,
      endDate: endDate || undefined,
      isActive,
      ...(existingPlan && { id: existingPlan.id }),
    };

    onSubmit(planData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Betrag */}
      <div>
        <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Sparbetrag *
        </label>
        <div className="relative">
          <input
            type="text"
            id="amount"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="z.B. 50"
            required
            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
            €
          </span>
        </div>
      </div>

      {/* Frequenz */}
      <div>
        <label htmlFor="frequency" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Ausführungsintervall
        </label>
        <select
          id="frequency"
          value={frequency}
          onChange={e => setFrequency(e.target.value as SavingsPlanFrequency)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {Object.entries(SAVINGS_PLAN_FREQUENCY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Ausführungstag */}
      <div>
        <label htmlFor="executionDay" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Ausführungstag
        </label>
        <select
          id="executionDay"
          value={executionDay}
          onChange={e => setExecutionDay(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {Array.from({ length: 28 }, (_, i) => i + 1).map(day => (
            <option key={day} value={day}>
              {day}. des Monats
            </option>
          ))}
        </select>
      </div>

      {/* Startdatum */}
      <div>
        <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Startdatum
        </label>
        <input
          type="date"
          id="startDate"
          value={startDate}
          onChange={e => setStartDate(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Enddatum */}
      <div>
        <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Enddatum (optional)
        </label>
        <input
          type="date"
          id="endDate"
          value={endDate}
          onChange={e => setEndDate(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Leer lassen für unbefristeten Sparplan
        </p>
      </div>

      {/* Aktiv */}
      {existingPlan && (
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isActive"
            checked={isActive}
            onChange={e => setIsActive(e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label htmlFor="isActive" className="text-sm text-gray-700 dark:text-gray-300">
            Sparplan aktiv
          </label>
        </div>
      )}

      {/* Buttons */}
      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          disabled={!amount || parseFloat(amount.replace(',', '.')) <= 0}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          {existingPlan ? 'Speichern' : 'Sparplan anlegen'}
        </button>
      </div>
    </form>
  );
}
