export type WeddingQuestionnaireAnswers = {
  appreciations: string;
  activitiesTogether: string;
  favoriteThing: string;
};

export const WEDDING_QUESTION_FIELDS: Array<{
  id: keyof WeddingQuestionnaireAnswers;
  label: string;
  placeholder: string;
}> = [
  {
    id: 'appreciations',
    label: '1. Three things you appreciate about them?',
    placeholder: 'List what keeps you grateful for them',
  },
  {
    id: 'activitiesTogether',
    label: '2. Activities you like to do together?',
    placeholder: 'What experiences bring you closer?',
  },
  {
    id: 'favoriteThing',
    label: '3. Favorite thing about your partner?',
    placeholder: 'Share what you admire the most',
  },
];

export const WEDDING_INITIAL_ANSWERS: WeddingQuestionnaireAnswers = {
  appreciations: '',
  activitiesTogether: '',
  favoriteThing: '',
};
