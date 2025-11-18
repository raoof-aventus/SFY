export type BirthdayQuestionnaireAnswers = {
  bestMemory: string;
  activities: string;
  favoriteThing: string;
};

export const BIRTHDAY_QUESTION_FIELDS: Array<{
  id: keyof BirthdayQuestionnaireAnswers;
  label: string;
  placeholder: string;
}> = [
  {
    id: 'bestMemory',
    label: '1. Best memory of them you cherish',
    placeholder: 'Share a moment that still makes you smile',
  },
  {
    id: 'activities',
    label: '2. Activities you like to do together?',
    placeholder: 'What brings you both joy?',
  },
  {
    id: 'favoriteThing',
    label: '3. Favorite thing about your friend?',
    placeholder: 'Why are they special to you?',
  },
];

export const BIRTHDAY_INITIAL_ANSWERS: BirthdayQuestionnaireAnswers = {
  bestMemory: '',
  activities: '',
  favoriteThing: '',
};
