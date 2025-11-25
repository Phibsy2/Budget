import { useRef, useState } from 'react';
import { Upload, FileJson, FileSpreadsheet, AlertTriangle } from 'lucide-react';
import { storage } from '../storage';
import type { ExportData } from '../storage';
import { useToast } from './ToastContainer';
import ConfirmDialog from './ConfirmDialog';

interface ExportImportProps {
  onUpdate: () => void;
}

export default function ExportImport({ onUpdate }: ExportImportProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<ExportData | null>(null);

  const handleExportJSON = () => {
    try {
      const data = storage.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const date = new Date().toISOString().split('T')[0];
      const filename = `budget-backup-${date}.json`;

      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast('success', 'Backup erfolgreich exportiert');
    } catch (error) {
      showToast('error', 'Fehler beim Exportieren');
    }
  };

  const handleExportCSV = () => {
    try {
      const csv = storage.exportTransactionsToCSV();
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const date = new Date().toISOString().split('T')[0];
      const filename = `transaktionen-${date}.csv`;

      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast('success', 'CSV erfolgreich exportiert');
    } catch (error) {
      showToast('error', 'Fehler beim Exportieren');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text) as ExportData;

      // Validierung
      if (!data.version || !Array.isArray(data.transactions)) {
        throw new Error('Ungültiges Backup-Format');
      }

      setPendingImport(data);
      setIsConfirmOpen(true);
    } catch (error) {
      showToast('error', 'Fehler beim Lesen der Datei');
    }

    // Input zurücksetzen
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;

    try {
      storage.importData(pendingImport);
      showToast('success', 'Daten erfolgreich importiert');
      onUpdate();
    } catch (error) {
      showToast('error', 'Fehler beim Importieren');
    }

    setPendingImport(null);
  };

  const handleClearData = () => {
    storage.clearAllData();
    storage.resetOnboarding();
    showToast('success', 'Alle Daten gelöscht');
    onUpdate();
  };

  return (
    <>
      <div className="space-y-4 sm:space-y-6">
        {/* Export */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-4">
            Daten exportieren
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3 sm:mb-4">
            Erstelle ein Backup deiner Daten oder exportiere Transaktionen als CSV für Excel.
          </p>
          <div className="flex flex-col xs:flex-row gap-2 sm:gap-3">
            <button
              onClick={handleExportJSON}
              className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <FileJson className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden xs:inline">JSON-Backup</span>
              <span className="xs:hidden">JSON</span>
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden xs:inline">CSV (Excel)</span>
              <span className="xs:hidden">CSV</span>
            </button>
          </div>
        </div>

        {/* Import */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-2 sm:mb-4">
            Daten importieren
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3 sm:mb-4">
            Stelle ein vorheriges Backup wieder her. Bestehende Daten werden überschrieben.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={handleImportClick}
            className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg transition-colors"
          >
            <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden xs:inline">JSON-Backup importieren</span>
            <span className="xs:hidden">Importieren</span>
          </button>
        </div>

        {/* Gefährliche Aktionen */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-6 shadow-sm border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-2 mb-2 sm:mb-4">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
            <h3 className="text-base sm:text-lg font-semibold text-red-600 dark:text-red-400">
              Gefahrenzone
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3 sm:mb-4">
            Diese Aktion löscht alle deine Daten unwiderruflich. Erstelle vorher ein Backup.
          </p>
          <button
            onClick={() => {
              if (window.confirm('Möchtest du wirklich ALLE Daten löschen? Diese Aktion kann nicht rückgängig gemacht werden!')) {
                handleClearData();
              }
            }}
            className="px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <span className="hidden xs:inline">Alle Daten löschen</span>
            <span className="xs:hidden">Daten löschen</span>
          </button>
        </div>
      </div>

      {/* Import-Bestätigung */}
      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => {
          setIsConfirmOpen(false);
          setPendingImport(null);
        }}
        onConfirm={handleConfirmImport}
        title="Daten importieren"
        message={`Möchtest du das Backup vom ${pendingImport?.exportedAt ? new Date(pendingImport.exportedAt).toLocaleDateString('de-DE') : 'unbekannt'} importieren? Bestehende Daten werden überschrieben.`}
        confirmText="Importieren"
        variant="warning"
      />
    </>
  );
}
