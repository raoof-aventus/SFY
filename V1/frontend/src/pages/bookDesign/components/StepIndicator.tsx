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
    <nav className="w-full rounded-1xl bg-[#1a4d3f] shadow-xl shadow-[#1a4d3f]/20 overflow-hidden" style={{ width: '13rem' }}>
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isActive = currentStep === stepNumber;
        const isEnabled = stepNumber <= maxEnabledStep;

        return (
          <button
            key={step}
            type="button"
            onClick={() => (isEnabled ? onStepClick(stepNumber) : undefined)}
            disabled={!isEnabled}
            className={`w-full px-5 py-4 text-left transition-colors border-b border-[#2a5d4f] last:border-b-0 ${
              isActive ? 'bg-[#2a5d4f]' : 'bg-[#1a4d3f] hover:bg-[#234a3d]'
            } ${isEnabled ? 'text-white' : 'text-white/60 cursor-not-allowed'}`}
            style={{ fontFamily: 'caveat, cursive ', fontWeight: '700',}}
          >
            {step}
          </button>
        );
      })}
    </nav>
  );
}

export default StepIndicator;
