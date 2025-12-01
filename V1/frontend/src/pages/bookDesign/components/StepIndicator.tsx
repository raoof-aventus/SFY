const steps = [
  '1. Recipient Details',
  '2. Size & Pages',
  '3. Choose Color',
  '4. Customisation',
  '5. Content Overview',
  '6. Upload Photos',
  '7. Customer Details',
];

type StepIndicatorProps = {
  currentStep: number;
  maxEnabledStep: number;
  onStepClick: (step: number) => void;
};

export function StepIndicator({ currentStep, maxEnabledStep, onStepClick }: StepIndicatorProps) {
  return (
    <nav className="w-full rounded-1xl bg-[#000000] shadow-xl shadow-[#000000]/20 overflow-hidden" style={{ width: '16rem', marginLeft: '9rem' }}>
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isActive = currentStep === stepNumber;
        const isEnabled = stepNumber <= maxEnabledStep;
        const isCompleted = stepNumber < currentStep;

        return (
          <button 
  key={step}
  type="button"
  onClick={() => (isEnabled ? onStepClick(stepNumber) : undefined)}
  disabled={!isEnabled}
  className={`
    w-full px-5 py-4 text-left transition-colors border-b border-[#333333] last:border-b-0
    ${isActive 
        ? 'bg-[#133a27]' 
        : isCompleted 
            ? 'bg-[#133a27]' 
            : 'bg-[#000000] hover:bg-[#111111]'
    }
    text-white
    ${isEnabled ? '' : 'cursor-not-allowed opacity-80'}
  `}
  style={{ 
    fontFamily: 'caveat, cursive',
    fontWeight: '700',
  }}
>
  {step}
</button>

        );
      })}
    </nav>
  );
}

export default StepIndicator;
