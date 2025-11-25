import { useState } from 'react';
import { ChevronRight, ChevronLeft, Wallet, LayoutDashboard, Plus, Calendar, CheckCircle } from 'lucide-react';
import { storage } from '../storage';
import { generateSampleData } from '../utils/sampleData';

interface OnboardingProps {
  onComplete: () => void;
}

const steps = [
  {
    icon: Wallet,
    title: 'Willkommen zur Haushaltsbudget-App!',
    description: 'Verwalte deine Finanzen einfach und übersichtlich. Erfasse Einnahmen und Ausgaben, setze Budgets und erreiche deine Sparziele.',
    features: [
      'Transaktionen erfassen und kategorisieren',
      'Budget-Limits setzen und überwachen',
      'Sparziele definieren und verfolgen',
      'Detaillierte Analysen und Prognosen',
    ],
  },
  {
    icon: LayoutDashboard,
    title: 'Navigation & Tabs',
    description: 'Die App ist in fünf Bereiche unterteilt, die du über die Tab-Navigation erreichst:',
    features: [
      'Dashboard - Übersicht nach Tag, Woche, Monat oder Jahr',
      'Transaktionen - Alle Einnahmen und Ausgaben verwalten',
      'Budget - Limits und Sparziele festlegen',
      'Analysen - Charts, Statistiken und Prognosen',
      'Einstellungen - Konten, wiederkehrende Zahlungen und Export',
    ],
    tip: 'Nutze Strg+1 bis Strg+5 für schnellen Tab-Wechsel!',
  },
  {
    icon: Plus,
    title: 'Schnelle Erfassung',
    description: 'Füge neue Transaktionen blitzschnell hinzu:',
    features: [
      'Klicke auf den blauen + Button unten rechts',
      'Oder drücke Strg+N auf der Tastatur',
      'Wähle Einnahme oder Ausgabe',
      'Gib Betrag und Kategorie ein - fertig!',
    ],
    tip: 'Die häufigsten Kategorien sind als Quick-Buttons verfügbar.',
  },
  {
    icon: Calendar,
    title: 'Dashboard-Ansichten',
    description: 'Das Dashboard bietet vier verschiedene Ansichten:',
    features: [
      'Tag - Alle Transaktionen eines Tages mit Vergleich',
      'Woche - Balkendiagramm der Wochentage',
      'Monat - Kalender-Übersicht mit Tageswerten',
      'Jahr - 12-Monats-Vergleich mit Durchschnittswerten',
    ],
    tip: 'Navigiere mit den Pfeilen durch die Zeiträume.',
  },
];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [loadSampleData, setLoadSampleData] = useState(true);

  const isLastStep = currentStep === steps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      handleComplete();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(0, prev - 1));
  };

  const handleComplete = () => {
    if (loadSampleData) {
      generateSampleData();
    }
    storage.setOnboardingSeen();
    onComplete();
  };

  const handleSkip = () => {
    storage.setOnboardingSeen();
    onComplete();
  };

  const step = steps[currentStep];
  const StepIcon = step.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Progress */}
        <div className="h-1 bg-gray-200 dark:bg-gray-700">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
          />
        </div>

        {/* Content */}
        <div className="p-8">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-2xl">
              <StepIcon className="w-12 h-12 text-blue-600 dark:text-blue-400" />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-3">
            {step.title}
          </h2>

          {/* Description */}
          <p className="text-center text-gray-600 dark:text-gray-400 mb-6">
            {step.description}
          </p>

          {/* Features */}
          <ul className="space-y-3 mb-6">
            {step.features.map((feature, index) => (
              <li key={index} className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span className="text-gray-700 dark:text-gray-300">{feature}</span>
              </li>
            ))}
          </ul>

          {/* Tip */}
          {step.tip && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg mb-6">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                💡 {step.tip}
              </p>
            </div>
          )}

          {/* Sample Data Option (nur auf letztem Schritt) */}
          {isLastStep && (
            <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg mb-6">
              <input
                type="checkbox"
                id="sampleData"
                checked={loadSampleData}
                onChange={e => setLoadSampleData(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded border-gray-300 dark:border-gray-600 focus:ring-blue-500"
              />
              <label htmlFor="sampleData" className="text-sm text-gray-700 dark:text-gray-300">
                Beispieldaten laden (3 Monate Transaktionen, Budgets, Sparziele)
              </label>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={currentStep > 0 ? handleBack : handleSkip}
              className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
            >
              {currentStep > 0 ? (
                <span className="flex items-center gap-1">
                  <ChevronLeft className="w-4 h-4" />
                  Zurück
                </span>
              ) : (
                'Überspringen'
              )}
            </button>

            <div className="flex gap-1.5">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentStep
                      ? 'bg-blue-600'
                      : index < currentStep
                      ? 'bg-blue-300 dark:bg-blue-700'
                      : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handleNext}
              className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1"
            >
              {isLastStep ? 'Starten' : 'Weiter'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
