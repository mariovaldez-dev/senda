interface WizardProgressBarProps {
  readonly currentStep: number;
  readonly totalSteps: number;
}

/**
 * Segmented step indicator for the M1.1–M1.4 Onboarding Wizard.
 */
export function WizardProgressBar({
  currentStep,
  totalSteps,
}: WizardProgressBarProps) {
  return (
    <div className="flex items-center gap-2" aria-label={`Paso ${currentStep} de ${totalSteps}`}>
      {Array.from({ length: totalSteps }, (_, index) => {
        const stepNumber = index + 1;
        const isActive = stepNumber <= currentStep;
        return (
          <span
            key={stepNumber}
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
              isActive
                ? 'bg-[var(--aura-accent)]'
                : 'bg-[var(--border-subtle)]'
            }`}
          />
        );
      })}
    </div>
  );
}
