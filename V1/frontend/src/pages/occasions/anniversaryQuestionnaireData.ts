export type QuestionnaireAnswers = {
  impression: string;
  realization: string;
  firstTrip: string;
};

export const QUESTION_FIELDS: Array<{
  id: keyof QuestionnaireAnswers;
  label: string;
  placeholder: string;
}> = [
  {
    id: 'impression',
    label: '1. What was your first impression of each other?',
    placeholder: 'Recall the spark that started it all',
  },
  {
    id: 'realization',
    label: '2. When did you know they were "the one"?',
    placeholder: 'Share the moment you felt certain',
  },
  {
    id: 'firstTrip',
    label: '3. Describe your first trip or vacation together?',
    placeholder: 'Where did you go, and what made it unforgettable?',
  },
];

export const INITIAL_ANSWERS: QuestionnaireAnswers = {
  impression: '',
  realization: '',
  firstTrip: '',
};
