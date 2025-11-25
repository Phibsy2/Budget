import { useState, useMemo } from 'react';
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  AreaChart, Area
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  Repeat,
  ShoppingCart,
  Briefcase,
  RefreshCw,
  DollarSign,
  Download,
  Loader2,
} from 'lucide-react';
import type { Stock, StockPurchase, StockSavingsPlan, SavingsPlanFrequency, StockPriceHistory } from '../types';
import { SAVINGS_PLAN_FREQUENCY_LABELS } from '../types';
import { storage } from '../storage';
import Modal from './Modal';
import { StockForm, PurchaseForm, SavingsPlanForm } from './StockForm';
import ConfirmDialog from './ConfirmDialog';
import EmptyState, { EmptyStateContainer } from './EmptyState';
import { fetchStockPrice, hasKnownSymbol } from '../services/stockPrice';

interface PortfolioProps {
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

interface StockWithData extends Stock {
  totalQuantity: number;
  avgPurchasePrice: number;
  totalInvested: number;
  totalFees: number;
  purchases: StockPurchase[];
  savingsPlan?: StockSavingsPlan;
  currentValue: number;
  profitLoss: number;
  profitLossPercent: number;
  priceHistory: StockPriceHistory[];
}

export default function Portfolio({ onShowToast }: PortfolioProps) {
  const [stocks, setStocks] = useState<Stock[]>(() => storage.getStocks());
  const [purchases, setPurchases] = useState<StockPurchase[]>(() => storage.getStockPurchases());
  const [savingsPlans, setSavingsPlans] = useState<StockSavingsPlan[]>(() => storage.getStockSavingsPlans());
  const [priceHistory, setPriceHistory] = useState<StockPriceHistory[]>(() => storage.getStockPriceHistory());

  const [showStockModal, setShowStockModal] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showSavingsPlanModal, setShowSavingsPlanModal] = useState(false);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [editingStock, setEditingStock] = useState<Stock | undefined>();
  const [editingPurchase, setEditingPurchase] = useState<StockPurchase | undefined>();
  const [editingSavingsPlan, setEditingSavingsPlan] = useState<StockSavingsPlan | undefined>();
  const [selectedStockId, setSelectedStockId] = useState<string | null>(null);
  const [expandedStocks, setExpandedStocks] = useState<Set<string>>(new Set());
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'stock' | 'purchase' | 'plan'; id: string } | null>(null);
  const [newPrice, setNewPrice] = useState('');
  const [isLoadingPrices, setIsLoadingPrices] = useState(false);
  const [loadingStockId, setLoadingStockId] = useState<string | null>(null);

  // Kombiniere Aktien mit ihren Daten
  const stocksWithData: StockWithData[] = useMemo(() => {
    return stocks.map(stock => {
      const stockPurchases = purchases.filter(p => p.stockId === stock.id);
      const plan = savingsPlans.find(p => p.stockId === stock.id);
      const holding = storage.calculateStockHolding(stock.id);
      const stockPriceHistory = priceHistory.filter(p => p.stockId === stock.id)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const currentPrice = stock.currentPrice || holding.avgPurchasePrice;
      const currentValue = holding.totalQuantity * currentPrice;
      const profitLoss = currentValue - holding.totalInvested;
      const profitLossPercent = holding.totalInvested > 0
        ? (profitLoss / holding.totalInvested) * 100
        : 0;

      return {
        ...stock,
        ...holding,
        purchases: stockPurchases,
        savingsPlan: plan,
        currentValue,
        profitLoss,
        profitLossPercent,
        priceHistory: stockPriceHistory,
      };
    });
  }, [stocks, purchases, savingsPlans, priceHistory]);

  // Portfolio-Zusammenfassung
  const portfolioSummary = useMemo(() => {
    const totalInvested = stocksWithData.reduce((sum, s) => sum + s.totalInvested, 0);
    const totalValue = stocksWithData.reduce((sum, s) => sum + s.currentValue, 0);
    const totalProfitLoss = totalValue - totalInvested;
    const totalProfitLossPercent = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;
    const totalFees = stocksWithData.reduce((sum, s) => sum + s.totalFees, 0);
    const activeSavingsPlans = savingsPlans.filter(p => p.isActive).length;
    const monthlySavings = savingsPlans
      .filter(p => p.isActive)
      .reduce((sum, p) => {
        switch (p.frequency) {
          case 'weekly': return sum + (p.amount * 52 / 12);
          case 'biweekly': return sum + (p.amount * 26 / 12);
          case 'monthly': return sum + p.amount;
          case 'quarterly': return sum + (p.amount / 3);
          default: return sum;
        }
      }, 0);

    return {
      totalInvested,
      totalValue,
      totalProfitLoss,
      totalProfitLossPercent,
      totalFees,
      positionCount: stocks.length,
      activeSavingsPlans,
      monthlySavings,
    };
  }, [stocksWithData, savingsPlans, stocks.length]);

  const toggleExpand = (stockId: string) => {
    setExpandedStocks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(stockId)) {
        newSet.delete(stockId);
      } else {
        newSet.add(stockId);
      }
      return newSet;
    });
  };

  const handleAddStock = (stockData: Omit<Stock, 'id' | 'addedAt'> & { id?: string }) => {
    if (stockData.id) {
      const updated: Stock = {
        ...stockData,
        id: stockData.id,
        addedAt: editingStock?.addedAt || new Date().toISOString(),
        currentPrice: editingStock?.currentPrice,
        priceUpdatedAt: editingStock?.priceUpdatedAt,
      };
      storage.updateStock(updated);
      setStocks(storage.getStocks());
      onShowToast('Aktie aktualisiert', 'success');
    } else {
      const newStock: Stock = {
        ...stockData,
        id: storage.generateId(),
        addedAt: new Date().toISOString(),
      };
      storage.addStock(newStock);
      setStocks(storage.getStocks());
      onShowToast('Aktie hinzugefügt', 'success');
    }
    setShowStockModal(false);
    setEditingStock(undefined);
  };

  const handleAddPurchase = (purchaseData: Omit<StockPurchase, 'id'> & { id?: string }) => {
    if (purchaseData.id) {
      const updated: StockPurchase = {
        ...purchaseData,
        id: purchaseData.id,
      };
      storage.updateStockPurchase(updated);
      onShowToast('Kauf aktualisiert', 'success');
    } else {
      const newPurchase: StockPurchase = {
        ...purchaseData,
        id: storage.generateId(),
      };
      storage.addStockPurchase(newPurchase);
      onShowToast('Kauf eingetragen', 'success');
    }
    setPurchases(storage.getStockPurchases());
    setShowPurchaseModal(false);
    setEditingPurchase(undefined);
    setSelectedStockId(null);
  };

  const handleSavingsPlan = (planData: {
    stockId: string;
    amount: number;
    frequency: SavingsPlanFrequency;
    executionDay: number;
    startDate: string;
    endDate?: string;
    isActive: boolean;
    id?: string;
  }) => {
    if (planData.id) {
      const updated: StockSavingsPlan = {
        ...planData,
        id: planData.id,
      };
      storage.updateStockSavingsPlan(updated);
      onShowToast('Sparplan aktualisiert', 'success');
    } else {
      const newPlan: StockSavingsPlan = {
        ...planData,
        id: storage.generateId(),
      };
      storage.addStockSavingsPlan(newPlan);
      onShowToast('Sparplan angelegt', 'success');
    }
    setSavingsPlans(storage.getStockSavingsPlans());
    setShowSavingsPlanModal(false);
    setEditingSavingsPlan(undefined);
    setSelectedStockId(null);
  };

  const handleUpdatePrice = () => {
    if (!selectedStockId || !newPrice) return;

    const price = parseFloat(newPrice.replace(',', '.'));
    if (isNaN(price) || price <= 0) return;

    storage.updateStockCurrentPrice(selectedStockId, price);
    setStocks(storage.getStocks());
    setPriceHistory(storage.getStockPriceHistory());
    onShowToast('Kurs aktualisiert', 'success');
    setShowPriceModal(false);
    setNewPrice('');
    setSelectedStockId(null);
  };

  // Automatischer Kursabruf für eine einzelne Aktie
  const handleFetchSinglePrice = async (stock: Stock) => {
    setLoadingStockId(stock.id);

    try {
      const result = await fetchStockPrice(stock.isin, stock.symbol);

      if (result.success && result.data) {
        storage.updateStockCurrentPrice(stock.id, result.data.price);
        setStocks(storage.getStocks());
        setPriceHistory(storage.getStockPriceHistory());
        onShowToast(`${stock.name}: ${result.data.price.toFixed(2)} €`, 'success');
      } else {
        onShowToast(result.error || 'Kurs konnte nicht abgerufen werden', 'error');
        // Öffne manuelles Modal als Fallback
        setSelectedStockId(stock.id);
        setNewPrice(stock.currentPrice?.toString() || '');
        setShowPriceModal(true);
      }
    } catch (error) {
      onShowToast('Fehler beim Abrufen des Kurses', 'error');
    } finally {
      setLoadingStockId(null);
    }
  };

  // Alle Kurse automatisch abrufen
  const handleFetchAllPrices = async () => {
    setIsLoadingPrices(true);
    let successCount = 0;
    let failCount = 0;

    for (const stock of stocks) {
      try {
        const result = await fetchStockPrice(stock.isin, stock.symbol);

        if (result.success && result.data) {
          storage.updateStockCurrentPrice(stock.id, result.data.price);
          successCount++;
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }

      // Kleine Pause zwischen den Anfragen um Rate-Limits zu vermeiden
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    setStocks(storage.getStocks());
    setPriceHistory(storage.getStockPriceHistory());
    setIsLoadingPrices(false);

    if (successCount > 0 && failCount === 0) {
      onShowToast(`${successCount} Kurse aktualisiert`, 'success');
    } else if (successCount > 0) {
      onShowToast(`${successCount} aktualisiert, ${failCount} fehlgeschlagen`, 'info');
    } else {
      onShowToast('Keine Kurse konnten abgerufen werden. Bitte Symbole prüfen.', 'error');
    }
  };

  const handleDelete = () => {
    if (!deleteConfirm) return;

    if (deleteConfirm.type === 'stock') {
      storage.deleteStock(deleteConfirm.id);
      storage.deleteStockPriceHistory(deleteConfirm.id);
      setStocks(storage.getStocks());
      setPurchases(storage.getStockPurchases());
      setSavingsPlans(storage.getStockSavingsPlans());
      setPriceHistory(storage.getStockPriceHistory());
      onShowToast('Aktie gelöscht', 'success');
    } else if (deleteConfirm.type === 'purchase') {
      storage.deleteStockPurchase(deleteConfirm.id);
      setPurchases(storage.getStockPurchases());
      onShowToast('Kauf gelöscht', 'success');
    } else if (deleteConfirm.type === 'plan') {
      storage.deleteStockSavingsPlan(deleteConfirm.id);
      setSavingsPlans(storage.getStockSavingsPlans());
      onShowToast('Sparplan gelöscht', 'success');
    }

    setDeleteConfirm(null);
  };

  const formatCurrency = (value: number, currency = 'EUR') => {
    return value.toLocaleString('de-DE', { style: 'currency', currency });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('de-DE');
  };

  const formatPercent = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
  };

  if (stocks.length === 0) {
    return (
      <>
        <EmptyStateContainer>
          <EmptyState
            icon={Briefcase}
            title="Kein Portfolio"
            description="Du hast noch keine Aktien oder ETFs hinzugefügt. Starte dein Portfolio jetzt!"
            action={{
              label: 'Erste Aktie hinzufügen',
              onClick: () => setShowStockModal(true),
            }}
            tip="Gib die ISIN ein, um eine Aktie oder einen ETF hinzuzufügen."
          />
        </EmptyStateContainer>

        <Modal
          isOpen={showStockModal}
          onClose={() => setShowStockModal(false)}
          title="Aktie hinzufügen"
        >
          <StockForm
            onSubmit={handleAddStock}
            onCancel={() => setShowStockModal(false)}
          />
        </Modal>
      </>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Portfolio-Zusammenfassung - Mobile optimiert */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-3 sm:p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-1.5 sm:gap-2 text-gray-500 dark:text-gray-400 text-xs sm:text-sm mb-1">
            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Investiert</span>
          </div>
          <p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white truncate">
            {formatCurrency(portfolioSummary.totalInvested)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-3 sm:p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-1.5 sm:gap-2 text-gray-500 dark:text-gray-400 text-xs sm:text-sm mb-1">
            <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Aktueller Wert</span>
          </div>
          <p className="text-lg sm:text-2xl font-bold text-blue-600 dark:text-blue-400 truncate">
            {formatCurrency(portfolioSummary.totalValue)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-3 sm:p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-1.5 sm:gap-2 text-gray-500 dark:text-gray-400 text-xs sm:text-sm mb-1">
            {portfolioSummary.totalProfitLoss >= 0 ? (
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
            <span>Gewinn/Verlust</span>
          </div>
          <p className={`text-lg sm:text-2xl font-bold truncate ${
            portfolioSummary.totalProfitLoss >= 0
              ? 'text-green-600 dark:text-green-400'
              : 'text-red-600 dark:text-red-400'
          }`}>
            {formatCurrency(portfolioSummary.totalProfitLoss)}
          </p>
          <p className={`text-xs sm:text-sm ${
            portfolioSummary.totalProfitLoss >= 0
              ? 'text-green-600 dark:text-green-400'
              : 'text-red-600 dark:text-red-400'
          }`}>
            {formatPercent(portfolioSummary.totalProfitLossPercent)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-3 sm:p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-1.5 sm:gap-2 text-gray-500 dark:text-gray-400 text-xs sm:text-sm mb-1">
            <Repeat className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Mtl. Sparrate</span>
          </div>
          <p className="text-lg sm:text-2xl font-bold text-purple-600 dark:text-purple-400 truncate">
            {formatCurrency(portfolioSummary.monthlySavings)}
          </p>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            {portfolioSummary.activeSavingsPlans} Sparplan{portfolioSummary.activeSavingsPlans !== 1 ? 'e' : ''}
          </p>
        </div>
      </div>

      {/* Aktionen - Mobile optimiert */}
      <div className="flex flex-wrap gap-2 sm:gap-3">
        <button
          onClick={() => {
            setEditingStock(undefined);
            setShowStockModal(true);
          }}
          className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden xs:inline">Aktie hinzufügen</span>
          <span className="xs:hidden">Hinzufügen</span>
        </button>
        <button
          onClick={handleFetchAllPrices}
          disabled={isLoadingPrices || stocks.length === 0}
          className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isLoadingPrices ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">{isLoadingPrices ? 'Lade Kurse...' : 'Alle Kurse abrufen'}</span>
          <span className="sm:hidden">{isLoadingPrices ? 'Lade...' : 'Kurse'}</span>
        </button>
      </div>

      {/* Aktien-Liste - Mobile optimiert */}
      <div className="space-y-3 sm:space-y-4">
        {stocksWithData.map(stock => {
          const isExpanded = expandedStocks.has(stock.id);
          const hasPrice = stock.currentPrice !== undefined;

          return (
            <div
              key={stock.id}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              {/* Header - Mobile optimiert */}
              <div
                className="p-3 sm:p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                onClick={() => toggleExpand(stock.id)}
              >
                <div className="flex items-start sm:items-center justify-between gap-2">
                  <div className="flex items-start sm:items-center gap-2 sm:gap-4 flex-1 min-w-0">
                    <div className={`p-1.5 sm:p-2 rounded-lg flex-shrink-0 ${
                      stock.profitLoss >= 0
                        ? 'bg-green-100 dark:bg-green-900/30'
                        : 'bg-red-100 dark:bg-red-900/30'
                    }`}>
                      {stock.profitLoss >= 0 ? (
                        <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400" />
                      ) : (
                        <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 dark:text-red-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                        <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white truncate">
                          {stock.name}
                        </h3>
                        {stock.symbol && (
                          <span className="text-xs px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded hidden sm:inline">
                            {stock.symbol}
                          </span>
                        )}
                        {(hasKnownSymbol(stock.isin) || stock.symbol) && (
                          <span className="text-xs px-1.5 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded hidden sm:inline" title="Automatischer Kursabruf verfügbar">
                            Auto
                          </span>
                        )}
                        {stock.savingsPlan?.isActive && (
                          <span className="text-xs px-1.5 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full">
                            Sparplan
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 truncate">
                        {stock.isin}
                      </p>
                    </div>
                  </div>

                  {/* Werte - Mobile Layout */}
                  <div className="flex items-center gap-2 sm:gap-4">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Wert</p>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(stock.currentValue)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs sm:text-sm font-semibold ${
                        stock.profitLoss >= 0
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {formatPercent(stock.profitLossPercent)}
                      </p>
                      <p className={`text-xs ${
                        stock.profitLoss >= 0
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {stock.profitLoss >= 0 ? '+' : ''}{formatCurrency(stock.profitLoss)}
                      </p>
                    </div>

                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 flex-shrink-0" />
                    )}
                  </div>
                </div>

                {/* Mobile: Zusätzliche Info-Zeile */}
                <div className="flex items-center justify-between mt-2 sm:hidden text-xs text-gray-500 dark:text-gray-400">
                  <span>{stock.totalQuantity.toLocaleString('de-DE', { maximumFractionDigits: 2 })} Stück</span>
                  <span>Wert: {formatCurrency(stock.currentValue)}</span>
                </div>
              </div>

              {/* Expandierter Bereich */}
              {isExpanded && (
                <div className="border-t border-gray-200 dark:border-gray-700">
                  {/* Kurschart */}
                  {stock.priceHistory.length > 1 && (
                    <div className="p-3 sm:p-4 border-b border-gray-200 dark:border-gray-700">
                      <h4 className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Kursentwicklung
                      </h4>
                      <div className="h-32 sm:h-40">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={stock.priceHistory}>
                            <defs>
                              <linearGradient id={`gradient-${stock.id}`} x1="0" y1="0" x2="0" y2="1">
                                <stop
                                  offset="5%"
                                  stopColor={stock.profitLoss >= 0 ? '#10B981' : '#EF4444'}
                                  stopOpacity={0.3}
                                />
                                <stop
                                  offset="95%"
                                  stopColor={stock.profitLoss >= 0 ? '#10B981' : '#EF4444'}
                                  stopOpacity={0}
                                />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
                            <XAxis
                              dataKey="date"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#9CA3AF', fontSize: 10 }}
                              tickFormatter={(date) => new Date(date).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}
                            />
                            <YAxis
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#9CA3AF', fontSize: 10 }}
                              domain={['auto', 'auto']}
                              tickFormatter={v => `${v.toFixed(0)}€`}
                              width={45}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: 'rgb(31, 41, 55)',
                                border: 'none',
                                borderRadius: '8px',
                                color: 'white',
                                fontSize: '12px',
                              }}
                              formatter={(value: number) => [formatCurrency(value), 'Kurs']}
                              labelFormatter={(date) => formatDate(date as string)}
                            />
                            <Area
                              type="monotone"
                              dataKey="price"
                              stroke={stock.profitLoss >= 0 ? '#10B981' : '#EF4444'}
                              strokeWidth={2}
                              fill={`url(#gradient-${stock.id})`}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Detailkarten - Mobile Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 p-3 sm:p-4 bg-gray-50 dark:bg-gray-700/30">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-2 sm:p-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Stück</p>
                      <p className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">
                        {stock.totalQuantity.toLocaleString('de-DE', { maximumFractionDigits: 4 })}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-2 sm:p-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Ø Kaufpreis</p>
                      <p className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">
                        {formatCurrency(stock.avgPurchasePrice)}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-2 sm:p-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Akt. Kurs</p>
                      <p className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">
                        {hasPrice ? formatCurrency(stock.currentPrice!) : '-'}
                      </p>
                      {stock.priceUpdatedAt && (
                        <p className="text-xs text-gray-400">
                          {formatDate(stock.priceUpdatedAt)}
                        </p>
                      )}
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-2 sm:p-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Gebühren</p>
                      <p className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white">
                        {formatCurrency(stock.totalFees)}
                      </p>
                    </div>
                  </div>

                  {/* Aktionen - Mobile optimiert */}
                  <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-700/30 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFetchSinglePrice(stock);
                        }}
                        disabled={loadingStockId === stock.id}
                        className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs sm:text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-orange-400 disabled:cursor-wait transition-colors"
                        title="Kurs automatisch abrufen"
                      >
                        {loadingStockId === stock.id ? (
                          <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        )}
                        <span className="hidden xs:inline">Abrufen</span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStockId(stock.id);
                          setNewPrice(stock.currentPrice?.toString() || '');
                          setShowPriceModal(true);
                        }}
                        className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs sm:text-sm bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
                        title="Kurs manuell eingeben"
                      >
                        <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span className="hidden xs:inline">Manuell</span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStockId(stock.id);
                          setEditingPurchase(undefined);
                          setShowPurchaseModal(true);
                        }}
                        className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs sm:text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span>Kauf</span>
                      </button>
                      {!stock.savingsPlan ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStockId(stock.id);
                            setEditingSavingsPlan(undefined);
                            setShowSavingsPlanModal(true);
                          }}
                          className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs sm:text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                        >
                          <Repeat className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span>Sparplan</span>
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStockId(stock.id);
                            setEditingSavingsPlan(stock.savingsPlan);
                            setShowSavingsPlanModal(true);
                          }}
                          className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs sm:text-sm bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span>Sparplan</span>
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingStock(stock);
                          setShowStockModal(true);
                        }}
                        className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs sm:text-sm bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirm({ type: 'stock', id: stock.id });
                        }}
                        className="flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs sm:text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Sparplan-Info */}
                  {stock.savingsPlan && (
                    <div className="p-3 sm:p-4 border-t border-gray-200 dark:border-gray-700 bg-purple-50 dark:bg-purple-900/10">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <Repeat className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 dark:text-purple-400 flex-shrink-0" />
                          <div>
                            <p className="font-medium text-sm sm:text-base text-gray-900 dark:text-white">
                              Sparplan: {formatCurrency(stock.savingsPlan.amount)}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                              {SAVINGS_PLAN_FREQUENCY_LABELS[stock.savingsPlan.frequency]} am {stock.savingsPlan.executionDay}.
                            </p>
                          </div>
                        </div>
                        <span className={`self-start sm:self-auto px-2 py-1 text-xs rounded-full ${
                          stock.savingsPlan.isActive
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                        }`}>
                          {stock.savingsPlan.isActive ? 'Aktiv' : 'Pausiert'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Käufe - Mobile optimiert */}
                  <div className="divide-y divide-gray-100 dark:divide-gray-700">
                    <div className="px-3 sm:px-4 py-2 bg-gray-50 dark:bg-gray-700/30">
                      <h4 className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                        Käufe ({stock.purchases.length})
                      </h4>
                    </div>
                    {stock.purchases.length === 0 ? (
                      <div className="p-3 sm:p-4 text-center text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
                        Noch keine Käufe eingetragen
                      </div>
                    ) : (
                      stock.purchases
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .slice(0, 5)
                        .map(purchase => (
                          <div
                            key={purchase.id}
                            className="p-3 sm:p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/30"
                          >
                            <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
                              <div className={`p-1.5 sm:p-2 rounded-lg flex-shrink-0 ${
                                purchase.isSavingsPlan
                                  ? 'bg-purple-100 dark:bg-purple-900/30'
                                  : 'bg-green-100 dark:bg-green-900/30'
                              }`}>
                                {purchase.isSavingsPlan ? (
                                  <Repeat className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-600 dark:text-purple-400" />
                                ) : (
                                  <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600 dark:text-green-400" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                                  {purchase.quantity.toLocaleString('de-DE', { maximumFractionDigits: 4 })} × {formatCurrency(purchase.pricePerShare)}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {formatDate(purchase.date)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 sm:gap-4">
                              <p className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white">
                                {formatCurrency(purchase.totalAmount)}
                              </p>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedStockId(stock.id);
                                    setEditingPurchase(purchase);
                                    setShowPurchaseModal(true);
                                  }}
                                  className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteConfirm({ type: 'purchase', id: purchase.id });
                                  }}
                                  className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                    )}
                    {stock.purchases.length > 5 && (
                      <div className="p-2 text-center text-xs text-gray-500 dark:text-gray-400">
                        + {stock.purchases.length - 5} weitere Käufe
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modals */}
      <Modal
        isOpen={showStockModal}
        onClose={() => {
          setShowStockModal(false);
          setEditingStock(undefined);
        }}
        title={editingStock ? 'Aktie bearbeiten' : 'Aktie hinzufügen'}
      >
        <StockForm
          stock={editingStock}
          onSubmit={handleAddStock}
          onCancel={() => {
            setShowStockModal(false);
            setEditingStock(undefined);
          }}
        />
      </Modal>

      <Modal
        isOpen={showPurchaseModal}
        onClose={() => {
          setShowPurchaseModal(false);
          setEditingPurchase(undefined);
          setSelectedStockId(null);
        }}
        title={editingPurchase ? 'Kauf bearbeiten' : 'Kauf eintragen'}
      >
        {selectedStockId && (
          <PurchaseForm
            stockId={selectedStockId}
            purchase={editingPurchase}
            onSubmit={handleAddPurchase}
            onCancel={() => {
              setShowPurchaseModal(false);
              setEditingPurchase(undefined);
              setSelectedStockId(null);
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={showSavingsPlanModal}
        onClose={() => {
          setShowSavingsPlanModal(false);
          setEditingSavingsPlan(undefined);
          setSelectedStockId(null);
        }}
        title={editingSavingsPlan ? 'Sparplan bearbeiten' : 'Sparplan anlegen'}
      >
        {selectedStockId && (
          <SavingsPlanForm
            stockId={selectedStockId}
            existingPlan={editingSavingsPlan}
            onSubmit={handleSavingsPlan}
            onCancel={() => {
              setShowSavingsPlanModal(false);
              setEditingSavingsPlan(undefined);
              setSelectedStockId(null);
            }}
          />
        )}
      </Modal>

      {/* Kurs-Update Modal */}
      <Modal
        isOpen={showPriceModal}
        onClose={() => {
          setShowPriceModal(false);
          setNewPrice('');
          setSelectedStockId(null);
        }}
        title="Aktuellen Kurs eingeben"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="newPrice" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Aktueller Kurs
            </label>
            <div className="relative">
              <input
                type="text"
                id="newPrice"
                value={newPrice}
                onChange={e => setNewPrice(e.target.value)}
                placeholder="0,00"
                className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                €
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Der Kurs wird für die Berechnung des aktuellen Wertes verwendet.
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowPriceModal(false);
                setNewPrice('');
                setSelectedStockId(null);
              }}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
            >
              Abbrechen
            </button>
            <button
              onClick={handleUpdatePrice}
              disabled={!newPrice || parseFloat(newPrice.replace(',', '.')) <= 0}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              Kurs speichern
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        title={
          deleteConfirm?.type === 'stock'
            ? 'Aktie löschen'
            : deleteConfirm?.type === 'purchase'
            ? 'Kauf löschen'
            : 'Sparplan löschen'
        }
        message={
          deleteConfirm?.type === 'stock'
            ? 'Möchtest du diese Aktie und alle zugehörigen Käufe und Sparpläne wirklich löschen?'
            : deleteConfirm?.type === 'purchase'
            ? 'Möchtest du diesen Kauf wirklich löschen?'
            : 'Möchtest du diesen Sparplan wirklich löschen?'
        }
        confirmText="Löschen"
        cancelText="Abbrechen"
        variant="danger"
      />
    </div>
  );
}
